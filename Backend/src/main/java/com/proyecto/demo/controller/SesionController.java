package com.proyecto.demo.controller;

import com.proyecto.demo.dto.LoginRequest;
import com.proyecto.demo.dto.SesionResponse;
import com.proyecto.demo.repository.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/sesion")
public class SesionController {

    private final AuthenticationManager autenticacion;
    private final SecurityContextRepository contextos;
    private final UsuarioRepository usuarios;

    public SesionController(AuthenticationManager autenticacion,
                            SecurityContextRepository contextos,
                            UsuarioRepository usuarios) {
        this.autenticacion = autenticacion;
        this.contextos = contextos;
        this.usuarios = usuarios;
    }

    @PostMapping
    public SesionResponse iniciar(@Valid @RequestBody LoginRequest login,
                                  HttpServletRequest request,
                                  HttpServletResponse response) {
        Authentication autenticado;
        try {
            autenticado = autenticacion.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(login.usuario().trim(), login.clave()));
        } catch (AuthenticationException e) {
            // El mismo mensaje en todos los casos, para no revelar qué usuarios existen.
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos.");
        }

        // Una sesión nueva en cada inicio evita reutilizar un identificador anterior.
        cerrarSesion(request);
        request.getSession(true);

        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(autenticado);
        SecurityContextHolder.setContext(contexto);
        contextos.saveContext(contexto, request, response);

        return datosDe(autenticado);
    }

    @GetMapping
    public SesionResponse actual(Authentication autenticado) {
        return datosDe(autenticado);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cerrar(HttpServletRequest request) {
        cerrarSesion(request);
        SecurityContextHolder.clearContext();
    }

    private void cerrarSesion(HttpServletRequest request) {
        HttpSession sesion = request.getSession(false);
        if (sesion != null) {
            sesion.invalidate();
        }
    }

    private SesionResponse datosDe(Authentication autenticado) {
        return usuarios.findByUsuario(autenticado.getName())
                .map(usuario -> new SesionResponse(usuario.getUsuario(), usuario.getNombre()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}
