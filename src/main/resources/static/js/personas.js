document.addEventListener("DOMContentLoaded", () => {
    const tipo = document.body.getAttribute("data-tipo") || "alumnos";
    const listaPersonas = document.getElementById("listaPersonas");
    const buscadorNombres = document.getElementById("buscadorNombres");
    const btnAgregarModal = document.getElementById("btnAgregarModal");

    let personasDB = [];

    let colorFondo = "#ffc107", colorIcono = "#000", iconoHtml = "bi-mortarboard-fill", btnTheme = "btn-warning";
    if (tipo === "profesores") { colorFondo = "#0d6efd"; colorIcono = "#fff"; iconoHtml = "bi-person-workspace"; btnTheme = "btn-primary"; }
    else if (tipo === "administrativos") { colorFondo = "#198754"; colorIcono = "#fff"; iconoHtml = "bi-person-badge-fill"; btnTheme = "btn-success"; }

    async function cargarDatos() {
        try {
            const response = await fetch(`/api/${tipo}`);
            if (!response.ok) throw new Error("Error en la respuesta del servidor");

            personasDB = await response.json();

            personasDB.sort((a, b) => {
                const nombreA = a.nombre || "";
                const nombreB = b.nombre || "";
                return nombreA.localeCompare(nombreB);
            });
            renderizarPersonas();
        } catch (error) {
            Swal.fire('Error de conexión', 'No se pudo conectar con la base de datos MySQL.', 'error');
            if (listaPersonas) listaPersonas.innerHTML = `<div class="col-12 text-center py-5 text-danger"><i class="bi bi-x-circle fs-1"></i><p class="mt-2">Error al cargar datos.</p></div>`;
        }
    }

    cargarDatos();

    if (buscadorNombres) {
        buscadorNombres.addEventListener("input", renderizarPersonas);
    }

    function renderizarPersonas() {
        if (!listaPersonas) return;
        listaPersonas.innerHTML = "";

        const textoBusqueda = buscadorNombres ? buscadorNombres.value.toLowerCase() : "";
        const filtrados = personasDB.filter(p => (p.nombre || "").toLowerCase().includes(textoBusqueda));

        if (filtrados.length === 0) {
            listaPersonas.innerHTML = `<div class="col-12 text-center py-5 text-muted"><i class="bi bi-search fs-1"></i><p class="mt-2">No se encontraron resultados.</p></div>`;
            return;
        }

        filtrados.forEach(p => {
            const div = document.createElement("div");
            div.className = "col-12 col-md-6 col-lg-4";

            // PARCHE XSS
            div.innerHTML = `
              <div class="card h-100 shadow-sm border-0 rounded-4 card-persona" style="background-color: var(--bs-card-bg);">
                <div class="card-body p-4 position-relative">
                  <button title="Editar datos" class="btn position-absolute top-0 end-0 m-3 rounded-circle shadow-sm d-flex align-items-center justify-content-center btn-editar" style="width: 38px; height: 38px; border: 1px solid #dee2e6; background-color: var(--bs-body-bg); color: var(--bs-body-color);">
                    <i class="bi bi-pencil-fill"></i>
                  </button>

                  <div class="d-flex align-items-center mb-4 mt-2">
                    <div class="rounded-circle d-flex justify-content-center align-items-center me-3 shadow-sm flex-shrink-0" style="width: 48px; height: 48px; background-color: ${colorFondo}; color: ${colorIcono};">
                      <i class="${iconoHtml} fs-4"></i>
                    </div>
                    <div>
                      <h5 class="fw-bold mb-0 text-body-emphasis text-truncate nombre-persona" style="max-width: 180px;"></h5>
                      <small class="text-success fw-bold d-flex align-items-center" style="font-size: 0.75rem;"><i class="bi bi-check-circle-fill me-1"></i>Registrado en MySQL</small>
                    </div>
                  </div>

                  <div class="d-flex gap-2">
                    <button class="btn ${btnTheme} w-100 fw-bold shadow-sm rounded-pill py-2 btn-consumos"><i class="bi bi-bar-chart-fill me-1"></i> Consumos</button>
                    <button class="btn btn-outline-danger shadow-sm rounded-circle flex-shrink-0 d-flex align-items-center justify-content-center btn-eliminar" style="width: 42px; height: 42px;"><i class="bi bi-trash3-fill"></i></button>
                  </div>
                </div>
              </div>
            `;

            // TextContent seguro
            div.querySelector('.nombre-persona').textContent = p.nombre;

            // Eventos 
            div.querySelector('.btn-editar').addEventListener('click', () => window.editarPersona(p.id, p.nombre));
            div.querySelector('.btn-consumos').addEventListener('click', () => window.irAConsumo(p.nombre, tipo));
            div.querySelector('.btn-eliminar').addEventListener('click', () => window.eliminarPersona(p.id, p.nombre));

            listaPersonas.appendChild(div);
        });
    }

    if (btnAgregarModal) {
        btnAgregarModal.onclick = async () => {
            const { value: nombreNuevo } = await Swal.fire({
                title: `Añadir nuevo registro`,
                text: "Escribe el nombre completo",
                input: 'text',
                icon: 'person-add',
                showCancelButton: true,
                confirmButtonColor: colorFondo,
                cancelButtonColor: '#6c757d',
                confirmButtonText: '<i class="bi bi-save"></i> Guardar',
                cancelButtonText: 'Cancelar',
                customClass: { confirmButton: tipo === 'alumnos' ? 'text-dark' : 'text-white' },
                inputValidator: (value) => {
                    if (!value || value.trim() === '') return '¡Necesitas escribir un nombre!';
                }
            });

            if (nombreNuevo) {
                let nombreFormateado = nombreNuevo.trim().split(' ').map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase()).join(' ');

                const existe = personasDB.some(p => (p.nombre || "").toLowerCase() === nombreFormateado.toLowerCase());
                if (existe) {
                    Swal.fire('Atención', `El registro ya existe.`, 'warning');
                    return;
                }

                try {
                    await fetch(`/api/${tipo}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ nombre: nombreFormateado })
                    });
                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Guardado en MySQL', showConfirmButton: false, timer: 2000 });
                    cargarDatos();
                } catch (e) {
                    Swal.fire('Error', 'No se pudo guardar.', 'error');
                }
            }
        };
    }

    window.irAConsumo = (nombre, rol) => {
        window.location.href = `consumo.html?nombre=${encodeURIComponent(nombre)}&rol=${encodeURIComponent(rol)}`;
    };

    window.eliminarPersona = (id, nombre) => {
        Swal.fire({
            title: '¿Eliminar registro?',
            text: `¿Estás seguro de que deseas eliminar a ${nombre}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            confirmButtonText: '<i class="bi bi-trash3-fill"></i> Sí, eliminar',
            cancelButtonText: 'Cancelar'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    await fetch(`/api/${tipo}/${id}`, { method: 'DELETE' });
                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Eliminado', showConfirmButton: false, timer: 2000 });
                    cargarDatos();
                } catch (e) {
                    Swal.fire('Error', 'No se pudo eliminar.', 'error');
                }
            }
        });
    };

    window.editarPersona = async (id, nombreViejo) => {
        const { value: nombreEditado } = await Swal.fire({
            title: `Editar Nombre`,
            input: 'text',
            inputValue: nombreViejo,
            showCancelButton: true,
            confirmButtonColor: '#0d6efd',
            cancelButtonColor: '#6c757d',
            confirmButtonText: '<i class="bi bi-save"></i> Actualizar',
            cancelButtonText: 'Cancelar',
            inputValidator: (value) => {
                if (!value || value.trim() === '') return '¡El nombre no puede estar vacío!'
            }
        });

        if (nombreEditado && nombreEditado.trim() !== nombreViejo) {
            let nombreFormateado = nombreEditado.trim().split(' ').map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase()).join(' ');

            try {
                await fetch(`/api/${tipo}/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nombre: nombreFormateado })
                });
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Actualizado', showConfirmButton: false, timer: 2000 });
                cargarDatos();
            } catch (e) {
                Swal.fire('Error', 'No se pudo actualizar.', 'error');
            }
        }
    };
});