document.addEventListener("DOMContentLoaded", () => {

    const fechaActualEl = document.getElementById("fechaActual");
    if (fechaActualEl) {
        const opcionesFecha = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const fechaString = new Date().toLocaleDateString('es-PE', opcionesFecha);
        fechaActualEl.innerHTML = `<i class="bi bi-calendar3 text-primary me-2"></i> Hoy es ${fechaString.charAt(0).toUpperCase() + fechaString.slice(1)}`;
    }

    const saludoUsuarioEl = document.getElementById("saludoUsuario");
    if (saludoUsuarioEl) {
        const hora = new Date().getHours();
        let saludo = "¡Buenas noches!";
        let icono = "bi-moon-stars-fill text-warning";
        if (hora >= 6 && hora < 12) {
            saludo = "¡Buenos días!";
            icono = "bi-brightness-alt-high-fill text-warning";
        } else if (hora >= 12 && hora < 19) {
            saludo = "¡Buenas tardes!";
            icono = "bi-sun-fill text-warning";
        }
        saludoUsuarioEl.innerHTML = `<i class="bi ${icono} me-2"></i>${saludo}, Bienvenido(a) de vuelta.`;
    }

    async function contarColeccion(endpoint, elementoID, formatoFn) {
        const elemento = document.getElementById(elementoID);
        if (!elemento) return;
        try {
            const res = await fetch(endpoint);
            if (!res.ok) throw new Error();
            const data = await res.json();
            elemento.innerHTML = formatoFn(data.length);
        } catch (e) {
            elemento.innerHTML = `<i class="bi bi-wifi-off me-1"></i> MySQL Offline`;
        }
    }

    contarColeccion("/api/profesores", "count-profesores", (n) => `<i class="bi bi-graph-up-arrow me-1"></i> Hay ${n} profesores`);
    contarColeccion("/api/administrativos", "count-administrativos", (n) => `<i class="bi bi-graph-up-arrow me-1"></i> Hay ${n} en personal`);
    contarColeccion("/api/alumnos", "count-alumnos", (n) => `<i class="bi bi-graph-up-arrow me-1"></i> Hay ${n} alumnos`);
    contarColeccion("/api/productos", "count-productos", (n) => `<i class="bi bi-graph-up-arrow me-1"></i> Hay ${n} productos`);

    const buscadorGlobal = document.getElementById("buscadorGlobal");
    const listaResultadosGlobal = document.getElementById("listaResultadosGlobal");
    let sacoPersonas = [];

    async function cargarBuscador() {
        try {
            const [al, pr, ad] = await Promise.all([
                fetch('/api/alumnos').then(r => r.ok ? r.json() : []),
                fetch('/api/profesores').then(r => r.ok ? r.json() : []),
                fetch('/api/administrativos').then(r => r.ok ? r.json() : [])
            ]);

            al.forEach(p => sacoPersonas.push({
                id: p.id,
                nombreCompleto: `${p.nombre || ''} ${p.apellido || ''}`.trim(),
                telefono: p.telefono || '',
                rol: 'alumnos',
                etiqueta: 'ALUMNO',
                icon: 'bi-mortarboard-fill',
                color: 'text-warning'
            }));

            pr.forEach(p => sacoPersonas.push({
                id: p.id,
                nombreCompleto: `${p.nombre || ''} ${p.apellido || ''}`.trim(),
                telefono: p.telefono || '',
                rol: 'profesores',
                etiqueta: 'DOCENTE',
                icon: 'bi-person-workspace',
                color: 'text-primary'
            }));

            ad.forEach(p => sacoPersonas.push({
                id: p.id,
                nombreCompleto: `${p.nombre || ''} ${p.apellido || ''}`.trim(),
                telefono: p.telefono || '',
                rol: 'administrativos',
                etiqueta: 'ADMINISTRATIVO',
                icon: 'bi-person-badge-fill',
                color: 'text-success'
            }));
        } catch (e) {
            console.log("Buscador inactivo");
        }
    }
    cargarBuscador();

    if (buscadorGlobal && listaResultadosGlobal) {
        document.addEventListener("click", (e) => {
            if (!buscadorGlobal.contains(e.target) && !listaResultadosGlobal.contains(e.target)) {
                listaResultadosGlobal.style.display = "none";
            }
        });

        buscadorGlobal.addEventListener("input", () => {
            const txt = buscadorGlobal.value.toLowerCase().trim();
            listaResultadosGlobal.innerHTML = "";
            if (txt.length === 0) {
                listaResultadosGlobal.style.display = "none";
                return;
            }

            const f = sacoPersonas.filter(p => p.nombreCompleto.toLowerCase().includes(txt)).slice(0, 8);

            listaResultadosGlobal.style.display = "block";
            if (f.length > 0) {
                f.forEach(p => {
                    const li = document.createElement("li");
                    const urlConsumo = `consumo.html?id=${p.id}&nombre=${encodeURIComponent(p.nombreCompleto)}&rol=${p.rol}&telefono=${encodeURIComponent(p.telefono)}`;

                    li.innerHTML = `
                        <a class="dropdown-item d-flex align-items-center py-2 px-3" href="${urlConsumo}">
                            <i class="bi ${p.icon} ${p.color} me-3 fs-4"></i>
                            <div>
                                <p class="mb-0 fw-bold" style="font-size: 1.05rem;">${p.nombreCompleto}</p>
                                <small class="text-muted fw-semibold text-uppercase" style="font-size: 0.75rem;">${p.etiqueta}</small>
                            </div>
                        </a>`;
                    listaResultadosGlobal.appendChild(li);
                });
            } else {
                listaResultadosGlobal.innerHTML = '<li class="px-3 py-3 text-muted fw-semibold text-center"><i class="bi bi-search d-block fs-3 mb-1"></i>No se encontró a nadie con ese nombre</li>';
            }
        });
    }

    const btnBoveda = document.getElementById("btnBoveda");
    if (btnBoveda) {
        btnBoveda.addEventListener("click", async (e) => {
            e.preventDefault();
            const { value: p } = await Swal.fire({
                title: 'Acceso Restringido',
                text: 'Ingresa la contraseña de administración',
                input: 'password',
                showCancelButton: true,
                confirmButtonColor: '#198754',
                confirmButtonText: '<i class="bi bi-unlock-fill"></i> Desbloquear',
                cancelButtonText: 'Cancelar'
            });
            if (p) {
                if (p === '75992939') window.location.href = 'finanzas.html';
                else Swal.fire({ icon: 'error', title: 'Denegado', text: 'Contraseña incorrecta' });
            }
        });
    }
});