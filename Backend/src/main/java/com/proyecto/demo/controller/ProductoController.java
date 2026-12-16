package com.proyecto.demo.controller;

import com.proyecto.demo.dto.ProductoRequest;
import com.proyecto.demo.model.Producto;
import com.proyecto.demo.service.ProductoService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/productos")
public class ProductoController {

    private final ProductoService service;

    public ProductoController(ProductoService service) {
        this.service = service;
    }

    @GetMapping
    public List<Producto> listar(
            @RequestParam(required = false) String nombre,
            @RequestParam(required = false) Integer categoriaId,
            @RequestParam(defaultValue = "false") boolean stockBajo,
            @RequestParam(defaultValue = "false") boolean eliminados) {
        if (eliminados) {
            return service.listarEliminados();
        }
        if (stockBajo) {
            return service.stockBajo();
        }
        if (categoriaId != null) {
            return service.listarPorCategoria(categoriaId);
        }
        if (nombre != null && !nombre.isBlank()) {
            return service.buscarPorNombre(nombre.trim());
        }
        return service.listar();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Producto> buscarPorId(@PathVariable Integer id) {
        Optional<Producto> producto = service.buscarPorId(id);
        return producto.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Producto> crear(@Valid @RequestBody ProductoRequest request, Authentication sesion) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.crear(request, sesion.getName()));
    }

    @PutMapping("/{id}")
    public Producto actualizar(@PathVariable Integer id, @Valid @RequestBody ProductoRequest request) {
        return service.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/restaurar")
    public Producto restaurar(@PathVariable Integer id) {
        return service.restaurar(id);
    }
}
