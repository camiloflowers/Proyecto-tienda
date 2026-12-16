package com.proyecto.demo;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.proyecto.demo.model.Usuario;
import com.proyecto.demo.repository.UsuarioRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
class SesionTests {

    private final String clave = UUID.randomUUID().toString();

    @Autowired
    private MockMvc mvc;
    @Autowired
    private PasswordEncoder cifrado;
    @MockitoBean
    private UsuarioRepository usuarios;

    @BeforeEach
    void preparar() {
        registrar("ana", cifrado.encode(clave), true);
        registrar("inactivo", cifrado.encode(clave), false);
        registrar("sinclave", null, true);
    }

    private void registrar(String nombre, String cifrada, boolean activo) {
        Usuario usuario = mock(Usuario.class);
        when(usuario.getUsuario()).thenReturn(nombre);
        when(usuario.getNombre()).thenReturn("Nombre " + nombre);
        when(usuario.getClave()).thenReturn(cifrada);
        when(usuario.estaActivo()).thenReturn(activo);
        when(usuarios.findByUsuario(nombre)).thenReturn(Optional.of(usuario));
    }

    private ResultActions entrar(String usuario, String contrasena) throws Exception {
        return mvc.perform(post("/api/sesion")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"usuario\":\"" + usuario + "\",\"clave\":\"" + contrasena + "\"}"));
    }

    @Test
    void sinSesionNoSePuedeConsultarNiRegistrar() throws Exception {
        for (String ruta : new String[] {"productos", "categorias", "entradas", "salidas", "sesion"}) {
            mvc.perform(get("/api/" + ruta)).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/entradas").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productoId\":1,\"cantidad\":1}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void credencialesNoValidasDanElMismoMensaje() throws Exception {
        for (String[] intento : new String[][] {
                {"ana", "otra"}, {"nadie", clave}, {"inactivo", clave}, {"sinclave", clave}}) {
            entrar(intento[0], intento[1])
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Usuario o contraseña incorrectos."));
        }
    }

    @Test
    void laSesionDaAccesoHastaQueSeCierra() throws Exception {
        MockHttpSession sesion = (MockHttpSession) entrar("ana", clave)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Nombre ana"))
                .andExpect(jsonPath("$.clave").doesNotExist())
                .andReturn().getRequest().getSession(false);

        mvc.perform(get("/api/sesion").session(sesion)).andExpect(status().isOk());
        mvc.perform(get("/api/categorias").session(sesion)).andExpect(status().isOk());

        mvc.perform(delete("/api/sesion").session(sesion)).andExpect(status().isNoContent());
        assertTrue(sesion.isInvalid());
    }

    @Test
    void soloElFrontendPuedeLlamarDesdeElNavegador() throws Exception {
        mvc.perform(options("/api/entradas")
                        .header("Origin", "http://127.0.0.1:5500")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://127.0.0.1:5500"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mvc.perform(options("/api/entradas")
                        .header("Origin", "http://otro.test")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }
}
