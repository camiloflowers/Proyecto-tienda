
/* =========================================
   CASA MANGO - REPORTES
   ========================================= */


/* =========================================
   DATOS DEL SISTEMA
   ========================================= */

// Se conectarán posteriormente con Flask y PostgreSQL.

let products = [];
let entries = [];
let exits = [];

let currentReport = null;


/* =========================================
   ELEMENTOS DEL DOM
   ========================================= */

const reportForm = document.getElementById("report-form");

const reportType = document.getElementById("report-type");

const dateFrom = document.getElementById("date-from");

const dateTo = document.getElementById("date-to");

const reportCategory = document.getElementById("report-category");

const categoryReportList = document.getElementById("category-report-list");

const categoryReportFooter = document.getElementById("category-report-footer");

const movementReportList = document.getElementById("movement-report-list");

const reportStatusText = document.getElementById("report-status-text");

const reportCutoff = document.getElementById("report-cutoff");

const notification = document.getElementById("reports-notification");

const notificationTitle = document.getElementById("reports-notification-title");

const notificationDescription = document.getElementById("reports-notification-description");


/* =========================================
   UTILIDADES
   ========================================= */

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}



function formatCurrency(value) {

    return new Intl.NumberFormat("es-CO", {

        style: "currency",

        currency: "COP",

        currencyDisplay: "code",

        minimumFractionDigits: 0,

        maximumFractionDigits: 0

    }).format(value);

}


function formatNumber(value) {

    return new Intl.NumberFormat("es-CO").format(value);

}


function parseNumber(value) {

    const number = Number(value);

    return Number.isFinite(number) ? number : 0;

}


function normalizeDate(value) {

    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;

}


function getLocalDateString(date = new Date()) {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* =========================================
   NORMALIZAR PRODUCTOS
   ========================================= */

function normalizeProduct(product) {

    return {

        id: product.id,

        name: product.name ?? product.nombre ?? "",

        code: product.code ?? product.codigo ?? "",

        category: product.category ?? product.categoria ?? "Sin categoría",

        stock: parseNumber(
            product.stock ?? product.stock_actual
        ),

        minimumStock: parseNumber(
            product.minimumStock ??
            product.minimum_stock ??
            product.stock_minimo ??
            product.minStock
        ),

        cost: parseNumber(
            product.cost ??
            product.unitCost ??
            product.costo_unitario ??
            product.costo
        )

    };

}


/* =========================================
   NORMALIZAR MOVIMIENTOS
   ========================================= */

function normalizeMovement(movement, type) {

    return {

        id: movement.id,

        date: normalizeDate(
            movement.date ??
            movement.fecha
        ),

        folio: movement.folio ?? movement.reference ?? "",

        productId: movement.productId ?? movement.product_id,

        productName: movement.productName ?? movement.producto ?? "",

        productCode: movement.productCode ?? movement.codigo ?? "",

        quantity: Math.abs(parseNumber(
            movement.quantity ?? movement.cantidad
        )),

        reason: movement.reason ?? movement.motivo ?? "",

        responsible: movement.responsible ?? movement.responsable ?? "",

        type

    };

}


/* =========================================
   NOTIFICACIONES
   ========================================= */

function showNotification(title, description) {

    notificationTitle.textContent = title;

    notificationDescription.textContent = description;

    notification.hidden = false;

}


function hideNotification() {

    notification.hidden = true;

}


document.getElementById("reports-notification-close")
    .addEventListener("click", hideNotification);


/* =========================================
   CARGAR CATEGORÍAS
   ========================================= */

function loadCategories() {

    const previousValue = reportCategory.value;

    const categories = [

        ...new Set(

            products.map(product => {

                return normalizeProduct(product).category;

            })

        )

    ].sort((a, b) => a.localeCompare(b));


    reportCategory.innerHTML = `

        <option value="all">
            Todas las categorías
        </option>

        ${categories.map(category => `

            <option value="${escapeHTML(category)}">
                ${escapeHTML(category)}
            </option>

        `).join("")}

    `;


    if (categories.includes(previousValue)) {

        reportCategory.value = previousValue;

    }

}


/* =========================================
   OBTENER MOVIMIENTOS DEL PERÍODO
   ========================================= */

function getPeriodMovements(from, to) {

    const normalizedEntries = entries.map(movement => {

        return normalizeMovement(movement, "entry");

    });


    const normalizedExits = exits.map(movement => {

        return normalizeMovement(movement, "exit");

    });


    return [

        ...normalizedEntries,

        ...normalizedExits

    ].filter(movement => {

        if (!movement.date) return false;

        const movementDate = getLocalDateString(movement.date);

        return movementDate >= from && movementDate <= to;

    }).sort((a, b) => b.date - a.date);

}


/* =========================================
   OBTENER PRODUCTOS POR CATEGORÍA
   ========================================= */

function getCategoryData(movements, selectedCategory) {

    const normalizedProducts = products.map(normalizeProduct);

    const filteredProducts = selectedCategory === "all"

        ? normalizedProducts

        : normalizedProducts.filter(product => {

            return product.category === selectedCategory;

        });


    const categories = new Map();


    filteredProducts.forEach(product => {

        if (!categories.has(product.category)) {

            categories.set(product.category, {

                name: product.category,

                products: 0,

                stock: 0,

                value: 0,

                entries: 0,

                exits: 0,

                alerts: 0

            });

        }


        const category = categories.get(product.category);

        category.products++;

        category.stock += product.stock;

        category.value += product.stock * product.cost;

        if (product.stock <= product.minimumStock) {

            category.alerts++;

        }

    });


    movements.forEach(movement => {

        const product = filteredProducts.find(product => {

            return (

                product.id !== undefined &&

                String(product.id) === String(movement.productId)

            ) || (

                product.code &&

                product.code === movement.productCode

            );

        });


        if (!product) return;


        const category = categories.get(product.category);

        if (!category) return;


        if (movement.type === "entry") {

            category.entries += movement.quantity;

        } else {

            category.exits += movement.quantity;

        }

    });


    return Array.from(categories.values());

}


/* =========================================
   CALCULAR TOTALES
   ========================================= */

function calculateTotals(categoryData, movements) {

    const inventoryValue = categoryData.reduce(

        (total, category) => total + category.value,

        0

    );


    const totalProducts = categoryData.reduce(

        (total, category) => total + category.products,

        0

    );


    const totalStock = categoryData.reduce(

        (total, category) => total + category.stock,

        0

    );


    const received = movements

        .filter(movement => movement.type === "entry")

        .reduce((total, movement) => total + movement.quantity, 0);


    const removed = movements

        .filter(movement => movement.type === "exit")

        .reduce((total, movement) => total + movement.quantity, 0);


    return {

        inventoryValue,

        totalProducts,

        totalStock,

        received,

        removed,

        balance: received - removed

    };

}


/* =========================================
   ACTUALIZAR ESTADÍSTICAS
   ========================================= */

function updateStatistics(totals) {

    document.getElementById("inventory-value").textContent =

        formatCurrency(totals.inventoryValue);


    document.getElementById("inventory-cost-detail").textContent =

        `A costo de adquisición · ${formatNumber(totals.totalStock)} uds.`;


    document.getElementById("received-units").textContent =

        formatNumber(totals.received);


    document.getElementById("received-detail").textContent =

        "Entradas en el período";


    document.getElementById("removed-units").textContent =

        formatNumber(totals.removed);


    document.getElementById("removed-detail").textContent =

        "Salidas en el período";


    const balanceElement = document.getElementById("movement-balance");


    const sign = totals.balance > 0 ? "+" : "";


    balanceElement.textContent =

        `${sign}${formatNumber(totals.balance)}`;


    document.getElementById("balance-detail").textContent =

        "Entradas menos salidas";

}


/* =========================================
   RENDERIZAR TABLA POR CATEGORÍA
   ========================================= */

function renderCategoryTable(categoryData, totals) {

    if (categoryData.length === 0) {

        categoryReportList.innerHTML = `

            <tr>

                <td colspan="7" class="report-empty">

                    <strong>No hay productos registrados.</strong>

                    El inventario aparecerá aquí cuando se registren productos.

                </td>

            </tr>

        `;


        categoryReportFooter.innerHTML = "";

        return;

    }


    categoryReportList.innerHTML = categoryData.map(category => `

        <tr>

            <td>${escapeHTML(category.name)}</td>

            <td>${formatNumber(category.products)}</td>

            <td>${formatNumber(category.stock)}</td>

            <td>${formatCurrency(category.value)}</td>

            <td>${formatNumber(category.entries)}</td>

            <td>${formatNumber(category.exits)}</td>

            <td>${formatNumber(category.alerts)}</td>

        </tr>

    `).join("");


    categoryReportFooter.innerHTML = `

        <tr>

            <td>Total</td>

            <td>${formatNumber(totals.totalProducts)}</td>

            <td>${formatNumber(totals.totalStock)}</td>

            <td>${formatCurrency(totals.inventoryValue)}</td>

            <td>${formatNumber(totals.received)}</td>

            <td>${formatNumber(totals.removed)}</td>

            <td>${categoryData.reduce(
                (total, category) => total + category.alerts, 0
            )}</td>

        </tr>

    `;

}


/* =========================================
   RENDERIZAR TABLA DE MOVIMIENTOS
   ========================================= */

function renderMovementTable(movements) {

    if (movements.length === 0) {

        movementReportList.innerHTML = `

            <tr>

                <td colspan="6" class="report-empty">

                    <strong>No hay movimientos registrados.</strong>

                    Los movimientos del período seleccionado aparecerán aquí.

                </td>

            </tr>

        `;

        return;

    }


    movementReportList.innerHTML = movements.map(movement => {

        const isEntry = movement.type === "entry";

        const label = isEntry ? "Entrada" : "Salida";

        const quantity = isEntry

            ? `+${formatNumber(movement.quantity)}`

            : `-${formatNumber(movement.quantity)}`;


        const date = movement.date.toLocaleString("es-CO", {

            day: "2-digit",

            month: "short",

            hour: "2-digit",

            minute: "2-digit"

        });


        return `

            <tr>

                <td>

                    ${escapeHTML(date)}

                    <br>

                    <small>${escapeHTML(movement.folio)}</small>

                </td>


                <td>

                    ${escapeHTML(
                        movement.productName || movement.productCode
                    )}

                </td>


                <td>

                    <span class="movement-type ${movement.type}">

                        ${label}

                    </span>

                </td>


                <td>

                    <span class="movement-quantity ${movement.type}">

                        ${quantity}

                    </span>

                </td>


                <td>${escapeHTML(movement.reason)}</td>


                <td>${escapeHTML(movement.responsible)}</td>

            </tr>

        `;

    }).join("");

}


/* =========================================
   GENERAR REPORTE
   ========================================= */

function generateReport() {

    const from = dateFrom.value;

    const to = dateTo.value;

    const selectedCategory = reportCategory.value;


    if (!from || !to) {

        showNotification(

            "Fechas incompletas",

            "Debes seleccionar una fecha inicial y una fecha final."

        );

        return;

    }


    if (from > to) {

        showNotification(

            "Período inválido",

            "La fecha inicial no puede ser posterior a la fecha final."

        );

        return;

    }


    const movements = getPeriodMovements(from, to);

    const categoryData = getCategoryData(
        movements,
        selectedCategory
    );


    const totals = calculateTotals(categoryData, movements);


    currentReport = {

        type: reportType.value,

        from,

        to,

        category: selectedCategory,

        movements,

        categoryData,

        totals

    };


    updateStatistics(totals);

    renderCategoryTable(categoryData, totals);

    renderMovementTable(movements);


    const totalCategories = categoryData.length;


    document.getElementById("category-summary").textContent =

        `${formatNumber(totals.totalProducts)} productos registrados · ${totalCategories} categorías`;


    reportStatusText.textContent =

        `Reporte generado · ${from} al ${to}`;


    reportCutoff.textContent =

        `Corte: ${getLocalDateString()} · COP`;


    const typeLabels = {

        inventory: "Inventario y movimientos",

        "inventory-only": "Inventario actual",

        entries: "Entradas de mercancía",

        exits: "Salidas de mercancía",

        balance: "Balance de movimientos"

    };


    showNotification(

        "Reporte generado correctamente",

        `${typeLabels[currentReport.type]}. Se encontraron ${movements.length} movimientos y ${totals.totalProducts} productos.`

    );


    renderReportType();

}


/* =========================================
   APLICAR TIPO DE REPORTE
   ========================================= */

function renderReportType() {

    if (!currentReport) return;


    const type = currentReport.type;


    const categorySection = document.querySelector(
        ".report-table-section:not(.movements-report)"
    );

    const movementsSection = document.querySelector(
        ".movements-report"
    );


    if (type === "inventory-only") {

        movementsSection.hidden = true;

    } else {

        movementsSection.hidden = false;

    }


    if (type === "entries") {

        const filtered = currentReport.movements.filter(

            movement => movement.type === "entry"

        );

        renderMovementTable(filtered);

    }


    if (type === "exits") {

        const filtered = currentReport.movements.filter(

            movement => movement.type === "exit"

        );

        renderMovementTable(filtered);

    }


    if (type === "balance") {

        renderMovementTable(currentReport.movements);

    }


    if (type === "inventory") {

        renderMovementTable(currentReport.movements);

    }


    if (type === "inventory-only") {

        categorySection.hidden = false;

    } else {

        categorySection.hidden = false;

    }

}


/* =========================================
   EVENTO DEL FORMULARIO
   ========================================= */

reportForm.addEventListener("submit", event => {

    event.preventDefault();

    generateReport();

});


/* =========================================
   EXPORTAR CSV
   ========================================= */

function downloadCSV(filename, headers, rows) {

    const escapeCSV = value => {

        return `"${String(value ?? "").replace(/"/g, '""')}"`;

    };


    const content = [

        headers.map(escapeCSV).join(","),

        ...rows.map(row => row.map(escapeCSV).join(","))

    ].join("\r\n");


    const blob = new Blob(

        ["\uFEFF" + content],

        { type: "text/csv;charset=utf-8;" }

    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

}


/* EXPORTAR REPORTE COMPLETO */

document.getElementById("export-csv").addEventListener("click", () => {

    if (!currentReport) {

        showNotification(

            "No hay reporte generado",

            "Primero debes generar un reporte para poder exportarlo."

        );

        return;

    }


    const headers = [

        "Categoría",

        "Productos",

        "Existencias",

        "Valor",

        "Entradas",

        "Salidas",

        "Con alerta"

    ];


    const rows = currentReport.categoryData.map(category => [

        category.name,

        category.products,

        category.stock,

        category.value,

        category.entries,

        category.exits,

        category.alerts

    ]);


    downloadCSV(

        "casa_mango_reporte.csv",

        headers,

        rows

    );


    showNotification(

        "Exportación completada",

        "El reporte de inventario se exportó correctamente."

    );

});


/* EXPORTAR DETALLE */

document.getElementById("export-detail").addEventListener("click", () => {

    if (!currentReport || currentReport.movements.length === 0) {

        showNotification(

            "No hay movimientos",

            "No existen movimientos para exportar."

        );

        return;

    }


    const headers = [

        "Fecha",

        "Folio",

        "Producto",

        "Código",

        "Tipo",

        "Cantidad",

        "Motivo",

        "Responsable"

    ];


    const rows = currentReport.movements.map(movement => [

        movement.date.toISOString(),

        movement.folio,

        movement.productName,

        movement.productCode,

        movement.type === "entry" ? "Entrada" : "Salida",

        movement.quantity,

        movement.reason,

        movement.responsible

    ]);


    downloadCSV(

        "casa_mango_detalle_movimientos.csv",

        headers,

        rows

    );

});


/* =========================================
   DESCARGAR PDF
   ========================================= */

document.getElementById("export-pdf").addEventListener("click", () => {

    if (!currentReport) {

        showNotification(

            "No hay reporte generado",

            "Primero debes generar un reporte para descargarlo."

        );

        return;

    }


    showNotification(

        "Preparando documento",

        "Se abrirá la ventana de impresión. Selecciona Guardar como PDF."

    );


    window.print();

});


/* =========================================
   RECIBIR INFORMACIÓN DEL BACKEND
   ========================================= */

/*
    Esta función será utilizada posteriormente
    para alimentar los reportes con datos reales.

    Ejemplo de estructura:

    setReportData({
        products: [],
        entries: [],
        exits: []
    });
*/

function setReportData(data) {

    if (!data || typeof data !== "object") {

        console.error("Los datos del reporte no son válidos.");

        return;

    }


    products = Array.isArray(data.products)

        ? data.products

        : [];


    entries = Array.isArray(data.entries)

        ? data.entries

        : [];


    exits = Array.isArray(data.exits)

        ? data.exits

        : [];


    loadCategories();


    currentReport = null;


    reportStatusText.textContent =

        "Datos actualizados. Genera un nuevo reporte.";


    reportCutoff.textContent =

        `Corte: ${getLocalDateString()}`;


    updateStatistics({

        inventoryValue: 0,

        totalProducts: 0,

        totalStock: 0,

        received: 0,

        removed: 0,

        balance: 0

    });


    categoryReportList.innerHTML = `

        <tr>

            <td colspan="7" class="report-empty">

                <strong>Genera un nuevo reporte.</strong>

                Los datos han sido actualizados.

            </td>

        </tr>

    `;


    categoryReportFooter.innerHTML = "";

    movementReportList.innerHTML = `

        <tr>

            <td colspan="6" class="report-empty">

                Genera un nuevo reporte para consultar los movimientos.

            </td>

        </tr>

    `;

}


/* =========================================
   INICIALIZAR PANTALLA
   ========================================= */

function initializeReports() {

    const today = new Date();

    const previousWeek = new Date();

    previousWeek.setDate(today.getDate() - 7);


    dateFrom.value = getLocalDateString(previousWeek);

    dateTo.value = getLocalDateString(today);


    loadCategories();


    updateStatistics({

        inventoryValue: 0,

        totalProducts: 0,

        totalStock: 0,

        received: 0,

        removed: 0,

        balance: 0

    });


    categoryReportList.innerHTML = `

        <tr>

            <td colspan="7" class="report-empty">

                <strong>Todavía no hay productos registrados.</strong>

                El inventario aparecerá aquí cuando existan productos.

            </td>

        </tr>

    `;


    movementReportList.innerHTML = `

        <tr>

            <td colspan="6" class="report-empty">

                <strong>No hay movimientos registrados.</strong>

                Las entradas y salidas aparecerán aquí cuando se registren.

            </td>

        </tr>

    `;


    categoryReportFooter.innerHTML = "";

}


initializeReports();
