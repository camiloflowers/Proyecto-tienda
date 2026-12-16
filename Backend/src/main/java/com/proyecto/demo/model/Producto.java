package com.proyecto.demo.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.hibernate.annotations.DynamicInsert;

@Entity
@Table(name = "tmproducto")
@DynamicInsert
public class Producto {

    // Estado de los productos eliminados
    public static final String INACTIVO = "INACTIVO";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pkidproduct")
    private Integer id;

    @Column(name = "nombre")
    private String nombre;

    @Column(name = "codigo")
    private String codigo;

    @Column(name = "precio")
    private BigDecimal precio;

    // El stock solo lo actualiza MovimientoService (entradas y salidas)
    @Column(name = "stock", updatable = false)
    private Integer stock;

    @Column(name = "stockmin")
    private Integer stockMin;

    @Column(name = "fecha_vencimiento")
    private LocalDate fechaVencimiento;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "fkidcatego")
    private Categoria categoria;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "fkcods")
    private Status status;

    public Producto() {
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

public String getCodigo() {
    return codigo;
}

public void setCodigo(String codigo) {
    this.codigo = codigo;
}

public BigDecimal getPrecio() {
    return precio;
}

public void setPrecio(BigDecimal precio) {
    this.precio = precio;
}

public Integer getStock() {
    return stock;
}

public void setStock(Integer stock) {
    this.stock = stock;
}

public Integer getStockMin() {
    return stockMin;
}

public void setStockMin(Integer stockMin) {
    this.stockMin = stockMin;
}

public LocalDate getFechaVencimiento() {
    return fechaVencimiento;
}

public void setFechaVencimiento(LocalDate fechaVencimiento) {
    this.fechaVencimiento = fechaVencimiento;
}

public Categoria getCategoria() {
    return categoria;
}

public void setCategoria(Categoria categoria) {
    this.categoria = categoria;
}

public Status getStatus() {
    return status;
}

public void setStatus(Status status) {
    this.status = status;
}

public boolean estaInactivo() {
    return status != null && INACTIVO.equals(status.getDescripcion());
}
}