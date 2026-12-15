
/* =========================================
   CASA MANGO - DASHBOARD
   ========================================= */


/* =========================================
   DATOS DEL SISTEMA
   ========================================= */

// Los productos se consultan en Spring Boot.
// El historial de movimientos todavía no tiene una consulta en el servidor.
const API_URL = "http://localhost:8080/api";
let movementsAvailable = false;

let products = [];
let entries = [];
let exits = [];

let dashboardDataLoaded = false;


/* =========================================
   ELEMENTOS DEL DOM
   ========================================= */

const userName = document.getElementById("user-name");
const userRole = document.getElementById("user-role");

const dashboardDate = document.getElementById("dashboard-date");

const totalProducts = document.getElementById("total-products");
const totalUnits = document.getElementById("total-units");
const lowStockProducts = document.getElementById("low-stock-products");
const outOfStockProducts = document.getElementById("out-of-stock-products");

const availableProducts = document.getElementById("available-products");
const registeredUnits = document.getElementById("registered-units");

const activitySummary = document.getElementById("activity-summary");
const stockAlerts = document.getElementById("stock-alerts");
const movementsList = document.getElementById("movements-list");

const notificationArea = document.getElementById("notification-area");
const notificationTitle = document.getElementById("notification-title");
const notificationDescription = document.getElementById("notification-description");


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


function formatNumber(value) {

    return new Intl.NumberFormat("es-CO").format(value);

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


function parseNumber(value) {

    const number = Number(value);

    return Number.isFinite(number) ? number : 0;

}


function normalizeDate(value) {

    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;

}


/* =========================================
   FECHA DEL DASHBOARD
   ========================================= */

function updateDashboardDate() {

    const today = new Date();

    const formattedDate = today.toLocaleDateString("es-CO", {

        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"

    });

    dashboardDate.textContent =

        `Resumen operativo · ${formattedDate}`;

}


/* =========================================
   INFORMACIÓN DEL USUARIO
   ========================================= */

// Se utilizará cuando el sistema de autenticación
// entregue los datos del usuario.

function setDashboardUser(user) {

    if (!user) return;

    userName.textContent = user.name ?? user.nombre ?? "";

    userRole.textContent = user.role ?? user.rol ?? "";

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

        status: product.status?.descripcion ?? null,

        stock: parseNumber(
            product.stock ?? product.stock_actual
        ),

        minimumStock: parseNumber(
            product.minimumStock ??
            product.stockMin ??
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
            movement.date ?? movement.fecha
        ),

        productName:
            movement.productName ??
            movement.producto ??
            "",

        productCode:
            movement.productCode ??
            movement.codigo ??
            "",

        quantity: Math.abs(parseNumber(
            movement.quantity ?? movement.cantidad
        )),

        responsible:
            movement.responsible ??
            movement.responsable ??
            "",

        type

    };

}


/* =========================================
   CALCULAR ESTADÍSTICAS
   ========================================= */

function calculateStatistics() {

    const normalizedProducts = products.map(normalizeProduct);


    const available = normalizedProducts.filter(product => {

        return product.status
            ? product.status === "DISPONIBLE"
            : product.stock > 0;

    });


    const lowStock = normalizedProducts.filter(product => {

        return product.stock > 0 &&
            product.stock <= product.minimumStock;

    });


    const outOfStock = normalizedProducts.filter(product => {

        return product.stock <= 0;

    });


    const units = normalizedProducts.reduce((total, product) => {

        return total + product.stock;

    }, 0);


    return {

        products: normalizedProducts.length,

        available: available.length,

        units,

        lowStock: lowStock.length,

        outOfStock: outOfStock.length

    };

}


/* =========================================
   ACTUALIZAR TARJETAS
   ========================================= */

function updateStatistics(statistics) {

    totalProducts.textContent =

        formatNumber(statistics.products);


    availableProducts.textContent =

        `${formatNumber(statistics.available)} disponibles`;


    totalUnits.textContent =

        formatNumber(statistics.units);


    registeredUnits.textContent =

        "Unidades registradas";


    lowStockProducts.textContent =

        formatNumber(statistics.lowStock);


    outOfStockProducts.textContent =

        formatNumber(statistics.outOfStock);


    const lowStockText = document.querySelector(".warning-text");

    const outStockText = document.querySelector(".danger-text");


    if (lowStockText) {

        lowStockText.textContent = "Requieren atención";

    }


    if (outStockText) {

        outStockText.textContent = "Sin existencias";

    }

}


/* =========================================
   MOVIMIENTOS DE LOS ÚLTIMOS 7 DÍAS
   ========================================= */

function getRecentMovements() {

    const normalizedEntries = entries.map(movement => {

        return normalizeMovement(movement, "entry");

    });


    const normalizedExits = exits.map(movement => {

        return normalizeMovement(movement, "exit");

    });


    const today = new Date();

    today.setHours(23, 59, 59, 999);


    const sevenDaysAgo = new Date();

    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    sevenDaysAgo.setHours(0, 0, 0, 0);


    return [

        ...normalizedEntries,

        ...normalizedExits

    ].filter(movement => {

        return movement.date &&

            movement.date >= sevenDaysAgo &&

            movement.date <= today;

    }).sort((a, b) => b.date - a.date);

}


/* =========================================
   RESUMEN DE ACTIVIDAD
   ========================================= */

function renderActivitySummary() {

    const movements = getRecentMovements();


    const received = movements

        .filter(movement => movement.type === "entry")

        .reduce((total, movement) => {

            return total + movement.quantity;

        }, 0);


    const removed = movements

        .filter(movement => movement.type === "exit")

        .reduce((total, movement) => {

            return total + movement.quantity;

        }, 0);


    if (movements.length === 0) {

        activitySummary.innerHTML = `

            <p class="report-empty">

                Todavía no hay movimientos registrados en los últimos 7 días.

            </p>

        `;

        return;

    }


    activitySummary.innerHTML = `

        <div class="activity-item">

            <span>↓ Entradas registradas</span>

            <strong>${formatNumber(received)}</strong>

            <small>Unidades recibidas</small>

        </div>


        <div class="activity-item">

            <span>↑ Salidas registradas</span>

            <strong>${formatNumber(removed)}</strong>

            <small>Unidades retiradas</small>

        </div>


        <div class="activity-item">

            <span>Movimientos totales</span>

            <strong>${formatNumber(movements.length)}</strong>

            <small>Operaciones realizadas</small>

        </div>

    `;

}


/* =========================================
   ALERTAS DE STOCK
   ========================================= */

function renderStockAlerts() {

    const normalizedProducts = products.map(normalizeProduct);


    const alerts = normalizedProducts.filter(product => {

        return product.stock <= product.minimumStock;

    });


    if (alerts.length === 0) {

        stockAlerts.innerHTML = `

            <p class="report-empty">

                No hay alertas de stock registradas.

            </p>

        `;

        return;

    }


    stockAlerts.innerHTML = alerts.slice(0, 5).map(product => {

        const isEmpty = product.stock <= 0;


        return `

            <div class="stock-alert-item">

                <div>

                    <strong>${escapeHTML(product.name)}</strong>

                    <small>${escapeHTML(product.code)}</small>

                </div>


                <span class="${isEmpty ? "danger-text" : "warning-text"}">

                    ${isEmpty ? "Agotado" : "Stock bajo"}

                </span>


                <span>

                    ${formatNumber(product.stock)} uds.

                </span>

            </div>

        `;

    }).join("");

}


/* =========================================
   ÚLTIMOS MOVIMIENTOS
   ========================================= */

function renderRecentMovements() {

    const movements = getRecentMovements().slice(0, 8);


    if (movements.length === 0) {

        movementsList.innerHTML = `

            <tr>

                <td colspan="5" class="report-empty">

                    Todavía no hay movimientos registrados.

                </td>

            </tr>

        `;

        return;

    }


    movementsList.innerHTML = movements.map(movement => {

        const isEntry = movement.type === "entry";


        const formattedDate = movement.date.toLocaleString("es-CO", {

            day: "2-digit",

            month: "short",

            year: "numeric",

            hour: "2-digit",

            minute: "2-digit"

        });


        return `

            <tr>

                <td>${escapeHTML(formattedDate)}</td>


                <td>

                    ${escapeHTML(
                        movement.productName || movement.productCode
                    )}

                </td>


                <td>

                    <span class="movement-type ${movement.type}">

                        ${isEntry ? "Entrada" : "Salida"}

                    </span>

                </td>


                <td>

                    ${isEntry ? "+" : "-"}${formatNumber(movement.quantity)}

                </td>


                <td>${escapeHTML(movement.responsible)}</td>

            </tr>

        `;

    }).join("");

}


/* =========================================
   NOTIFICACIONES
   ========================================= */

function showDashboardNotification(title, description) {

    notificationTitle.textContent = title;

    notificationDescription.textContent = description;

    notificationArea.hidden = false;

}


function hideDashboardNotification() {

    notificationArea.hidden = true;

}


const notificationClose = document.getElementById("notification-close");

if (notificationClose) {

    notificationClose.addEventListener("click", hideDashboardNotification);

}


/* =========================================
   RECIBIR DATOS DEL BACKEND
   ========================================= */

/*
    Esta función permitirá conectar el dashboard
    con los datos reales de Spring Boot y PostgreSQL.

    Estructura esperada:

    setDashboardData({

        products: [],

        entries: [],

        exits: []

    });
*/

function setDashboardData(data) {

    if (!data || typeof data !== "object") {

        console.error("Los datos recibidos no son válidos.");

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


    movementsAvailable = Array.isArray(data.entries) &&
        Array.isArray(data.exits);

    dashboardDataLoaded = true;


    updateStatistics(calculateStatistics());

    renderStockAlerts();

    if (movementsAvailable) {
        renderActivitySummary();
        renderRecentMovements();
    } else {
        showMovementsUnavailable();
    }

}


/* =========================================
   INICIALIZAR DASHBOARD
   ========================================= */

function initializeDashboard() {

    updateDashboardDate();


    // Estadísticas sin datos ficticios.

    totalProducts.textContent = "—";

    totalUnits.textContent = "—";

    lowStockProducts.textContent = "—";

    outOfStockProducts.textContent = "—";


    availableProducts.textContent = "";

    registeredUnits.textContent = "";


    activitySummary.innerHTML = `

        <p class="report-empty">

            Esperando información del inventario.

        </p>

    `;


    stockAlerts.innerHTML = `

        <p class="report-empty">

            Las alertas aparecerán cuando se reciban los datos.

        </p>

    `;


    movementsList.innerHTML = `

        <tr>

            <td colspan="5" class="report-empty">

                Esperando información de movimientos.

            </td>

        </tr>

    `;

}


/* =========================================
   CARGAR INVENTARIO DESDE SPRING BOOT
   ========================================= */

function showMovementsUnavailable() {

    const message = "El historial de movimientos todavía no está conectado al servidor.";

    activitySummary.innerHTML = `<p class="report-empty">${message}</p>`;

    movementsList.innerHTML = `
        <tr>
            <td colspan="5" class="report-empty">${message}</td>
        </tr>
    `;

}


async function loadDashboardInventory() {

    try {

        const response = await fetch(`${API_URL}/productos`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`El servidor respondió con código ${response.status}.`);
        }

        setDashboardData({ products: await response.json() });

    } catch (error) {

        stockAlerts.innerHTML = `
            <p class="danger-text">No se pudieron cargar las alertas de stock.</p>
        `;

        showMovementsUnavailable();

        showDashboardNotification(
            "No se pudo actualizar el inventario",
            "Confirma que Spring Boot esté activo en localhost:8080 y vuelve a cargar la página."
        );

        console.error("Error al consultar el inventario del dashboard:", error);

    }

}


initializeDashboard();
loadDashboardInventory();
