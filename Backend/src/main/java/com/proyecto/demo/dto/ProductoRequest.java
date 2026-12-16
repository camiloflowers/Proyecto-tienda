package com.proyecto.demo.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

// "stock" solo se usa al crear: después cambia únicamente con entradas y salidas.
public record ProductoRequest(
        @NotBlank @Size(max = 50) String nombre,
        @NotBlank @Size(max = 20) String codigo,
        @NotNull @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal precio,
        @PositiveOrZero Integer stock,
        @NotNull @PositiveOrZero Integer stockMin,
        LocalDate fechaVencimiento,
        @NotNull Integer categoriaId) {
}
