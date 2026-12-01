package consumos.demo.modelo;

import consumos.demo.controladores.AuthController;
import consumos.demo.dao.UsuarioDAO;
import consumos.demo.modelo.Usuario;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Pruebas de software + seguridad del login (BCrypt, migración, entradas
 * inválidas).
 */
@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    private static final String CORREO = "admin@nobel.edu.pe";

    @Mock
    private UsuarioDAO usuarioDAO;

    @InjectMocks
    private AuthController authController;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    private Usuario usuario(String contrasenaGuardada) {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setNombre("Admin");
        u.setCorreo(CORREO);
        u.setContrasena(contrasenaGuardada);
        u.setRol("ADMIN");
        return u;
    }

    private Map<String, String> credenciales(String correo, String contrasena) {
        Map<String, String> m = new HashMap<>();
        m.put("correo", correo);
        m.put("contrasena", contrasena);
        return m;
    }

    @Test
    @DisplayName("Login correcto con contraseña guardada como hash BCrypt")
    void loginConHashBCrypt() {
        when(usuarioDAO.findByCorreo(CORREO))
                .thenReturn(Optional.of(usuario(encoder.encode("clave123"))));

        ResponseEntity<?> resp = authController.login(credenciales(CORREO, "clave123"));

        assertEquals(200, resp.getStatusCode().value());
        @SuppressWarnings("unchecked")
        Map<String, Object> body = (Map<String, Object>) resp.getBody();
        assertNotNull(body);
        assertEquals("ADMIN", body.get("rol"));
        assertFalse(body.containsKey("contrasena"), "No debe devolver la contraseña");
        verify(usuarioDAO, never()).save(any(Usuario.class));
    }

    @Test
    @DisplayName("SEGURIDAD: una contraseña antigua en texto plano se migra a BCrypt tras el login")
    void loginMigraTextoPlanoABCrypt() {
        when(usuarioDAO.findByCorreo(CORREO)).thenReturn(Optional.of(usuario("clave123")));

        ResponseEntity<?> resp = authController.login(credenciales(CORREO, "clave123"));

        assertEquals(200, resp.getStatusCode().value());
        ArgumentCaptor<Usuario> captor = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioDAO).save(captor.capture());
        String guardada = captor.getValue().getContrasena();
        assertTrue(guardada.startsWith("$2"), "Debe guardarse como hash BCrypt");
        assertNotEquals("clave123", guardada);
        assertTrue(encoder.matches("clave123", guardada));
    }

    @Test
    @DisplayName("Contraseña incorrecta con hash BCrypt devuelve 401")
    void loginIncorrectoConHash() {
        when(usuarioDAO.findByCorreo(CORREO))
                .thenReturn(Optional.of(usuario(encoder.encode("clave123"))));

        ResponseEntity<?> resp = authController.login(credenciales(CORREO, "otra"));

        assertEquals(401, resp.getStatusCode().value());
        verify(usuarioDAO, never()).save(any(Usuario.class));
    }

    @Test
    @DisplayName("Contraseña incorrecta con registro antiguo devuelve 401 y no se modifica")
    void loginIncorrectoTextoPlano() {
        when(usuarioDAO.findByCorreo(CORREO)).thenReturn(Optional.of(usuario("clave123")));

        ResponseEntity<?> resp = authController.login(credenciales(CORREO, "otra"));

        assertEquals(401, resp.getStatusCode().value());
        verify(usuarioDAO, never()).save(any(Usuario.class));
    }

    @Test
    @DisplayName("Usuario inexistente devuelve 401")
    void usuarioInexistente() {
        when(usuarioDAO.findByCorreo("nadie@x.com")).thenReturn(Optional.empty());

        ResponseEntity<?> resp = authController.login(credenciales("nadie@x.com", "x"));

        assertEquals(401, resp.getStatusCode().value());
    }

    @Test
    @DisplayName("Sin correo devuelve 400 y no consulta la base de datos")
    void sinCorreo() {
        ResponseEntity<?> resp = authController.login(credenciales(null, "x"));

        assertEquals(400, resp.getStatusCode().value());
        verifyNoInteractions(usuarioDAO);
    }

    @Test
    @DisplayName("Sin contraseña devuelve 400 y no consulta la base de datos")
    void sinContrasena() {
        ResponseEntity<?> resp = authController.login(credenciales(CORREO, null));

        assertEquals(400, resp.getStatusCode().value());
        verifyNoInteractions(usuarioDAO);
    }

    @Test
    @DisplayName("El correo se recorta (trim) antes de buscar")
    void correoSeRecorta() {
        when(usuarioDAO.findByCorreo(CORREO))
                .thenReturn(Optional.of(usuario(encoder.encode("clave123"))));

        ResponseEntity<?> resp = authController.login(credenciales("  " + CORREO + "  ", "clave123"));

        assertEquals(200, resp.getStatusCode().value());
    }

    @Test
    @DisplayName("SEGURIDAD: usuario con contraseña nula en BD no rompe el login (401)")
    void contrasenaNulaEnBD() {
        when(usuarioDAO.findByCorreo(CORREO)).thenReturn(Optional.of(usuario(null)));

        ResponseEntity<?> resp = authController.login(credenciales(CORREO, "clave123"));

        assertEquals(401, resp.getStatusCode().value());
    }

    @Test
    @DisplayName("SEGURIDAD: contraseña de más de 72 bytes se rechaza sin lanzar excepción")
    void contrasenaMuyLarga() {
        when(usuarioDAO.findByCorreo(CORREO))
                .thenReturn(Optional.of(usuario(encoder.encode("clave123"))));

        ResponseEntity<?> resp = authController.login(credenciales(CORREO, "a".repeat(100)));

        assertEquals(401, resp.getStatusCode().value());
    }
}