package com.proyecto.demo.repository;

import com.proyecto.demo.model.Producto;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductoRepository extends JpaRepository<Producto, Integer> {

    // Spring genera la consulta solo por el nombre del método
    List<Producto> findByStatusDescripcionNotOrderById(String estado);

    List<Producto> findByStatusDescripcionOrderById(String estado);

    List<Producto> findByNombreContainingIgnoreCaseAndStatusDescripcionNotOrderById(
            String nombre, String estado);

    List<Producto> findByCategoriaIdAndStatusDescripcionNotOrderById(
            Integer idCategoria, String estado);

    Optional<Producto> findFirstByCodigoIgnoreCase(String codigo);

    // Productos por debajo del stock mínimo (alerta de reposición)
    @Query("select p from Producto p where p.stock <= p.stockMin and p.status.descripcion <> 'INACTIVO' order by p.id")
    List<Producto> findStockBajo();

    // Una sola operación SQL modifica el stock y evita sobreventas concurrentes.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "update tmproducto set stock = stock + :cantidad where pkidproduct = :productoId", nativeQuery = true)
    int incrementarStock(@Param("productoId") Integer productoId, @Param("cantidad") Integer cantidad);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "update tmproducto set stock = stock - :cantidad where pkidproduct = :productoId and stock >= :cantidad", nativeQuery = true)
    int descontarStockSiDisponible(@Param("productoId") Integer productoId,
                                  @Param("cantidad") Integer cantidad);
}
