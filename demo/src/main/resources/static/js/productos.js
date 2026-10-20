document.addEventListener("DOMContentLoaded", () => {
    const tablaProductos = document.getElementById("tablaProductos");
    const buscadorProductos = document.getElementById("buscadorProductos");
    const btnAgregarModal = document.getElementById("btnAgregarModal");
    const btnNuevaCategoria = document.getElementById("btnNuevaCategoria");

    let productosDB = [];

    // =====================================================
    //  CATEGORÍAS
    // =====================================================
    // Los "id" son los mismos valores que ya guardas en MySQL (columna categoria)
    const CATEGORIAS_BASE = [
        { id: "comida", icono: "🍛", etiqueta: "Comida (Menú)", titulo: "COMIDA (MENÚ)" },
        { id: "bebida", icono: "🥤", etiqueta: "Bebidas", titulo: "BEBIDAS" },
        { id: "pan", icono: "🥖", etiqueta: "Pan / Sándwich", titulo: "PAN / SÁNDWICH" },
        { id: "galleta", icono: "🍪", etiqueta: "Galletas", titulo: "GALLETAS" },
        { id: "keke", icono: "🧁", etiqueta: "Kekes / Porciones", titulo: "KEKES / PORCIONES" },
        { id: "postre", icono: "🍮", etiqueta: "Postres", titulo: "POSTRES" },
        { id: "dulce", icono: "🍬", etiqueta: "Dulces", titulo: "DULCES" },
        { id: "snack", icono: "🍟", etiqueta: "Snacks", titulo: "SNACKS" },
        { id: "utiles", icono: "✏️", etiqueta: "Útiles", titulo: "ÚTILES" },
        { id: "otro", icono: "📦", etiqueta: "Otro", titulo: "OTROS" }
    ];

    const CLAVE_CATS = "categorias_personalizadas";

    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => (
        { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));

    function aSlug(texto) {
        return String(texto || "")
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase().trim()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "")
            .slice(0, 50);
    }

    function capitalizar(id) {
        const t = String(id).replace(/_/g, " ");
        return t.charAt(0).toUpperCase() + t.slice(1);
    }

    function leerPersonalizadas() {
        try {
            const datos = JSON.parse(localStorage.getItem(CLAVE_CATS) || "[]");
            return Array.isArray(datos) ? datos : [];
        } catch (e) { return []; }
    }

    function guardarPersonalizadas(lista) {
        try { localStorage.setItem(CLAVE_CATS, JSON.stringify(lista)); } catch (e) { }
    }

    // Lista final: base (sin "otro") + personalizadas + categorías que ya existan en los productos + "otro" al final
    function obtenerCategorias() {
        const otro = CATEGORIAS_BASE.find((c) => c.id === "otro");
        const lista = CATEGORIAS_BASE.filter((c) => c.id !== "otro").map((c) => ({ ...c }));
        const conocidas = new Set(lista.map((c) => c.id));
        conocidas.add("otro");

        leerPersonalizadas().forEach((c) => {
            if (c && c.id && c.etiqueta && !conocidas.has(c.id)) {
                lista.push({ id: c.id, icono: c.icono || "🏷️", etiqueta: c.etiqueta, titulo: c.etiqueta.toUpperCase() });
                conocidas.add(c.id);
            }
        });

        productosDB.forEach((p) => {
            const id = p.categoria;
            if (id && !conocidas.has(id)) {
                const etiqueta = capitalizar(id);
                lista.push({ id, icono: "🏷️", etiqueta, titulo: etiqueta.toUpperCase() });
                conocidas.add(id);
            }
        });

        lista.push({ ...otro });
        return lista;
    }

    function agregarCategoria(nombreCrudo, iconoCrudo) {
        let etiqueta = String(nombreCrudo || "").trim().replace(/\s+/g, " ");
        if (!etiqueta) return { ok: false, mensaje: "Escribe el nombre de la categoría" };
        etiqueta = etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1);

        const id = aSlug(etiqueta);
        if (!id) return { ok: false, mensaje: "El nombre de la categoría no es válido" };

        const existente = obtenerCategorias().find((c) => c.id === id || aSlug(c.etiqueta) === id);
        if (existente) return { ok: true, id: existente.id, existente: true, etiqueta: existente.etiqueta };

        const icono = String(iconoCrudo || "").trim() || "🏷️";
        const lista = leerPersonalizadas();
        lista.push({ id, etiqueta, icono });
        guardarPersonalizadas(lista);
        return { ok: true, id, existente: false, etiqueta };
    }

    function opcionesCategoriasHTML(seleccion = "") {
        return `<option value="">Elegir...</option>` +
            obtenerCategorias().map((c) =>
                `<option value="${esc(c.id)}" ${c.id === seleccion ? "selected" : ""}>${c.icono} ${esc(c.etiqueta)}</option>`
            ).join("");
    }

    // =====================================================
    //  CARGAR Y MOSTRAR PRODUCTOS
    // =====================================================
    async function cargarProductos() {
        try {
            const response = await fetch('/api/productos');
            if (!response.ok) throw new Error("Error de servidor");

            productosDB = await response.json();
            localStorage.setItem("base_productos", JSON.stringify(productosDB));

            const orden = {};
            obtenerCategorias().forEach((c, i) => { orden[c.id] = i; });

            productosDB.sort((a, b) => {
                const catA = orden[a.categoria || "otro"] ?? 999;
                const catB = orden[b.categoria || "otro"] ?? 999;
                if (catA === catB) {
                    return (a.nombre || "").localeCompare(b.nombre || "");
                }
                return catA - catB;
            });

            renderizarProductos();
        } catch (error) {
            Swal.fire('Error de conexión', 'No se pudo conectar con el inventario en MySQL.', 'error');
            if (tablaProductos) tablaProductos.innerHTML = `<tr><td colspan="4" class="text-center text-danger py-5">Error al cargar inventario</td></tr>`;
        }
    }

    cargarProductos();

    if (buscadorProductos) {
        buscadorProductos.addEventListener("input", renderizarProductos);
    }

    function renderizarProductos() {
        if (!tablaProductos) return;
        tablaProductos.innerHTML = "";

        const textoBusqueda = buscadorProductos ? buscadorProductos.value.toLowerCase() : "";
        const filtrados = productosDB.filter((p) => (p.nombre || "").toLowerCase().includes(textoBusqueda));

        if (filtrados.length === 0) {
            tablaProductos.innerHTML = `<tr><td colspan="4" class="text-center text-muted py-5"><i class="bi bi-search fs-1"></i><p class="mt-2">No se encontraron productos.</p></td></tr>`;
            return;
        }

        const categorias = obtenerCategorias();
        const porId = {};
        categorias.forEach((c) => { porId[c.id] = c; });

        let categoriaActual = "";

        filtrados.forEach((p) => {
            const catId = p.categoria || "otro";
            const cat = porId[catId] || porId["otro"];

            if (catId !== categoriaActual) {
                categoriaActual = catId;

                const trHeader = document.createElement("tr");
                trHeader.innerHTML = `
                    <td colspan="4" class="py-2 px-4 shadow-sm" style="background-color: var(--bs-secondary-bg); border-bottom: 2px solid #0dcaf0;">
                        <span class="fw-bold text-body-emphasis" style="letter-spacing: 1px; font-size: 0.85rem;">${cat.icono} ${esc(cat.titulo)}</span>
                    </td>
                `;
                tablaProductos.appendChild(trHeader);
            }

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="text-center ps-4 fs-4 align-middle">${cat.icono}</td>
                <td class="fw-bold text-body-emphasis align-middle">${esc(p.nombre)}</td>
                <td class="fw-bold text-success text-end pe-4 align-middle text-nowrap">S/ ${(parseFloat(p.precio) || 0).toFixed(2)}</td>
                <td class="text-end pe-4 align-middle">
                    <div class="d-flex justify-content-end gap-2">
                        <button class="btn btn-sm btn-outline-primary rounded-2 shadow-sm d-flex align-items-center justify-content-center btn-editar" data-id="${esc(p.id)}" style="width: 34px; height: 34px;" title="Editar"><i class="bi bi-pencil-square"></i></button>
                        <button class="btn btn-sm btn-outline-danger rounded-2 shadow-sm d-flex align-items-center justify-content-center btn-eliminar" data-id="${esc(p.id)}" style="width: 34px; height: 34px;" title="Eliminar"><i class="bi bi-trash3"></i></button>
                    </div>
                </td>
            `;
            tablaProductos.appendChild(tr);
        });
    }

    // Botones de editar / eliminar (delegación de eventos)
    if (tablaProductos) {
        tablaProductos.addEventListener("click", (e) => {
            const btnEditar = e.target.closest(".btn-editar");
            const btnEliminar = e.target.closest(".btn-eliminar");
            if (btnEditar) window.editarProducto(btnEditar.dataset.id);
            if (btnEliminar) window.eliminarProducto(btnEliminar.dataset.id);
        });
    }

    const buscarPorId = (id) => productosDB.find((p) => String(p.id) === String(id));

    // =====================================================
    //  FORMULARIO DE PRODUCTO (sirve para añadir y editar)
    // =====================================================
    async function pedirDatosProducto(titulo, textoConfirmar, v = {}) {
        const { value } = await Swal.fire({
            title: titulo,
            html: `
                <div class="mb-3 text-start">
                    <label class="form-label fw-bold small text-muted">Nombre</label>
                    <input id="swal-prod-nombre" class="form-control form-control-lg" autocomplete="off" value="${esc(v.nombre || "")}">
                </div>
                <div class="mb-3 text-start">
                    <label class="form-label fw-bold small text-muted">Precio (S/)</label>
                    <input id="swal-prod-precio" type="number" step="0.10" min="0" class="form-control form-control-lg" value="${v.precio ?? ""}">
                </div>
                <div class="mb-1 text-start">
                    <label class="form-label fw-bold small text-muted">Categoría</label>
                    <div class="input-group">
                        <select id="swal-prod-cat" class="form-select form-select-lg">
                            ${opcionesCategoriasHTML(v.categoria || "")}
                        </select>
                        <button type="button" id="swal-btn-nueva-cat" class="btn btn-outline-info" title="Crear nueva categoría">
                            <i class="bi bi-plus-lg"></i>
                        </button>
                    </div>
                    <div id="swal-nueva-cat-box" class="d-none mt-2 p-2 border rounded-3">
                        <div class="small fw-bold text-muted mb-1">Nueva categoría</div>
                        <div class="input-group">
                            <input id="swal-nueva-cat-icono" class="form-control text-center" style="max-width: 70px;" maxlength="4" placeholder="🏷️" autocomplete="off">
                            <input id="swal-nueva-cat-nombre" class="form-control" placeholder="Nombre de la categoría" autocomplete="off">
                            <button type="button" id="swal-nueva-cat-ok" class="btn btn-info" title="Crear categoría"><i class="bi bi-check-lg"></i></button>
                        </div>
                    </div>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: textoConfirmar,
            cancelButtonText: 'Cancelar',
            focusConfirm: false,
            didOpen: (popup) => {
                const selectCat = popup.querySelector("#swal-prod-cat");
                const btnNueva = popup.querySelector("#swal-btn-nueva-cat");
                const caja = popup.querySelector("#swal-nueva-cat-box");
                const inNombre = popup.querySelector("#swal-nueva-cat-nombre");
                const inIcono = popup.querySelector("#swal-nueva-cat-icono");
                const btnOk = popup.querySelector("#swal-nueva-cat-ok");

                btnNueva.addEventListener("click", () => {
                    caja.classList.toggle("d-none");
                    if (!caja.classList.contains("d-none")) inNombre.focus();
                });

                const crearCategoria = () => {
                    const r = agregarCategoria(inNombre.value, inIcono.value);
                    if (!r.ok) { Swal.showValidationMessage(r.mensaje); return; }
                    selectCat.innerHTML = opcionesCategoriasHTML(r.id);
                    inNombre.value = "";
                    inIcono.value = "";
                    caja.classList.add("d-none");
                    Swal.resetValidationMessage();
                };

                btnOk.addEventListener("click", crearCategoria);
                inNombre.addEventListener("input", () => Swal.resetValidationMessage());
                inNombre.addEventListener("keydown", (e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        e.stopPropagation();
                        crearCategoria();
                    }
                });
            },
            preConfirm: () => {
                const nombre = document.getElementById('swal-prod-nombre').value.trim();
                const precio = parseFloat(document.getElementById('swal-prod-precio').value);
                const categoria = document.getElementById('swal-prod-cat').value;

                if (!nombre) { Swal.showValidationMessage('Escribe el nombre del producto'); return false; }
                if (isNaN(precio) || precio < 0) { Swal.showValidationMessage('Escribe un precio válido'); return false; }
                if (!categoria) { Swal.showValidationMessage('Elige una categoría'); return false; }

                return { nombre, precio, categoria };
            }
        });
        return value;
    }

    // =====================================================
    //  AÑADIR PRODUCTO
    // =====================================================
    if (btnAgregarModal) {
        btnAgregarModal.onclick = async () => {
            const datos = await pedirDatosProducto('Nuevo Producto', 'Guardar');
            if (!datos) return;

            try {
                const r = await fetch('/api/productos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
                if (!r.ok) throw new Error("Error " + r.status);
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Producto añadido', showConfirmButton: false, timer: 2000 });
                cargarProductos();
            } catch (e) { Swal.fire('Error', 'No se pudo guardar', 'error'); }
        };
    }

    // =====================================================
    //  NUEVA CATEGORÍA (botón de la página)
    // =====================================================
    window.nuevaCategoria = async () => {
        const { value: resultado } = await Swal.fire({
            title: 'Nueva categoría',
            html: `
                <div class="mb-3 text-start">
                    <label class="form-label fw-bold small text-muted">Nombre</label>
                    <input id="swal-cat-nombre" class="form-control form-control-lg" placeholder="Ej: Helados" autocomplete="off">
                </div>
                <div class="mb-1 text-start">
                    <label class="form-label fw-bold small text-muted">Ícono (emoji, opcional)</label>
                    <input id="swal-cat-icono" class="form-control form-control-lg" maxlength="4" placeholder="🍦" autocomplete="off">
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="bi bi-tags-fill"></i> Crear categoría',
            cancelButtonText: 'Cancelar',
            focusConfirm: false,
            preConfirm: () => {
                const r = agregarCategoria(
                    document.getElementById('swal-cat-nombre').value,
                    document.getElementById('swal-cat-icono').value
                );
                if (!r.ok) { Swal.showValidationMessage(r.mensaje); return false; }
                return r;
            }
        });

        if (resultado) {
            Swal.fire({
                toast: true, position: 'top-end', showConfirmButton: false, timer: 2500,
                icon: resultado.existente ? 'info' : 'success',
                title: resultado.existente ? 'Esa categoría ya existe' : 'Categoría añadida'
            });
        }
    };

    if (btnNuevaCategoria) {
        btnNuevaCategoria.onclick = () => window.nuevaCategoria();
    }

    // =====================================================
    //  ELIMINAR PRODUCTO
    // =====================================================
    window.eliminarProducto = (id) => {
        const prod = buscarPorId(id);
        const nombre = prod ? prod.nombre : "este producto";

        Swal.fire({
            title: '¿Eliminar producto?',
            html: `Borrarás <b>${esc(nombre)}</b>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            confirmButtonText: 'Sí, borrar',
            cancelButtonText: 'Cancelar'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const r = await fetch(`/api/productos/${id}`, { method: 'DELETE' });
                    if (!r.ok) throw new Error("Error " + r.status);
                    cargarProductos();
                } catch (e) { Swal.fire('Error', 'No se pudo borrar', 'error'); }
            }
        });
    };

    // =====================================================
    //  EDITAR PRODUCTO
    // =====================================================
    window.editarProducto = async (id) => {
        const prod = buscarPorId(id);
        if (!prod) return;

        const datos = await pedirDatosProducto('Editar Producto', 'Actualizar', {
            nombre: prod.nombre,
            precio: prod.precio,
            categoria: prod.categoria || "otro"
        });
        if (!datos) return;

        try {
            const r = await fetch(`/api/productos/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datos)
            });
            if (!r.ok) throw new Error("Error " + r.status);
            cargarProductos();
        } catch (e) { Swal.fire('Error', 'No se pudo actualizar', 'error'); }
    };
});