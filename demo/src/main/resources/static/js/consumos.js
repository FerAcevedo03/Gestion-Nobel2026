// Utilidad para saber en qué semana del mes cae una fecha (Semana 1, 2, 3...)
function obtenerSemanaDelMes(fechaObj) {
    let primerDia = new Date(fechaObj.getFullYear(), fechaObj.getMonth(), 1);
    let ajuste = primerDia.getDay() === 0 ? 6 : primerDia.getDay() - 1;
    return Math.ceil((fechaObj.getDate() + ajuste) / 7);
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS_CORTOS = ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'];

// Datos del Yape
const YAPE_TITULAR = 'ROSA RO***';
const YAPE_QR_URL = 'yape.png';

// Funciones flecha para limpiar textos
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = n => 'S/ ' + (parseFloat(n) || 0).toFixed(2);
const suma = arr => arr.reduce((acc, r) => acc + (parseFloat(r.precio) || 0), 0);
const capitalizar = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const normalizar = s => (s || '').toString().trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
const fechaCorta = f => { const [y, m, d] = String(f).split('-'); return (y && m && d) ? `${d}/${m}/${y}` : f; };


let iconosVisuales = {
    "comida": "🍛", "bebida": "🥤", "pan": "🥖", "galleta": "🍪", "keke": "🧁",
    "postre": "🍮", "dulce": "🍬", "snack": "🍟", "utiles": "✏️", "otro": "📦"
};

// Lee la categoría o parte del nombre
function obtenerVisual(catReal, nombreProd) {
    let c = (catReal || "").toLowerCase();
    for (let k in iconosVisuales) {
        if (c.includes(k)) return { emoji: iconosVisuales[k] };
    }
    let n = (nombreProd || "").toLowerCase();
    if (n.includes('arroz') || n.includes('pollo') || n.includes('menu') || n.includes('menú')) return { emoji: "🍛" };
    if (n.includes('agua') || n.includes('jugo') || n.includes('gaseosa') || n.includes('chicha')) return { emoji: "🥤" };
    if (n.includes('pan') || n.includes('empanada') || n.includes('triple') || n.includes('hamburguesa')) return { emoji: "🥖" };
    if (n.includes('galleta') || n.includes('morocha') || n.includes('oreo')) return { emoji: "🍪" };
    if (n.includes('keke') || n.includes('queque') || n.includes('torta')) return { emoji: "🧁" };
    if (n.includes('chupetin') || n.includes('caramelo') || n.includes('chocolate')) return { emoji: "🍬" };
    return { emoji: "📦" };
}

// Este bloque desarma el string concatenado de consumos para poder procesarlo
function parsearConsumo(nombre) {
    let texto = (nombre || '').trim();
    let mult = 1;

    // si alguien guardó algo con el formato viejo
    const legacy = texto.match(/\s*\(x(\d+)\)\s*$/i);
    if (legacy) { mult = parseInt(legacy[1]) || 1; texto = texto.slice(0, legacy.index).trim(); }

    const items = [];
    texto.split('+').map(s => s.trim()).filter(Boolean).forEach(parte => {
        let nom = parte, qty = 1;
        const m = parte.match(/^(.*?)\s*\((\d+)\)$/);
        if (m) { nom = m[1].trim(); qty = parseInt(m[2]) || 1; }
        items.push({ nombre: nom, qty: qty * mult });
    });
    return items;
}

// Une productos repetidos para que no salgan separados en el historial
function sumarItems(lista) {
    const out = [];
    lista.forEach(it => {
        const ex = out.find(o => normalizar(o.nombre) === normalizar(it.nombre));
        if (ex) ex.qty += it.qty; else out.push({ ...it });
    });
    return out;
}

function construirNombre(items) {
    return items.map(i => i.qty > 1 ? `${i.nombre} (${i.qty})` : i.nombre).join(' + ');
}

// Precarga la imagen del QR
async function cargarImagenDataURL(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const blob = await res.blob();
        const dataUrl = await new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(fr.result);
            fr.onerror = reject;
            fr.readAsDataURL(blob);
        });
        const dims = await new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
            img.onerror = () => resolve(null);
            img.src = dataUrl;
        });
        return dims ? { dataUrl, w: dims.w, h: dims.h } : null;
    } catch (e) {
        return null;
    }
}

// Función principal de arranque
(async function iniciarConsumo() {
    const params = new URLSearchParams(window.location.search);

    // Recuperamos los datos de la URL o usamos los de sessionStorage por si se recargó la página
    let nombreUsuario = params.get("nombre") || sessionStorage.getItem("ultimo_cliente_nombre") || "";
    let rolUsuario = (params.get("rol") || sessionStorage.getItem("ultimo_cliente_rol") || "alumnos").toLowerCase();
    let telefonoUsuario = params.get("telefono") || sessionStorage.getItem("ultimo_cliente_telefono") || "";

    // Si entran por URL directa sin datos, intentamos jalar el primer alumno para que no rompa la app
    if (!nombreUsuario) {
        try {
            const res = await fetch('/api/alumnos');
            if (res.ok) {
                const lista = await res.json();
                if (lista.length > 0) {
                    nombreUsuario = `${lista[0].nombre || ''} ${lista[0].apellido || ''}`.trim();
                    rolUsuario = "alumnos";
                    telefonoUsuario = lista[0].telefono || "";
                }
            }
        } catch (e) { }
    }

    if (!nombreUsuario) nombreUsuario = "Cliente General";

    // Guardamos en sesión por seguridad
    sessionStorage.setItem("ultimo_cliente_nombre", nombreUsuario);
    sessionStorage.setItem("ultimo_cliente_rol", rolUsuario);
    sessionStorage.setItem("ultimo_cliente_telefono", telefonoUsuario);

    // Mapeo de elementos de la interfaz
    const nombrePersonaEl = document.getElementById("nombrePersona");
    const etiquetaRolEl = document.getElementById("etiquetaRol");
    const avatarFondoEl = document.getElementById("avatarFondo");
    const btnVolver = document.getElementById("btnVolver");

    // Paleta de colores para cada rol
    const mapaRoles = {
        "alumnos": { texto: "ALUMNO", color: "#ffc107", icono: '<i class="bi bi-mortarboard-fill text-dark fs-5"></i>' },
        "profesores": { texto: "DOCENTE", color: "#0d6efd", icono: '<i class="bi bi-person-workspace text-white fs-5"></i>' },
        "administrativos": { texto: "ADMINISTRATIVO", color: "#198754", icono: '<i class="bi bi-person-badge-fill text-white fs-5"></i>' }
    };

    const infoRol = mapaRoles[rolUsuario] || { texto: rolUsuario.toUpperCase(), color: "#0d6efd", icono: "👤" };

    if (nombrePersonaEl) {
        nombrePersonaEl.textContent = nombreUsuario;
        nombrePersonaEl.title = nombreUsuario;
    }
    if (etiquetaRolEl) etiquetaRolEl.textContent = infoRol.texto;
    if (avatarFondoEl) {
        avatarFondoEl.style.backgroundColor = infoRol.color;
        avatarFondoEl.innerHTML = infoRol.icono;
    }

    if (btnVolver) {
        btnVolver.onclick = () => {
            const destino = ['alumnos', 'profesores', 'administrativos'].includes(rolUsuario) ? `${rolUsuario}.html` : 'index.html';
            window.location.href = destino;
        };
    }

    // Nodos principales del DOM
    const inputProducto = document.getElementById("inputProducto");
    const inputCantidad = document.getElementById("inputCantidad");
    const listaSugerencias = document.getElementById("listaSugerencias");
    const fechaConsumo = document.getElementById("fechaConsumo");
    const formConsumo = document.getElementById("formConsumo");
    const tablaConsumos = document.getElementById("tablaConsumos");
    const totalAcumulado = document.getElementById("totalAcumulado");
    const mesFiltro = document.getElementById("mesFiltro");
    const textoMesVisual = document.getElementById("textoMesVisual");
    const listaMesesUI = document.getElementById("listaMesesUI");
    const tituloEstadoMes = document.getElementById("tituloEstadoMes");
    const estadoCuentaMesVisual = document.getElementById("estadoCuentaMesVisual");
    const contenedorHistorialPagos = document.getElementById("contenedorHistorialPagos");
    const listaPagosVisual = document.getElementById("listaPagosVisual");
    const inputBusquedaTabla = document.getElementById("inputBusquedaTabla");

    let historialConsumos = [];
    let historialPagos = [];
    let productosDB = [];

    // Estilo inyectado para que el item del autocompletado se ilumine al usar las flechitas del teclado
    const estiloSug = document.createElement('style');
    estiloSug.textContent = `
        #listaSugerencias .dropdown-item.active { background-color: #0d6efd; color: #fff; }
        #listaSugerencias .dropdown-item.active .text-body-emphasis { color: #fff !important; }`;
    document.head.appendChild(estiloSug);

    const mesDe = (fecha) => new Date(fecha + 'T00:00:00').getMonth();
    const mesPagoDe = (p) => (p.mesAplicado !== undefined && p.mesAplicado !== null) ? Number(p.mesAplicado) : mesDe(p.fecha);
    const mesSel = () => mesFiltro.value === "todos" ? "todos" : Number(mesFiltro.value);

    // Calculadora principal: saca la cuenta de todo lo consumido vs lo pagado para mostrar el saldo real
    function resumenPeriodo(mes) {
        const cons = mes === "todos" ? historialConsumos : historialConsumos.filter(r => mesDe(r.fecha) === mes);
        const pags = mes === "todos" ? historialPagos : historialPagos.filter(p => mesPagoDe(p) === mes);
        const total = suma(cons);
        const tachado = suma(cons.filter(r => r.pagado));

        // Cuidado aquí: evitamos sumar 2 veces los pagos automáticos [AUTO] que se generan al tachar un item
        const abonosLibres = pags.filter(p => !String(p.concepto || '').startsWith('[AUTO]'))
            .reduce((acc, p) => acc + (parseFloat(p.monto) || 0), 0);
        const abonosTotales = pags.reduce((acc, p) => acc + (parseFloat(p.monto) || 0), 0);

        const cancelado = Math.max(tachado + abonosLibres, abonosTotales);
        return {
            cons, pags, total, tachado, abonos: abonosTotales, cancelado,
            pendiente: Math.max(0, total - cancelado),
            aFavor: Math.max(0, cancelado - total)
        };
    }

    // Modal reutilizable para preguntar Efectivo / Yape cada vez que se tacha una cuenta
    async function preguntarMetodoCobro(tituloModal, htmlDetalle) {
        const res = await Swal.fire({
            title: tituloModal,
            html: `
                <div class="mb-2" style="font-size: 1.05rem;">${htmlDetalle}</div>
                <div class="mt-3 fw-semibold" style="font-size: 1.05rem;">¿Cómo te pagaron?</div>
            `,
            icon: 'question',
            showDenyButton: true,
            showCancelButton: true,
            confirmButtonColor: '#198754',
            denyButtonColor: '#742384',
            cancelButtonColor: '#6c757d',
            confirmButtonText: '<i class="bi bi-cash-coin me-1"></i> Efectivo',
            denyButtonText: '<i class="bi bi-qr-code me-1"></i> Yape',
            cancelButtonText: 'Cancelar'
        });
        if (res.isConfirmed) return 'Efectivo';
        if (res.isDenied) return 'Yape';
        return null;
    }

    // Guarda el historial de pagos automáticos al tachar semanas o meses completos
    async function registrarPagoEnHistorial(monto, metodo, mesNum, conceptoVisible) {
        const hoyISO = new Date().toISOString().split('T')[0];
        const res = await fetch('/api/pagos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nombreUsuario: nombreUsuario,
                monto: monto,
                fecha: hoyISO,
                metodo: metodo,
                mesAplicado: String(mesNum),
                concepto: `[AUTO] ${conceptoVisible}`
            })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
    }

    // Configuramos Flatpickr para que los calendarios salgan en español y bonitos
    function cambiarMesVista(m) {
        if (!mesFiltro || isNaN(m)) return;
        if (mesFiltro.value === String(m)) return;
        mesFiltro.value = String(m);
        mesFiltro.dispatchEvent(new Event('change'));
    }
    const opcionesCalendario = {
        locale: "es", defaultDate: "today", disableMobile: true,
        altInput: true, altFormat: "d-m-Y", dateFormat: "Y-m-d",
        onChange: (fechas) => { if (fechas.length) cambiarMesVista(fechas[0].getMonth()); }
    };
    if (fechaConsumo && window.flatpickr) flatpickr(fechaConsumo, opcionesCalendario);
    if (fechaAbono && window.flatpickr) flatpickr(fechaAbono, opcionesCalendario);

    // Escucha el cambio de mes en el filtro superior
    if (mesFiltro) {
        mesFiltro.value = new Date().getMonth().toString();
        if (textoMesVisual && mesFiltro.options[mesFiltro.selectedIndex]) {
            textoMesVisual.textContent = mesFiltro.options[mesFiltro.selectedIndex].text;
        }
        mesFiltro.addEventListener("change", () => {
            if (textoMesVisual) textoMesVisual.textContent = mesFiltro.options[mesFiltro.selectedIndex].text;
            renderizarConsumos();
            recalcularSaldoGlobal();
            renderizarListaPagos();
        });
    }

    if (listaMesesUI) {
        listaMesesUI.addEventListener("click", (e) => {
            let item = e.target.closest(".dropdown-item");
            if (!item) return;
            e.preventDefault();
            mesFiltro.value = item.getAttribute("data-val");
            mesFiltro.dispatchEvent(new Event('change'));
        });
    }

    // Filtro instantáneo de la tabla
    if (inputBusquedaTabla) {
        inputBusquedaTabla.addEventListener("input", renderizarConsumos);
    }

    // Disparamos la carga inicial de todos los datos desde Spring Boot (Promise.all para que sea más rápido)
    async function cargarTodo() {
        try {
            const [prodRes, consRes, pagRes] = await Promise.all([
                fetch('/api/productos').catch(() => ({ ok: false })),
                fetch(`/api/consumos/usuario?nombre=${encodeURIComponent(nombreUsuario)}`).catch(() => ({ ok: false })),
                fetch(`/api/pagos/usuario?nombre=${encodeURIComponent(nombreUsuario)}`).catch(() => ({ ok: false }))
            ]);

            if (prodRes.ok) productosDB = await prodRes.json();
            if (consRes.ok) historialConsumos = await consRes.json();
            if (pagRes.ok) historialPagos = await pagRes.json();

            // Si por algún motivo perdimos el teléfono, hacemos un doble check a la BD original del rol
            if (!telefonoUsuario && ['alumnos', 'profesores', 'administrativos'].includes(rolUsuario)) {
                const resPersonas = await fetch(`/api/${rolUsuario}`).catch(() => ({ ok: false }));
                if (resPersonas.ok) {
                    const listaP = await resPersonas.json();
                    const encontrado = listaP.find(p => `${p.nombre || ''} ${p.apellido || ''}`.trim().toLowerCase() === nombreUsuario.toLowerCase());
                    if (encontrado && encontrado.telefono) {
                        telefonoUsuario = encontrado.telefono;
                        sessionStorage.setItem("ultimo_cliente_telefono", telefonoUsuario);
                    }
                }
            }

            historialConsumos.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
            historialPagos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

            renderizarConsumos();
            recalcularSaldoGlobal();
            renderizarListaPagos();
        } catch (e) {
            console.error("Error cargando la data de MySQL:", e);
        }
    }

    await cargarTodo();

    async function guardarConsumoApi(obj) {
        const res = await fetch('/api/consumos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(obj)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res;
    }

    // Lógica del autocompletado del input de productos
    if (inputProducto) {
        let sugerenciasActuales = [];
        let indiceActivo = -1;

        const cerrarSugerencias = () => {
            listaSugerencias.classList.remove("show");
            indiceActivo = -1;
        };

        function marcarActivo(i) {
            const lis = listaSugerencias.querySelectorAll('li');
            lis.forEach((li, k) => li.querySelector('.dropdown-item').classList.toggle('active', k === i));
            if (lis[i]) lis[i].scrollIntoView({ block: 'nearest' });
            indiceActivo = i;
        }

        // Al seleccionar, mantenemos el signo "+" por si quiere registrar 2 cosas al mismo tiempo
        function seleccionarProducto(n) {
            let p = inputProducto.value.split("+");
            p[p.length - 1] = ` ${n} `;
            inputProducto.value = p.join("+").trim() + " + ";
            cerrarSugerencias();
            inputProducto.focus();
        }

        inputProducto.addEventListener("input", () => {
            let val = inputProducto.value.toLowerCase();
            let partes = val.split("+");
            let ult = partes[partes.length - 1].trim();
            listaSugerencias.innerHTML = "";
            indiceActivo = -1;
            sugerenciasActuales = [];

            if (ult.length > 0) {
                sugerenciasActuales = productosDB.filter(p => (p.nombre || "").toLowerCase().includes(ult));
                if (sugerenciasActuales.length > 0) {
                    listaSugerencias.classList.add("show");
                    sugerenciasActuales.forEach(p => {
                        let li = document.createElement("li");
                        let visual = obtenerVisual(p.categoria, p.nombre);
                        li.innerHTML = `
                            <a class="dropdown-item d-flex justify-content-between align-items-center py-2 px-3" href="#">
                                <div class="d-flex align-items-center">
                                    <span class="fs-4 me-2 lh-1">${visual.emoji}</span>
                                    <span class="fw-bold text-body-emphasis">${esc(p.nombre)}</span>
                                </div>
                                <span class="badge bg-light border text-dark fs-6 ms-3">S/ ${parseFloat(p.precio).toFixed(2)}</span>
                            </a>`;
                        li.onmousedown = (e) => { e.preventDefault(); seleccionarProducto(p.nombre); };
                        listaSugerencias.appendChild(li);
                    });
                } else {
                    cerrarSugerencias();
                }
            } else {
                cerrarSugerencias();
            }
        });

        inputProducto.addEventListener("keydown", (e) => {
            const abierta = listaSugerencias.classList.contains("show");

            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                if (!abierta && inputProducto.value.trim()) {
                    inputProducto.dispatchEvent(new Event('input'));
                }
                const total = sugerenciasActuales.length;
                if (!total) return;
                e.preventDefault();
                if (e.key === 'ArrowDown') marcarActivo(indiceActivo + 1 >= total ? 0 : indiceActivo + 1);
                else marcarActivo(indiceActivo - 1 < 0 ? total - 1 : indiceActivo - 1);
            } else if ((e.key === 'Enter' || e.key === 'Tab') && abierta && indiceActivo >= 0) {
                e.preventDefault();
                seleccionarProducto(sugerenciasActuales[indiceActivo].nombre);
            } else if (e.key === 'Escape' && abierta) {
                e.preventDefault();
                cerrarSugerencias();
            }
        });

        inputProducto.addEventListener("blur", () => {
            setTimeout(cerrarSugerencias, 180);
        });
    }

    // Cuando el usuario presiona "Agregar" para cobrar un nuevo consumo
    if (formConsumo) {
        formConsumo.onsubmit = async (e) => {
            e.preventDefault();
            let prodTexto = inputProducto.value.trim().replace(/\+\s*$/, "").trim();
            if (!prodTexto) return;

            let cant = Math.max(1, parseInt(inputCantidad.value) || 1);

            if (productosDB.length === 0) {
                return Swal.fire('Inventario no disponible', 'Revisa que el servidor esté encendido.', 'error');
            }

            const textos = prodTexto.split("+").map(s => s.trim()).filter(Boolean);
            const encontrados = [];
            const noEncontrados = [];

            // Verificamos que lo ingresado exista en el Inventario para evitar errores tipográficos
            textos.forEach(t => {
                const prod = productosDB.find(p => normalizar(p.nombre) === normalizar(t));
                if (prod) encontrados.push(prod); else noEncontrados.push(t);
            });

            if (noEncontrados.length > 0) {
                return Swal.fire({
                    icon: 'warning',
                    title: 'Producto no registrado',
                    html: `${noEncontrados.map(n => `<b>${esc(n)}</b>`).join(', ')} ${noEncontrados.length > 1 ? 'no están' : 'no está'} en el inventario.<br>
                           Agrégalo primero en la pestaña de <b>Productos</b>.`,
                    confirmButtonText: 'Entendido'
                });
            }

            const nuevosItems = sumarItems(encontrados.map(p => ({ nombre: p.nombre, qty: cant })));
            const precioNuevo = encontrados.reduce((acc, p) => acc + (parseFloat(p.precio) || 0) * cant, 0);
            const fechaFinal = fechaConsumo.value || new Date().toISOString().split('T')[0];

            const existente = historialConsumos.find(r => r.fecha === fechaFinal && !r.pagado);

            try {
                if (existente) {
                    // Si ya compró algo en este día, lo sumamos al mismo registro para no hacer spam en la tabla
                    const itemsFusionados = sumarItems([...parsearConsumo(existente.productoNombre), ...nuevosItems]);
                    await guardarConsumoApi({
                        ...existente,
                        productoNombre: construirNombre(itemsFusionados),
                        precio: (parseFloat(existente.precio) || 0) + precioNuevo
                    });
                } else {
                    await guardarConsumoApi({
                        nombreUsuario: nombreUsuario,
                        fecha: fechaFinal,
                        productoNombre: construirNombre(nuevosItems),
                        precio: precioNuevo,
                        pagado: false
                    });
                }
                inputProducto.value = "";
                inputCantidad.value = "1";
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: existente ? 'Sumado al consumo del día' : 'Consumo agregado', showConfirmButton: false, timer: 1800 });
                cargarTodo(); // Forzamos actualización visual
            } catch (err) {
                Swal.fire('Error', 'Hubo un error de red al intentar guardar.', 'error');
            }
        };
    }

    // Actualiza la tarjeta visual del Resumen Mensual (Deudas, a Favor, Pagado al Día)
    function recalcularSaldoGlobal() {
        if (!estadoCuentaMesVisual) return;
        const mes = mesSel();

        tituloEstadoMes.innerHTML = mes === "todos"
            ? "ESTADO HISTÓRICO"
            : `ESTADO: ${mesFiltro.options[mesFiltro.selectedIndex].text.toUpperCase()}`;

        const r = resumenPeriodo(mes);
        const deudaActiva = r.pendiente;
        const tPagos = r.cancelado;
        const saldoFinal = r.aFavor - r.pendiente;

        let badgeHTML = saldoFinal < -0.01
            ? `<span class="badge bg-danger px-4 py-2 rounded-pill shadow-sm fs-6"><i class="bi bi-exclamation-triangle-fill me-1"></i> FALTA PAGAR: S/ ${Math.abs(saldoFinal).toFixed(2)}</span>`
            : (saldoFinal > 0.01
                ? `<span class="badge bg-success px-4 py-2 rounded-pill shadow-sm fs-6"><i class="bi bi-gift-fill me-1"></i> A FAVOR: S/ ${saldoFinal.toFixed(2)}</span>`
                : `<span class="badge bg-secondary px-4 py-2 rounded-pill shadow-sm fs-6"><i class="bi bi-shield-check me-1"></i> PAGADO AL DÍA</span>`);

        const mesTarget = mes === "todos" ? new Date().getMonth() : mes;
        const consMesTarget = historialConsumos.filter(x => mesDe(x.fecha) === mesTarget);
        const pendMesTarget = suma(consMesTarget.filter(x => !x.pagado));
        const mesCompletamentePagado = consMesTarget.length > 0 && consMesTarget.every(x => x.pagado);

        let botonMesCompletoHTML = '';
        if (consMesTarget.length > 0) {
            botonMesCompletoHTML = mesCompletamentePagado
                ? `<div class="mt-2"><button type="button" class="btn btn-sm btn-success rounded-pill fw-bold shadow-sm px-3 py-1" onclick="window.pagarMesCompleto(${mesTarget})"><i class="bi bi-check-all me-1"></i> Mes Completo Pagado (Deshacer)</button></div>`
                : `<div class="mt-2"><button type="button" class="btn btn-sm btn-warning rounded-pill fw-bold shadow-sm px-3 py-2 text-dark" onclick="window.pagarMesCompleto(${mesTarget})"><i class="bi bi-cash-stack me-1"></i> Pagar Todo el Mes (${money(pendMesTarget)})</button></div>`;
        }

        estadoCuentaMesVisual.innerHTML = `
            <div class="d-inline-flex bg-white px-4 py-3 rounded-4 shadow-sm border border-light mb-3 w-100 justify-content-center" style="max-width: 360px;">
                <div class="pe-4 border-end w-50 text-center">
                    <span class="d-block text-muted" style="font-size: 0.75rem; font-weight: 800;">PAGO PENDIENTE:</span>
                    <span class="fw-bold text-danger lh-1" style="font-size: 1.4rem;">S/ ${deudaActiva.toFixed(2)}</span>
                </div>
                <div class="ps-4 w-50 text-center">
                    <span class="d-block text-muted" style="font-size: 0.75rem; font-weight: 800;">CANCELÓ:</span>
                    <span class="fw-bold text-success lh-1" style="font-size: 1.4rem;">S/ ${tPagos.toFixed(2)}</span>
                </div>
            </div>
            <div class="text-center mt-1">${badgeHTML}</div>
            ${botonMesCompletoHTML}`;

        if (totalAcumulado) totalAcumulado.textContent = `S/ ${deudaActiva.toFixed(2)}`;
    }

    // Pinta la tabla principal donde están los dias y semanas de consumo
    function renderizarConsumos() {
        if (!tablaConsumos) return;
        tablaConsumos.innerHTML = "";
        const mes = mesSel();
        const textoBuscar = inputBusquedaTabla ? inputBusquedaTabla.value.toLowerCase().trim() : "";

        const filtrados = historialConsumos.filter(r => {
            const cumpleMes = mes === "todos" || mesDe(r.fecha) === mes;
            const cumpleTexto = !textoBuscar || (r.productoNombre || "").toLowerCase().includes(textoBuscar);
            return cumpleMes && cumpleTexto;
        });

        if (filtrados.length === 0) {
            tablaConsumos.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4 fs-5">No se encontraron consumos registrados en este periodo.</td></tr>';
            return;
        }

        // Agrupamos en memoria todos los días según en qué semana cayeron
        const grupos = [];
        const mapa = {};
        filtrados.forEach(r => {
            const f = new Date(r.fecha + 'T00:00:00');
            const m = f.getMonth();
            const s = obtenerSemanaDelMes(f);
            const k = `${m}_${s}`;
            if (!mapa[k]) { mapa[k] = { mes: m, sem: s, items: [] }; grupos.push(mapa[k]); }
            mapa[k].items.push(r);
        });

        grupos.forEach(g => {
            const completa = historialConsumos.filter(r => {
                const f = new Date(r.fecha + 'T00:00:00');
                return f.getMonth() === g.mes && obtenerSemanaDelMes(f) === g.sem;
            });
            const pendienteSemana = suma(completa.filter(r => !r.pagado));
            const semanaPagada = completa.length > 0 && completa.every(r => r.pagado);
            const titulo = mes === "todos"
                ? `${MESES[g.mes].toUpperCase()} · SEMANA 0${g.sem}`
                : `SEMANA 0${g.sem}`;

            // Pinta la cabecera separadora celeste de la semana
            const trSemana = document.createElement("tr");
            trSemana.innerHTML = `
                <td colspan="4" class="py-2 ps-3 pe-3" style="background-color: var(--bs-primary-bg-subtle, #f0f7ff); box-shadow: inset 4px 0 0 #6c757d;">
                    <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                        <div class="d-flex align-items-center gap-2">
                            <i class="bi bi-calendar3 text-primary"></i>
                            <span class="fw-bold text-primary" style="font-size: 0.95rem;">${titulo}</span>
                            <span class="badge rounded-pill ${semanaPagada ? 'bg-success' : 'bg-danger'}">${money(pendienteSemana)}</span>
                        </div>
                        ${semanaPagada
                    ? `<button class="btn btn-sm btn-success rounded-pill fw-bold shadow-sm px-3" onclick="window.pagarSemana(${g.mes},${g.sem})" title="Click para deshacer"><i class="bi bi-check-circle-fill me-1"></i> Semana pagada</button>`
                    : `<button class="btn btn-sm btn-warning rounded-pill fw-bold shadow-sm px-3" onclick="window.pagarSemana(${g.mes},${g.sem})"><i class="bi bi-cash-coin me-1"></i> Pagar y Tachar</button>`}
                    </div>
                </td>`;
            tablaConsumos.appendChild(trSemana);

            // Pinta cada ítem de esa semana en específico
            g.items.forEach(r => {
                const fObj = new Date(r.fecha + 'T00:00:00');
                const fTexto = capitalizar(fObj.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }));
                const tachado = r.pagado ? 'text-decoration-line-through opacity-50' : '';

                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td class="ps-4 text-muted ${tachado}">${fTexto}</td>
                    <td class="fw-bold fs-6 ${tachado}">${esc(r.productoNombre)}</td>
                    <td class="text-center fw-bold fs-6 ${tachado}">${money(r.precio)}</td>
                    <td class="text-center text-nowrap">
                        <div class="d-inline-flex gap-1">
                            <button class="btn btn-sm ${r.pagado ? 'btn-success' : 'btn-outline-success'}" onclick="window.alternarPagado(${r.id})" title="${r.pagado ? 'Quitar tachado' : 'Marcar como pagado'}"><i class="bi bi-cash-coin"></i></button>
                            <button class="btn btn-sm btn-outline-primary" onclick="window.editarRegistro(${r.id})" title="Editar"><i class="bi bi-pencil-square"></i></button>
                            <button class="btn btn-sm btn-outline-danger" onclick="window.eliminarRegistro(${r.id})" title="Eliminar"><i class="bi bi-x-lg"></i></button>
                        </div>
                    </td>`;
                tablaConsumos.appendChild(tr);
            });
        });
    }

    // Pinta el panel lateral derecho con el "Voucher" o abonos guardados
    function renderizarListaPagos() {
        if (!listaPagosVisual || !contenedorHistorialPagos) return;
        const mes = mesSel();
        const pFiltrados = mes === "todos" ? historialPagos : historialPagos.filter(p => mesPagoDe(p) === mes);

        listaPagosVisual.innerHTML = "";
        if (pFiltrados.length === 0) {
            contenedorHistorialPagos.classList.add("d-none");
            return;
        }
        contenedorHistorialPagos.classList.remove("d-none");

        const h6 = contenedorHistorialPagos.querySelector('h6');
        if (h6) h6.innerHTML = `<i class="bi bi-clock-history me-1"></i> HISTORIAL DE PAGOS ${mes === "todos" ? "(TODOS LOS MESES)" : "EN ESTE MES"}:`;

        pFiltrados.forEach(p => {
            const esYape = normalizar(p.metodo) === 'yape';
            const colorMetodo = esYape ? '#742384' : '#198754';
            const iconoMetodo = esYape ? 'bi-qr-code' : 'bi-cash-coin';
            const fechaTxt = String(p.fecha || '').split('-').reverse().join('-');

            // Ocultamos la etiqueta "[AUTO]" al cliente, solo la usamos internamente en el código
            const concepto = String(p.concepto || '').replace(/^[AUTO]\s*/, '').trim();

            const li = document.createElement("li");
            li.className = "list-group-item d-flex align-items-center gap-3 px-3 py-3";
            li.innerHTML = `
                <div class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 text-white" style="width: 44px; height: 44px; background-color: ${colorMetodo};">
                    <i class="bi ${iconoMetodo} fs-5"></i>
                </div>
                <div class="flex-grow-1">
                    <div class="d-flex align-items-center gap-2">
                        <span class="fw-bold fs-6">${money(p.monto)}</span>
                        <span class="badge text-white" style="background-color: ${colorMetodo};">${esc(p.metodo || 'Efectivo')}</span>
                    </div>
                    <small class="d-block text-muted">Pagado el ${esc(fechaTxt)}</small>
                    ${concepto ? `<small class="d-block fw-bold text-muted"><i class="bi bi-chat-left-text me-1"></i>${esc(concepto)}</small>` : ''}
                </div>
                <div class="d-flex align-items-center gap-3 flex-shrink-0">
                    <button class="btn btn-link p-0 text-primary fs-5 lh-1" onclick="window.editarPago(${p.id})" title="Editar pago"><i class="bi bi-pencil-square"></i></button>
                    <button class="btn btn-link p-0 text-danger fs-5 lh-1" onclick="window.eliminarPago(${p.id})" title="Anular pago"><i class="bi bi-x-lg"></i></button>
                </div>`;
            listaPagosVisual.appendChild(li);
        });
    }

    // Lógica para registrar un abono manual desde el botón verde de "Abonar Efectivo/Yape"
    let guardarAbono = async (metodo) => {
        let montoAbono = document.getElementById("montoAbono");
        let monto = parseFloat(montoAbono.value);
        if (isNaN(monto) || monto <= 0) {
            return Swal.fire('Atención', 'Ingresa un monto válido mayor a S/ 0.00', 'warning');
        }

        const inputPagador = document.getElementById("inputPagador");
        const concepto = inputPagador ? inputPagador.value.trim() : "";
        let fechaP = document.getElementById("fechaAbono").value || new Date().toISOString().split('T')[0];
        let mesAplicar = mesFiltro.value === "todos" ? new Date().getMonth().toString() : mesFiltro.value;

        try {
            const res = await fetch('/api/pagos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombreUsuario: nombreUsuario,
                    monto: monto,
                    fecha: fechaP,
                    metodo: metodo,
                    mesAplicado: mesAplicar,
                    concepto: concepto
                })
            });
            if (!res.ok) throw new Error('HTTP Error');

            montoAbono.value = "";
            if (inputPagador) inputPagador.value = "";
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Pago de ${money(monto)} con ${metodo} registrado`, showConfirmButton: false, timer: 2200 });

            await cargarTodo();
            if (contenedorHistorialPagos) contenedorHistorialPagos.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (e) {
            Swal.fire('Error', 'Hubo un error al procesar el pago manual', 'error');
        }
    };

    const btnAbonoYape = document.getElementById("btnAbonoYape");
    const btnAbonoEfectivo = document.getElementById("btnAbonoEfectivo");
    if (btnAbonoYape) btnAbonoYape.addEventListener("click", () => guardarAbono("Yape"));
    if (btnAbonoEfectivo) btnAbonoEfectivo.addEventListener("click", () => guardarAbono("Efectivo"));

    // Lógica para cobrar un producto suelto desde el ícono del Dólar
    window.alternarPagado = async (id) => {
        const r = historialConsumos.find(x => x.id === id);
        if (!r) return;

        // Si ya está tachado, lanzamos alerta pidiendo confirmar si lo destachamos
        if (r.pagado) {
            const confirmar = await Swal.fire({
                title: '¿Quitar el pago de este consumo?',
                text: `"${r.productoNombre}" (${money(r.precio)}) volverá a estar pendiente.`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#6c757d',
                confirmButtonText: 'Sí, deshacer',
                cancelButtonText: 'Cancelar'
            });
            if (!confirmar.isConfirmed) return;

            try {
                await guardarConsumoApi({ ...r, pagado: false });
                await cargarTodo();
            } catch (e) {
                Swal.fire('Error', 'No se pudo destachar el registro', 'error');
            }
            return;
        }

        // Si está debiendo este ítem, le preguntamos cómo lo pagó
        const montoItem = parseFloat(r.precio) || 0;
        const metodo = await preguntarMetodoCobro('Cobrar Consumo', `Vas a registrar un pago de <b>${money(montoItem)}</b> por <b>${esc(r.productoNombre)}</b>.`);
        if (!metodo) return;

        try {
            const mesItem = mesDe(r.fecha);
            await guardarConsumoApi({ ...r, pagado: true }); // Marcamos true en tabla consumos
            await registrarPagoEnHistorial(montoItem, metodo, mesItem, `Pago: ${r.productoNombre}`); // Creamos el comprobante en tabla pagos
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Pagado correctamente', showConfirmButton: false, timer: 2000 });
            await cargarTodo();
        } catch (e) {
            Swal.fire('Error', 'Fallo al cobrar el item suelto', 'error');
        }
    };

    // Pagar toda la semana seleccionada desde el botón naranja
    window.pagarSemana = async (mes, sem) => {
        const grupo = historialConsumos.filter(r => {
            const f = new Date(r.fecha + 'T00:00:00');
            return f.getMonth() === mes && obtenerSemanaDelMes(f) === sem;
        });
        if (grupo.length === 0) return;

        const yaPagada = grupo.every(r => r.pagado);

        if (yaPagada) {
            const confirmar = await Swal.fire({
                title: '¿Deshacer el pago de la semana?',
                text: `Los consumos de la Semana 0${sem} volverán a estar pendientes.`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#6c757d',
                confirmButtonText: 'Sí, deshacer',
                cancelButtonText: 'Cancelar'
            });
            if (!confirmar.isConfirmed) return;

            try {
                await Promise.all(grupo.map(r => guardarConsumoApi({ ...r, pagado: false })));
                await cargarTodo();
            } catch (e) {
                Swal.fire('Error', 'Algo salió mal intentando deshacer', 'error');
            }
            return;
        }

        const pendientes = grupo.filter(r => !r.pagado);
        const montoSemana = suma(pendientes);
        const metodo = await preguntarMetodoCobro('Cobrar Semana', `Vas a registrar un pago de <b>${money(montoSemana)}</b> por la <b>SEMANA 0${sem}</b>.`);
        if (!metodo) return;

        try {
            await Promise.all(pendientes.map(r => guardarConsumoApi({ ...r, pagado: true })));
            await registrarPagoEnHistorial(montoSemana, metodo, mes, `Pago Semana 0${sem} (${MESES[mes]})`);
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Semana cancelada con ${metodo}`, showConfirmButton: false, timer: 2200 });
            await cargarTodo();
        } catch (e) {
            Swal.fire('Error', 'Fallo de red al actualizar la semana', 'error');
        }
    };

    // Cobrar todos los pendientes del mes actual
    window.pagarMesCompleto = async (mes) => {
        const grupoMes = historialConsumos.filter(r => mesDe(r.fecha) === mes);
        if (grupoMes.length === 0) return;

        const yaPagado = grupoMes.every(r => r.pagado);
        const nombreMes = MESES[mes].toUpperCase();

        if (yaPagado) {
            const confirmar = await Swal.fire({
                title: `¿Deshacer pago de ${MESES[mes]}?`,
                text: `Todos los consumos volverán a estar pendientes.`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#6c757d',
                confirmButtonText: 'Sí, deshacer',
                cancelButtonText: 'Cancelar'
            });
            if (!confirmar.isConfirmed) return;

            try {
                await Promise.all(grupoMes.map(r => guardarConsumoApi({ ...r, pagado: false })));
                await cargarTodo();
            } catch (e) {
                Swal.fire('Error', 'Problemas al revertir el mes', 'error');
            }
            return;
        }

        const pendientesMes = grupoMes.filter(r => !r.pagado);
        const montoMes = suma(pendientesMes);
        const metodo = await preguntarMetodoCobro('Cobrar Mes', `Vas a registrar un pago de <b>${money(montoMes)}</b> por todo el mes de <b>${nombreMes}</b>.`);
        if (!metodo) return;

        try {
            await Promise.all(pendientesMes.map(r => guardarConsumoApi({ ...r, pagado: true })));
            await registrarPagoEnHistorial(montoMes, metodo, mes, `Pago Mes Completo (${MESES[mes]})`);
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Mes liquidado con ${metodo}`, showConfirmButton: false, timer: 2200 });
            await cargarTodo();
        } catch (e) {
            Swal.fire('Error', 'Error procesando el pago mensual', 'error');
        }
    };

    // Modificar un producto ya ingresado
    window.editarRegistro = async (id) => {
        const r = historialConsumos.find(x => x.id === id);
        if (!r) return;

        const { value: datos } = await Swal.fire({
            title: 'Editar consumo',
            html: `
                <input id="swalProducto" class="swal2-input" placeholder="Producto" value="${esc(r.productoNombre)}">
                <input id="swalPrecio" type="number" step="0.10" min="0.10" class="swal2-input" placeholder="Monto S/" value="${(parseFloat(r.precio) || 0).toFixed(2)}">`,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Guardar',
            cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const nombre = document.getElementById('swalProducto').value.trim();
                const precio = parseFloat(document.getElementById('swalPrecio').value);
                if (!nombre) { Swal.showValidationMessage('Escribe el producto'); return false; }
                if (isNaN(precio) || precio <= 0) { Swal.showValidationMessage('Ingresa un monto válido'); return false; }
                return { nombre, precio };
            }
        });
        if (!datos) return;

        try {
            await guardarConsumoApi({ ...r, productoNombre: datos.nombre, precio: datos.precio });
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Editado correctamente', showConfirmButton: false, timer: 1600 });
            cargarTodo();
        } catch (e) {
            Swal.fire('Error', 'Hubo un error al conectar con Spring Boot', 'error');
        }
    };

    // Cambiar datos del abono que hiciste (ej: era Yape pero le pusiste Efectivo)
    window.editarPago = async (id) => {
        const p = historialPagos.find(x => x.id === id);
        if (!p) return;
        const esYape = normalizar(p.metodo) === 'yape';
        const esAuto = String(p.concepto || '').startsWith('[AUTO]');
        const conceptoLimpio = String(p.concepto || '').replace(/^[AUTO]\s*/, '');

        const { value: datos } = await Swal.fire({
            title: 'Editar pago',
            html: `
                <input id="swalMonto" type="number" step="0.10" min="0.10" class="swal2-input" placeholder="Monto S/" value="${(parseFloat(p.monto) || 0).toFixed(2)}">
                <input id="swalFecha" type="date" class="swal2-input" value="${esc(p.fecha)}">
                <select id="swalMetodo" class="swal2-select" style="display:flex; width:80%; margin:1em auto;">
                    <option value="Yape" ${esYape ? 'selected' : ''}>Yape</option>
                    <option value="Efectivo" ${!esYape ? 'selected' : ''}>Efectivo</option>
                </select>
                <input id="swalConcepto" class="swal2-input" placeholder="Concepto (opcional)" value="${esc(conceptoLimpio)}">`,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Guardar',
            cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const monto = parseFloat(document.getElementById('swalMonto').value);
                const fecha = document.getElementById('swalFecha').value;
                const metodo = document.getElementById('swalMetodo').value;
                const txtConcepto = document.getElementById('swalConcepto').value.trim();
                const concepto = esAuto ? `[AUTO] ${txtConcepto}` : txtConcepto;
                if (isNaN(monto) || monto <= 0) { Swal.showValidationMessage('Ingresa un monto válido'); return false; }
                if (!fecha) { Swal.showValidationMessage('Selecciona la fecha'); return false; }
                return { monto, fecha, metodo, concepto };
            }
        });
        if (!datos) return;

        if (mesDe(datos.fecha) !== mesDe(p.fecha)) datos.mesAplicado = String(mesDe(datos.fecha));

        try {
            const res = await fetch('/api/pagos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...p, ...datos })
            });
            if (!res.ok) throw new Error('Network error');
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Abono modificado', showConfirmButton: false, timer: 1600 });
            cargarTodo();
        } catch (e) {
            Swal.fire('Error', 'Fallo al guardar cambios en MySQL', 'error');
        }
    };

    // Borrar de la base de datos de manera definitiva
    window.eliminarRegistro = async (id) => {
        const res = await Swal.fire({
            title: '¿Eliminar consumo?',
            text: 'Se borrará completamente de la cuenta.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            confirmButtonText: 'Sí, borrar',
            cancelButtonText: 'Cancelar'
        });
        if (res.isConfirmed) {
            await fetch(`/api/consumos/${id}`, { method: 'DELETE' });
            cargarTodo();
        }
    };

    window.eliminarPago = async (id) => {
        const res = await Swal.fire({
            title: '¿Anular este abono?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            confirmButtonText: 'Sí, anular',
            cancelButtonText: 'Cancelar'
        });
        if (res.isConfirmed) {
            await fetch(`/api/pagos/${id}`, { method: 'DELETE' });
            cargarTodo();
        }
    };

    // Generador del reporte en PDF. Diseño apaisado (landscape) con el logo de Yape a la izquierda y el saldo a la derecha.
    async function generarPDF(mesNum, semanaSel) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const W = 297, H = 210, M = 14, CW = W - M * 2;
        const VERDE = [25, 135, 84], ROJO = [220, 53, 69], AZUL = [13, 110, 253];
        const mesNombre = MESES[mesNum];
        const hoy = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

        const qr = await cargarImagenDataURL(YAPE_QR_URL);

        const consMes = historialConsumos.filter(r => mesDe(r.fecha) === mesNum);
        const semanas = {};
        consMes.forEach(r => {
            const s = obtenerSemanaDelMes(new Date(r.fecha + 'T00:00:00'));
            (semanas[s] = semanas[s] || []).push(r);
        });
        let numsSemana = Object.keys(semanas).map(Number).sort((a, b) => a - b);
        if (semanaSel !== 'todo') numsSemana = numsSemana.filter(s => s === semanaSel);

        const subtitulo = `REPORTE DE CONSUMO - MES DE ${mesNombre.toUpperCase()}` + (semanaSel !== 'todo' ? ` - SEMANA 0${semanaSel}` : '');
        const periodoTxt = semanaSel !== 'todo' ? `${mesNombre} - Semana 0${semanaSel}` : mesNombre;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(26);
        doc.setTextColor(...AZUL);
        doc.text('Quiosco', W / 2, 20, { align: 'center' });

        doc.setFontSize(10);
        doc.setTextColor(108, 117, 125);
        doc.text(subtitulo, W / 2, 28, { align: 'center' });

        doc.setDrawColor(...AZUL);
        doc.setLineWidth(0.8);
        doc.line(M, 32, W - M, 32);

        doc.setLineWidth(0.2);
        doc.setDrawColor(222, 226, 230);
        doc.setFillColor(248, 249, 250);
        doc.rect(M, 38, CW, 22, 'FD');

        const colW = CW / 4;
        const campos = [
            ['CLIENTE', nombreUsuario],
            ['OCUPACIÓN', capitalizar(infoRol.texto)],
            ['PERIODO', periodoTxt],
            ['EMISIÓN', hoy]
        ];
        campos.forEach(([lab, val], i) => {
            const cx = M + colW * i + colW / 2;
            if (i > 0) doc.line(M + colW * i, 38, M + colW * i, 60);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(30, 30, 30);
            doc.text(lab + ':', cx, 46, { align: 'center' });
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(70, 70, 70);
            const lineas = doc.splitTextToSize(String(val), colW - 6).slice(0, 2);
            doc.text(lineas, cx, 52, { align: 'center' });
        });

        const ANCHOS = [28, 36, CW - 28 - 36 - 36, 36];
        const dibujarBanda = (y) => {
            doc.setFillColor(...AZUL);
            doc.rect(M, y, CW, 9, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(255, 255, 255);
            const ty = y + 6.1;
            doc.text('Día', M + 3.2, ty);
            doc.text('Fecha', M + ANCHOS[0] + 3.2, ty);
            doc.text('Detalle de Consumo', M + ANCHOS[0] + ANCHOS[1] + 3.2, ty);
            doc.text('Importe', M + CW - 3.2, ty, { align: 'right' });
        };

        dibujarBanda(66);
        let cursorY = 75;

        // Bucle para pintar las semanas elegidas sin romper los bordes
        numsSemana.forEach(s => {
            const items = semanas[s];
            const totalS = suma(items);
            const todoPagado = items.every(r => r.pagado);
            const col = todoPagado ? VERDE : ROJO;
            const bg = todoPagado ? [232, 246, 238] : [253, 236, 238];

            if (cursorY + 22 > H - 16) {
                doc.addPage();
                cursorY = 14;
            }

            const body = [];
            body.push([{
                content: '',
                colSpan: 4,
                hdr: { titulo: `${mesNombre.toUpperCase()} - SEMANA 0${s}`, estado: todoPagado ? 'PAGADO' : 'PENDIENTE', color: col },
                styles: { fillColor: [235, 243, 255], minCellHeight: 9.5 }
            }]);

            items.forEach(r => {
                const f = new Date(r.fecha + 'T00:00:00');
                const pag = !!r.pagado;
                const st = pag ? { textColor: [150, 150, 150] } : {};
                const montoVal = (parseFloat(r.precio) || 0).toFixed(2);
                body.push([
                    { content: DIAS_CORTOS[f.getDay()], styles: { fontStyle: 'bold', textColor: pag ? [150, 150, 150] : [20, 20, 20] } },
                    { content: f.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }), styles: st },
                    { content: (r.productoNombre || '-') + (pag ? '  (pagado)' : ''), styles: st },
                    { content: '', importeStr: montoVal, pagado: pag, styles: { halign: 'right', fontStyle: 'bold', ...st } }
                ]);
            });

            body.push([
                { content: 'Subtotal de la semana:', colSpan: 3, isSubtotal: true, styles: { halign: 'right', fontStyle: 'bold', textColor: col, fillColor: bg } },
                { content: '', importeStr: totalS.toFixed(2), isSubtotal: true, colorSub: col, styles: { halign: 'right', fontStyle: 'bold', textColor: col, fillColor: bg } }
            ]);

            doc.autoTable({
                startY: cursorY,
                body: body,
                theme: 'plain',
                showHead: 'never',
                pageBreak: 'auto',
                rowPageBreak: 'avoid',
                tableWidth: CW,
                margin: { left: M, right: M, top: 14, bottom: 16 },
                styles: { fontSize: 10, cellPadding: 3.5, lineWidth: 0, textColor: [55, 65, 81], valign: 'middle' },
                columnStyles: {
                    0: { cellWidth: ANCHOS[0] },
                    1: { cellWidth: ANCHOS[1] },
                    2: { cellWidth: ANCHOS[2] },
                    3: { cellWidth: ANCHOS[3], halign: 'right' }
                },
                didDrawCell: (data) => {
                    const raw = data.cell.raw || {};
                    const x = data.cell.x;
                    const y = data.cell.y;
                    const w = data.cell.width;
                    const h = data.cell.height;

                    if (raw.hdr) {
                        const tx = x + 3.2;
                        const ty = y + h / 2 + 1.2;
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(9.5);
                        doc.setTextColor(...AZUL);
                        doc.text(raw.hdr.titulo, tx, ty);
                        const tw = doc.getTextWidth(raw.hdr.titulo);
                        doc.setFont('helvetica', 'normal');
                        doc.setFontSize(8.5);
                        doc.setTextColor(raw.hdr.color[0], raw.hdr.color[1], raw.hdr.color[2]);
                        doc.text(' (' + raw.hdr.estado + ')', tx + tw, ty);

                        doc.setDrawColor(...AZUL);
                        doc.setLineWidth(0.45);
                        doc.line(x, y + h, x + w, y + h);
                        return;
                    }

                    if (raw.importeStr !== undefined) {
                        const ty = y + h / 2 + 1.2;
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(10);
                        if (raw.isSubtotal && raw.colorSub) {
                            doc.setTextColor(raw.colorSub[0], raw.colorSub[1], raw.colorSub[2]);
                        } else if (raw.pagado) {
                            doc.setTextColor(150, 150, 150);
                        } else {
                            doc.setTextColor(25, 25, 25);
                        }
                        doc.text('S/', x + 6, ty);
                        doc.text(raw.importeStr, x + w - 3.2, ty, { align: 'right' });
                    }

                    if (!raw.isSubtotal) {
                        doc.setDrawColor(232, 236, 241);
                        doc.setLineWidth(0.25);
                        doc.line(x, y + h, x + w, y + h);
                    }
                }
            });
            cursorY = doc.lastAutoTable.finalY;
        });

        let total, cancelado, pendiente;
        if (semanaSel === 'todo') {
            const r = resumenPeriodo(mesNum);
            total = r.total; cancelado = r.cancelado; pendiente = r.pendiente;
        } else {
            const items = semanas[semanaSel] || [];
            total = suma(items);
            cancelado = suma(items.filter(r => r.pagado));
            pendiente = Math.max(0, total - cancelado);
        }
        const alDia = pendiente <= 0.009;

        const ch = 40, gap = 6, cw2 = (CW - gap) / 2;
        let y = cursorY + 8;
        if (y + ch + 22 > H - 14) { doc.addPage(); y = 20; }

        doc.setFillColor(116, 35, 132);
        doc.roundedRect(M, y, cw2, ch, 4, 4, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.text('YAPE', M + 10, y + 18);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`TITULAR: ${YAPE_TITULAR}`, M + 10, y + 25);

        const qs = 30;
        const qx = M + cw2 - qs - 8, qy = y + (ch - qs) / 2;
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(qx, qy, qs, qs, 3, 3, 'F');
        if (qr) {
            try {
                const inner = qs - 5;
                const factor = Math.min(inner / qr.w, inner / qr.h);
                const iw = qr.w * factor, ih = qr.h * factor;
                const fmt = qr.dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
                doc.addImage(qr.dataUrl, fmt, qx + (qs - iw) / 2, qy + (qs - ih) / 2, iw, ih);
            } catch (e) { console.warn('Sin logo Yape', e); }
        }

        const tx = M + cw2 + gap;
        doc.setFillColor(232, 236, 240);
        doc.setDrawColor(215, 220, 226);
        doc.roundedRect(tx, y, cw2, ch, 4, 4, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(33, 37, 41);
        doc.text('TOTAL PENDIENTE', tx + cw2 / 2, y + 14, { align: 'center' });
        doc.setFontSize(28);
        doc.setTextColor(...(alDia ? VERDE : AZUL));
        doc.text(money(pendiente), tx + cw2 / 2, y + 29, { align: 'center' });

        doc.setFont('helvetica', 'bolditalic');
        doc.setFontSize(10);
        doc.setTextColor(90, 98, 106);
        const msg = doc.splitTextToSize('Gracias por elegir nuestros servicios, se agradece el pronto pago de su cuenta. Tenga un buen día.', CW - 20);
        doc.text(msg, W / 2, y + ch + 9, { align: 'center' });

        const nPag = doc.getNumberOfPages();
        for (let i = 1; i <= nPag; i++) {
            doc.setPage(i);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text(`Quiosco  ·  Página ${i} de ${nPag}`, W / 2, H - 7, { align: 'center' });
        }

        const sufijo = semanaSel !== 'todo' ? `_Semana0${semanaSel}` : '';
        doc.save(`Consumo_${nombreUsuario.replace(/\s+/g, '_')}_${mesNombre}${sufijo}.pdf`);
    }

    const btnExportarPDF = document.getElementById("btnExportarPDF");
    if (btnExportarPDF) {
        btnExportarPDF.onclick = async () => {
            if (!window.jspdf) return Swal.fire("Error", "Falta librería PDF", "error");

            const mesNum = mesFiltro.value === "todos" ? new Date().getMonth() : Number(mesFiltro.value);
            const mesNombre = MESES[mesNum];

            const ultimoDia = new Date(new Date().getFullYear(), mesNum + 1, 0);
            const totalSemanas = obtenerSemanaDelMes(ultimoDia);
            const opciones = {};
            for (let s = 1; s <= totalSemanas; s++) opciones['s' + s] = `Solo Semana 0${s}`;
            opciones['todo'] = 'Todo el mes';

            const { isConfirmed, value } = await Swal.fire({
                title: 'Descargar Reporte PDF',
                html: `<div class="fs-5 mb-3">Mes seleccionado: ${mesNombre}</div>`,
                input: 'select',
                inputOptions: opciones,
                inputValue: 'todo',
                showCancelButton: true,
                confirmButtonText: 'Descargar PDF',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#dc3545'
            });
            if (!isConfirmed) return;

            const semanaSel = value === 'todo' ? 'todo' : Number(value.slice(1));

            const hayDatos = historialConsumos.some(r => {
                const f = new Date(r.fecha + 'T00:00:00');
                return f.getMonth() === mesNum && (semanaSel === 'todo' || obtenerSemanaDelMes(f) === semanaSel);
            });
            if (!hayDatos) {
                return Swal.fire('Cuenta limpia', 'No hay registros en este periodo.', 'info');
            }

            await generarPDF(mesNum, semanaSel);
        };
    }

    // Modal de envío con diseño de panel y mensaje inteligente detallado
    const btnWhatsApp = document.getElementById("btnWhatsApp");
    if (btnWhatsApp) {
        btnWhatsApp.onclick = async () => {
            const pendiente = resumenPeriodo("todos").pendiente;
            let telLimpio = (telefonoUsuario || "").replace(/\D/g, "");

            // Diseño de un panel bonito usando Bootstrap
            const { value: formValues } = await Swal.fire({
                title: 'Enviar Recordatorio',
                html: `
                    <div class="text-start mb-1 mt-3">
                        <label class="form-label fw-bold text-success" style="font-size: 1.1rem;">
                            <i class="bi bi-whatsapp me-2"></i>Número de destino
                        </label>
                        <div class="input-group input-group-lg shadow-sm mt-1">
                            <span class="input-group-text bg-success border-success text-white fw-bold">
                                +51
                            </span>
                            <input id="swal-wa-tel" type="tel" maxlength="9" class="form-control border-success" placeholder="Número de 9 dígitos" value="${telLimpio}">
                        </div>
                        <div class="mt-3 p-3 rounded" style="background-color: rgba(25, 135, 84, 0.1); border: 1px solid rgba(25, 135, 84, 0.3); text-align: left; font-size: 0.95rem;">
                            <i class="bi bi-info-circle-fill text-success me-1"></i>
                            <span style="color: var(--bs-body-color);">Se enviará el <b>detalle por día</b> junto con el saldo total <b>(S/ ${pendiente.toFixed(2)})</b>.</span>
                        </div>
                    </div>
                `,
                focusConfirm: false,
                showCancelButton: true,
                confirmButtonColor: '#198754',
                cancelButtonColor: '#6c757d',
                confirmButtonText: '<i class="bi bi-send-fill me-1"></i> Enviar Mensaje',
                cancelButtonText: 'Cancelar',
                preConfirm: () => {
                    const telefono = document.getElementById('swal-wa-tel').value.trim();
                    if (!telefono || telefono.length < 9) {
                        Swal.showValidationMessage('¡Ingresa un número válido de 9 dígitos!');
                        return false;
                    }
                    return telefono;
                }
            });


            if (formValues) {
                const numeroFinal = "51" + formValues;
                let mensaje = '';

                // Filtra los consumos que aún no han sido pagados
                const pendientesList = historialConsumos.filter(r => !r.pagado);
                let detalleTexto = "";

                // Si hay consumos pendientes, armamos la lista enumerada con fechas
                if (pendientesList.length > 0) {
                    detalleTexto = "\n\n*Detalle de Consumos:*";
                    pendientesList.forEach(r => {
                        const f = new Date(r.fecha + 'T00:00:00');
                        const diaSemana = DIAS_CORTOS[f.getDay()];
                        const fechaStr = f.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

                        // Añadir el salto de línea para separar cada registro 
                        detalleTexto += `\n🔹 ${diaSemana} ${fechaStr} - ${r.productoNombre}: S/ ${(parseFloat(r.precio) || 0).toFixed(2)}`;
                    });
                    detalleTexto += "\n\n";
                } else {
                    // Por si acaso le dan a enviar cuando el total es 0
                    detalleTexto = "\n\n*(No registra consumos pendientes)*\n\n";
                }

                // Hacemos el switch de lógicay para los Alumnos y Profesores/Admin para que tenga sentido el saludo
                if (rolUsuario === "alumnos") {
                    mensaje = `Buenas tardes, le saludamos del *Quiosco Nobel School*. Le enviamos el detalle de consumo y saldo pendiente de su menor hijo(a) *${nombreUsuario}*: ${detalleTexto}*Total a pagar:* S/ ${pendiente.toFixed(2)}\n\nAgradecemos el pronto pago de su cuenta pendiente, muchas gracias.`;
                } else {
                    mensaje = `Buenas tardes *${nombreUsuario}*, le saludamos cordialmente del *Quiosco Nobel School*. Le escribimos para informarle su detalle de consumo y saldo pendiente actual: ${detalleTexto}*Total a pagar:* S/ ${pendiente.toFixed(2)}\n\nMuchas gracias por su preferencia.`;
                }

                // Disparamos la API de WhatsApp Web incrustando el texto ya procesado
                window.open(`https://wa.me/${numeroFinal}?text=${encodeURIComponent(mensaje)}`, '_blank');
            }
        };
    }

    // Gráfico dinámico para ver la tendencia de gasto mensual
    const btnEstadisticas = document.getElementById("btnEstadisticas");
    if (btnEstadisticas) {
        btnEstadisticas.onclick = () => {
            const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
            const consumosPorMes = Array(12).fill(0);

            // Llenamos el array iterando todos los registros
            historialConsumos.forEach(c => {
                const m = new Date(c.fecha + 'T00:00:00').getMonth();
                if (!isNaN(m)) consumosPorMes[m] += parseFloat(c.precio) || 0;
            });

            // Abrimos el modal inyectándole un <canvas> de Chart.js
            Swal.fire({
                title: `Consumo Mensual: ${nombreUsuario}`,
                html: `<div style="height: 260px;"><canvas id="graficoClienteModal"></canvas></div>`,
                width: 600,
                confirmButtonText: 'Cerrar',
                confirmButtonColor: '#0d6efd',
                didOpen: () => {
                    const ctx = document.getElementById('graficoClienteModal');
                    new Chart(ctx, {
                        type: 'line',
                        data: {
                            labels: mesesNombres,
                            datasets: [{
                                label: 'Consumo S/',
                                data: consumosPorMes,
                                borderColor: '#0d6efd',
                                backgroundColor: 'rgba(13, 110, 253, 0.15)',
                                borderWidth: 3,
                                fill: true,
                                tension: 0.35 // Suavizamos las curvas de la línea
                            }]
                        },
                        options: { responsive: true, maintainAspectRatio: false }
                    });
                }
            });
        };
    }
})();