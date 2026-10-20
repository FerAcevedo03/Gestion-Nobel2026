package consumos.demo.controladores;

import consumos.demo.modelo.Consumo;
import consumos.demo.dao.ConsumoDAO;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/consumos")
public class ConsumoController {

    private final ConsumoDAO consumoDAO;

    public ConsumoController(ConsumoDAO consumoDAO) {
        this.consumoDAO = consumoDAO;
    }

    @GetMapping("/usuario")
    public List<Consumo> obtenerPorUsuario(@RequestParam String nombre) {
        return consumoDAO.findByNombreUsuario(nombre);
    }

    @GetMapping("/todos")
    public List<Consumo> listarTodos() {
        return consumoDAO.findAll();
    }

    @PostMapping
    public Consumo guardar(@RequestBody Consumo consumo) {
        if (consumo.getPagado() == null)
            consumo.setPagado(false);
        return consumoDAO.save(consumo);
    }

    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        consumoDAO.deleteById(id);
    }
}