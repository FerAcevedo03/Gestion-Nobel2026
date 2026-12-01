document.addEventListener("DOMContentLoaded", () => {

    // --- 1. CONFIGURACIÓN INICIAL Y PRIVACIDAD ---
    let modoPrivado = localStorage.getItem("modoPrivado") === "true";
    const btnPrivacidad = document.getElementById("btnPrivacidad");
    const contenedorGrafico = document.getElementById("contenedorGrafico");
    const btnExportarExcel = document.getElementById("btnExportarExcel");

    const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

    // Registros viejos de ventas al contado que pudieron quedar en MySQL: se ignoran como deuda
    const NOMBRES_CONTADO = ["VENTA_CONTADO_RAPIDA", "CLIENTE AL CONTADO"];

    // Ventas al contado de la Caja Rápida (guardadas en el navegador por dashboard.js)
    const STORAGE_CONTADO = "ventasContadoNobel";
    function leerVentasContado() {
        try {
            const data = JSON.parse(localStorage.getItem(STORAGE_CONTADO));
            return Array.isArray(data) ? data : [];
        } catch (e) {
            return [];
        }
    }

    // Difumina la gráfica y oculta los números 
    function actualizarVistaPrivacidad() {
        if (!btnPrivacidad) return;
        if (modoPrivado) {
            btnPrivacidad.innerHTML = '<i class="bi bi-eye-fill me-2"></i>Mostrar Saldos';
            btnPrivacidad.classList.replace("btn-outline-secondary", "btn-primary");
            if (contenedorGrafico) contenedorGrafico.style.filter = "blur(8px)";
        } else {
            btnPrivacidad.innerHTML = '<i class="bi bi-eye-slash-fill me-2"></i>Ocultar Saldos';
            btnPrivacidad.classList.replace("btn-primary", "btn-outline-secondary");
            if (contenedorGrafico) contenedorGrafico.style.filter = "none";
        }
        procesarFinanzas();
    }

    if (btnPrivacidad) {
        btnPrivacidad.addEventListener("click", () => {
            modoPrivado = !modoPrivado;
            localStorage.setItem("modoPrivado", modoPrivado);
            actualizarVistaPrivacidad();
        });
    }

    let filtroBoveda = "";
    const buscadorBoveda = document.getElementById("buscadorBoveda");
    if (buscadorBoveda) {
        buscadorBoveda.addEventListener("input", (e) => {
            filtroBoveda = e.target.value.toLowerCase().trim();
            procesarFinanzas();
        });
    }

    // --- 2. CARGA DE DATOS---
    let diccionarioUsuarios = {};
    let logsConsumo = [];
    let logsPago = [];
    let miGrafico = null;

    async function cargarTodaLaData() {
        try {
            const [alRes, prRes, adRes, conRes, pagRes] = await Promise.all([
                fetch('/api/alumnos'), fetch('/api/profesores'), fetch('/api/administrativos'),
                fetch('/api/consumos/todos'), fetch('/api/pagos/todos')
            ]);

            // Reiniciamos el diccionario en cada recarga para no retener personas borradas
            diccionarioUsuarios = {};
            if (alRes.ok) { let d = await alRes.json(); d.forEach(x => diccionarioUsuarios[`${x.nombre} ${x.apellido || ''}`.trim()] = 'alumnos'); }
            if (prRes.ok) { let d = await prRes.json(); d.forEach(x => diccionarioUsuarios[`${x.nombre} ${x.apellido || ''}`.trim()] = 'profesores'); }
            if (adRes.ok) { let d = await adRes.json(); d.forEach(x => diccionarioUsuarios[`${x.nombre} ${x.apellido || ''}`.trim()] = 'administrativos'); }

            // Solo tomamos en cuenta consumos y pagos de clientes que existen actualmente en Clientes
            if (conRes.ok) logsConsumo = (await conRes.json()).filter(c => !NOMBRES_CONTADO.includes(c.nombreUsuario) && diccionarioUsuarios[c.nombreUsuario]);
            if (pagRes.ok) logsPago = (await pagRes.json()).filter(p => !NOMBRES_CONTADO.includes(p.nombreUsuario) && diccionarioUsuarios[p.nombreUsuario]);

            procesarFinanzas();
        } catch (e) {
            console.error("Error cargando finanzas desde MySQL:", e);
        }
    }

    // Carga la primera carga al abrir la web
    cargarTodaLaData();

    // Refresca los datos cada 5 segundos de forma invisible
    setInterval(cargarTodaLaData, 5000);

    // Si el usuario estaba en otra pestaña y regresa a esta
    window.addEventListener('focus', cargarTodaLaData);

    // Cálculo de Cajas y Deudas ---
    function procesarFinanzas() {
        const hoy = new Date();
        const mesAct = hoy.getMonth();
        const anioAct = hoy.getFullYear();

        // Utilizamos todos los registros válidos
        const consumosValidos = logsConsumo;
        const pagosValidos = logsPago;
        const ventasContado = leerVentasContado();

        // Suma de la tabla Pagos
        const recaudadoPagos = pagosValidos.filter(p => {
            const f = p.mesAplicado !== undefined && p.mesAplicado !== "todos" && p.mesAplicado !== null ? parseInt(p.mesAplicado) : new Date(p.fecha + 'T00:00:00').getMonth();
            return f === mesAct && new Date(p.fecha + 'T00:00:00').getFullYear() === anioAct;
        }).reduce((acc, curr) => acc + (parseFloat(curr.monto) || 0), 0);

        // Suma de ventas al contado del mes (ya cobradas)
        const recaudadoContado = ventasContado.filter(v => {
            const f = new Date(v.fecha + 'T00:00:00');
            return f.getMonth() === mesAct && f.getFullYear() === anioAct;
        }).reduce((acc, v) => acc + (parseFloat(v.precio) || 0), 0);

        const recaudado = recaudadoPagos + recaudadoContado;

        const elDineroMes = document.getElementById("dineroMes");
        if (elDineroMes) elDineroMes.textContent = modoPrivado ? "S/ ***.**" : `S/ ${recaudado.toFixed(2)}`;

        // Calcular Deuda Total (las ventas al contado NO generan deuda)
        let deudaPorUsuario = {};

        consumosValidos.forEach(r => {
            deudaPorUsuario[r.nombreUsuario] = (deudaPorUsuario[r.nombreUsuario] || 0) + (parseFloat(r.precio) || 0);
        });

        pagosValidos.forEach(p => {
            deudaPorUsuario[p.nombreUsuario] = (deudaPorUsuario[p.nombreUsuario] || 0) - (parseFloat(p.monto) || 0);
        });

        let deudaTotalReal = Object.values(deudaPorUsuario).reduce((acc, deuda) => acc + (deuda > 0.01 ? deuda : 0), 0);

        const elDeudaGlobal = document.getElementById("deudaGlobal");
        if (elDeudaGlobal) elDeudaGlobal.textContent = modoPrivado ? "S/ ***.**" : `S/ ${deudaTotalReal.toFixed(2)}`;

        // --- 4. RENDERIZADO DE LAS 3 COLUMNAS ---
        let todosLosNombres = Object.keys(diccionarioUsuarios);

        let todosLosDeudores = todosLosNombres.map(nombre => ({
            nombre: nombre,
            deuda: deudaPorUsuario[nombre] || 0,
            rol: diccionarioUsuarios[nombre]
        }));

        // Inyecta los subtotales de deuda en los encabezados de las tarjetas
        document.getElementById("subtotalAlumnos").textContent = modoPrivado ? 'S/ ***.**' : `S/ ${todosLosDeudores.filter(u => u.rol === 'alumnos').reduce((acc, u) => acc + (u.deuda > 0.01 ? u.deuda : 0), 0).toFixed(2)}`;
        document.getElementById("subtotalProfesores").textContent = modoPrivado ? 'S/ ***.**' : `S/ ${todosLosDeudores.filter(u => u.rol === 'profesores').reduce((acc, u) => acc + (u.deuda > 0.01 ? u.deuda : 0), 0).toFixed(2)}`;
        document.getElementById("subtotalPersonal").textContent = modoPrivado ? 'S/ ***.**' : `S/ ${todosLosDeudores.filter(u => u.rol === 'administrativos').reduce((acc, u) => acc + (u.deuda > 0.01 ? u.deuda : 0), 0).toFixed(2)}`;

        let deudoresMostrar = filtroBoveda !== "" ? todosLosDeudores.filter(u => u.nombre.toLowerCase().includes(filtroBoveda)) : todosLosDeudores;

        // Función generadora de HTML para las 3 columnas
        const renderizarLista = (arreglo, el) => {
            el.innerHTML = "";

            if (arreglo.length === 0) {
                el.innerHTML = `<li class="list-group-item text-center py-4 text-muted bg-transparent border-0"><span class="small fw-medium">No hay registros</span></li>`;
                return;
            }

            // Ordenar: Los morosos van arriba (deuda más alta primero)
            arreglo.sort((a, b) => {
                if (a.deuda > 0.01 && b.deuda > 0.01) return b.deuda - a.deuda;
                if (a.deuda > 0.01) return -1;
                if (b.deuda > 0.01) return 1;
                return a.nombre.localeCompare(b.nombre, 'es');
            });

            arreglo.forEach((user) => {
                const tieneDeuda = user.deuda > 0.01;
                const montoVisual = modoPrivado ? '***.**' : Math.abs(user.deuda).toFixed(2);

                // Si la deuda es cero, muestra Al día
                let badge = tieneDeuda
                    ? `<span class="badge bg-danger bg-opacity-10 text-danger rounded-pill">S/ ${montoVisual}</span>`
                    : (user.deuda < -0.01
                        ? `<span class="badge bg-success bg-opacity-10 text-success rounded-pill">Favor: S/ ${montoVisual}</span>`
                        : `<span class="badge bg-light text-muted border rounded-pill">Al día</span>`);

                el.innerHTML += `<li class="list-group-item d-flex justify-content-between align-items-center px-3 py-3 border-bottom bg-transparent" style="cursor: pointer;" onclick="window.location.href='consumo.html?nombre=${encodeURIComponent(user.nombre)}&rol=${user.rol}'">
                    <span class="fw-bold text-body-emphasis text-truncate me-2" style="font-size: 0.95rem; opacity: ${tieneDeuda ? '1' : '0.5'};">${user.nombre}</span>${badge}</li>`;
            });
        };

        renderizarLista(deudoresMostrar.filter(u => u.rol === 'alumnos'), document.getElementById("listaDeudoresAlumnos"));
        renderizarLista(deudoresMostrar.filter(u => u.rol === 'profesores'), document.getElementById("listaDeudoresProfesores"));
        renderizarLista(deudoresMostrar.filter(u => u.rol === 'administrativos'), document.getElementById("listaDeudoresPersonal"));

        // --- GRÁFICO ANUAL (Chart.js) ---
        const ctxElement = document.getElementById('graficoDashboard');
        if (ctxElement) {
            const dataIngresos = new Array(12).fill(0);

            pagosValidos.forEach(p => {
                const f = new Date(p.fecha + 'T00:00:00');
                let mPago = p.mesAplicado !== undefined && p.mesAplicado !== "todos" && p.mesAplicado !== null ? parseInt(p.mesAplicado) : f.getMonth();
                if (f.getFullYear() === anioAct) {
                    dataIngresos[mPago] += parseFloat(p.monto);
                }
            });

            // Se suman también las ventas al contado
            ventasContado.forEach(v => {
                const f = new Date(v.fecha + 'T00:00:00');
                if (f.getFullYear() === anioAct) {
                    dataIngresos[f.getMonth()] += parseFloat(v.precio) || 0;
                }
            });

            if (miGrafico) { miGrafico.destroy(); }

            miGrafico = new Chart(ctxElement.getContext('2d'), {
                type: 'bar',
                data: {
                    labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
                    datasets: [{
                        label: 'Ingresos Reales S/',
                        data: dataIngresos,
                        backgroundColor: '#198754',
                        borderRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true } }
                }
            });
        }
    }

    // --- EXPORTAR A EXCEL ---
    if (btnExportarExcel) {
        btnExportarExcel.addEventListener("click", () => {
            if (typeof XLSX === "undefined") {
                alert("La librería de Excel no ha cargado aún. Revisa tu conexión a internet.");
                return;
            }

            const hoy = new Date();
            const mesAct = hoy.getMonth();
            const anioAct = hoy.getFullYear();

            const mesAnt = mesAct === 0 ? 11 : mesAct - 1;
            const anioAnt = mesAct === 0 ? anioAct - 1 : anioAct;

            const consumosValidos = logsConsumo;
            const pagosValidos = logsPago;
            const ventasContado = leerVentasContado();

            const sumarConsumosMes = (mes, anio) => consumosValidos.filter(c => new Date(c.fecha + 'T00:00:00').getMonth() === mes && new Date(c.fecha + 'T00:00:00').getFullYear() === anio).reduce((acc, c) => acc + parseFloat(c.precio), 0);
            const sumarPagosMes = (mes, anio) => pagosValidos.filter(p => {
                let mPago = p.mesAplicado !== undefined && p.mesAplicado !== "todos" && p.mesAplicado !== null ? parseInt(p.mesAplicado) : new Date(p.fecha + 'T00:00:00').getMonth();
                return mPago === mes && new Date(p.fecha + 'T00:00:00').getFullYear() === anio;
            }).reduce((acc, p) => acc + parseFloat(p.monto), 0);
            const sumarContadoMes = (mes, anio) => ventasContado.filter(v => {
                const f = new Date(v.fecha + 'T00:00:00');
                return f.getMonth() === mes && f.getFullYear() === anio;
            }).reduce((acc, v) => acc + (parseFloat(v.precio) || 0), 0);

            const fiadoAct = sumarConsumosMes(mesAct, anioAct);
            const fiadoAnt = sumarConsumosMes(mesAnt, anioAnt);
            const contadoAct = sumarContadoMes(mesAct, anioAct);
            const contadoAnt = sumarContadoMes(mesAnt, anioAnt);

            // Ventas brutas = fiado + contado
            const ventasAct = fiadoAct + contadoAct;
            const ventasAnt = fiadoAnt + contadoAnt;
            // Ingresos reales = pagos de deudas + ventas al contado
            const ingresosAct = sumarPagosMes(mesAct, anioAct) + contadoAct;
            const ingresosAnt = sumarPagosMes(mesAnt, anioAnt) + contadoAnt;

            const deudaAct = Math.max(0, ventasAct - ingresosAct);
            const deudaAnt = Math.max(0, ventasAnt - ingresosAnt);

            const calcDiff = (act, ant) => ant === 0 ? "100%" : (((act - ant) / ant) * 100).toFixed(1) + "%";
            const diffVentas = calcDiff(ventasAct, ventasAnt);
            const diffIngresos = calcDiff(ingresosAct, ingresosAnt);
            const diffContado = calcDiff(contadoAct, contadoAnt);

            // ESTILOS PARA EL EXCEL (Requiere xlsx-js-style)
            const sTitulo = { font: { bold: true, sz: 16, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "0D6EFD" } }, alignment: { horizontal: "center", vertical: "center" } };
            const sSubtitulo = { font: { italic: true, color: { rgb: "6C757D" } } };
            const sCabeceraSeccion = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "198754" } }, alignment: { horizontal: "center" } };
            const sCabeceraDeuda = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "DC3545" } }, alignment: { horizontal: "center" } };
            const sColumnas = { font: { bold: true }, fill: { fgColor: { rgb: "E9ECEF" } }, alignment: { horizontal: "center" } };
            const sNegrita = { font: { bold: true } };
            const sRojo = { font: { bold: true, color: { rgb: "DC3545" } } };
            const sCenter = { alignment: { horizontal: "center" } };
            const sCrec = (diff) => ({ font: { bold: true, color: { rgb: parseFloat(diff) >= 0 ? "198754" : "DC3545" } }, alignment: { horizontal: "center" } });

            // MATRIZ DEL EXCEL CON ESTILOS INYECTADOS
            const matrizExcel = [
                [{ v: "REPORTE FINANCIERO - QUIOSCO", t: "s", s: sTitulo }, "", "", ""],
                [{ v: `Generado el: ${new Date().toLocaleDateString('es-PE')}`, t: "s", s: sSubtitulo }, "", "", ""],
                [],
                [{ v: "COMPARATIVO DE VENTAS E INGRESOS", t: "s", s: sCabeceraSeccion }, "", "", ""],
                [
                    { v: "CONCEPTO", t: "s", s: sColumnas },
                    { v: `Mes Pasado (${MESES[mesAnt]} ${anioAnt})`, t: "s", s: sColumnas },
                    { v: `Mes Actual (${MESES[mesAct]} ${anioAct})`, t: "s", s: sColumnas },
                    { v: "CRECIMIENTO", t: "s", s: sColumnas }
                ],
                [
                    { v: "Ventas Brutas (Fiado + Contado)", t: "s" },
                    { v: `S/ ${ventasAnt.toFixed(2)}`, t: "s", s: sCenter },
                    { v: `S/ ${ventasAct.toFixed(2)}`, t: "s", s: { ...sCenter, ...sNegrita } },
                    { v: diffVentas, t: "s", s: sCrec(diffVentas) }
                ],
                [
                    { v: "Ingresos Reales (Caja Efectivo + Yape + Contado)", t: "s" },
                    { v: `S/ ${ingresosAnt.toFixed(2)}`, t: "s", s: sCenter },
                    { v: `S/ ${ingresosAct.toFixed(2)}`, t: "s", s: { ...sCenter, ...sNegrita } },
                    { v: diffIngresos, t: "s", s: sCrec(diffIngresos) }
                ],
                [
                    { v: "Deuda Nueva Generada (Falta Cobrar)", t: "s", s: sNegrita },
                    { v: `S/ ${deudaAnt.toFixed(2)}`, t: "s", s: { ...sRojo, ...sCenter } },
                    { v: `S/ ${deudaAct.toFixed(2)}`, t: "s", s: { ...sRojo, ...sCenter } },
                    { v: "", t: "s" }
                ],
                [
                    { v: "  de las cuales: Ventas al Contado (Caja Rápida)", t: "s" },
                    { v: `S/ ${contadoAnt.toFixed(2)}`, t: "s", s: sCenter },
                    { v: `S/ ${contadoAct.toFixed(2)}`, t: "s", s: { ...sCenter, ...sNegrita } },
                    { v: diffContado, t: "s", s: sCrec(diffContado) }
                ],
                [],
                [{ v: "LISTADO GENERAL DE DEUDORES", t: "s", s: sCabeceraDeuda }, "", "", ""],
                [
                    { v: "CLIENTE", t: "s", s: sColumnas },
                    { v: "CATEGORÍA", t: "s", s: sColumnas },
                    { v: "DEUDA PENDIENTE", t: "s", s: sColumnas },
                    ""
                ]
            ];

            let deudas = {};
            consumosValidos.forEach(r => deudas[r.nombreUsuario] = (deudas[r.nombreUsuario] || 0) + parseFloat(r.precio));
            pagosValidos.forEach(p => deudas[p.nombreUsuario] = (deudas[p.nombreUsuario] || 0) - parseFloat(p.monto));

            let morosos = Object.keys(deudas).map(n => ({ nombre: n, deuda: deudas[n], rol: diccionarioUsuarios[n] || 'alumnos' })).filter(u => u.deuda > 0.01);
            morosos.sort((a, b) => b.deuda - a.deuda); // El que debe más va arriba del todo

            morosos.forEach(m => {
                matrizExcel.push([
                    { v: m.nombre, t: "s" },
                    { v: m.rol.toUpperCase(), t: "s", s: sCenter },
                    { v: `S/ ${m.deuda.toFixed(2)}`, t: "s", s: { ...sRojo, ...sCenter } },
                    ""
                ]);
            });

            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.aoa_to_sheet(matrizExcel);

            ws['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
                { s: { r: 3, c: 0 }, e: { r: 3, c: 3 } },
                { s: { r: 10, c: 0 }, e: { r: 10, c: 2 } }
            ];

            ws['!cols'] = [{ wch: 50 }, { wch: 25 }, { wch: 25 }, { wch: 15 }];

            XLSX.utils.book_append_sheet(wb, ws, "Balance_Financiero");
            XLSX.writeFile(wb, `Balance_${MESES[mesAct]}_${anioAct}.xlsx`);
        });
    }
});