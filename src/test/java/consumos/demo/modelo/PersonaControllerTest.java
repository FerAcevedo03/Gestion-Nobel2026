package consumos.demo.modelo;

import consumos.demo.controladores.PersonaController;
import consumos.demo.dao.PersonaDAO;
import consumos.demo.modelo.Persona;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PersonaControllerTest {

    @Mock
    private PersonaDAO personaDAO;

    @InjectMocks
    private PersonaController personaController;

    private Persona persona(String nombre) {
        Persona p = new Persona();
        p.setNombre(nombre);
        p.setApellido(null);
        p.setTelefono(null);
        return p;
    }

    @Test
    @DisplayName("Listar por tipo devuelve las personas de ese tipo")
    void listarPorTipo() {
        when(personaDAO.findByTipoCliente("alumnos")).thenReturn(List.of(persona("Ana"), persona("Luis")));

        assertEquals(2, personaController.listarPorTipo("alumnos").size());
    }

    @Test
    @DisplayName("Guardar asigna el tipo y reemplaza apellido/teléfono nulos por vacío")
    void guardarAsignaTipoYDefaults() {
        when(personaDAO.save(any(Persona.class))).thenAnswer(inv -> inv.getArgument(0));

        Persona resultado = personaController.guardar("profesores", persona("Rosa"));

        assertEquals("profesores", resultado.getTipoCliente());
        assertEquals("", resultado.getApellido());
        assertEquals("", resultado.getTelefono());
    }

    @Test
    @DisplayName("Actualizar modifica los datos de la persona existente")
    void actualizar() {
        Persona existente = persona("Viejo");
        when(personaDAO.findById(1L)).thenReturn(Optional.of(existente));
        when(personaDAO.save(any(Persona.class))).thenAnswer(inv -> inv.getArgument(0));

        Persona datos = persona("Nuevo");
        datos.setApellido("Perez");
        datos.setTelefono("999");

        Persona resultado = personaController.actualizar("alumnos", 1L, datos);

        assertEquals("Nuevo", resultado.getNombre());
        assertEquals("Perez", resultado.getApellido());
        assertEquals("999", resultado.getTelefono());
        assertEquals("alumnos", resultado.getTipoCliente());
    }

    @Test
    @DisplayName("Actualizar una persona que no existe lanza NoSuchElementException")
    void actualizarInexistente() {
        when(personaDAO.findById(50L)).thenReturn(Optional.empty());

        assertThrows(NoSuchElementException.class,
                () -> personaController.actualizar("alumnos", 50L, persona("X")));
    }

    @Test
    @DisplayName("Eliminar delega en deleteById")
    void eliminar() {
        personaController.eliminar("alumnos", 4L);

        verify(personaDAO).deleteById(4L);
    }
}