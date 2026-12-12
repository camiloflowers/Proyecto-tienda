package com.proyecto.demo.repository;

import com.proyecto.demo.model.Status;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StatusRepository extends JpaRepository<Status, Integer> {

    Optional<Status> findByDescripcion(String descripcion);
}
