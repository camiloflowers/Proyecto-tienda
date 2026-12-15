package com.proyecto.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record EntradaRequest(
        @NotNull @Positive Integer productoId,
        @NotNull @Positive Integer cantidad,
        @NotBlank String usuarioId) {
}
