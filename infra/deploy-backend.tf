resource "aws_ssm_document" "deploy_backend" {
  name            = "loja-lab-deploy-backend"
  document_type   = "Command"
  document_format = "JSON"

  content = jsonencode({
    schemaVersion = "2.2"
    description   = "Publica a imagem da API e verifica a resposta pelo Nginx"

    parameters = {
      Commit = {
        type              = "String"
        description       = "SHA do commit usado como tag da imagem no ECR"
        allowedPattern    = "^[0-9a-f]{40}$"
        interpolationType = "ENV_VAR"
      }
    }

    mainSteps = [{
      name   = "PublicarBackend"
      action = "aws:runShellScript"

      inputs = {
        timeoutSeconds = "300"
        runCommand = [replace(<<-SCRIPT
          set -eu
          : "$${SSM_Commit:?O comando precisa receber o SHA do commit}"

          repositorio='${aws_ecr_repository.loja_api.repository_url}'
          registro=$${repositorio%%/*}
          imagem="$repositorio:$SSM_Commit"
          dados=/var/lib/loja/data
          url='http://127.0.0.1/api/produtos?page=0&size=1'

          # Apenas um deploy por vez pode trocar o container desta EC2.
          exec 9>/run/loja-api-deploy.lock
          flock -n 9 || { echo "Outro deploy esta em andamento."; exit 1; }

          # Confere os dados e baixa a imagem enquanto a API atual atende.
          test -s "$dados/loja.mv.db"
          if docker container inspect loja-api-anterior >/dev/null 2>&1; then
            echo "Existe um container loja-api-anterior. Confira o deploy anterior."
            exit 1
          fi
          docker container inspect loja-api >/dev/null
          aws ecr get-login-password --region us-east-1 |
            docker login --username AWS --password-stdin "$registro"
          docker pull "$imagem"

          docker stop --time 30 loja-api
          if ! docker rename loja-api loja-api-anterior; then
            docker start loja-api
            exit 1
          fi

          # O container anterior permanece disponivel ate o novo passar no teste.
          if docker run -d --name loja-api \
               --restart unless-stopped \
               --user "$(id -u loja):$(id -g loja)" \
               --mount "type=bind,src=$dados,dst=/var/lib/loja/data" \
               -p 127.0.0.1:8080:8080 \
               -e SERVER_ADDRESS=0.0.0.0 \
               "$imagem" &&
             curl -fsS --retry 30 --retry-connrefused --retry-delay 2 \
               --max-time 5 "$url" >/dev/null; then
            docker rm loja-api-anterior
            echo "Deploy concluido. Commit $SSM_Commit respondeu pelo Nginx."
          else
            echo "Nova versao falhou. Restaurando o container anterior."
            if docker container inspect loja-api >/dev/null 2>&1; then
              docker logs --tail 60 loja-api 2>&1 || true
              docker stop --time 30 loja-api
              docker rm loja-api
            fi
            docker rename loja-api-anterior loja-api
            docker start loja-api
            curl -fsS --retry 30 --retry-connrefused --retry-delay 2 \
              --max-time 5 "$url" >/dev/null
            echo "Versao anterior voltou a responder."
            exit 1
          fi
        SCRIPT
        , "\r\n", "\n")]
      }
    }]
  })
}