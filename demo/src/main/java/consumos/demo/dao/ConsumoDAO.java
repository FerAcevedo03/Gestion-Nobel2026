package consumos.demo.dao;
import consumos.demo.modelo.Consumo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ConsumoDAO extends JpaRepository<Consumo, Long> {
    List<Consumo> findByNombreUsuario(String nombreUsuario);
}