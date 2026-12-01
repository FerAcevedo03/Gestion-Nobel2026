package consumos.demo.modelo;

import consumos.demo.controladores.AuthController;
import consumos.demo.dao.UsuarioDAO;
import consumos.demo.modelo.Usuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** PRUEBAS DE SEGURIDAD sobre el endpoint HTTP /api/auth/login. */
@ExtendWith(MockitoExtension.class)
class AuthSeguridadHttpTest {

    @Mock
    private UsuarioDAO usuarioDAO;

    private MockMvc mockMvc;

    @BeforeEach
    void init() {
        mockMvc = MockMvcBuilders.standaloneSetup(new AuthController(usuarioDAO)).build();
    }

    @Test
    @DisplayName("Login OK: la respuesta HTTP no expone contraseña ni hash")
    void loginNoExponeContrasena() throws Exception {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setNombre("Admin");
        u.setCorreo("admin@nobel.edu.pe");
        u.setRol("ADMIN");
        u.setContrasena(new BCryptPasswordEncoder().encode("clave123"));
        when(usuarioDAO.findByCorreo("admin@nobel.edu.pe")).thenReturn(Optional.of(u));

        String respuesta = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"admin@nobel.edu.pe\",\"contrasena\":\"clave123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("ADMIN"))
                .andExpect(jsonPath("$.contrasena").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn().getResponse().getContentAsString();

        assertFalse(respuesta.contains("$2"), "La respuesta no debe contener el hash");
    }

    @Test
    @DisplayName("Inyección SQL en el login no autentica (401)")
    void inyeccionSqlNoAutentica() throws Exception {
        when(usuarioDAO.findByCorreo(anyString())).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"' OR '1'='1' --\",\"contrasena\":\"' OR '1'='1\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("XSS: un script enviado en el correo no se refleja en la respuesta")
    void xssNoSeRefleja() throws Exception {
        when(usuarioDAO.findByCorreo(anyString())).thenReturn(Optional.empty());

        String respuesta = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"<script>alert(1)</script>\",\"contrasena\":\"x\"}"))
                .andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();

        assertFalse(respuesta.contains("<script>"));
    }

    @Test
    @DisplayName("Cuerpo JSON vacío devuelve 400")
    void cuerpoVacio() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Cuerpo que no es JSON devuelve error 4xx")
    void cuerpoNoJson() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("esto no es json"))
                .andExpect(status().is4xxClientError());
    }

    @Test
    @DisplayName("El login no acepta el método GET (405)")
    void metodoGetNoPermitido() throws Exception {
        mockMvc.perform(get("/api/auth/login"))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    @DisplayName("El login rechaza tipos de contenido no JSON (415)")
    void contentTypeNoSoportado() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.TEXT_PLAIN)
                .content("correo=a&contrasena=b"))
                .andExpect(status().isUnsupportedMediaType());
    }
}