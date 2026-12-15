package com.proyecto.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

public record SalidaRequest(
        @NotNull @Positive Integer productoId,
        @NotNull @Positive Integer cantidad,
        @NotBlank String usuarioId,
        @NotBlank @Pattern(regexp = "VENTA|RETIRO") String tipo) {
}
