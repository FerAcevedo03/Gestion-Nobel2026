package consumos.demo.controladores;

import consumos.demo.modelo.Producto;
import consumos.demo.dao.ProductoDAO;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.HtmlUtils; // MITIGACIÓN XSS

import java.util.List;

@RestController
@RequestMapping("/api/productos")
public class ProductoController {

    private final ProductoDAO productoDAO;

    public ProductoController(ProductoDAO productoDAO) {
        this.productoDAO = productoDAO;
    }

    @GetMapping
    public List<Producto> listarTodos() {
        return productoDAO.findAll();
    }

    @PostMapping
    public Producto guardar(@RequestBody Producto producto) {
        // XSS Backend
        if (producto.getNombre() != null) producto.setNombre(HtmlUtils.htmlEscape(producto.getNombre()));
        if (producto.getCategoria() != null) producto.setCategoria(HtmlUtils.htmlEscape(producto.getCategoria()));
        
        return productoDAO.save(producto);
    }

    @PutMapping("/{id}")
    public Producto actualizar(@PathVariable Long id, @RequestBody Producto prodActualizado) {
        Producto producto = productoDAO.findById(id).orElseThrow();
        
        // XSS Backend
        if (prodActualizado.getNombre() != null) producto.setNombre(HtmlUtils.htmlEscape(prodActualizado.getNombre()));
        if (prodActualizado.getCategoria() != null) producto.setCategoria(HtmlUtils.htmlEscape(prodActualizado.getCategoria()));
        producto.setPrecio(prodActualizado.getPrecio());
        
        return productoDAO.save(producto);
    }

    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        productoDAO.deleteById(id);
    }
}