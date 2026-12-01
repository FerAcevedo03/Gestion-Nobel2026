package consumos.demo.config;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Comparator;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Component
public class BackupManager {

    private static final Logger logger = LoggerFactory.getLogger(BackupManager.class);
    private final String carpetaBackup = "backups";
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);

    public BackupManager() {
        File dir = new File(carpetaBackup);
        if (!dir.exists()) {
            dir.mkdir();
        }
    }

    @PostConstruct
    public void iniciarCronJobMantenimiento() {
        // Programación automática (simula CRON job igual al Taller S17_s2)
        // Primer backup a los 10 seg de iniciar el servidor, luego cada 2 horas (7200
        // seg)
        scheduler.scheduleAtFixedRate(
                () -> realizarBackup("logs/app.log"),
                10, 7200, TimeUnit.SECONDS);
        logger.info("[Mantenimiento] Cron Job programado con ScheduledExecutorService activo (cada 2 horas).");
    }

    public void realizarBackup(String archivoOrigen) {
        try {
            String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm-ss"));

            // 1. Respaldo automático del archivo de logs (igual a la PPT S17_s2)
            File origen = new File(archivoOrigen);
            if (origen.exists()) {
                String nombreBackupLog = carpetaBackup + "/backup_log_" + timestamp + ".log";
                Files.copy(Paths.get(archivoOrigen), Paths.get(nombreBackupLog), StandardCopyOption.REPLACE_EXISTING);
                logger.info("[Backup] Copia realizada: {}", nombreBackupLog);
            }

            // 2. Ejecución del script de respaldo de Base de Datos MySQL (QuioscoNobel)
            ProcessBuilder pb = new ProcessBuilder("cmd.exe", "/c", "backup_mysql.bat");
            pb.directory(new File(System.getProperty("user.dir")));
            Process proceso = pb.start();
            proceso.waitFor(15, TimeUnit.SECONDS);

            // 3. Limpieza preventiva: mantiene solo los últimos 5 archivos .log y 5 .sql
            limpiarBackupsAntiguos("backup_log_", 5);
            limpiarBackupsAntiguos("backup_QuioscoNobel_", 5);

        } catch (IOException | InterruptedException e) {
            logger.error("[Backup] Error en backup: {}", e.getMessage());
        }
    }

    private void limpiarBackupsAntiguos(String prefijo, int maxArchivos) {
        File dir = new File(carpetaBackup);
        File[] archivos = dir.listFiles((d, name) -> name.startsWith(prefijo));
        if (archivos != null && archivos.length > maxArchivos) {
            Arrays.sort(archivos, Comparator.comparingLong(File::lastModified));
            for (int i = 0; i < archivos.length - maxArchivos; i++) {
                archivos[i].delete();
            }
        }
    }

    @PreDestroy
    public void detenerCronJob() {
        scheduler.shutdown();
    }
}