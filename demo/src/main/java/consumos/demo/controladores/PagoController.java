package consumos.demo.controladores;

import consumos.demo.modelo.PagoRegistro;
import consumos.demo.dao.PagoRegistroDAO;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/pagos")
public class PagoController {

    private final PagoRegistroDAO pagoDAO;

    public PagoController(PagoRegistroDAO pagoDAO) {
        this.pagoDAO = pagoDAO;
    }

    @GetMapping("/usuario")
    public List<PagoRegistro> obtenerPorUsuario(@RequestParam String nombre) {
        return pagoDAO.findByNombreUsuario(nombre);
    }

    @GetMapping("/todos")
    public List<PagoRegistro> listarTodos() {
        return pagoDAO.findAll();
    }

    @PostMapping
    public PagoRegistro guardar(@RequestBody PagoRegistro pago) {
        return pagoDAO.save(pago);
    }

    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        pagoDAO.deleteById(id);
    }
}