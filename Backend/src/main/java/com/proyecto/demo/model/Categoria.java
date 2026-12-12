package com.proyecto.demo.model;

import jakarta.persistence.*;

@Entity
@Table(name = "tdcategoria")
public class Categoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pkidcatego")
    private Integer id;

    @Column(name = "nombre")
    private String nombre;

    @Column(name = "dcategoria")
    private String descripcion;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "fkcods")
    private Status status;

    public Categoria() {
    }

    
public Integer getId() {
    return id;
}

public void setId(Integer id) {
    this.id = id;
}

public String getNombre() {
    return nombre;
}

public void setNombre(String nombre) {
    this.nombre = nombre;
}

public String getDescripcion() {
    return descripcion;
}

public void setDescripcion(String descripcion) {
    this.descripcion = descripcion;
}

public Status getStatus() {
    return status;
}

public void setStatus(Status status) {
    this.status = status;
}

}
