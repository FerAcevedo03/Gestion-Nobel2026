package consumos.demo.controladores;

import consumos.demo.dao.UsuarioDAO;
import consumos.demo.modelo.Usuario;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);
    private static final int MAX_BYTES_BCRYPT = 72;
    private final UsuarioDAO usuarioDAO;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public AuthController(UsuarioDAO usuarioDAO) {
        this.usuarioDAO = usuarioDAO;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credenciales) {
        String correo = credenciales.get("correo");
        String contrasena = credenciales.get("contrasena");

        if (correo == null || contrasena == null) {
            logger.warn("[WARN] Intento de login con campos vacios o nulos");
            return ResponseEntity.status(400).body("Faltan datos");
        }

        Optional<Usuario> usuarioOpt = usuarioDAO.findByCorreo(correo.trim());

        if (usuarioOpt.isPresent() && contrasenaValida(usuarioOpt.get(), contrasena)) {
            Usuario u = usuarioOpt.get();

            String rolSeguro = "ROLE_" + (u.getRol() != null ? u.getRol().toUpperCase() : "VENDEDOR");
            UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                    u.getCorreo(), null, Collections.singletonList(new SimpleGrantedAuthority(rolSeguro)));
            SecurityContextHolder.getContext().setAuthentication(authToken);

            logger.info("[INFO] Inicio de sesion exitoso -> Usuario: {} | Rol: {}", u.getCorreo(), u.getRol());
            return ResponseEntity.ok(Map.of(
                    "id", u.getId(),
                    "nombre", u.getNombre(),
                    "correo", u.getCorreo(),
                    "rol", u.getRol()));
        }

        logger.error("[ERROR] Credenciales invalidas para el correo: {}", correo.trim());
        return ResponseEntity.status(401).body("Credenciales no validas");
    }

    private boolean contrasenaValida(Usuario usuario, String ingresada) {
        String guardada = usuario.getContrasena();
        if (guardada == null)
            return false;
        if (ingresada.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES_BCRYPT)
            return false;

        if (guardada.startsWith("$2")) {
            return encoder.matches(ingresada, guardada);
        }

        boolean coincide = MessageDigest.isEqual(
                guardada.getBytes(StandardCharsets.UTF_8),
                ingresada.getBytes(StandardCharsets.UTF_8));
        if (coincide) {
            usuario.setContrasena(encoder.encode(ingresada));
            usuarioDAO.save(usuario);
            logger.info("[INFO] Contrasena migrada a hash BCrypt para el usuario: {}", usuario.getCorreo());
        }
        return coincide;
    }
}