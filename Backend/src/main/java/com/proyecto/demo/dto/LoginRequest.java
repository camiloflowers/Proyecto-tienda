package com.proyecto.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Size(max = 30) String usuario,
        @NotBlank @Size(max = 72) String clave) {

    // Evita que la contraseña aparezca en los registros.
    @Override
    public String toString() {
        return "LoginRequest[usuario=" + usuario + "]";
    }
}
