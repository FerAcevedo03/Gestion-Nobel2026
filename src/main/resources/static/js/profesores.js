    document.addEventListener("DOMContentLoaded", () => {
        // Referencias a los elementos de UI
        const listaProfesores = document.getElementById("listaProfesores") || document.getElementById("listaPersonas");
        const buscadorNombres = document.getElementById("buscadorNombres");
        const btnAgregarModal = document.getElementById("btnAgregarModal");

        // array de memoria para los profes
        let profesoresDB = [];

        // Limpia y capitaliza nombres para mantener consistencia en BD
        function formatearTexto(txt) {
            if (!txt) return "";
            return txt.trim().split(/\s+/).map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ');
        }

        // Traemos la info haciendo un GET a Spring Boot
        async function cargarDatos() {
            try {
                const response = await fetch('/api/profesores');
                if (!response.ok) throw new Error("Error en la respuesta");

                profesoresDB = await response.json();

                // Ordenamiento por abecedario
                profesoresDB.sort((a, b) => `${a.nombre} ${a.apellido || ''}`.localeCompare(`${b.nombre} ${b.apellido || ''}`));
                renderizarProfesores();
            } catch (error) {
                // Manejo de caída del servidor
                if (listaProfesores) listaProfesores.innerHTML = `<div class="col-12 text-center py-5 text-danger"><i class="bi bi-x-circle display-4"></i><p class="mt-2 fs-4 fw-bold">Error al conectar con la Base de Datos.</p></div>`;
            }
        }

        cargarDatos();

        // Filtro instantáneo al teclear
        if (buscadorNombres) buscadorNombres.addEventListener("input", renderizarProfesores);

        // Dibuja el grid con todas las tarjetas
        function renderizarProfesores() {
            if (!listaProfesores) return;
            listaProfesores.innerHTML = "";

            const textoBusqueda = buscadorNombres ? buscadorNombres.value.toLowerCase() : "";

            // Verifica coincidencias en nombre completo
            const filtrados = profesoresDB.filter(p => {
                const completo = `${p.nombre || ''} ${p.apellido || ''}`.toLowerCase();
                return completo.includes(textoBusqueda);
            });

            // Estado vacío si no hace match la búsqueda
            if (filtrados.length === 0) {
                listaProfesores.innerHTML = `<div class="col-12 text-center py-5 text-muted"><i class="bi bi-search display-4"></i><p class="mt-3 fs-4 fw-semibold">No se encontraron profesores.</p></div>`;
                return;
            }

            // Construcción dinámica de HTML por cada profesor
            filtrados.forEach(p => {
                const nombreCompleto = `${p.nombre || ''} ${p.apellido || ''}`.trim();

                // Separador de 3 dígitos (ej: 999 888 777) para leerlo más rápido
                const telLimpio = p.telefono ? String(p.telefono).replace(/\D/g, '') : '';
                const telFormateado = telLimpio.length === 9 ? telLimpio.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : p.telefono;

                // Render de la pastillita del móvil
                const telMostrar = p.telefono
                    ? `<span class="badge rounded-pill border shadow-sm px-2 py-1 d-inline-flex align-items-center" style="background-color: var(--bs-body-bg); color: var(--bs-body-color); font-size: 0.85rem;"><i class="bi bi-telephone-fill text-primary me-1"></i> Móvil: ${telFormateado}</span>`
                    : `<span class="badge rounded-pill border shadow-sm px-2 py-1 d-inline-flex align-items-center text-muted" style="background-color: var(--bs-secondary-bg); font-size: 0.85rem;"><i class="bi bi-telephone-x me-1"></i> Sin teléfono</span>`;


                const div = document.createElement("div");
                div.className = "col-12 col-md-6 col-lg-4";
                div.innerHTML = `
                <div class="card h-100 shadow-sm border-2 rounded-4 card-persona" style="background-color: var(--bs-card-bg); border-color: #9ec5fe;">
                    <div class="card-body p-4 position-relative">
                    <!-- Botón lápiz -->
                    <button title="Editar datos" class="btn position-absolute top-0 end-0 m-3 rounded-circle shadow-sm d-flex align-items-center justify-content-center" onclick="window.editarProfesor(${p.id})" style="width: 44px; height: 44px; border: 2px solid #0d6efd; background-color: var(--bs-body-bg); color: var(--bs-body-color);">
                        <i class="bi bi-pencil-fill fs-5"></i>
                    </button>
                    
                    <div class="d-flex align-items-center mb-3 mt-1 pe-5">
                        <div class="rounded-circle d-flex justify-content-center align-items-center me-3 shadow-sm flex-shrink-0" style="width: 58px; height: 58px; background-color: #0d6efd; color: #fff;">
                        <i class="bi bi-person-workspace fs-2"></i>
                        </div>
                        <div>
                        <h4 class="fw-bold mb-1 text-body-emphasis" style="font-size: 1.3rem; line-height: 1.2;">${nombreCompleto}</h4>
                        ${telMostrar}
                        </div>
                    </div>
                    
                    <div class="d-flex gap-2 mt-3">
                        <button class="btn btn-primary w-100 fw-bold shadow-sm rounded-4 py-3 text-white" style="font-size: 1.15rem;" onclick="window.irAConsumo(${p.id})">
                        <i class="bi bi-cart-check-fill me-2 fs-4 align-middle"></i> Ver Cuenta
                        </button>
                        <button title="Eliminar" class="btn btn-outline-danger shadow-sm rounded-4 flex-shrink-0 d-flex align-items-center justify-content-center" style="width: 54px; border-width: 2px;" onclick="window.eliminarProfesor(${p.id}, '${nombreCompleto}')">
                        <i class="bi bi-trash3-fill fs-4"></i>
                        </button>
                    </div>
                    </div>
                </div>`;
                listaProfesores.appendChild(div);
            });
        }

        // CREATE: Guardar un nuevo profesor
        if (btnAgregarModal) {
            btnAgregarModal.onclick = async () => {
                const { value: formValues } = await Swal.fire({
                    title: 'Añadir Profesor',
                    html: `
                        <div class="text-start mb-3">
                            <label class="form-label fw-bold">Nombres del Docente</label>
                            <input id="swal-nombre" class="form-control form-control-lg" placeholder="Ingresar nombres...">
                        </div>
                        <div class="text-start mb-3">
                            <label class="form-label fw-bold">Apellidos del Docente</label>
                            <input id="swal-apellido" class="form-control form-control-lg" placeholder="Ingresar apellidos...">
                        </div>
                        <div class="text-start mb-2">
                            <label class="form-label fw-bold text-primary"><i class="bi bi-telephone-fill me-1"></i>Teléfono del Docente</label>
                            <input id="swal-telefono" type="tel" maxlength="15" class="form-control form-control-lg" placeholder="N° de celular...">
                        </div>
                    `,
                    focusConfirm: false,
                    showCancelButton: true,
                    confirmButtonColor: '#0d6efd',
                    cancelButtonColor: '#6c757d',
                    confirmButtonText: '<i class="bi bi-save"></i> Guardar',
                    cancelButtonText: 'Cancelar',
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

                if (formValues) {
                    try {
                        await fetch('/api/profesores', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ ...formValues, tipoCliente: 'profesores' })
                        });
                        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Profesor guardado', showConfirmButton: false, timer: 2000 });
                        cargarDatos();
                    } catch (e) { Swal.fire('Error', 'No se pudo guardar', 'error'); }
                }
            };
        }

        // Mandar el id, nombre y teléfono en la URL hacia consumos
        window.irAConsumo = (id) => {
            const p = profesoresDB.find(item => item.id === id);
            if (!p) return;
            const nombreCompleto = `${p.nombre || ''} ${p.apellido || ''}`.trim();
            window.location.href = `consumo.html?id=${p.id}&nombre=${encodeURIComponent(nombreCompleto)}&rol=profesores&telefono=${encodeURIComponent(p.telefono || '')}`;
        };

        // DELETE: Borrar docente
        window.eliminarProfesor = (id, nombreCompleto) => {
            Swal.fire({
                title: '¿Eliminar profesor?',
                html: `¿Estás segura de borrar al docente <b class="fs-4">${nombreCompleto}</b>?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: 'Sí, eliminar',
                cancelButtonText: 'Cancelar'
            }).then(async (r) => {
                if (r.isConfirmed) {
                    try {
                        await fetch(`/api/profesores/${id}`, { method: 'DELETE' });
                        cargarDatos();
                    } catch (e) {
                        Swal.fire('Error', 'No se eliminó', 'error');
                    }
                }
            });
        };

        // UPDATE: Editar docente
        window.editarProfesor = async (id) => {
            const p = profesoresDB.find(item => item.id === id);
            if (!p) return;

            const { value: formValues } = await Swal.fire({
                title: 'Editar Profesor',
                html: `
                    <div class="text-start mb-3">
                        <label class="form-label fw-bold">Nombres</label>
                        <input id="swal-nombre" class="form-control form-control-lg" value="${p.nombre || ''}">
                    </div>
                    <div class="text-start mb-3">
                        <label class="form-label fw-bold">Apellidos</label>
                        <input id="swal-apellido" class="form-control form-control-lg" value="${p.apellido || ''}">
                    </div>
                    <div class="text-start mb-2">
                        <label class="form-label fw-bold text-primary"><i class="bi bi-telephone-fill me-1"></i>Teléfono del Docente</label>
                        <input id="swal-telefono" type="tel" maxlength="15" class="form-control form-control-lg" value="${p.telefono || ''}">
                    </div>
                `,
                focusConfirm: false,
                showCancelButton: true,
                confirmButtonColor: '#0d6efd',
                confirmButtonText: '<i class="bi bi-save"></i> Actualizar',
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
                    await fetch(`/api/profesores/${id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ...formValues, tipoCliente: 'profesores' })
                    });
                    cargarDatos();
                } catch (e) { Swal.fire('Error', 'No se actualizó', 'error'); }
            }
        };
    });