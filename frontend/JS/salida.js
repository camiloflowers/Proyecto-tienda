
/* =========================================
   CASA MANGO - JAVASCRIPT DE SALIDAS
   ========================================= */




/* =========================================
   CONFIGURACIÓN
   ========================================= */

const API_URL = "http://localhost:8080/api";

// Cantidad de registros por página
const SALES_PER_PAGE = 6;

// Productos disponibles (se cargan desde Spring Boot)
let products = [];

// Salidas registradas en esta sesión
// (el servidor todavía no ofrece una consulta del historial)
let sales = [];

// Página actual del historial
let currentPage = 1;

// Producto seleccionado
let selectedProduct = null;


/* =========================================
   ELEMENTOS DEL DOM
   ========================================= */

const salesForm = document.getElementById("sales-form");

const saleProduct = document.getElementById("sale-product");

const saleQuantity = document.getElementById("sale-quantity");

const saleReason = document.getElementById("sale-reason");

const saleDate = document.getElementById("sale-date");

const saleReference = document.getElementById("sale-reference");

const saleResponsible = document.getElementById("sale-responsible");

const saleObservations = document.getElementById("sale-observations");

const availableStock = document.getElementById("available-stock");

const availableStockValue = document.getElementById("available-stock-value");

const quantityError = document.getElementById("quantity-error");

const salesList = document.getElementById("sales-list");

const salesSearch = document.getElementById("sales-search");

const reasonFilter = document.getElementById("reason-filter");

const salesPagination = document.getElementById("sales-pagination");

const clearSaleButton = document.getElementById("clear-sale");

const exportHistoryButton = document.getElementById("export-history");

const notificationArea = document.getElementById("notification-area");

const notificationTitle = document.getElementById("notification-title");

const notificationDescription = document.getElementById("notification-description");

const notificationClose = document.getElementById("notification-close");


/* =========================================
   FUNCIONES GENERALES
   ========================================= */


/* FECHA LOCAL */

function getLocalDate() {

    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* FORMATEAR FECHA */

function formatDate(dateString) {

    const [year, month, day] = dateString.split("-");

    return `${day}/${month}/${year}`;

}


/* FORMATEAR FECHA Y HORA */

function formatDateTime(dateString) {

    const date = new Date(dateString);

    return new Intl.DateTimeFormat("es-CO", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    }).format(date);

}


/* ESCAPAR TEXTO HTML */

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => {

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


/* =========================================
   NOTIFICACIONES
   ========================================= */

function showNotification(title, description, type = "success") {

    notificationArea.className = type;

    notificationTitle.textContent = title;

    notificationDescription.textContent = description;

    notificationArea.hidden = false;

}


function hideNotification() {

    notificationArea.hidden = true;

}


notificationClose.addEventListener("click", hideNotification);



/* =========================================
   CARGAR PRODUCTOS
   ========================================= */

async function loadProducts(selectedId = "") {

    saleProduct.disabled = true;

    try {

        const response = await fetch(`${API_URL}/productos`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`El servidor respondió con código ${response.status}.`);
        }

        products = (await response.json()).map(product => ({
            id: product.id,
            name: product.nombre ?? "",
            code: product.codigo ?? "",
            stock: Number(product.stock ?? 0)
        }));

    } catch (error) {

        products = [];

        saleProduct.innerHTML = `<option value="">No se pudieron cargar los productos</option>`;

        updateAvailableStock();

        console.error("Error al cargar productos:", error);

        return false;

    }

    if (products.length === 0) {

        saleProduct.innerHTML = `<option value="">No hay productos disponibles</option>`;

        updateAvailableStock();

        return true;

    }

    saleProduct.innerHTML = `
        <option value="">Seleccionar producto</option>

        ${products.map(product => `
            <option
                value="${product.id}"
                ${product.stock <= 0 ? "disabled" : ""}>

                ${escapeHTML(product.name)} - ${escapeHTML(product.code)}

            </option>
        `).join("")}
    `;

    saleProduct.disabled = false;

    saleProduct.value = String(selectedId);

    updateAvailableStock();

    return true;

}


/* =========================================
   CONSULTAR EXISTENCIAS
   ========================================= */

function updateAvailableStock() {

    const productId = Number(saleProduct.value);

    selectedProduct = products.find(
        product => product.id === productId
    ) || null;


    saleQuantity.value = "";

    saleQuantity.classList.remove("invalid");

    quantityError.hidden = true;

    availableStock.classList.remove("stock-error");


    if (!selectedProduct) {

        availableStockValue.textContent = "— uds.";

        saleQuantity.removeAttribute("max");

        return;

    }


    availableStockValue.textContent =
        `${selectedProduct.stock} uds.`;

    saleQuantity.max = selectedProduct.stock;


    if (selectedProduct.stock <= 0) {

        availableStock.classList.add("stock-error");

        showNotification(
            "Producto agotado",
            "Este producto no tiene existencias disponibles para retirar.",
            "warning"
        );

    }

}


saleProduct.addEventListener("change", updateAvailableStock);


/* =========================================
   VALIDAR CANTIDAD
   ========================================= */

function validateQuantity() {

    if (!selectedProduct) {

        return false;

    }


    const quantity = Number(saleQuantity.value);

    const invalid =

        !Number.isInteger(quantity) ||

        quantity <= 0 ||

        quantity > selectedProduct.stock;


    if (invalid) {

        saleQuantity.classList.add("invalid");

        availableStock.classList.add("stock-error");

        quantityError.hidden = false;

        quantityError.textContent =
            `La cantidad no puede superar las ${selectedProduct.stock} unidades disponibles.`;

        return false;

    }


    saleQuantity.classList.remove("invalid");

    availableStock.classList.remove("stock-error");

    quantityError.hidden = true;

    return true;

}


saleQuantity.addEventListener("input", validateQuantity);


/* =========================================
   LIMPIAR FORMULARIO
   ========================================= */

function clearForm() {

    salesForm.reset();

    saleDate.value = getLocalDate();

    saleReference.value = "";

    selectedProduct = null;

    availableStockValue.textContent = "— uds.";

    availableStock.classList.remove("stock-error");

    saleQuantity.removeAttribute("max");

    saleQuantity.classList.remove("invalid");

    quantityError.hidden = true;

}


clearSaleButton.addEventListener("click", clearForm);


/* =========================================
   REGISTRAR SALIDA
   ========================================= */

/* MENSAJE DE ERROR DEL SERVIDOR */

async function readError(response) {

    const fallback = `No se pudo registrar el movimiento (HTTP ${response.status}).`;

    try {
        const body = await response.json();
        return body.detail || body.message || body.title || fallback;
    } catch {
        return fallback;
    }

}


let isSubmitting = false;

salesForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (isSubmitting) return;


    /* VALIDAR PRODUCTO */

    if (!selectedProduct) {

        showNotification(
            "Producto requerido",
            "Selecciona un producto antes de registrar la salida.",
            "warning"
        );

        return;

    }


    /* VALIDAR EXISTENCIAS */

    if (!validateQuantity()) {

        showNotification(
            "No se puede registrar esta salida",
            `Solicitas retirar más unidades de las disponibles. Stock actual: ${selectedProduct.stock}.`,
            "error"
        );

        return;

    }


    /* VALIDAR MOTIVO Y RESPONSABLE */

    if (!saleReason.value || !saleResponsible.value.trim()) {

        showNotification(
            "Datos incompletos",
            "Completa todos los campos obligatorios.",
            "warning"
        );

        return;

    }


    const quantity = Number(saleQuantity.value);


    /* ÚLTIMA VALIDACIÓN DE STOCK */

    if (quantity > selectedProduct.stock) {

        showNotification(
            "Existencias insuficientes",
            "La cantidad solicitada supera el inventario disponible.",
            "error"
        );

        updateAvailableStock();

        return;

    }


    /* GUARDAR EN EL SERVIDOR */

    const product = selectedProduct;
    const reason = saleReason.value;
    const saveButton = salesForm.querySelector(".save-sale-button");

    isSubmitting = true;
    saveButton.disabled = true;

    try {

        const response = await fetch(`${API_URL}/salidas`, {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                productoId: product.id,
                cantidad: quantity,
                usuarioId: saleResponsible.value.trim(),
                tipo: reason === "Venta" ? "VENTA" : "RETIRO"
            })
        });

        if (!response.ok) {

            showNotification(
                "No se registró la salida",
                await readError(response),
                "error"
            );

            await loadProducts(product.id);

            return;

        }

        const movement = await response.json();

        sales.unshift({
            id: movement.id,
            folio: `SAL-${String(movement.id).padStart(4, "0")}`,
            productId: product.id,
            productName: movement.producto,
            productCode: product.code,
            quantity: movement.cantidad,
            reason,
            date: movement.fecha.slice(0, 10),
            createdAt: movement.fecha,
            responsible: movement.usuario ?? movement.usuarioId,
            observations: ""
        });

        clearForm();

        currentPage = 1;

        renderSales();

        showNotification(
            "Salida registrada correctamente",
            `Se retiraron ${movement.cantidad} unidades de ${movement.producto}. Stock actual: ${movement.stockActual}.`,
            "success"
        );

        await loadProducts();

    } catch (error) {

        showNotification(
            "No se pudo confirmar la salida",
            "Comprueba que Spring Boot esté activo en localhost:8080 y revisa el stock antes de volver a intentarlo.",
            "error"
        );

        console.error("Error al registrar la salida:", error);

    } finally {

        isSubmitting = false;
        saveButton.disabled = false;

    }

});


/* =========================================
   FILTRAR HISTORIAL
   ========================================= */

function getFilteredSales() {

    const search = salesSearch.value.trim().toLowerCase();

    const reason = reasonFilter.value;


    return sales.filter(sale => {

        const matchesSearch =

            sale.productName.toLowerCase().includes(search) ||

            sale.productCode.toLowerCase().includes(search) ||

            sale.folio.toLowerCase().includes(search) ||

            sale.responsible.toLowerCase().includes(search);


        const matchesReason =

            reason === "all" ||

            sale.reason === reason;


        return matchesSearch && matchesReason;

    });

}


/* =========================================
   MOSTRAR HISTORIAL
   ========================================= */

function renderSales() {

    const filteredSales = getFilteredSales();

    const totalPages = Math.ceil(
        filteredSales.length / SALES_PER_PAGE
    );


    if (totalPages > 0 && currentPage > totalPages) {

        currentPage = totalPages;

    }


    const startIndex = (currentPage - 1) * SALES_PER_PAGE;

    const visibleSales = filteredSales.slice(
        startIndex,
        startIndex + SALES_PER_PAGE
    );


    if (visibleSales.length === 0) {

        salesList.innerHTML = `

            <tr>

                <td colspan="4" class="sales-empty">

                    <strong>No hay salidas registradas en esta sesión.</strong>

                    <br>

                    Las salidas que registres aparecerán aquí.

                </td>

            </tr>

        `;

    } else {

        salesList.innerHTML = visibleSales.map(sale => `

            <tr>

                <td>
                    ${formatDateTime(sale.createdAt)}
                </td>

                <td>

                    <div class="sale-product-cell">

                        <strong>
                            ${escapeHTML(sale.productName)}
                        </strong>

                        <span>
                            ${escapeHTML(sale.folio)} · ${escapeHTML(sale.productCode)}
                        </span>

                    </div>

                </td>

                <td class="sale-quantity">
                    -${sale.quantity}
                </td>

                <td>

                    <div class="sale-reason-cell">

                        <strong>
                            ${escapeHTML(sale.reason)}
                        </strong>

                        <span>
                            ${escapeHTML(sale.responsible)}
                        </span>

                    </div>

                </td>

            </tr>

        `).join("");

    }


    updateStatistics();

    renderPagination(filteredSales.length);

}


/* =========================================
   ESTADÍSTICAS
   ========================================= */

function getWeekStart(dateString) {

    const date = new Date(`${dateString}T12:00:00`);

    const day = date.getDay();

    const difference = day === 0 ? 6 : day - 1;

    date.setDate(date.getDate() - difference);

    return getLocalDateFromDate(date);

}


function getLocalDateFromDate(date) {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function updateStatistics() {

    const today = getLocalDate();

    const weekStart = getWeekStart(today);


    /* SALIDAS DEL DÍA */

    const todaySales = sales.filter(
        sale => sale.date === today
    );


    const unitsToday = todaySales.reduce(
        (total, sale) => total + sale.quantity,
        0
    );


    /* SALIDAS DE LA SEMANA */

    const weekSales = sales.filter(
        sale => sale.date >= weekStart && sale.date <= today
    );


    const unitsWeek = weekSales.reduce(
        (total, sale) => total + sale.quantity,
        0
    );


    /* AJUSTES POR DAÑO */

    const damageSales = todaySales.filter(
        sale => sale.reason === "Daño de mercancía"
    );


    const damageProducts = [...new Set(
        damageSales.map(sale => sale.productName)
    )];


    document.getElementById("units-today").textContent =
        unitsToday;


    document.getElementById("sales-today-detail").textContent =
        `${todaySales.length} salidas en esta sesión`;


    document.getElementById("sales-week").textContent =
        weekSales.length;


    document.getElementById("sales-week-detail").textContent =
        `${unitsWeek} unidades en esta sesión`;


    document.getElementById("damage-adjustments").textContent =
        damageSales.length;


    document.getElementById("damage-detail").textContent =
        damageProducts.length > 0
            ? damageProducts.join(", ")
            : "Sin ajustes en esta sesión";

}


/* =========================================
   PAGINACIÓN
   ========================================= */

function renderPagination(totalItems) {

    const totalPages = Math.ceil(
        totalItems / SALES_PER_PAGE
    );


    if (totalItems === 0) {

        salesPagination.innerHTML = "";

        return;

    }


    const start = (currentPage - 1) * SALES_PER_PAGE + 1;

    const end = Math.min(
        currentPage * SALES_PER_PAGE,
        totalItems
    );


    let buttons = `

        <span class="pagination-info">

            Mostrando ${start}-${end} de ${totalItems} registros

        </span>

        <button
            type="button"
            data-page="${currentPage - 1}"
            ${currentPage === 1 ? "disabled" : ""}>

            ‹

        </button>

    `;


    for (let page = 1; page <= totalPages; page++) {

        buttons += `

            <button
                type="button"
                data-page="${page}"
                class="${page === currentPage ? "active" : ""}">

                ${page}

            </button>

        `;

    }


    buttons += `

        <button
            type="button"
            data-page="${currentPage + 1}"
            ${currentPage === totalPages ? "disabled" : ""}>

            ›

        </button>

    `;


    salesPagination.innerHTML = buttons;

}


salesPagination.addEventListener("click", event => {

    const button = event.target.closest("button[data-page]");

    if (!button || button.disabled) return;

    currentPage = Number(button.dataset.page);

    renderSales();

});


/* =========================================
   BÚSQUEDA Y FILTROS
   ========================================= */

salesSearch.addEventListener("input", () => {

    currentPage = 1;

    renderSales();

});


reasonFilter.addEventListener("change", () => {

    currentPage = 1;

    renderSales();

});


/* =========================================
   EXPORTAR HISTORIAL CSV
   ========================================= */

exportHistoryButton.addEventListener("click", () => {

    if (sales.length === 0) {

        showNotification(
            "Historial vacío",
            "No hay salidas registradas para exportar.",
            "warning"
        );

        return;

    }


    const headers = [

        "Fecha",
        "Folio",
        "Producto",
        "Código",
        "Unidades retiradas",
        "Motivo",
        "Responsable",
        "Referencia",
        "Observaciones"

    ];


    const rows = sales.map(sale => [

        sale.date,
        sale.folio,
        sale.productName,
        sale.productCode,
        sale.quantity,
        sale.reason,
        sale.responsible,
        sale.reference || "",
        sale.observations

    ]);


    function csvEscape(value) {

        return `"${String(value ?? "").replace(/"/g, '""')}"`;

    }


    const csvContent = [

        headers.map(csvEscape).join(","),

        ...rows.map(row => row.map(csvEscape).join(","))

    ].join("\n");


    const blob = new Blob(

        ["\uFEFF" + csvContent],

        { type: "text/csv;charset=utf-8;" }

    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "historial_salidas_casa_mango.csv";

    link.click();

    URL.revokeObjectURL(url);


    showNotification(
        "Exportación completada",
        "El historial de salidas se exportó correctamente.",
        "success"
    );

});


/* =========================================
   INICIALIZAR PANTALLA
   ========================================= */

async function initializeSales() {

    saleDate.value = getLocalDate();

    renderSales();

    if (!await loadProducts()) {

        showNotification(
            "No se pudo cargar el formulario",
            "Confirma que Spring Boot esté activo en localhost:8080 y vuelve a cargar la página.",
            "error"
        );

    }

}


initializeSales();
