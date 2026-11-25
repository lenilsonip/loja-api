import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { BehaviorSubject, catchError, map, of, switchMap } from 'rxjs';
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

interface Produto {
  id: number;
  nome: string;
  preco: number;
  quantidadeEmEstoque: number;
}

interface PaginaProdutos {
  content: Produto[];
  page: {
    number: number;
    size: number;
    totalElements: number;
    totalPages: number;
  };
}

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, CurrencyPipe, MatTableModule, MatPaginatorModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly http = inject(HttpClient);
  private readonly consulta = new BehaviorSubject({ page: 0, size: 10 });

  readonly colunas = ['id', 'nome', 'preco', 'quantidadeEmEstoque', 'acoes'];
  readonly idEmEdicao = signal<number | null>(null);

  readonly salvando = signal(false);
  readonly mensagem = signal('');

  readonly resultado$ = this.consulta.pipe(
    switchMap(params =>
      this.http.get<PaginaProdutos>('/api/produtos', { params }).pipe(
        map(pagina => ({ pagina, erro: '' })),
        catchError(() => of({ pagina: null, erro: 'Falha ao buscar os produtos.' })),
      ),
    ),
  );

  mudarPagina(evento: PageEvent): void {
    this.consulta.next({ page: evento.pageIndex, size: evento.pageSize });
  }

  salvar(form: NgForm): void {
    if (form.invalid || this.salvando()) return;

    const { nome, preco, quantidadeEmEstoque } = form.value;
    const produto = { nome: nome.trim(), preco, quantidadeEmEstoque };

    if (!produto.nome) {
      this.mensagem.set('Informe o nome do produto.');
      return;
    }

    this.salvando.set(true);
    this.mensagem.set('');

const id = this.idEmEdicao();
const requisicao$ = id === null
  ? this.http.post<Produto>('/api/produtos', produto)
  : this.http.put<Produto>(`/api/produtos/${id}`, produto);

    requisicao$.subscribe({
      next: salvo => {
        this.idEmEdicao.set(null);
        form.resetForm();
        this.salvando.set(false);

        const acao = id === null ? 'cadastrado' : 'atualizado';
        this.mensagem.set(`${salvo.nome} ${acao} com sucesso.`);
        this.consulta.next(this.consulta.value);
      },
      error: () => {
        this.salvando.set(false);
        this.mensagem.set('Falha ao salvar. Confira os dados e tente novamente.');
      },
    });
  }

  editar(produto: Produto, form: NgForm): void {
    this.idEmEdicao.set(produto.id);
    this.mensagem.set('');
    form.resetForm({
      nome: produto.nome,
      preco: produto.preco,
      quantidadeEmEstoque: produto.quantidadeEmEstoque,
    });
  }

  cancelarEdicao(form: NgForm): void {
    this.idEmEdicao.set(null);
    this.mensagem.set('');
    form.resetForm();
  }

  excluir(produto: Produto, form: NgForm): void {
    if (this.salvando()) return;
    if (!window.confirm(`Excluir o produto "${produto.nome}"?`)) return;

    this.salvando.set(true);
    this.mensagem.set('');

    this.http.delete<void>(`/api/produtos/${produto.id}`).subscribe({
      next: () => {
        if (this.idEmEdicao() === produto.id) {
          this.cancelarEdicao(form);
        }

        this.salvando.set(false);
        this.mensagem.set(`${produto.nome} excluído com sucesso.`);
        this.consulta.next({ page: 0, size: this.consulta.value.size });
      },
      error: () => {
        this.salvando.set(false);
        this.mensagem.set(`Falha ao excluir ${produto.nome}.`);
      },
    });
  }
}
