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


    // CAJA RÁPIDA (VENTAS AL CONTADO)
    const modalEl = document.getElementById('modalVentaContado');
    const vcProducto = document.getElementById('vcProducto');
    const vcPrecio = document.getElementById('vcPrecio');
    const vcSugerencias = document.getElementById('vcSugerencias');
    const btnAgregarCarrito = document.getElementById('btnAgregarCarrito');
    const listaCarrito = document.getElementById('listaCarrito');
    const vcTotalCobrar = document.getElementById('vcTotalCobrar');
    const btnCobrarVenta = document.getElementById('btnCobrarVenta');
    const listaHistorialHoy = document.getElementById('listaHistorialHoy');
    const badgeTotalHoy = document.getElementById('badgeTotalHoy');

    const STORAGE_KEY = "ventasContadoNobel";
    const PRECIOS_COMIDA = [5, 7, 8, 10, 12];

    let productosCaja = [];
    let sugerenciasActuales = [];
    let indiceSeleccionado = -1;
    let verTodoElHistorial = true; // Muestra por defecto días y meses anteriores

    const esComida = (p) => normalizar(p && p.categoria) === "comida";

    // ---------- Ocultar el campo de precio  ----------
    if (vcPrecio) {
        const grupoPrecio = vcPrecio.closest('.input-group') || vcPrecio;
        let contenedor = grupoPrecio.parentElement;
        grupoPrecio.style.display = 'none';
        if (contenedor && vcProducto && !contenedor.contains(vcProducto) && contenedor.children.length === 1) {
            contenedor.style.display = 'none';
        }
        if (vcProducto) {
            const envoltura = vcProducto.parentElement;
            if (envoltura) {
                envoltura.style.flex = '1 1 100%';
                envoltura.style.width = '100%';
                envoltura.style.maxWidth = '100%';
            }
            vcProducto.placeholder = "";
        }
    }

    // ---------- Más espacio para el historial ----------
    function ampliarHistorial() {
        if (!listaHistorialHoy) return;
        const ancho = window.innerWidth;
        const celular = ancho < 768;

        const dialogo = modalEl ? modalEl.querySelector('.modal-dialog') : null;
        if (dialogo) dialogo.style.margin = celular ? '0.5rem' : '';

        const fila = listaHistorialHoy.closest('.row');
        const hijoDeFila = (el) => {
            while (el && el.parentElement !== fila) el = el.parentElement;
            return el;
        };
        if (fila && vcProducto) {
            const colHist = hijoDeFila(listaHistorialHoy);
            const colIzq = hijoDeFila(vcProducto);
            if (colHist && colIzq && colHist !== colIzq) {
                let wIzq, wHist;
                if (celular) { wIzq = '100%'; wHist = '100%'; }
                else if (ancho >= 992) { wIzq = '42%'; wHist = '58%'; }
                else { wIzq = '50%'; wHist = '50%'; }

                [[colIzq, wIzq], [colHist, wHist]].forEach(([col, w]) => {
                    col.style.flex = '0 0 auto';
                    col.style.width = w;
                    col.style.maxWidth = w;
                });
            }
        }

        const alto = celular ? '45vh' : 'calc(100vh - 240px)';
        let el = listaHistorialHoy;
        for (let i = 0; i < 4 && el && !el.classList.contains('modal-body'); i++) {
            const cs = getComputedStyle(el);
            if (['auto', 'scroll'].includes(cs.overflowY) || el.style.maxHeight || el.style.height) {
                el.style.maxHeight = alto;
                el.style.height = celular ? 'auto' : alto;
                el.style.overflowY = 'auto';
            }
            el = el.parentElement;
        }
    }

    window.addEventListener('resize', ampliarHistorial);

    // ---------- Utilidades ----------
    const getFechaHoyYMD = () => {
        const h = new Date();
        return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
    };

    const getHoraAhora = () => {
        const h = new Date();
        return `${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`;
    };

    const formatearFechaDMY = (ymd) => {
        const [a, m, d] = String(ymd || "").split("-");
        return (a && m && d) ? `${d}/${m}/${a}` : (ymd || "");
    };

    function normalizar(s) {
        return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    }

    const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const leerVentas = () => {
        try {
            const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
            return Array.isArray(data) ? data : [];
        } catch (e) {
            return [];
        }
    };

    const guardarVentas = (ventas) => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(ventas));
        } catch (e) {
            console.error("No se pudo guardar en el navegador", e);
        }
    };

    // ---------- Inventario ----------
    async function cargarProductosCaja() {
        if (productosCaja.length > 0) return;
        try {
            const res = await fetch('/api/productos');
            if (res.ok) productosCaja = await res.json();
        } catch (e) { console.error("No se pudo cargar el inventario"); }
    }
    cargarProductosCaja();

    function buscarProducto(txt) {
        const t = normalizar(txt);
        if (!t) return null;
        return productosCaja.find(p => normalizar(p.nombre) === t)
            || productosCaja.find(p => normalizar(p.nombre).startsWith(t))
            || productosCaja.find(p => normalizar(p.nombre).includes(t))
            || null;
    }


    function descomponerToken(tok) {
        let precioBracket = null;
        const mb = tok.match(/\[S\/\s*([\d.,]+)\s*\]/i);
        if (mb) {
            const v = parseFloat(mb[1].replace(",", "."));
            if (!isNaN(v) && v > 0) precioBracket = v;
        }

        let nombre = tok.replace(/\[S\/[^\]]*\]/gi, "").replace(/\[.*$/, "").trim();
        let qty = 1;
        let m = nombre.match(/^(\d{1,2})\s*[x*]\s*(.+)$/i) || nombre.match(/^(\d{1,2})\s+(.+)$/);
        if (m) {
            qty = parseInt(m[1], 10);
            nombre = m[2].trim();
        } else {
            m = nombre.match(/^(.+?)\s*[x*]\s*(\d{1,2})$/i);
            if (m) {
                nombre = m[1].trim();
                qty = parseInt(m[2], 10);
            }
        }
        if (qty < 1) qty = 1;
        return { nombre, qty, precioBracket };
    }

    const etiquetaProducto = (p, qty, precio) =>
        `${qty > 1 ? qty + "x " : ""}${p.nombre} [S/${(precio !== undefined && precio !== null ? precio : (parseFloat(p.precio) || 0)).toFixed(2)}]`;


    function parsearEntrada(texto) {
        const acumulado = new Map();

        texto.split("+").map(t => t.trim()).filter(Boolean).forEach(tok => {
            const { nombre, qty, precioBracket } = descomponerToken(tok);
            if (!nombre) return;

            const p = buscarProducto(nombre);
            const comida = !!p && esComida(p);
            let precioUnit = p ? (parseFloat(p.precio) || 0) : 0;
            if (comida && precioBracket) precioUnit = precioBracket;

            const clave = p
                ? normalizar(p.nombre) + (comida ? "|" + precioUnit.toFixed(2) : "")
                : "?" + normalizar(nombre);

            if (!acumulado.has(clave)) {
                acumulado.set(clave, {
                    producto: p ? p.nombre : nombre,
                    precioUnit: precioUnit,
                    cantidad: 0,
                    comida: comida,
                    ok: !!p && precioUnit > 0
                });
            }
            acumulado.get(clave).cantidad += qty;
        });

        return Array.from(acumulado.values()).map(i => ({ ...i, subtotal: i.precioUnit * i.cantidad }));
    }

    // ---------- Vista previa en vivo  ----------
    function actualizarVistaPrevia() {
        if (!listaCarrito) return;
        const items = parsearEntrada(vcProducto ? vcProducto.value : "");
        listaCarrito.innerHTML = "";
        let total = 0;

        if (items.length === 0) {
            listaCarrito.innerHTML = `<li class="list-group-item border-0 text-muted text-center small mt-4">
                <i class="bi bi-lightning-charge-fill d-block fs-3 mb-1"></i>
                <br>Presiona <b>Enter</b> para cobrar.</li>`;
            if (btnCobrarVenta) btnCobrarVenta.disabled = true;
        } else {
            items.forEach(item => {
                if (item.ok) total += item.subtotal;
                const li = document.createElement("li");
                li.className = "list-group-item d-flex justify-content-between align-items-center border-bottom border-light px-2 py-2";
                const nombreHtml = `${escapeHtml(item.producto)}${item.cantidad > 1 ? ` <span class="text-success">(${item.cantidad})</span>` : ""}${item.comida ? ` <small class="text-muted">· S/ ${item.precioUnit.toFixed(2)} c/u</small>` : ""}`;
                li.innerHTML = item.ok
                    ? `<div class="text-truncate me-2 fw-semibold" style="font-size: 0.95rem;">
                            <i class="bi bi-caret-right-fill text-success" style="font-size: 0.7rem;"></i> ${nombreHtml}
                       </div>
                       <span class="badge bg-success-subtle text-success border border-success-subtle">S/ ${item.subtotal.toFixed(2)}</span>`
                    : `<div class="text-truncate me-2 fw-semibold text-danger" style="font-size: 0.95rem;">
                            <i class="bi bi-question-circle-fill"></i> ${escapeHtml(item.producto)}
                       </div>
                       <span class="badge bg-danger-subtle text-danger border border-danger-subtle">no está en inventario</span>`;
                listaCarrito.appendChild(li);
            });
            if (btnCobrarVenta) btnCobrarVenta.disabled = items.some(i => !i.ok);
        }
        if (vcTotalCobrar) vcTotalCobrar.innerText = `S/ ${total.toFixed(2)}`;
    }

    // ---------- Registrar (Enter / botones): UNA venta con todos sus productos ----------
    function resumenTexto(items) {
        return items.map(i => `${i.producto}${i.cantidad > 1 ? ` (${i.cantidad})` : ""}`).join(" + ");
    }

    function registrarVenta() {
        const items = parsearEntrada(vcProducto.value);
        if (items.length === 0) {
            vcProducto.focus();
            return;
        }

        const malos = items.filter(i => !i.ok);
        if (malos.length > 0) {
            const nombres = malos.map(m => m.producto).join(", ");
            Swal.fire({ position: 'top-end', icon: 'warning', title: `No está en el inventario: ${nombres}`, showConfirmButton: false, timer: 2200, toast: true });
            vcProducto.focus();
            return;
        }

        const total = items.reduce((a, i) => a + i.subtotal, 0);
        const ventas = leerVentas();

        ventas.push({
            id: Date.now(),
            items: items.map(i => ({
                producto: i.producto,
                cantidad: i.cantidad,
                precioUnit: i.precioUnit,
                subtotal: i.subtotal,
                comida: i.comida
            })),
            producto: resumenTexto(items),
            precio: total,
            fecha: getFechaHoyYMD(),
            hora: getHoraAhora()
        });
        guardarVentas(ventas);

        vcProducto.value = "";
        cerrarSugerencias();
        actualizarVistaPrevia();
        cargarHistorialCajaHoy();
        vcProducto.focus();

        Swal.fire({ position: 'top-end', icon: 'success', title: `Cobrado S/ ${total.toFixed(2)}`, showConfirmButton: false, timer: 700, toast: true });
    }

    if (btnAgregarCarrito) btnAgregarCarrito.addEventListener("click", registrarVenta);
    if (btnCobrarVenta) btnCobrarVenta.addEventListener("click", registrarVenta);

    // ---------- Escritura continua con "+" ----------
    function partesEntrada(valor) {
        const pos = valor.lastIndexOf("+");
        const prefijo = valor.substring(0, pos + 1);
        const ultimo = valor.substring(pos + 1);
        const { nombre, qty, precioBracket } = descomponerToken(ultimo);
        return { prefijo, ultimo, texto: nombre, qty, precioBracket };
    }

    function construirValor(prefijo, producto, qty, precio) {
        const pre = prefijo.trim() ? prefijo.replace(/\s*$/, "") + " " : "";
        return pre + etiquetaProducto(producto, qty, precio) + " + ";
    }

    function cerrarSugerencias() {
        if (vcSugerencias) {
            vcSugerencias.style.display = "none";
            vcSugerencias.innerHTML = "";
        }
        sugerenciasActuales = [];
        indiceSeleccionado = -1;
    }

    function elegirProducto(producto, precio) {
        const { prefijo, qty } = partesEntrada(vcProducto.value);
        vcProducto.value = construirValor(prefijo, producto, qty, precio);
        cerrarSugerencias();
        vcProducto.focus();
        vcProducto.setSelectionRange(vcProducto.value.length, vcProducto.value.length);
        actualizarVistaPrevia();
    }

    function resaltarItem() {
        const lis = vcSugerencias.querySelectorAll('.dropdown-item');
        lis.forEach((a, k) => a.classList.toggle('active', k === indiceSeleccionado));
    }

    if (vcProducto && vcSugerencias) {
        vcProducto.addEventListener("input", (e) => {
            if (e.inputType === "insertText" && e.data === "+") {
                const cuerpo = vcProducto.value.replace(/\s*\+\s*$/, "");
                const { prefijo, texto, qty, precioBracket } = partesEntrada(cuerpo);
                const p = buscarProducto(texto);
                if (p) {
                    const precio = (esComida(p) && precioBracket) ? precioBracket : undefined;
                    vcProducto.value = construirValor(prefijo, p, qty, precio);
                } else if (texto) {
                    vcProducto.value = cuerpo + " + ";
                } else {
                    vcProducto.value = cuerpo;
                }
                vcProducto.setSelectionRange(vcProducto.value.length, vcProducto.value.length);
            }

            actualizarVistaPrevia();

            const { texto } = partesEntrada(vcProducto.value);
            if (texto.length === 0) {
                cerrarSugerencias();
                return;
            }

            const t = normalizar(texto);
            sugerenciasActuales = productosCaja.filter(p => normalizar(p.nombre).includes(t)).slice(0, 6);
            vcSugerencias.innerHTML = "";
            indiceSeleccionado = -1;

            if (sugerenciasActuales.length === 0) {
                vcSugerencias.style.display = "none";
                return;
            }

            vcSugerencias.style.display = "block";
            sugerenciasActuales.forEach(p => {
                const li = document.createElement("li");
                li.innerHTML = `
                    <a class="dropdown-item d-flex justify-content-between px-3 py-2" style="cursor: pointer;">
                        <span class="fw-bold">${escapeHtml(p.nombre)}</span>
                        <span class="badge bg-light text-dark border">S/ ${parseFloat(p.precio).toFixed(2)}</span>
                    </a>`;
                li.querySelector('.dropdown-item').addEventListener("mousedown", (ev) => {
                    ev.preventDefault();
                    elegirProducto(p);
                });

                if (esComida(p)) {
                    const fila = document.createElement("div");
                    fila.className = "px-3 pb-2 d-flex align-items-center gap-1 flex-wrap";
                    fila.innerHTML = `<small class="text-muted me-1">Precio:</small>`;
                    PRECIOS_COMIDA.forEach(valor => {
                        const b = document.createElement("button");
                        b.type = "button";
                        b.className = "btn btn-sm btn-outline-success py-0 px-2 fw-bold";
                        b.textContent = `S/${valor}`;
                        b.addEventListener("mousedown", (ev) => {
                            ev.preventDefault();
                            elegirProducto(p, valor);
                        });
                        fila.appendChild(b);
                    });
                    li.appendChild(fila);
                }
                vcSugerencias.appendChild(li);
            });
        });

        vcProducto.addEventListener("keydown", (e) => {
            const hayLista = vcSugerencias.style.display === "block" && sugerenciasActuales.length > 0;

            if (hayLista && e.key === "ArrowDown") {
                e.preventDefault();
                indiceSeleccionado = (indiceSeleccionado + 1) % sugerenciasActuales.length;
                resaltarItem();
            } else if (hayLista && e.key === "ArrowUp") {
                e.preventDefault();
                indiceSeleccionado = (indiceSeleccionado - 1 + sugerenciasActuales.length) % sugerenciasActuales.length;
                resaltarItem();
            } else if (hayLista && e.key === "Tab") {
                e.preventDefault();
                elegirProducto(sugerenciasActuales[indiceSeleccionado > -1 ? indiceSeleccionado : 0]);
            } else if (e.key === "Enter") {
                e.preventDefault();
                if (hayLista && indiceSeleccionado > -1) {
                    elegirProducto(sugerenciasActuales[indiceSeleccionado]);
                } else {
                    registrarVenta();
                }
            } else if (e.key === "Escape") {
                cerrarSugerencias();
            }
        });

        vcProducto.addEventListener("blur", () => setTimeout(cerrarSugerencias, 150));
    }

    if (modalEl) {
        modalEl.addEventListener('shown.bs.modal', async () => {
            ampliarHistorial();
            vcProducto.focus();
            actualizarVistaPrevia();
            await cargarHistorialCajaHoy();
            await cargarProductosCaja();
        });
    }

    // ---------- Historial del día + Días/Meses Anteriores (LocalStorage y Pagos MySQL) ----------
    function itemsDeVenta(v) {
        if (Array.isArray(v.items) && v.items.length > 0) return v.items;
        return [{ producto: v.producto, cantidad: v.cantidad || 1, precioUnit: v.precioUnit || v.precio, subtotal: v.precio, comida: false }];
    }

    async function cargarHistorialCajaHoy() {
        if (!listaHistorialHoy) return;
        const hoy = getFechaHoyYMD();

        // 1. Leemos ventas al contado en navegador
        const ventasLocal = leerVentas().map(v => ({
            ...v,
            origen: 'local',
            precioNum: parseFloat(v.precio) || 0
        }));

        // 2. Leemos también los pagos cobrados en MySQL (para ver y borrar cobros de días/meses anteriores)
        let pagosMySQL = [];
        try {
            const res = await fetch('/api/pagos/todos', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                pagosMySQL = data.map(p => ({
                    id: p.id,
                    origen: 'mysql',
                    producto: `${p.nombreUsuario || 'Cliente'} — ${String(p.concepto || 'Pago registrado').replace(/^\[AUTO\]\s*/, '')}`,
                    precioNum: parseFloat(p.monto) || 0,
                    fecha: p.fecha || hoy,
                    hora: p.metodo || 'Efectivo'
                }));
            }
        } catch (e) { }

        const todosLosRegistros = [...ventasLocal, ...pagosMySQL]
            .filter(r => verTodoElHistorial ? true : r.fecha === hoy)
            .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

        let sumatoria = 0;
        listaHistorialHoy.innerHTML = "";

        // Barra superior para alternar entre "Todos (Días/Meses anteriores)" y "Solo Hoy"
        const barraFiltro = document.createElement("li");
        barraFiltro.className = "list-group-item d-flex justify-content-between align-items-center border-0 pb-2 px-1 bg-transparent";
        barraFiltro.innerHTML = `
            <div class="btn-group btn-group-sm" role="group">
                <button type="button" class="btn ${verTodoElHistorial ? 'btn-success' : 'btn-outline-secondary'}" onclick="cambiarVistaHistorialCaja(true)">
                    <i class="bi bi-calendar-range me-1"></i>Todos los días/meses
                </button>
                <button type="button" class="btn ${!verTodoElHistorial ? 'btn-success' : 'btn-outline-secondary'}" onclick="cambiarVistaHistorialCaja(false)">
                    Solo Hoy
                </button>
            </div>
        `;
        listaHistorialHoy.appendChild(barraFiltro);

        if (todosLosRegistros.length === 0) {
            listaHistorialHoy.innerHTML += `<li class="list-group-item text-center text-muted border-0 mt-4"><i class="bi bi-journal-x d-block fs-2 mb-2"></i>No hay registros ${verTodoElHistorial ? 'en ningún mes' : 'hoy'}</li>`;
        } else {
            todosLosRegistros.forEach(reg => {
                sumatoria += reg.precioNum;

                let detalle = escapeHtml(reg.producto);
                if (reg.origen === 'local') {
                    detalle = itemsDeVenta(reg).map(i => {
                        const cant = i.cantidad > 1 ? ` <span class="text-success">(${i.cantidad})</span>` : "";
                        const precio = i.comida ? ` <small class="text-muted fw-normal">S/${(parseFloat(i.precioUnit) || 0).toFixed(2)}</small>` : "";
                        return `${escapeHtml(i.producto)}${cant}${precio}`;
                    }).join(' <span class="text-muted">+</span> ');
                }

                const etiquetaTipo = reg.origen === 'mysql' ? 'Pago en Cuenta' : 'Contado';

                const li = document.createElement("li");
                li.className = "list-group-item d-flex justify-content-between align-items-center py-3 border-bottom px-2";
                li.innerHTML = `
                    <div class="me-2">
                        <div class="fw-bold" style="font-size: 0.95rem;">${detalle}</div>
                        <div class="text-muted small">
                            <i class="bi bi-check2-all text-success"></i> ${etiquetaTipo} ·
                            <i class="bi bi-calendar3"></i> ${formatearFechaDMY(reg.fecha)} ·
                            <i class="bi bi-clock"></i> ${escapeHtml(reg.hora || '')}
                        </div>
                    </div>
                    <div class="d-flex align-items-center flex-shrink-0">
                        <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2" style="font-size: 0.95rem;">+ S/ ${reg.precioNum.toFixed(2)}</span>
                        <button type="button" class="btn btn-sm btn-link text-danger ms-2 p-0" title="Eliminar registro" onclick="eliminarRegistroCaja('${reg.origen}', ${reg.id})">
                            <i class="bi bi-trash3-fill"></i>
                        </button>
                    </div>
                `;
                listaHistorialHoy.appendChild(li);
            });
        }

        if (badgeTotalHoy) {
            badgeTotalHoy.innerText = `S/ ${sumatoria.toFixed(2)}`;
        }
    }

    window.cambiarVistaHistorialCaja = (verTodos) => {
        verTodoElHistorial = verTodos;
        cargarHistorialCajaHoy();
    };

    window.eliminarRegistroCaja = async (origen, id) => {
        const r = await Swal.fire({
            title: '¿Eliminar este cobro?',
            text: 'Se descontará inmediatamente del Reporte Financiero.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        });
        if (r.isConfirmed) {
            if (origen === 'mysql') {
                await fetch(`/api/pagos/${id}`, { method: 'DELETE' });
            } else {
                guardarVentas(leerVentas().filter(v => String(v.id) !== String(id)));
            }
            await cargarHistorialCajaHoy();
        }
    };

    // Carga inicial
    actualizarVistaPrevia();
    cargarHistorialCajaHoy();
});