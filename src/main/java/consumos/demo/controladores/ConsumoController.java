package consumos.demo.controladores;

import consumos.demo.modelo.Consumo;
import consumos.demo.dao.ConsumoDAO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.HtmlUtils;
import java.util.List;

@RestController
@RequestMapping("/api/consumos")
public class ConsumoController {

    private static final Logger logger = LoggerFactory.getLogger(ConsumoController.class);
    private final ConsumoDAO consumoDAO;

    public ConsumoController(ConsumoDAO consumoDAO) {
        this.consumoDAO = consumoDAO;
    }

    @GetMapping("/usuario")
    public List<Consumo> obtenerPorUsuario(@RequestParam String nombre) {
        logger.debug("[DEBUG] Consultando consumos del cliente: {}", nombre);
        return consumoDAO.findByNombreUsuario(nombre);
    }

    @GetMapping("/todos")
    public List<Consumo> listarTodos() {
        logger.info("[INFO] Listando todos los registros de consumo");
        return consumoDAO.findAll();
    }

    @PostMapping
    public Consumo guardar(@RequestBody Consumo consumo) {
        if (consumo.getPagado() == null) {
            consumo.setPagado(false);
        }
        if (consumo.getNombreUsuario() != null) {
            consumo.setNombreUsuario(HtmlUtils.htmlEscape(consumo.getNombreUsuario()));
        }
        if (consumo.getProductoNombre() != null) {
            consumo.setProductoNombre(HtmlUtils.htmlEscape(consumo.getProductoNombre()));
        }

        Consumo guardado = consumoDAO.save(consumo);
        logger.info("[INFO] Consumo registrado -> Cliente: {} | Producto: {} | Precio: S/ {}",
                guardado.getNombreUsuario(), guardado.getProductoNombre(), guardado.getPrecio());
        return guardado;
    }

    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        logger.warn("[WARN] Se elimino el registro de consumo con ID: {}", id);
        consumoDAO.deleteById(id);
    }
}