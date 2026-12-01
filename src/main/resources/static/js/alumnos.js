document.addEventListener("DOMContentLoaded", () => {
    // Referencias a los elementos del DOM que vamos a manipular
    const listaAlumnos = document.getElementById("listaAlumnos") || document.getElementById("listaPersonas");
    const buscadorNombres = document.getElementById("buscadorNombres");
    const btnAgregarModal = document.getElementById("btnAgregarModal");

    // Array global donde guarda la lista de alumnos que traiga el backend
    let alumnosDB = [];

    // Ayuda útil para capitalizar los nombres 
    function formatearTexto(txt) {
        if (!txt) return "";
        return txt.trim().split(/\s+/).map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ');
    }

    // Petición GET a Spring Boot para traer toda la data de la tabla
    async function cargarDatos() {
        try {
            const response = await fetch('/api/alumnos');
            if (!response.ok) throw new Error("Error en la respuesta");

            alumnosDB = await response.json();

            // Ordena alfabéticamente combinando nombre y apellido
            alumnosDB.sort((a, b) => `${a.nombre} ${a.apellido || ''}`.localeCompare(`${b.nombre} ${b.apellido || ''}`));

            // Una vez cargada y ordenado, pintamos la vista
            renderizarAlumnos();
        } catch (error) {
            // Si el servidor está apagado o falla MySQL, mostramos este error en pantalla
            if (listaAlumnos) listaAlumnos.innerHTML = `<div class="col-12 text-center py-5 text-danger"><i class="bi bi-x-circle display-4"></i><p class="mt-2 fs-4 fw-bold">Error al conectar con la Base de Datos.</p></div>`;
        }
    }

    // Arranca la carga inicial
    cargarDatos();

    // vee cada letra que el usuario tipea en el buscador para filtrar en tiempo real
    if (buscadorNombres) buscadorNombres.addEventListener("input", renderizarAlumnos);

    // Función principal que dibuja las tarjetitas en el HTML
    function renderizarAlumnos() {
        if (!listaAlumnos) return;
        listaAlumnos.innerHTML = ""; // Limpia el contenedor para no duplicar

        const textoBusqueda = buscadorNombres ? buscadorNombres.value.toLowerCase() : "";

        // Filtra el array base según lo que haya en el buscador
        const filtrados = alumnosDB.filter(p => {
            const completo = `${p.nombre || ''} ${p.apellido || ''}`.toLowerCase();
            return completo.includes(textoBusqueda);
        });

        // Si la búsqueda no arroja nada, avisa al usuario
        if (filtrados.length === 0) {
            listaAlumnos.innerHTML = `<div class="col-12 text-center py-5 text-muted"><i class="bi bi-search display-4"></i><p class="mt-3 fs-4 fw-semibold">No se encontraron alumnos.</p></div>`;
            return;
        }

        // Recorre los alumnos filtrados y crea cada tarjeta
        filtrados.forEach(p => {
            const nombreCompleto = `${p.nombre || ''} ${p.apellido || ''}`.trim();

            // Le damos un formato más elegante al celular separando en bloques de 3 (ej. 987 654 321)
            const telLimpio = p.telefono ? String(p.telefono).replace(/\D/g, '') : '';
            const telFormateado = telLimpio.length === 9 ? telLimpio.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : p.telefono;

            // Pastilla visual para el teléfono 
            const telMostrar = p.telefono
                ? `<span class="badge rounded-pill border shadow-sm px-2 py-1 d-inline-flex align-items-center" style="background-color: var(--bs-body-bg); color: var(--bs-body-color); font-size: 0.85rem;"><i class="bi bi-telephone-fill text-warning me-1"></i> Padres: ${telFormateado}</span>`
                : `<span class="badge rounded-pill border shadow-sm px-2 py-1 d-inline-flex align-items-center text-muted" style="background-color: var(--bs-secondary-bg); font-size: 0.85rem;"><i class="bi bi-telephone-x me-1"></i> Sin teléfono</span>`;

            // Crea el div contenedor de Bootstrap 
            const div = document.createElement("div");
            div.className = "col-12 col-md-6 col-lg-4";

            // PARCHE XSS: Construye el HTML base sin incluir datos directamente
            div.innerHTML = `
              <div class="card h-100 shadow-sm border-2 rounded-4 card-persona" style="background-color: var(--bs-card-bg); border-color: #ffe69c;">
                <div class="card-body p-4 position-relative">
                  <!-- Botón chiquito para Editar -->
                  <button title="Editar datos" class="btn position-absolute top-0 end-0 m-3 rounded-circle shadow-sm d-flex align-items-center justify-content-center btn-editar" style="width: 44px; height: 44px; border: 2px solid #ffc107; background-color: var(--bs-body-bg); color: var(--bs-body-color);">
                    <i class="bi bi-pencil-fill fs-5"></i>
                  </button>
                  
                  <div class="d-flex align-items-center mb-3 mt-1 pe-5">
                    <div class="rounded-circle d-flex justify-content-center align-items-center me-3 shadow-sm flex-shrink-0" style="width: 58px; height: 58px; background-color: #ffc107; color: #212529;">
                      <i class="bi bi-mortarboard-fill fs-2"></i>
                    </div>
                    <div>
                      <h4 class="fw-bold mb-1 text-body-emphasis nombre-alumno" style="font-size: 1.3rem; line-height: 1.2;"></h4>
                      ${telMostrar}
                    </div>
                  </div>
                  
                  <!-- Botones de Acción principales -->
                  <div class="d-flex gap-2 mt-3">
                    <button class="btn btn-warning w-100 fw-bold shadow-sm rounded-4 py-3 text-dark border border-warning-subtle btn-consumo" style="font-size: 1.15rem;">
                      <i class="bi bi-cart-check-fill me-2 fs-4 align-middle"></i> Ver Cuenta
                    </button>
                    <button title="Eliminar" class="btn btn-outline-danger shadow-sm rounded-4 flex-shrink-0 d-flex align-items-center justify-content-center btn-eliminar" style="width: 54px; border-width: 2px;">
                      <i class="bi bi-trash3-fill fs-4"></i>
                    </button>
                  </div>
                </div>
              </div>`;

            // Inyectamos el texto de forma segura
            div.querySelector('.nombre-alumno').textContent = nombreCompleto;

            // Asignamos eventos de forma segura
            div.querySelector('.btn-editar').addEventListener('click', () => window.editarAlumno(p.id));
            div.querySelector('.btn-consumo').addEventListener('click', () => window.irAConsumo(p.id));
            div.querySelector('.btn-eliminar').addEventListener('click', () => window.eliminarAlumno(p.id, nombreCompleto));

            listaAlumnos.appendChild(div);
        });
    }

    // Modal para REGISTRAR un nuevo alumno
    if (btnAgregarModal) {
        btnAgregarModal.onclick = async () => {
            const { value: formValues } = await Swal.fire({
                title: 'Añadir Alumno',
                html: `
                    <div class="text-start mb-3">
                        <label class="form-label fw-bold">Nombres del Alumno</label>
                        <input id="swal-nombre" class="form-control form-control-lg" placeholder="Ingresar nombres...">
                    </div>
                    <div class="text-start mb-3">
                        <label class="form-label fw-bold">Apellidos del Alumno</label>
                        <input id="swal-apellido" class="form-control form-control-lg" placeholder="Ingresar apellidos...">
                    </div>
                    <div class="text-start mb-2">
                        <label class="form-label fw-bold text-primary"><i class="bi bi-telephone-fill me-1"></i>Teléfono del Padre o Madre</label>
                        <input id="swal-telefono" type="tel" maxlength="15" class="form-control form-control-lg" placeholder="N° de celular...">
                    </div>
                `,
                focusConfirm: false,
                showCancelButton: true,
                confirmButtonColor: '#ffc107',
                cancelButtonColor: '#6c757d',
                confirmButtonText: '<span style="color:#000; font-weight:bold;"><i class="bi bi-save"></i> Guardar</span>',
                cancelButtonText: 'Cancelar',
                // Valida antes de cerrar el modal
                preConfirm: () => {
                    const nombre = formatearTexto(document.getElementById('swal-nombre').value);
                    const apellido = formatearTexto(document.getElementById('swal-apellido').value);
                    const telefono = document.getElementById('swal-telefono').value.trim();

                    if (!nombre || !apellido) {
                        Swal.showValidationMessage('¡Por favor ingresa los nombres y apellidos!');
                        return false;
                    }
                    return { nombre, apellido, telefono };
                }
            });

            // Si el usuario le dio a guardar y pasó la validación, lo envia a la BD
            if (formValues) {
                try {
                    await fetch('/api/alumnos', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ...formValues, tipoCliente: 'alumnos' })
                    });
                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Alumno registrado', showConfirmButton: false, timer: 2000 });
                    cargarDatos(); // Recargamos para ver al nuevo en la lista
                } catch (e) { Swal.fire('Error', 'No se pudo guardar', 'error'); }
            }
        };
    }

    // Redirección al panel de consumos mandando la info por la URL
    window.irAConsumo = (id) => {
        const p = alumnosDB.find(item => item.id === id);
        if (!p) return;
        const nombreCompleto = `${p.nombre || ''} ${p.apellido || ''}`.trim();
        window.location.href = `consumo.html?id=${p.id}&nombre=${encodeURIComponent(nombreCompleto)}&rol=alumnos&telefono=${encodeURIComponent(p.telefono || '')}`;
    };

    // Modal de confirmación para ELIMINAR 
    window.eliminarAlumno = (id, nombreCompleto) => {
        // Alerta segura (evitando html inyectado)
        Swal.fire({
            title: '¿Eliminar alumno?',
            text: `¿Estás segura de borrar a ${nombreCompleto}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        }).then(async (r) => {
            if (r.isConfirmed) {
                try {
                    await fetch(`/api/alumnos/${id}`, { method: 'DELETE' });
                    cargarDatos();
                } catch (e) {
                    Swal.fire('Error', 'No se eliminó', 'error');
                }
            }
        });
    };

    // Modal para ACTUALIZAR datos existentes 
    window.editarAlumno = async (id) => {
        const p = alumnosDB.find(item => item.id === id);
        if (!p) return;

        const { value: formValues } = await Swal.fire({
            title: 'Editar Alumno',
            html: `
                <div class="text-start mb-3">
                    <label class="form-label fw-bold">Nombres</label>
                    <input id="swal-nombre" class="form-control form-control-lg">
                </div>
                <div class="text-start mb-3">
                    <label class="form-label fw-bold">Apellidos</label>
                    <input id="swal-apellido" class="form-control form-control-lg">
                </div>
                <div class="text-start mb-2">
                    <label class="form-label fw-bold text-primary"><i class="bi bi-telephone-fill me-1"></i>Teléfono del Padre o Madre</label>
                    <input id="swal-telefono" type="tel" maxlength="15" class="form-control form-control-lg">
                </div>
            `,
            didOpen: () => {
                // Inyecta valores de forma segura en el DOM de SweetAlert
                document.getElementById('swal-nombre').value = p.nombre || '';
                document.getElementById('swal-apellido').value = p.apellido || '';
                document.getElementById('swal-telefono').value = p.telefono || '';
            },
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonColor: '#ffc107',
            confirmButtonText: '<span style="color:#000; font-weight:bold;"><i class="bi bi-save"></i> Actualizar</span>',
            cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const nombre = formatearTexto(document.getElementById('swal-nombre').value);
                const apellido = formatearTexto(document.getElementById('swal-apellido').value);
                const telefono = document.getElementById('swal-telefono').value.trim();
                if (!nombre || !apellido) {
                    Swal.showValidationMessage('¡Nombres y apellidos son obligatorios!');
                    return false;
                }
                return { nombre, apellido, telefono };
            }
        });

        if (formValues) {
            try {
                await fetch(`/api/alumnos/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...formValues, tipoCliente: 'alumnos' })
                });
                cargarDatos();
            } catch (e) { Swal.fire('Error', 'No se actualizó', 'error'); }
        }
    };
});