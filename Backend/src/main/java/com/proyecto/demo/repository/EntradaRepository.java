package com.proyecto.demo.repository;

import com.proyecto.demo.dto.MovimientoHistorial;
import com.proyecto.demo.model.Entrada;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface EntradaRepository extends JpaRepository<Entrada, Integer> {

    @Query("""
            select new com.proyecto.demo.dto.MovimientoHistorial(
                m.id, m.fecha, p.id, p.nombre, p.codigo, c.nombre, m.cantidad, 'ENTRADA', u.nombre)
            from Entrada m join m.producto p join p.categoria c join m.usuario u
            order by m.fecha desc, m.id desc
            """)
    List<MovimientoHistorial> listarHistorial();
}
