package com.proyecto.demo.dto;

import java.time.LocalDateTime;

public record MovimientoResponse(
        Integer id,
        LocalDateTime fecha,
        Integer productoId,
        String producto,
        Integer cantidad,
        String tipo,
        String usuarioId,
        String usuario,
        Integer stockActual) {
}
