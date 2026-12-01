package consumos.demo.modelo;

import consumos.demo.controladores.ProductoController;
import consumos.demo.dao.ProductoDAO;
import consumos.demo.modelo.Producto;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductoControllerTest {

    @Mock
    private ProductoDAO productoDAO;

    @InjectMocks
    private ProductoController productoController;

    private Producto producto(String nombre, String precio, String categoria) {
        Producto p = new Producto();
        p.setNombre(nombre);
        p.setPrecio(new BigDecimal(precio));
        p.setCategoria(categoria);
        return p;
    }

    @Test
    @DisplayName("Listar todos los productos devuelve la lista del DAO")
    void listarTodos() {
        when(productoDAO.findAll()).thenReturn(List.of(producto("Pan", "2.00", "panaderia")));

        List<Producto> resultado = productoController.listarTodos();

        assertEquals(1, resultado.size());
        assertEquals("Pan", resultado.get(0).getNombre());
    }

    @Test
    @DisplayName("Guardar producto delega correctamente en el DAO")
    void guardar() {
        when(productoDAO.save(any(Producto.class))).thenAnswer(inv -> inv.getArgument(0));

        Producto resultado = productoController.guardar(producto("Gaseosa", "3.50", "bebida"));

        assertEquals("Gaseosa", resultado.getNombre());
        verify(productoDAO).save(any(Producto.class));
    }

    @Test
    @DisplayName("Actualizar cambia nombre, precio y categoría del producto existente")
    void actualizar() {
        Producto existente = producto("Pan", "2.00", "panaderia");
        when(productoDAO.findById(1L)).thenReturn(Optional.of(existente));
        when(productoDAO.save(any(Producto.class))).thenAnswer(inv -> inv.getArgument(0));

        Producto resultado = productoController.actualizar(1L, producto("Pan grande", "2.50", "panaderia"));

        assertEquals("Pan grande", resultado.getNombre());
        assertEquals(0, new BigDecimal("2.50").compareTo(resultado.getPrecio()));
    }

    @Test
    @DisplayName("Actualizar un producto que no existe lanza NoSuchElementException")
    void actualizarInexistente() {
        when(productoDAO.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NoSuchElementException.class,
                () -> productoController.actualizar(99L, producto("X", "1.00", "otros")));
        verify(productoDAO, never()).save(any(Producto.class));
    }

    @Test
    @DisplayName("Eliminar delega en deleteById")
    void eliminar() {
        productoController.eliminar(3L);

        verify(productoDAO).deleteById(3L);
    }
}