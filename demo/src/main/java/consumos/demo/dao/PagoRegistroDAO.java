package consumos.demo.dao;
import consumos.demo.modelo.PagoRegistro;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PagoRegistroDAO extends JpaRepository<PagoRegistro, Long> {
    List<PagoRegistro> findByNombreUsuario(String nombreUsuario);
}