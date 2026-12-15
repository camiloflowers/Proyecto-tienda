package com.proyecto.demo.service;

import com.proyecto.demo.dto.EntradaRequest;
import com.proyecto.demo.dto.MovimientoResponse;
import com.proyecto.demo.dto.SalidaRequest;
import com.proyecto.demo.model.Entrada;
import com.proyecto.demo.model.Producto;
import com.proyecto.demo.model.Salida;
import com.proyecto.demo.model.Usuario;
import com.proyecto.demo.repository.EntradaRepository;
import com.proyecto.demo.repository.ProductoRepository;
import com.proyecto.demo.repository.SalidaRepository;
import com.proyecto.demo.repository.UsuarioRepository;
import java.time.LocalDateTime;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MovimientoService {

    private final ProductoRepository productoRepository;
    private final UsuarioRepository usuarioRepository;
    private final EntradaRepository entradaRepository;
    private final SalidaRepository salidaRepository;

    public MovimientoService(ProductoRepository productoRepository,
                             UsuarioRepository usuarioRepository,
                             EntradaRepository entradaRepository,
                             SalidaRepository salidaRepository) {
        this.productoRepository = productoRepository;
        this.usuarioRepository = usuarioRepository;
        this.entradaRepository = entradaRepository;
        this.salidaRepository = salidaRepository;
    }

    @Transactional
    public MovimientoResponse registrarEntrada(EntradaRequest request) {
        validarUsuario(request.usuarioId());

        int filasActualizadas = productoRepository.incrementarStock(
                request.productoId(), request.cantidad());
        if (filasActualizadas == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el producto indicado.");
        }

        Producto producto = obtenerProducto(request.productoId());
        Usuario usuario = obtenerUsuario(request.usuarioId());
        LocalDateTime fecha = LocalDateTime.now();
        Entrada entrada = entradaRepository.save(
                new Entrada(fecha, request.cantidad(), producto, usuario));

        return new MovimientoResponse(
                entrada.getId(), fecha, producto.getId(), producto.getNombre(),
                request.cantidad(), "ENTRADA", usuario.getCedula(), usuario.getNombre(), producto.getStock());
    }

    @Transactional
    public MovimientoResponse registrarSalida(SalidaRequest request) {
        validarUsuario(request.usuarioId());

        int filasActualizadas = productoRepository.descontarStockSiDisponible(
                request.productoId(), request.cantidad());
        if (filasActualizadas == 0) {
            Producto producto = productoRepository.findById(request.productoId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "No existe el producto indicado."));
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Stock insuficiente. Stock disponible: " + producto.getStock() + ".");
        }

        Producto producto = obtenerProducto(request.productoId());
        Usuario usuario = obtenerUsuario(request.usuarioId());
        String tipo = request.tipo().toUpperCase(Locale.ROOT);
        LocalDateTime fecha = LocalDateTime.now();
        Salida salida = salidaRepository.save(
                new Salida(fecha, request.cantidad(), tipo, producto, usuario));

        return new MovimientoResponse(
                salida.getId(), fecha, producto.getId(), producto.getNombre(),
                request.cantidad(), tipo, usuario.getCedula(), usuario.getNombre(), producto.getStock());
    }

    private void validarUsuario(String usuarioId) {
        if (!usuarioRepository.existsById(usuarioId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "No existe el usuario responsable indicado.");
        }
    }

    private Producto obtenerProducto(Integer productoId) {
        return productoRepository.findById(productoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No existe el producto indicado."));
    }

    private Usuario obtenerUsuario(String usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No existe el usuario responsable indicado."));
    }
}
