package com.proyecto.demo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.proyecto.demo.dto.EntradaRequest;
import com.proyecto.demo.dto.SalidaRequest;
import com.proyecto.demo.model.Entrada;
import com.proyecto.demo.model.Producto;
import com.proyecto.demo.model.Salida;
import com.proyecto.demo.model.Status;
import com.proyecto.demo.model.Usuario;
import com.proyecto.demo.repository.EntradaRepository;
import com.proyecto.demo.repository.ProductoRepository;
import com.proyecto.demo.repository.SalidaRepository;
import com.proyecto.demo.repository.UsuarioRepository;
import com.proyecto.demo.service.MovimientoService;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class MovimientoServiceTests {

    private final ProductoRepository productos = mock(ProductoRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final EntradaRepository entradas = mock(EntradaRepository.class);
    private final SalidaRepository salidas = mock(SalidaRepository.class);
    private final MovimientoService service =
            new MovimientoService(productos, usuarios, entradas, salidas);
    private final Producto producto = new Producto();

    @BeforeEach
    void preparar() {
        producto.setId(1);
        producto.setStock(10);
        Usuario usuario = mock(Usuario.class);
        when(usuarios.findByUsuario("ana")).thenReturn(Optional.of(usuario));
        when(productos.findById(1)).thenReturn(Optional.of(producto));
        when(productos.incrementarStock(anyInt(), anyInt())).thenReturn(1);
        when(productos.descontarStockSiDisponible(anyInt(), anyInt())).thenReturn(1);
        when(entradas.save(any(Entrada.class))).thenAnswer(i -> i.getArgument(0));
        when(salidas.save(any(Salida.class))).thenAnswer(i -> i.getArgument(0));
    }

    @Test
    void productoVencidoNoAdmiteVentaNiEntrada() {
        producto.setFechaVencimiento(LocalDate.now().minusDays(1));

        var venta = assertThrows(ResponseStatusException.class,
                () -> service.registrarSalida(new SalidaRequest(1, 2, "VENTA"), "ana"));
        var entrada = assertThrows(ResponseStatusException.class,
                () -> service.registrarEntrada(new EntradaRequest(1, 2), "ana"));

        assertEquals(HttpStatus.CONFLICT, venta.getStatusCode());
        assertEquals(HttpStatus.CONFLICT, entrada.getStatusCode());
        verify(productos, never()).descontarStockSiDisponible(anyInt(), anyInt());
        verify(productos, never()).incrementarStock(anyInt(), anyInt());
    }

    @Test
    void productoEliminadoNoAdmiteMovimientos() {
        Status inactivo = mock(Status.class);
        when(inactivo.getDescripcion()).thenReturn("INACTIVO");
        producto.setStatus(inactivo);

        assertThrows(ResponseStatusException.class,
                () -> service.registrarSalida(new SalidaRequest(1, 2, "RETIRO"), "ana"));
        assertThrows(ResponseStatusException.class,
                () -> service.registrarEntrada(new EntradaRequest(1, 2), "ana"));
        verify(salidas, never()).save(any(Salida.class));
        verify(entradas, never()).save(any(Entrada.class));
    }

    @Test
    void productoVencidoSePuedeRetirar() {
        producto.setFechaVencimiento(LocalDate.now().minusDays(1));

        service.registrarSalida(new SalidaRequest(1, 2, "RETIRO"), "ana");

        verify(salidas).save(any(Salida.class));
    }

    @Test
    void productoQueVenceHoyOSinFechaAdmiteVentaYEntrada() {
        for (LocalDate fecha : new LocalDate[] {LocalDate.now(), null}) {
            producto.setFechaVencimiento(fecha);
            service.registrarSalida(new SalidaRequest(1, 2, "VENTA"), "ana");
            service.registrarEntrada(new EntradaRequest(1, 2), "ana");
        }
    }
}
