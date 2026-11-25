package br.com.lenilson.loja.produto;

import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/produtos")
@RequiredArgsConstructor
public class ProdutoController {

    private final ProdutoRepository repository;

    @GetMapping
    public PagedModel<Produto> listar(
            @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return new PagedModel<>(repository.findAll(pageable));
    }
    
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Produto cadastrar(@Valid @RequestBody ProdutoRequest dados) {
        Produto produto = new Produto();
        produto.setNome(dados.nome().strip());
        produto.setPreco(dados.preco());
        produto.setQuantidadeEmEstoque(dados.quantidadeEmEstoque());
        return repository.save(produto);
    }
    
    @PutMapping("/{id}")
    @Transactional
    public Produto atualizar(@PathVariable("id") Long id,
                             @Valid @RequestBody ProdutoRequest dados) {
        Produto produto = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Produto não encontrado"));

        produto.setNome(dados.nome().strip());
        produto.setPreco(dados.preco());
        produto.setQuantidadeEmEstoque(dados.quantidadeEmEstoque());
        return produto;
    }
    
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void excluir(@PathVariable("id") Long id) {
        Produto produto = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Produto não encontrado"));

        repository.delete(produto);
    }
}