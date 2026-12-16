package com.proyecto.demo.config;

import com.proyecto.demo.repository.UsuarioRepository;
import jakarta.servlet.DispatcherType;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SeguridadConfig {

    @Bean
    SecurityFilterChain filtros(HttpSecurity http, SecurityContextRepository contextos) throws Exception {
        return http
                .cors(cors -> cors.configurationSource(origenesPermitidos()))
                // Sin token CSRF: la cookie de sesión es SameSite=Lax y la API solo recibe JSON,
                // que desde otro origen exige la autorización de CORS.
                .csrf(AbstractHttpConfigurer::disable)
                .securityContext(contexto -> contexto.securityContextRepository(contextos))
                .authorizeHttpRequests(rutas -> rutas
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/sesion").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(errores -> errores
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                // El inicio y el cierre de sesión están en SesionController.
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .build();
    }

    @Bean
    SecurityContextRepository contextos() {
        return new HttpSessionSecurityContextRepository();
    }

    // Solo entran los usuarios ACTIVOS que tienen contraseña.
    @Bean
    UserDetailsService usuarios(UsuarioRepository repository) {
        return nombreUsuario -> repository.findByUsuario(nombreUsuario)
                .filter(usuario -> usuario.getClave() != null)
                .map(usuario -> User.withUsername(usuario.getUsuario())
                        .password(usuario.getClave())
                        .disabled(!usuario.estaActivo())
                        .authorities(List.of())
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException("No existe el usuario"));
    }

    @Bean
    PasswordEncoder cifrado() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager autenticacion(UserDetailsService usuarios, PasswordEncoder cifrado) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(usuarios);
        provider.setPasswordEncoder(cifrado);
        return new ProviderManager(provider);
    }

    @Bean
    CorsConfigurationSource origenesPermitidos() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(
                "http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:3000"));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        cors.setAllowedHeaders(List.of("Accept", "Content-Type"));
        cors.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource rutas = new UrlBasedCorsConfigurationSource();
        rutas.registerCorsConfiguration("/api/**", cors);
        return rutas;
    }
}
