package consumos.demo.dao;

import consumos.demo.modelo.Producto;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoDAO extends JpaRepository<Producto, Long> {
    
}