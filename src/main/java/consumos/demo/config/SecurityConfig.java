package consumos.demo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(auth -> auth
                // 1. Permitir todas las vistas HTML, CSS, JS e imágenes
                .requestMatchers(
                    "/", "/*.html", "/css/**", "/js/**", 
                    "/*.png", "/*.jpg", "/*.ico", "/error", "/actuator/**"
                ).permitAll()
                
                // 2. Ruta oficial de Login pública
                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                
                // 3. Permitir consumo desde el frontend (validado con BCrypt y XSS en controladores)
                .requestMatchers("/api/**").permitAll()
                
                .anyRequest().authenticated()
            );

        return http.build();
    }
}