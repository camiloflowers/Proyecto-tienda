
/* =========================================
   MOVIMIENTOS - CASA MANGO
========================================= */

// Datos recibidos de Spring Boot.
let entries = [];
let exits = [];

// Movimientos unificados.
let allMovements = [];

// Movimientos que se muestran según los filtros.
let filteredMovements = [];

// Mensaje mientras no hay datos cargados.
let loadMessage = null;


/* =========================================
   FUNCIONES GENERALES
========================================= */

// Evita insertar contenido HTML proveniente de los datos.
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


// Convierte valores a números.
function parseNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}


// Formatea cantidades.
function formatNumber(value) {
    return new Intl.NumberFormat("es-CO").format(value);
}


// Convierte fechas a objetos Date.
function normalizeDate(value) {
    if (!value) return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    // Evita diferencias de zona horaria con fechas YYYY-MM-DD.
    if (typeof value === "string") {
        const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

        if (dateOnly) {
            return new Date(
                Number(dateOnly[1]),
                Number(dateOnly[2]) - 1,
                Number(dateOnly[3])
            );
        }
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}


// Muestra fechas en formato colombiano.
function formatDate(value) {
    const date = normalizeDate(value);

    if (!date) return "—";

    return new Intl.DateTimeFormat("es-CO", {
        dateStyle: "short",
        timeStyle: "short"
    }).format(date);
}


/* =========================================
   NORMALIZACIÓN DE MOVIMIENTOS
========================================= */

// Admite diferentes nombres de propiedades
// para no depender del formato del servidor.
function normalizeMovement(movement, type) {
    const date =
        movement.date ??
        movement.fecha ??
        movement.created_at ??
        movement.fecha_hora ??
        movement.fechaHora;

    const productName =
        movement.productName ??
        movement.product_name ??
        movement.producto ??
        movement.nombre_producto ??
        movement.nombreProducto ??
        "";

    const productCode =
        movement.productCode ??
        movement.product_code ??
        movement.codigo ??
        movement.codigo_producto ??
        movement.codigoProducto ??
        "";

    const quantity =
        movement.quantity ??
        movement.cantidad ??
        movement.units ??
        movement.unidades ??
        0;

    const responsible =
        movement.responsible ??
        movement.responsable ??
        movement.usuario ??
        movement.nombre_usuario ??
        movement.nombreUsuario ??
        "";

    return {
        id: movement.id ?? movement.id_movimiento ?? null,
        date: normalizeDate(date),
        productName: String(productName),
        productCode: String(productCode),
        type: type,
        quantity: parseNumber(quantity),
        responsible: String(responsible)
    };
}


/* =========================================
   CONSTRUCCIÓN DEL HISTORIAL
========================================= */

function buildMovements() {

    const normalizedEntries = entries.map(movement =>
        normalizeMovement(movement, "entry")
    );

    const normalizedExits = exits.map(movement =>
        normalizeMovement(movement, "exit")
    );

    allMovements = [
        ...normalizedEntries,
        ...normalizedExits
    ];

    // Ordena los movimientos del más reciente al más antiguo.
    allMovements.sort((a, b) => {
        const dateA = a.date ? a.date.getTime() : 0;
        const dateB = b.date ? b.date.getTime() : 0;

        return dateB - dateA;
    });

    updateSummary();
    applyFilters();
}


/* =========================================
   TARJETAS DE RESUMEN
========================================= */

function updateSummary() {

    const totalMovements = allMovements.length;
    const totalEntries = entries.length;
    const totalExits = exits.length;

    document.getElementById("total-movements").textContent =
        formatNumber(totalMovements);

    document.getElementById("total-entries").textContent =
        formatNumber(totalEntries);

    document.getElementById("total-exits").textContent =
        formatNumber(totalExits);
}


/* =========================================
   FILTROS
========================================= */

function applyFilters() {

    const type = document.getElementById("movement-type").value;

    const startDateValue = document.getElementById("start-date").value;
    const endDateValue = document.getElementById("end-date").value;

    const searchValue = document
        .getElementById("product-search")
        .value
        .trim()
        .toLowerCase();

    const startDate = startDateValue
        ? normalizeDate(startDateValue)
        : null;

    const endDate = endDateValue
        ? normalizeDate(endDateValue)
        : null;

    if (startDate && endDate && startDate > endDate) {
        renderMovements([], "La fecha inicial no puede ser posterior a la fecha final.");
        return;
    }

    filteredMovements = allMovements.filter(movement => {

        // Filtro por tipo.
        const matchesType =
            type === "all" || movement.type === type;

        // Filtro por fecha inicial.
        const matchesStartDate =
            !startDate ||
            (movement.date && movement.date >= startDate);

        // Filtro por fecha final.
        const matchesEndDate =
            !endDate ||
            (
                movement.date &&
                movement.date <= new Date(
                    endDate.getFullYear(),
                    endDate.getMonth(),
                    endDate.getDate(),
                    23, 59, 59, 999
                )
            );

        // Filtro por nombre o código del producto.
        const matchesProduct =
            movement.productName.toLowerCase().includes(searchValue) ||
            movement.productCode.toLowerCase().includes(searchValue);

        return (
            matchesType &&
            matchesStartDate &&
            matchesEndDate &&
            matchesProduct
        );
    });

    renderMovements(filteredMovements);
}


/* =========================================
   RENDERIZAR TABLA
========================================= */

function renderMovements(movements, emptyMessage = null) {

    const movementsList = document.getElementById("movements-list");
    const movementCount = document.getElementById("movement-count");

    movementCount.textContent =
        `${formatNumber(movements.length)} ${
            movements.length === 1 ? "registro" : "registros"
        }`;

    if (movements.length === 0) {

        const message = emptyMessage || loadMessage ||
            (
                allMovements.length === 0
                    ? "No hay movimientos registrados."
                    : "No se encontraron movimientos con los filtros seleccionados."
            );

        movementsList.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    ${escapeHTML(message)}
                </td>
            </tr>
        `;

        return;
    }

    movementsList.innerHTML = movements.map(movement => {

        const isEntry = movement.type === "entry";

        const typeLabel = isEntry ? "Entrada" : "Salida";
        const typeClass = isEntry ? "entry" : "exit";

        return `
            <tr>
                <td>${escapeHTML(
                    movement.date ? formatDate(movement.date) : "—"
                )}</td>

                <td>${escapeHTML(movement.productName || "—")}</td>

                <td>${escapeHTML(movement.productCode || "—")}</td>

                <td>
                    <span class="movement-type ${typeClass}">
                        ${typeLabel}
                    </span>
                </td>

                <td>${formatNumber(movement.quantity)}</td>

                <td>${escapeHTML(movement.responsible || "—")}</td>
            </tr>
        `;

    }).join("");
}


/* =========================================
   LIMPIAR FILTROS
========================================= */

function clearFilters() {

    document.getElementById("movement-type").value = "all";
    document.getElementById("start-date").value = "";
    document.getElementById("end-date").value = "";
    document.getElementById("product-search").value = "";

    applyFilters();
}


/* =========================================
   DATOS PARA EL BACKEND
========================================= */

// Recibe los movimientos registrados en el servidor.
function setMovementsData(data) {

    entries = Array.isArray(data.entries)
        ? data.entries
        : [];

    exits = Array.isArray(data.exits)
        ? data.exits
        : [];

    buildMovements();
}


// Permite actualizar el usuario cuando se integre
// el sistema de autenticación.
function setMovementsUser(user) {

    if (!user) return;

    const userName = document.getElementById("user-name");
    const userRole = document.getElementById("user-role");

    userName.textContent = user.name ?? user.nombre ?? "";
    userRole.textContent = user.role ?? user.rol ?? "";
}


/* =========================================
   INICIALIZACIÓN
========================================= */

function initializeMovements() {

    // Eventos de los filtros.
    document.getElementById("filter-button")
        .addEventListener("click", applyFilters);

    document.getElementById("clear-filters")
        .addEventListener("click", clearFilters);

    // Permite buscar también al presionar Enter.
    document.getElementById("product-search")
        .addEventListener("keydown", event => {
            if (event.key === "Enter") {
                applyFilters();
            }
        });

    loadMovements();

}


// Consulta el historial en Spring Boot.
async function loadMovements() {

    loadMessage = "Cargando movimientos…";

    renderMovements([]);

    try {

        const data = await getMovements();

        loadMessage = null;

        setMovementsData(data);

    } catch (error) {

        loadMessage = "No se pudo cargar el historial. Confirma que Spring Boot esté activo en localhost:8080 y vuelve a cargar la página.";

        renderMovements([]);

        console.error("Error al cargar los movimientos:", error);

    }

}


// Inicia la página cuando el HTML esté cargado.
document.addEventListener("DOMContentLoaded", initializeMovements);


// Funciones disponibles para la futura integración.
window.setMovementsData = setMovementsData;
window.setMovementsUser = setMovementsUser;
