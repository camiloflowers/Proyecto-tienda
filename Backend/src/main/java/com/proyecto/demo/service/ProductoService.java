package com.proyecto.demo.service;

import com.proyecto.demo.dto.EntradaRequest;
import com.proyecto.demo.dto.ProductoRequest;
import com.proyecto.demo.model.Categoria;
import com.proyecto.demo.model.Producto;
import com.proyecto.demo.model.Status;
import com.proyecto.demo.repository.CategoriaRepository;
import com.proyecto.demo.repository.ProductoRepository;
import com.proyecto.demo.repository.StatusRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProductoService {

    private final ProductoRepository repository;
    private final CategoriaRepository categoriaRepository;
    private final StatusRepository statusRepository;
    private final MovimientoService movimientoService;
    private final EntityManager entityManager;

    // Spring entrega las dependencias solo (inyección de dependencias)
    public ProductoService(ProductoRepository repository,
                           CategoriaRepository categoriaRepository,
                           StatusRepository statusRepository,
                           MovimientoService movimientoService,
                           EntityManager entityManager) {
        this.repository = repository;
        this.categoriaRepository = categoriaRepository;
        this.statusRepository = statusRepository;
        this.movimientoService = movimientoService;
        this.entityManager = entityManager;
    }

    // Las listas solo incluyen productos vigentes; los eliminados se piden aparte.
    public List<Producto> listar() {
        return repository.findByStatusDescripcionNotOrderById(Producto.INACTIVO);
    }

    public List<Producto> listarEliminados() {
        return repository.findByStatusDescripcionOrderById(Producto.INACTIVO);
    }

    public Optional<Producto> buscarPorId(Integer id) {
        return repository.findById(id);
    }

    public List<Producto> buscarPorNombre(String texto) {
        return repository.findByNombreContainingIgnoreCaseAndStatusDescripcionNotOrderById(
                texto, Producto.INACTIVO);
    }

    public List<Producto> listarPorCategoria(Integer idCategoria) {
        return repository.findByCategoriaIdAndStatusDescripcionNotOrderById(
                idCategoria, Producto.INACTIVO);
    }

    public List<Producto> stockBajo() {
        return repository.findStockBajo();
    }

    @Transactional
    public Producto crear(ProductoRequest datos, String nombreUsuario) {
        Producto producto = new Producto();
        // Nace sin unidades: las iniciales se suman como una entrada y quedan en el historial.
        producto.setStock(0);
        Producto guardado = guardar(producto, datos);

        if (datos.stock() != null && datos.stock() > 0) {
            movimientoService.registrarEntrada(
                    new EntradaRequest(guardado.getId(), datos.stock()), nombreUsuario);
        }
        return obtener(guardado.getId());
    }

    @Transactional
    public Producto actualizar(Integer id, ProductoRequest datos) {
        Producto producto = obtener(id);
        if (producto.estaInactivo()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "El producto está eliminado. Restáuralo antes de editarlo.");
        }
        return guardar(producto, datos);
    }

    // "Eliminar" = borrado lógico: el producto pasa a INACTIVO y conserva su historial.
    @Transactional
    public void eliminar(Integer id) {
        cambiarEstado(id, Producto.INACTIVO);
    }

    // El trigger lo deja DISPONIBLE o AGOTADO según su stock.
    @Transactional
    public Producto restaurar(Integer id) {
        Producto producto = obtener(id);
        return producto.estaInactivo() ? cambiarEstado(id, "DISPONIBLE") : producto;
    }

    private Producto guardar(Producto producto, ProductoRequest datos) {
        String codigo = datos.codigo().trim().toUpperCase(Locale.ROOT);
        rechazarCodigoRepetido(codigo, producto.getId());

        Categoria categoria = categoriaRepository.findById(datos.categoriaId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "La categoría indicada no existe."));

        // Un producto ya vencido se puede editar mientras no se le ponga otra fecha pasada.
        LocalDate vencimiento = datos.fechaVencimiento();
        if (vencimiento != null && vencimiento.isBefore(LocalDate.now())
                && !Objects.equals(vencimiento, producto.getFechaVencimiento())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La fecha de vencimiento no puede ser anterior a hoy.");
        }

        producto.setNombre(datos.nombre().trim());
        producto.setCodigo(codigo);
        producto.setPrecio(datos.precio());
        producto.setStockMin(datos.stockMin());
        producto.setFechaVencimiento(vencimiento);
        producto.setCategoria(categoria);

        try {
            return guardarYReleer(producto);
        } catch (DataIntegrityViolationException e) {
            // Otra persona registró el mismo código al mismo tiempo.
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Ya existe un producto con el código " + codigo + ".", e);
        }
    }

    private void rechazarCodigoRepetido(String codigo, Integer idPropio) {
        repository.findFirstByCodigoIgnoreCase(codigo)
                .filter(otro -> !otro.getId().equals(idPropio))
                .ifPresent(otro -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "El código " + codigo + " ya lo usa " + otro.getNombre()
                            + (otro.estaInactivo() ? ", que está eliminado. Puedes restaurarlo." : "."));
                });
    }

    private Producto cambiarEstado(Integer id, String nombreEstado) {
        Status estado = statusRepository.findByDescripcion(nombreEstado)
                .orElseThrow(() -> new IllegalStateException("No existe el estado " + nombreEstado));
        Producto producto = obtener(id);
        producto.setStatus(estado);
        return guardarYReleer(producto);
    }

    // Se vuelve a leer porque el estado definitivo lo decide el trigger de la base.
    private Producto guardarYReleer(Producto producto) {
        Producto guardado = repository.saveAndFlush(producto);
        entityManager.refresh(guardado);
        return guardado;
    }

    private Producto obtener(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No existe el producto indicado."));
    }
}
