package consumos.demo.dao;

import consumos.demo.modelo.Consumo;
import consumos.demo.modelo.PagoRegistro;
import consumos.demo.modelo.Persona;
import consumos.demo.modelo.Producto;
import consumos.demo.modelo.Usuario;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

/** Pruebas de integración de la capa DAO contra H2 en memoria (no usa MySQL). */
@SpringBootTest
@Transactional
class PersistenciaH2Test {

    @Autowired
    private ConsumoDAO consumoDAO;
    @Autowired
    private PagoRegistroDAO pagoDAO;
    @Autowired
    private PersonaDAO personaDAO;
    @Autowired
    private ProductoDAO productoDAO;
    @Autowired
    private UsuarioDAO usuarioDAO;

    private Usuario usuario(String correo) {
        Usuario u = new Usuario();
        u.setNombre("Admin");
        u.setCorreo(correo);
        u.setContrasena("hash");
        u.setRol("ADMIN");
        return u;
    }

    @Test
    @DisplayName("ConsumoDAO guarda y filtra por nombre de usuario")
    void consumoPorUsuario() {
        Consumo a = new Consumo();
        a.setNombreUsuario("Franc");
        a.setProductoNombre("Pan");
        a.setPrecio(2.0);
        a.setPagado(false);
        Consumo b = new Consumo();
        b.setNombreUsuario("Percy");
        b.setProductoNombre("Pan");
        b.setPrecio(2.0);
        b.setPagado(true);
        consumoDAO.save(a);
        consumoDAO.save(b);

        assertEquals(1, consumoDAO.findByNombreUsuario("Franc").size());
        assertEquals("Pan", consumoDAO.findByNombreUsuario("Franc").get(0).getProductoNombre());
    }

    @Test
    @DisplayName("PagoRegistroDAO guarda y filtra por nombre de usuario")
    void pagoPorUsuario() {
        PagoRegistro p = new PagoRegistro();
        p.setNombreUsuario("Franc");
        p.setMonto(15.0);
        p.setFecha("2026-11-04");
        p.setMetodo("Efectivo");
        pagoDAO.save(p);

        assertEquals(1, pagoDAO.findByNombreUsuario("Franc").size());
        assertTrue(pagoDAO.findByNombreUsuario("Nadie").isEmpty());
    }

    @Test
    @DisplayName("PersonaDAO filtra por tipo de cliente")
    void personaPorTipo() {
        Persona a = new Persona();
        a.setNombre("Ana");
        a.setTipoCliente("alumnos");
        Persona b = new Persona();
        b.setNombre("Rosa");
        b.setTipoCliente("profesores");
        personaDAO.save(a);
        personaDAO.save(b);

        assertEquals(1, personaDAO.findByTipoCliente("alumnos").size());
        assertEquals("Rosa", personaDAO.findByTipoCliente("profesores").get(0).getNombre());
    }

    @Test
    @DisplayName("ProductoDAO conserva el precio decimal exacto")
    void productoPrecio() {
        Producto p = new Producto();
        p.setNombre("Combinado");
        p.setPrecio(new BigDecimal("7.50"));
        p.setCategoria("comida");
        Producto guardado = productoDAO.saveAndFlush(p);

        Producto leido = productoDAO.findById(guardado.getId()).orElseThrow();
        assertEquals(0, new BigDecimal("7.50").compareTo(leido.getPrecio()));
        assertEquals("comida", leido.getCategoria());
    }

    @Test
    @DisplayName("UsuarioDAO busca por correo")
    void usuarioPorCorreo() {
        usuarioDAO.save(usuario("admin@nobel.edu.pe"));

        assertTrue(usuarioDAO.findByCorreo("admin@nobel.edu.pe").isPresent());
        assertTrue(usuarioDAO.findByCorreo("otro@nobel.edu.pe").isEmpty());
    }

    @Test
    @DisplayName("SEGURIDAD/INTEGRIDAD: no se permiten dos usuarios con el mismo correo")
    void correoUnico() {
        usuarioDAO.saveAndFlush(usuario("dup@nobel.edu.pe"));

        assertThrows(DataAccessException.class,
                () -> usuarioDAO.saveAndFlush(usuario("dup@nobel.edu.pe")));
    }

    @Test
    @DisplayName("INTEGRIDAD: un producto sin nombre ni precio es rechazado")
    void productoInvalidoRechazado() {
        assertThrows(DataAccessException.class,
                () -> productoDAO.saveAndFlush(new Producto()));
    }
}