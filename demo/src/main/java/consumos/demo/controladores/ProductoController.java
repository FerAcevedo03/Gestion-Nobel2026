package consumos.demo.controladores;

import consumos.demo.modelo.Producto;
import consumos.demo.dao.ProductoDAO;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/productos")
public class ProductoController {

    private final ProductoDAO productoDAO;

    public ProductoController(ProductoDAO productoDAO) {
        this.productoDAO = productoDAO;
    }

    // Enviar los productos al frontend
    @GetMapping
    public List<Producto> listarTodos() {
        return productoDAO.findAll();
    }

    // Guardar nuevo producto desde el modal
    @PostMapping
    public Producto guardar(@RequestBody Producto producto) {
        return productoDAO.save(producto);
    }

    // Actualizar nombre, precio o categoría
    @PutMapping("/{id}")
    public Producto actualizar(@PathVariable Long id, @RequestBody Producto prodActualizado) {
        Producto producto = productoDAO.findById(id).orElseThrow();
        producto.setNombre(prodActualizado.getNombre());
        producto.setPrecio(prodActualizado.getPrecio());
        producto.setCategoria(prodActualizado.getCategoria());
        return productoDAO.save(producto);
    }

    // Eliminar producto
    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        productoDAO.deleteById(id);
    }
}