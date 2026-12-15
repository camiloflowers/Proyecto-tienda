package com.proyecto.demo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tmusuarios")
public class Usuario {

    @Id
    @Column(name = "pkcedusua")
    private String cedula;

    @Column(name = "nombre")
    private String nombre;

    @ManyToOne
    @JoinColumn(name = "fkcods")
    private Status status;

    protected Usuario() {
    }

    public String getCedula() {
        return cedula;
    }

    public String getNombre() {
        return nombre;
    }
}
