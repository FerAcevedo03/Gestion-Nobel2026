package consumos.demo.dao;

import consumos.demo.modelo.Persona;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PersonaDAO extends JpaRepository<Persona, Long> {
    List<Persona> findByTipoCliente(String tipoCliente);
}