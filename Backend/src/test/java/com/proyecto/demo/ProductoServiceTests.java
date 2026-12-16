package com.proyecto.demo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.proyecto.demo.dto.EntradaRequest;
import com.proyecto.demo.dto.ProductoRequest;
import com.proyecto.demo.model.Categoria;
import com.proyecto.demo.model.Producto;
import com.proyecto.demo.model.Status;
import com.proyecto.demo.repository.CategoriaRepository;
import com.proyecto.demo.repository.ProductoRepository;
import com.proyecto.demo.repository.StatusRepository;
import com.proyecto.demo.service.MovimientoService;
import com.proyecto.demo.service.ProductoService;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class ProductoServiceTests {

    private final ProductoRepository productos = mock(ProductoRepository.class);
    private final CategoriaRepository categorias = mock(CategoriaRepository.class);
    private final StatusRepository estados = mock(StatusRepository.class);
    private final MovimientoService movimientos = mock(MovimientoService.class);
    private final ProductoService service = new ProductoService(
            productos, categorias, estados, movimientos, mock(EntityManager.class));
    private final Producto existente = new Producto();
    private final Status inactivo = mock(Status.class);

    @BeforeEach
    void preparar() {
        existente.setId(1);
        existente.setNombre("Arroz");
        existente.setCodigo("GRA001");
        existente.setStock(10);
        when(inactivo.getDescripcion()).thenReturn("INACTIVO");
        when(estados.findByDescripcion("INACTIVO")).thenReturn(Optional.of(inactivo));
        when(categorias.findById(1)).thenReturn(Optional.of(new Categoria()));
        when(productos.findById(1)).thenReturn(Optional.of(existente));
        when(productos.findFirstByCodigoIgnoreCase("GRA001")).thenReturn(Optional.of(existente));
        when(productos.saveAndFlush(any(Producto.class))).thenAnswer(i -> {
            Producto producto = i.getArgument(0);
            if (producto.getId() == null) {
                producto.setId(2);
                when(productos.findById(2)).thenReturn(Optional.of(producto));
            }
            return producto;
        });
    }

    private ProductoRequest datos(String codigo, Integer stock, LocalDate vencimiento) {
        return new ProductoRequest(" Lentejas ", codigo, new BigDecimal("3500"), stock, 5, vencimiento, 1);
    }

    private void assertRechazo(HttpStatus esperado, Runnable accion) {
        var error = assertThrows(ResponseStatusException.class, accion::run);
        assertEquals(esperado, error.getStatusCode());
        verify(productos, never()).saveAndFlush(any());
    }

    @Test
    void elStockInicialQuedaRegistradoComoEntrada() {
        Producto nuevo = service.crear(datos(" gra009 ", 8, null), "ana");

        assertEquals("Lentejas", nuevo.getNombre());
        assertEquals("GRA009", nuevo.getCodigo());
        assertEquals(0, nuevo.getStock());
        verify(movimientos).registrarEntrada(new EntradaRequest(2, 8), "ana");
    }

    @Test
    void sinStockInicialNoHayEntrada() {
        service.crear(datos("GRA009", 0, null), "ana");

        verify(movimientos, never()).registrarEntrada(any(), any());
    }

    @Test
    void noSeRepiteElCodigoNiSeAceptaUnaFechaPasada() {
        assertRechazo(HttpStatus.CONFLICT, () -> service.crear(datos("gra001", 0, null), "ana"));
        assertRechazo(HttpStatus.BAD_REQUEST,
                () -> service.crear(datos("GRA009", 0, LocalDate.now().minusDays(1)), "ana"));
    }

    @Test
    void editarConservaElStockYPermiteMantenerUnaFechaVencida() {
        LocalDate vencida = LocalDate.now().minusDays(3);
        existente.setFechaVencimiento(vencida);

        Producto editado = service.actualizar(1, datos("GRA001", 500, vencida));

        assertEquals("Lentejas", editado.getNombre());
        assertEquals(10, editado.getStock());
    }

    @Test
    void eliminarSoloDesactivaYUnEliminadoNoSeEdita() {
        service.eliminar(1);

        assertTrue(existente.estaInactivo());
        verify(productos, never()).deleteById(any());
        assertThrows(ResponseStatusException.class, () -> service.actualizar(1, datos("GRA001", 0, null)));
    }
}
