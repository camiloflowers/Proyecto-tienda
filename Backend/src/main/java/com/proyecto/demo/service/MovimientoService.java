package com.proyecto.demo.service;

import com.proyecto.demo.dto.EntradaRequest;
import com.proyecto.demo.dto.MovimientoHistorial;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MovimientoService {

    private static final DateTimeFormatter FORMATO_FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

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

    @Transactional(readOnly = true)
    public List<MovimientoHistorial> listarEntradas() {
        return entradaRepository.listarHistorial();
    }

    @Transactional(readOnly = true)
    public List<MovimientoHistorial> listarSalidas() {
        return salidaRepository.listarHistorial();
    }

    @Transactional
    public MovimientoResponse registrarEntrada(EntradaRequest request, String nombreUsuario) {
        // El responsable es siempre quien inició sesión.
        Usuario usuario = obtenerUsuario(nombreUsuario);

        rechazarSiEliminado(request.productoId());
        // La fecha es del producto, no del lote: hay que cambiarla antes de recibir unidades nuevas.
        rechazarSiVencido(request.productoId(),
                "Actualiza la fecha de vencimiento antes de registrar la entrada.");

        int filasActualizadas = productoRepository.incrementarStock(
                request.productoId(), request.cantidad());
        if (filasActualizadas == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el producto indicado.");
        }

        Producto producto = obtenerProducto(request.productoId());
        LocalDateTime fecha = LocalDateTime.now();
        Entrada entrada = entradaRepository.save(
                new Entrada(fecha, request.cantidad(), producto, usuario));

        return new MovimientoResponse(
                entrada.getId(), fecha, producto.getId(), producto.getNombre(),
                request.cantidad(), "ENTRADA", usuario.getNombre(), producto.getStock());
    }

    @Transactional
    public MovimientoResponse registrarSalida(SalidaRequest request, String nombreUsuario) {
        Usuario usuario = obtenerUsuario(nombreUsuario);

        rechazarSiEliminado(request.productoId());
        String tipo = request.tipo().toUpperCase(Locale.ROOT);
        if ("VENTA".equals(tipo)) {
            rechazarSiVencido(request.productoId(), "No se puede vender, solo retirar: elige otro motivo de salida.");
        }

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
        LocalDateTime fecha = LocalDateTime.now();
        Salida salida = salidaRepository.save(
                new Salida(fecha, request.cantidad(), tipo, producto, usuario));

        return new MovimientoResponse(
                salida.getId(), fecha, producto.getId(), producto.getNombre(),
                request.cantidad(), tipo, usuario.getNombre(), producto.getStock());
    }

    private void rechazarSiEliminado(Integer productoId) {
        if (obtenerProducto(productoId).estaInactivo()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "El producto está eliminado. Restáuralo para registrar movimientos.");
        }
    }

    private void rechazarSiVencido(Integer productoId, String indicacion) {
        LocalDate vencimiento = obtenerProducto(productoId).getFechaVencimiento();
        if (vencimiento != null && vencimiento.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El producto venció el " + vencimiento.format(FORMATO_FECHA) + ". " + indicacion);
        }
    }

    private Producto obtenerProducto(Integer productoId) {
        return productoRepository.findById(productoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No existe el producto indicado."));
    }

    private Usuario obtenerUsuario(String nombreUsuario) {
        return usuarioRepository.findByUsuario(nombreUsuario)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Tu usuario ya no existe. Inicia sesión de nuevo."));
    }
}
