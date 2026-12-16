package com.proyecto.demo.controller;

import com.proyecto.demo.dto.MovimientoHistorial;
import com.proyecto.demo.dto.MovimientoResponse;
import com.proyecto.demo.dto.SalidaRequest;
import com.proyecto.demo.service.MovimientoService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/salidas")
public class SalidaController {

    private final MovimientoService service;

    public SalidaController(MovimientoService service) {
        this.service = service;
    }

    @GetMapping
    public List<MovimientoHistorial> listar() {
        return service.listarSalidas();
    }

    @PostMapping
    public ResponseEntity<MovimientoResponse> registrar(@Valid @RequestBody SalidaRequest request,
                                                        Authentication sesion) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registrarSalida(request, sesion.getName()));
    }
}
