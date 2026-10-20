package consumos.demo.controladores;

import consumos.demo.dao.UsuarioDAO;
import consumos.demo.modelo.Usuario;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UsuarioDAO usuarioDAO;

    public AuthController(UsuarioDAO usuarioDAO) {
        this.usuarioDAO = usuarioDAO;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credenciales) {
        String correo = credenciales.get("correo");
        String contrasena = credenciales.get("contrasena");

        if (correo == null || contrasena == null) {
            return ResponseEntity.status(400).body("Faltan datos");
        }

        Optional<Usuario> usuarioOpt = usuarioDAO.findByCorreo(correo.trim());

        if (usuarioOpt.isPresent() && usuarioOpt.get().getContrasena().equals(contrasena)) {
            Usuario u = usuarioOpt.get();
            // No devolvemos la contraseña al navegador
            return ResponseEntity.ok(Map.of(
                    "id", u.getId(),
                    "nombre", u.getNombre(),
                    "correo", u.getCorreo(),
                    "rol", u.getRol()
            ));
        }
        return ResponseEntity.status(401).body("Credenciales no validas");
    }
}