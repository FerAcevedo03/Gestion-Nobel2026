document.addEventListener("DOMContentLoaded", () => {
    // Toma referencias de los nodos HTML
    const listaAdministrativos = document.getElementById("listaAdministrativos") || document.getElementById("listaPersonas");
    const buscadorNombres = document.getElementById("buscadorNombres");
    const btnAgregarModal = document.getElementById("btnAgregarModal");

    let adminDB = [];

    // Limpieza de formato al escribir nombres raros
    function formatearTexto(txt) {
        if (!txt) return "";
        return txt.trim().split(/\s+/).map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ');
    }

    // Trae la tabla desde Spring Boot
    async function cargarDatos() {
        try {
            const response = await fetch('/api/administrativos');
            if (!response.ok) throw new Error("Error en la respuesta");

            adminDB = await response.json();

            // Mantiene el orden del registro (A-Z)
            adminDB.sort((a, b) => `${a.nombre} ${a.apellido || ''}`.localeCompare(`${b.nombre} ${b.apellido || ''}`));
            renderizarAdministrativos();
        } catch (error) {
            // Maneja error en caso de que la BD se desconecte
            if (listaAdministrativos) listaAdministrativos.innerHTML = `<div class="col-12 text-center py-5 text-danger"><i class="bi bi-x-circle display-4"></i><p class="mt-2 fs-4 fw-bold">Error al conectar con la Base de Datos.</p></div>`;
        }
    }

    cargarDatos();


    if (buscadorNombres) buscadorNombres.addEventListener("input", renderizarAdministrativos);

    // Pintar los DOM elements (Tarjetas verdes)
    function renderizarAdministrativos() {
        if (!listaAdministrativos) return;
        listaAdministrativos.innerHTML = "";

        const textoBusqueda = buscadorNombres ? buscadorNombres.value.toLowerCase() : "";

        // Comprueba match parcial contra nombres y apellidos 
        const filtrados = adminDB.filter(p => {
            const completo = `${p.nombre || ''} ${p.apellido || ''}`.toLowerCase();
            return completo.includes(textoBusqueda);
        });

        // Pantalla vacía
        if (filtrados.length === 0) {
            listaAdministrativos.innerHTML = `<div class="col-12 text-center py-5 text-muted"><i class="bi bi-search display-4"></i><p class="mt-3 fs-4 fw-semibold">No se encontraron administrativos.</p></div>`;
            return;
        }

        // Bucle para crear el componente HTML por iteración
        filtrados.forEach(p => {
            const nombreCompleto = `${p.nombre || ''} ${p.apellido || ''}`.trim();

            // Format "xxx xxx xxx" para lectura rápida de celular
            const telLimpio = p.telefono ? String(p.telefono).replace(/\D/g, '') : '';
            const telFormateado = telLimpio.length === 9 ? telLimpio.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : p.telefono;

            const telMostrar = p.telefono
                ? `<span class="badge rounded-pill border shadow-sm px-2 py-1 d-inline-flex align-items-center" style="background-color: var(--bs-body-bg); color: var(--bs-body-color); font-size: 0.85rem;"><i class="bi bi-telephone-fill text-success me-1"></i> Móvil: ${telFormateado}</span>`
                : `<span class="badge rounded-pill border shadow-sm px-2 py-1 d-inline-flex align-items-center text-muted" style="background-color: var(--bs-secondary-bg); font-size: 0.85rem;"><i class="bi bi-telephone-x me-1"></i> Sin teléfono</span>`;

            const div = document.createElement("div");
            div.className = "col-12 col-md-6 col-lg-4";

            // PARCHE XSS
            div.innerHTML = `
              <div class="card h-100 shadow-sm border-2 rounded-4 card-persona" style="background-color: var(--bs-card-bg); border-color: #a3cfbb;">
                <div class="card-body p-4 position-relative">
                  <!-- Botón editar lápiz esquina top derecha -->
                  <button title="Editar datos" class="btn position-absolute top-0 end-0 m-3 rounded-circle shadow-sm d-flex align-items-center justify-content-center btn-editar" style="width: 44px; height: 44px; border: 2px solid #198754; background-color: var(--bs-body-bg); color: var(--bs-body-color);">
                    <i class="bi bi-pencil-fill fs-5"></i>
                  </button>
                  
                  <div class="d-flex align-items-center mb-3 mt-1 pe-5">
                    <div class="rounded-circle d-flex justify-content-center align-items-center me-3 shadow-sm flex-shrink-0" style="width: 58px; height: 58px; background-color: #198754; color: #fff;">
                      <i class="bi bi-person-badge-fill fs-2"></i>
                    </div>
                    <div>
                      <h4 class="fw-bold mb-1 text-body-emphasis nombre-admin" style="font-size: 1.3rem; line-height: 1.2;"></h4>
                      ${telMostrar}
                    </div>
                  </div>
                  
                  <div class="d-flex gap-2 mt-3">
                    <button class="btn btn-success w-100 fw-bold shadow-sm rounded-4 py-3 text-white btn-consumo" style="font-size: 1.15rem;">
                      <i class="bi bi-cart-check-fill me-2 fs-4 align-middle"></i> Ver Cuenta
                    </button>
                    <button title="Eliminar" class="btn btn-outline-danger shadow-sm rounded-4 flex-shrink-0 d-flex align-items-center justify-content-center btn-eliminar" style="width: 54px; border-width: 2px;">
                      <i class="bi bi-trash3-fill fs-4"></i>
                    </button>
                  </div>
                </div>
              </div>`;

            div.querySelector('.nombre-admin').textContent = nombreCompleto;

            div.querySelector('.btn-editar').addEventListener('click', () => window.editarAdmin(p.id));
            div.querySelector('.btn-consumo').addEventListener('click', () => window.irAConsumo(p.id));
            div.querySelector('.btn-eliminar').addEventListener('click', () => window.eliminarAdmin(p.id, nombreCompleto));

            listaAdministrativos.appendChild(div);
        });
    }

    // Acción para abrir form modal de creación
    if (btnAgregarModal) {
        btnAgregarModal.onclick = async () => {
            const { value: formValues } = await Swal.fire({
                title: 'Añadir Administrativo',
                html: `
                    <div class="text-start mb-3">
                        <label class="form-label fw-bold">Nombres</label>
                        <input id="swal-nombre" class="form-control form-control-lg" placeholder="Ingresar nombres...">
                    </div>
                    <div class="text-start mb-3">
                        <label class="form-label fw-bold">Apellidos</label>
                        <input id="swal-apellido" class="form-control form-control-lg" placeholder="Ingresar apellidos...">
                    </div>
                    <div class="text-start mb-2">
                        <label class="form-label fw-bold text-success"><i class="bi bi-telephone-fill me-1"></i>Teléfono de Contacto</label>
                        <input id="swal-telefono" type="tel" maxlength="15" class="form-control form-control-lg" placeholder="N° de celular...">
                    </div>
                `,
                focusConfirm: false,
                showCancelButton: true,
                confirmButtonColor: '#198754',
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

            // Si hay datos procede con POST
            if (formValues) {
                try {
                    await fetch('/api/administrativos', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ...formValues, tipoCliente: 'administrativos' })
                    });
                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Guardado correctamente', showConfirmButton: false, timer: 2000 });
                    cargarDatos();
                } catch (e) { Swal.fire('Error', 'No se pudo guardar', 'error'); }
            }
        };
    }

    // Redirect a página de cobranza llevando datos esenciales
    window.irAConsumo = (id) => {
        const p = adminDB.find(item => item.id === id);
        if (!p) return;
        const nombreCompleto = `${p.nombre || ''} ${p.apellido || ''}`.trim();
        window.location.href = `consumo.html?id=${p.id}&nombre=${encodeURIComponent(nombreCompleto)}&rol=administrativos&telefono=${encodeURIComponent(p.telefono || '')}`;
    };

    // Eliminar de base de datos
    window.eliminarAdmin = (id, nombreCompleto) => {
        Swal.fire({
            title: '¿Eliminar administrativo?',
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
                    await fetch(`/api/administrativos/${id}`, { method: 'DELETE' });
                    cargarDatos();
                } catch (e) {
                    Swal.fire('Error', 'No se eliminó', 'error');
                }
            }
        });
    };

    // Formulario de edición precargado para aplicar un PUT
    window.editarAdmin = async (id) => {
        const p = adminDB.find(item => item.id === id);
        if (!p) return;

        const { value: formValues } = await Swal.fire({
            title: 'Editar Administrativo',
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
                    <label class="form-label fw-bold text-success"><i class="bi bi-telephone-fill me-1"></i>Teléfono de Contacto</label>
                    <input id="swal-telefono" type="tel" maxlength="15" class="form-control form-control-lg">
                </div>
            `,
            didOpen: () => {
                document.getElementById('swal-nombre').value = p.nombre || '';
                document.getElementById('swal-apellido').value = p.apellido || '';
                document.getElementById('swal-telefono').value = p.telefono || '';
            },
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonColor: '#198754',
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

        // Trigger del envío de datos modificados
        if (formValues) {
            try {
                await fetch(`/api/administrativos/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...formValues, tipoCliente: 'administrativos' })
                });
                cargarDatos(); // Refrescamos
            } catch (e) { Swal.fire('Error', 'No se actualizó', 'error'); }
        }
    };
});