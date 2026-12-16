package com.proyecto.demo.dto;

import java.time.LocalDateTime;

// Movimiento ya registrado. No incluye la cédula: para el historial basta el nombre.
public record MovimientoHistorial(
        Integer id,
        LocalDateTime fecha,
        Integer productoId,
        String producto,
        String codigo,
        String categoria,
        Integer cantidad,
        String tipo,
        String responsable) {
}
