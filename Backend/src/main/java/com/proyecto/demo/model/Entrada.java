package com.proyecto.demo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "tmentrada")
public class Entrada {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pkidentrada")
    private Integer id;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;

    @Column(name = "cantidad", nullable = false)
    private Integer cantidad;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fkidproduct", nullable = false)
    private Producto producto;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fkcedusua", nullable = false)
    private Usuario usuario;

    protected Entrada() {
    }

    public Entrada(LocalDateTime fecha, Integer cantidad, Producto producto, Usuario usuario) {
        this.fecha = fecha;
        this.cantidad = cantidad;
        this.producto = producto;
        this.usuario = usuario;
    }

    public Integer getId() { return id; }
    public LocalDateTime getFecha() { return fecha; }
    public Integer getCantidad() { return cantidad; }
    public Producto getProducto() { return producto; }
    public Usuario getUsuario() { return usuario; }
}
