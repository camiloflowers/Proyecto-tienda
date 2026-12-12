package com.proyecto.demo.repository;

import com.proyecto.demo.model.Producto;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProductoRepository extends JpaRepository<Producto, Integer> {

    // Spring genera la consulta solo por el nombre del método
    List<Producto> findByNombreContainingIgnoreCase(String nombre);

    List<Producto> findByCategoriaId(Integer idCategoria);

    boolean existsByCodigo(String codigo);

    // Productos por debajo del stock mínimo (alerta de reposición)
    @Query("select p from Producto p where p.stock <= p.stockMin")
    List<Producto> findStockBajo();
}
