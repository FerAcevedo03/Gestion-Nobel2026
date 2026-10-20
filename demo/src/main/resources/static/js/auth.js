document.addEventListener("DOMContentLoaded", () => {
    const esPaginaLogin = window.location.pathname.includes("login.html");
    const usuarioLogueado = sessionStorage.getItem("usuario_nobel");

    if (usuarioLogueado) {
        if (esPaginaLogin) {
            window.location.replace("index.html");
        }
    } else {
        if (!esPaginaLogin) {
            window.location.replace("login.html");
        } else {
            configurarLogin();
        }
    }
});

function configurarLogin() {
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');
    const btnLogin = document.getElementById('btnLogin');

    if (!loginForm) {
        console.error("No se encontró el formulario #loginForm en login.html");
        return;
    }

    const textoBoton = 'INGRESAR <i class="bi bi-box-arrow-in-right ms-2 fs-5"></i>';

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        btnLogin.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span> Verificando...';
        btnLogin.disabled = true;
        loginError.classList.add('d-none');

        const correo = document.getElementById('email').value.trim();
        const contrasena = document.getElementById('password').value;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ correo: correo, contrasena: contrasena })
            });

            if (response.ok) {
                const usuario = await response.json();
                sessionStorage.setItem("usuario_nobel", usuario.correo);
                window.location.replace("index.html");
            } else {
                console.error("Login falló. Código HTTP:", response.status);
                loginError.innerHTML = '<i class="bi bi-exclamation-triangle-fill me-1"></i> Credenciales no validas';
                loginError.classList.remove('d-none');
                btnLogin.innerHTML = textoBoton;
                btnLogin.disabled = false;
            }
        } catch (error) {
            console.error("Error de conexión:", error);
            loginError.innerHTML = '<i class="bi bi-wifi-off me-1"></i> Error de servidor local';
            loginError.classList.remove('d-none');
            btnLogin.innerHTML = textoBoton;
            btnLogin.disabled = false;
        }
    });
}

window.cerrarSesion = () => {
    if (confirm("¿Estás seguro de que deseas salir del sistema?")) {
        sessionStorage.removeItem("usuario_nobel");
        window.location.replace("login.html");
    }
};