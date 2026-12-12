package com.proyecto.demo.service;

import com.proyecto.demo.model.Categoria;
import com.proyecto.demo.model.Producto;
import com.proyecto.demo.model.Status;
import com.proyecto.demo.repository.CategoriaRepository;
import com.proyecto.demo.repository.ProductoRepository;
import com.proyecto.demo.repository.StatusRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;

@Service
public class ProductoService {

    private final ProductoRepository repository;
    private final CategoriaRepository categoriaRepository;
    private final StatusRepository statusRepository;

    // Spring entrega los tres repository solo (inyección de dependencias)
    public ProductoService(ProductoRepository repository,
                           CategoriaRepository categoriaRepository,
                           StatusRepository statusRepository) {
        this.repository = repository;
        this.categoriaRepository = categoriaRepository;
        this.statusRepository = statusRepository;
    }

    public List<Producto> listar() {
        return repository.findAll();
    }

    public Optional<Producto> buscarPorId(Integer id) {
        return repository.findById(id);
    }

    public List<Producto> buscarPorNombre(String texto) {
        return repository.findByNombreContainingIgnoreCase(texto);
    }

    public List<Producto> listarPorCategoria(Integer idCategoria) {
        return repository.findByCategoriaId(idCategoria);
    }

    public List<Producto> stockBajo() {
        return repository.findStockBajo();
    }

    public Producto crear(Producto producto) {
        producto.setId(null); // así siempre se crea uno nuevo

        if (repository.existsByCodigo(producto.getCodigo())) {
            throw new IllegalArgumentException("Ya existe un producto con ese código");
        }
        producto.setCategoria(buscarCategoria(producto));

        // El estado lo decide el trigger de la base según el stock
        producto.setStatus(null);

        Producto guardado = repository.save(producto);
        // Se vuelve a leer para devolver el estado que dejó el trigger
        return repository.findById(guardado.getId()).orElse(guardado);
    }

    public Optional<Producto> actualizar(Integer id, Producto datos) {
        return repository.findById(id).map(existente -> {
            if (!existente.getCodigo().equals(datos.getCodigo())
                    && repository.existsByCodigo(datos.getCodigo())) {
                throw new IllegalArgumentException("Ya existe un producto con ese código");
            }
            existente.setNombre(datos.getNombre());
            existente.setCodigo(datos.getCodigo());
            existente.setPrecio(datos.getPrecio());
            existente.setStockMin(datos.getStockMin());
            existente.setFechaVencimiento(datos.getFechaVencimiento());
            existente.setCategoria(buscarCategoria(datos));
            // El stock NO se copia: solo cambia con entradas y salidas
            return repository.save(existente);
        });
    }

    // "Eliminar" = borrado lógico: el producto pasa a INACTIVO
    public Optional<Producto> desactivar(Integer id) {
        return cambiarEstado(id, "INACTIVO");
    }

    // Reactivar: el trigger lo deja DISPONIBLE o AGOTADO según su stock
    public Optional<Producto> activar(Integer id) {
        return cambiarEstado(id, "DISPONIBLE")
                .flatMap(p -> repository.findById(p.getId()));
    }

    private Optional<Producto> cambiarEstado(Integer id, String nombreEstado) {
        Status estado = statusRepository.findByDescripcion(nombreEstado)
                .orElseThrow(() -> new IllegalStateException("No existe el estado " + nombreEstado));
        return repository.findById(id).map(p -> {
            p.setStatus(estado);
            return repository.save(p);
        });
    }

    private Categoria buscarCategoria(Producto p) {
        if (p.getCategoria() == null || p.getCategoria().getId() == null) {
            throw new IllegalArgumentException("La categoría es obligatoria");
        }
        return categoriaRepository.findById(p.getCategoria().getId())
                .orElseThrow(() -> new IllegalArgumentException("La categoría indicada no existe"));
    }
}
