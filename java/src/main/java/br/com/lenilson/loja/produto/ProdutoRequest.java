package br.com.lenilson.loja.produto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record ProdutoRequest(
        @NotBlank @Size(max = 120) String nome,
        @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal preco,
        @NotNull @PositiveOrZero Integer quantidadeEmEstoque
) {}