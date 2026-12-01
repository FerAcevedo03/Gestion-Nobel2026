package consumos.demo.modelo;

import consumos.demo.controladores.ConsumoController;
import consumos.demo.dao.ConsumoDAO;
import consumos.demo.modelo.Consumo;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ConsumoControllerTest {

    @Mock
    private ConsumoDAO consumoDAO;

    @InjectMocks
    private ConsumoController consumoController;

    private Consumo nuevoConsumo(Boolean pagado) {
        Consumo c = new Consumo();
        c.setNombreUsuario("Franc");
        c.setProductoNombre("Gaseosa");
        c.setPrecio(3.5);
        c.setPagado(pagado);
        return c;
    }

    @Test
    @DisplayName("Un consumo nuevo sin estado se guarda como NO pagado")
    void guardarAsignaPagadoFalse() {
        when(consumoDAO.save(any(Consumo.class))).thenAnswer(inv -> inv.getArgument(0));

        Consumo resultado = consumoController.guardar(nuevoConsumo(null));

        assertEquals(Boolean.FALSE, resultado.getPagado());
        verify(consumoDAO).save(any(Consumo.class));
    }

    @Test
    @DisplayName("Si el consumo ya viene pagado, se respeta el valor")
    void guardarRespetaPagadoTrue() {
        when(consumoDAO.save(any(Consumo.class))).thenAnswer(inv -> inv.getArgument(0));

        Consumo resultado = consumoController.guardar(nuevoConsumo(true));

        assertTrue(resultado.getPagado());
    }

    @Test
    @DisplayName("Obtener consumos por usuario devuelve la lista del DAO")
    void obtenerPorUsuario() {
        when(consumoDAO.findByNombreUsuario("Franc"))
                .thenReturn(List.of(nuevoConsumo(false), nuevoConsumo(true)));

        List<Consumo> lista = consumoController.obtenerPorUsuario("Franc");

        assertEquals(2, lista.size());
    }

    @Test
    @DisplayName("Listar todos devuelve lista vacía si no hay datos")
    void listarTodosVacio() {
        when(consumoDAO.findAll()).thenReturn(List.of());

        assertTrue(consumoController.listarTodos().isEmpty());
    }

    @Test
    @DisplayName("Eliminar delega en deleteById")
    void eliminar() {
        consumoController.eliminar(5L);

        verify(consumoDAO).deleteById(5L);
    }
}