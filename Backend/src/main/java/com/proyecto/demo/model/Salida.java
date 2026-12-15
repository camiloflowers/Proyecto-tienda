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
@Table(name = "tmsalida")
public class Salida {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pkidsalida")
    private Integer id;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;

    @Column(name = "cantidad", nullable = false)
    private Integer cantidad;

    @Column(name = "tipos", nullable = false)
    private String tipo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fkidproduct", nullable = false)
    private Producto producto;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fkcedusua", nullable = false)
    private Usuario usuario;

    protected Salida() {
    }

    public Salida(LocalDateTime fecha, Integer cantidad, String tipo, Producto producto, Usuario usuario) {
        this.fecha = fecha;
        this.cantidad = cantidad;
        this.tipo = tipo;
        this.producto = producto;
        this.usuario = usuario;
    }

    public Integer getId() { return id; }
    public LocalDateTime getFecha() { return fecha; }
    public Integer getCantidad() { return cantidad; }
    public String getTipo() { return tipo; }
    public Producto getProducto() { return producto; }
    public Usuario getUsuario() { return usuario; }
}
