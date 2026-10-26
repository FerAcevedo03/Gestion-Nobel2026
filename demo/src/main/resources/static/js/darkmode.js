(function () {
    // Iniciar en modo claro 
    let temaActual = localStorage.getItem("tema_nobel") || "light";
    document.documentElement.setAttribute("data-bs-theme", temaActual);
})();

document.addEventListener("DOMContentLoaded", () => {
    let temaActual = localStorage.getItem("tema_nobel") || "light";

    function aplicarTema(tema) {
        // Sincronizar atributo de Bootstrap 5.3
        document.documentElement.setAttribute("data-bs-theme", tema);
        document.body.setAttribute("data-bs-theme", tema);

        // Sincroniza clases personalizadas 
        if (tema === "dark") {
            document.body.classList.add("dark-mode", "bg-dark", "text-light");
            document.body.classList.remove("bg-body-tertiary");
            document.body.style.backgroundColor = "#12151a";
        } else {
            document.body.classList.remove("dark-mode", "bg-dark", "text-light");
            document.body.classList.add("bg-body-tertiary");
            document.body.style.backgroundColor = "#f4f7f6";
        }

        // Actualiza todos los íconos de luna/sol en la barra
        const iconos = document.querySelectorAll(
            "#iconTheme, #iconoTema, .bi-moon-fill, .bi-moon, .bi-moon-stars-fill, .bi-sun-fill, .bi-sun"
        );
        iconos.forEach(icono => {
            if (tema === "dark") {
                icono.className = "bi bi-sun-fill text-warning";
            } else {
                icono.className = "bi bi-moon-fill text-secondary";
            }
        });

        localStorage.setItem("tema_nobel", tema);
    }

    // Función global para alternar el tema
    window.cambiarTema = () => {
        temaActual = temaActual === "light" ? "dark" : "light";
        aplicarTema(temaActual);
    };
    window.toggleDarkMode = window.cambiarTema;

    // Aplicar estado inicial al cargar la página
    aplicarTema(temaActual);

    // Detecta automáticamente el botón del tema en la barra superior
    const iconoLunaSol = document.querySelector(".bi-moon-fill, .bi-moon, .bi-moon-stars-fill, .bi-sun-fill, .bi-sun");
    const btnTema =
        document.getElementById("btnThemeToggle") ||
        document.getElementById("btnDarkMode") ||
        document.getElementById("btnTema") ||
        document.getElementById("btnModoOscuro") ||
        (iconoLunaSol ? iconoLunaSol.closest("button, a, span, div") : null);

    if (btnTema && !btnTema.hasAttribute("onclick")) {
        btnTema.style.cursor = "pointer";
        btnTema.addEventListener("click", (e) => {
            e.preventDefault();
            window.cambiarTema();
        });
    }
});