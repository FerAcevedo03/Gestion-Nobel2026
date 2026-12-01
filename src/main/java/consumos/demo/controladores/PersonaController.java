package consumos.demo.controladores;

import consumos.demo.modelo.Persona;
import consumos.demo.dao.PersonaDAO;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PersonaController {

    private final PersonaDAO personaDAO;

    public PersonaController(PersonaDAO personaDAO) {
        this.personaDAO = personaDAO;
    }

    @GetMapping("/{tipo:alumnos|profesores|administrativos}")
    public List<Persona> listarPorTipo(@PathVariable String tipo) {
        return personaDAO.findByTipoCliente(tipo);
    }

    @PostMapping("/{tipo:alumnos|profesores|administrativos}")
    public Persona guardar(@PathVariable String tipo, @RequestBody Persona persona) {
        persona.setTipoCliente(tipo);
        if (persona.getApellido() == null)
            persona.setApellido("");
        if (persona.getTelefono() == null)
            persona.setTelefono("");
        return personaDAO.save(persona);
    }

    @PutMapping("/{tipo:alumnos|profesores|administrativos}/{id}")
    public Persona actualizar(@PathVariable String tipo, @PathVariable Long id, @RequestBody Persona datos) {
        Persona p = personaDAO.findById(id).orElseThrow();
        p.setNombre(datos.getNombre());
        p.setApellido(datos.getApellido() != null ? datos.getApellido() : "");
        p.setTelefono(datos.getTelefono() != null ? datos.getTelefono() : "");
        p.setTipoCliente(tipo);
        return personaDAO.save(p);
    }

    @DeleteMapping("/{tipo:alumnos|profesores|administrativos}/{id}")
    public void eliminar(@PathVariable String tipo, @PathVariable Long id) {
        personaDAO.deleteById(id);
    }
}