package consumos.demo.modelo;

import consumos.demo.controladores.PagoController;
import consumos.demo.dao.PagoRegistroDAO;
import consumos.demo.modelo.PagoRegistro;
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
class PagoControllerTest {

    @Mock
    private PagoRegistroDAO pagoDAO;

    @InjectMocks
    private PagoController pagoController;

    private PagoRegistro pago(String usuario, double monto) {
        PagoRegistro p = new PagoRegistro();
        p.setNombreUsuario(usuario);
        p.setMonto(monto);
        p.setFecha("2026-11-04");
        p.setMetodo("Yape");
        return p;
    }

    @Test
    @DisplayName("Obtener pagos por usuario devuelve la lista del DAO")
    void obtenerPorUsuario() {
        when(pagoDAO.findByNombreUsuario("Franc")).thenReturn(List.of(pago("Franc", 10), pago("Franc", 5)));

        assertEquals(2, pagoController.obtenerPorUsuario("Franc").size());
    }

    @Test
    @DisplayName("Listar todos los pagos devuelve lo que entrega el DAO")
    void listarTodos() {
        when(pagoDAO.findAll()).thenReturn(List.of(pago("A", 1)));

        assertEquals(1, pagoController.listarTodos().size());
    }

    @Test
    @DisplayName("Guardar un pago delega en el DAO y conserva el monto")
    void guardar() {
        when(pagoDAO.save(any(PagoRegistro.class))).thenAnswer(inv -> inv.getArgument(0));

        PagoRegistro resultado = pagoController.guardar(pago("Franc", 20.5));

        assertEquals(20.5, resultado.getMonto());
        verify(pagoDAO).save(any(PagoRegistro.class));
    }

    @Test
    @DisplayName("Eliminar un pago delega en deleteById")
    void eliminar() {
        pagoController.eliminar(9L);

        verify(pagoDAO).deleteById(9L);
    }
}