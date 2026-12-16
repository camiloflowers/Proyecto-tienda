
/* =========================================
   CASA MANGO - JAVASCRIPT DE ENTRADAS
   ========================================= */


/* CONFIGURACIÓN */

const ENTRIES_PER_PAGE = 6;

// Productos cargados desde Spring Boot
let products = [];

// Historial de entradas guardado en el servidor
let entries = [];

let currentPage = 1;

// Mensaje mientras el historial no está cargado
let historyMessage = "Cargando historial…";

let isSubmitting = false;


/* ELEMENTOS DEL DOM */

const entryForm = document.getElementById("entry-form");

const entryProduct = document.getElementById("entry-product");

const entryQuantity = document.getElementById("entry-quantity");

const stockPreviewText = document.getElementById("stock-preview-text");

const entryDate = document.getElementById("entry-date");

const entriesList = document.getElementById("entries-list");

const entrySearch = document.getElementById("entry-search");

const entryPeriod = document.getElementById("entry-period");

const notificationArea = document.getElementById("notification-area");

const notificationTitle = document.getElementById("notification-title");

const notificationDescription = document.getElementById("notification-description");

const notificationClose = document.getElementById("notification-close");

const stockPreview = document.getElementById("stock-preview");


/* FECHA LOCAL */

function getLocalDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* ESTABLECER FECHA PREDETERMINADA */

if (entryDate) {

    entryDate.value = getLocalDate();

    entryDate.max = getLocalDate();

}


/* ESCAPAR TEXTO HTML */

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}


/* MOSTRAR HISTORIAL */

function renderEntries() {

    const search = entrySearch.value.trim().toLowerCase();

    const days = Number(entryPeriod.value);

    const oldest = new Date();
    oldest.setHours(0, 0, 0, 0);
    oldest.setDate(oldest.getDate() - (days - 1));

    const visible = entries.filter(entry => {

        const matchesPeriod = Number.isNaN(days) || new Date(entry.date) >= oldest;

        return matchesPeriod &&
            `${entry.product} ${entry.folio} ${entry.responsible}`.toLowerCase().includes(search);

    });

    renderPagination(visible.length);

    if (visible.length === 0) {

        entriesList.innerHTML = `
            <tr>
                <td colspan="4" class="entries-empty">
                    ${historyMessage ?? (entries.length === 0
                        ? "Todavía no hay entradas registradas."
                        : "No hay entradas con estos filtros.")}
                </td>
            </tr>
        `;

        return;

    }

    const start = (currentPage - 1) * ENTRIES_PER_PAGE;

    entriesList.innerHTML = visible.slice(start, start + ENTRIES_PER_PAGE).map(entry => `
        <tr>
            <td>${escapeHTML(new Date(entry.date).toLocaleString("es-CO", {
                dateStyle: "short",
                timeStyle: "short"
            }))}</td>
            <td>${escapeHTML(entry.product)}<br>${escapeHTML(entry.folio)}</td>
            <td>+${entry.quantity}</td>
            <td>${escapeHTML(entry.responsible)}</td>
        </tr>
    `).join("");

}


/* PAGINACIÓN */

const entriesPagination = document.getElementById("entries-pagination");

function renderPagination(total) {

    const pages = Math.ceil(total / ENTRIES_PER_PAGE);

    currentPage = Math.min(currentPage, Math.max(pages, 1));

    if (pages <= 1) {
        entriesPagination.innerHTML = "";
        return;
    }

    entriesPagination.innerHTML = `
        <button type="button" data-page="${currentPage - 1}" aria-label="Página anterior"
            ${currentPage === 1 ? "disabled" : ""}>‹</button>
        <span>Página ${currentPage} de ${pages}</span>
        <button type="button" data-page="${currentPage + 1}" aria-label="Página siguiente"
            ${currentPage === pages ? "disabled" : ""}>›</button>
    `;

}


entriesPagination.addEventListener("click", event => {

    const button = event.target.closest("button[data-page]");

    if (!button || button.disabled) return;

    currentPage = Number(button.dataset.page);

    renderEntries();

});


function filterEntries() {

    currentPage = 1;

    renderEntries();

}


entrySearch.addEventListener("input", filterEntries);

entryPeriod.addEventListener("change", filterEntries);


/* CARGAR HISTORIAL */

async function loadEntries() {

    try {

        entries = (await getJSON("entradas")).map(movement => ({
            date: movement.fecha,
            folio: getFolio(movement),
            product: movement.producto,
            quantity: movement.cantidad,
            responsible: movement.responsable
        }));

        historyMessage = null;

        updateStatistics();

    } catch (error) {

        entries = [];

        historyMessage = "No se pudo cargar el historial.";

        console.error("Error al cargar el historial de entradas:", error);

    }

    renderEntries();

}


/* ESTADÍSTICAS */

function updateStatistics() {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // La semana empieza el lunes.
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - (today.getDay() + 6) % 7);

    const since = date => entries.filter(entry => new Date(entry.date) >= date);

    const units = list => list.reduce((total, entry) => total + entry.quantity, 0);

    const todayEntries = since(today);

    const weekEntries = since(weekStart);

    document.getElementById("units-today").textContent = units(todayEntries);

    document.getElementById("entries-today").textContent = `${todayEntries.length} entradas registradas`;

    document.getElementById("entries-week").textContent = weekEntries.length;

    document.getElementById("units-week").textContent = `${units(weekEntries)} unidades recibidas`;

}


/* NOTIFICACIONES */

function showNotification(title, description, type = "warning") {

    if (!notificationArea) return;

    notificationArea.className = type;

    notificationTitle.textContent = title;

    notificationDescription.textContent = description;

    notificationArea.hidden = false;

}


function hideNotification() {

    if (!notificationArea) return;

    notificationArea.hidden = true;

}


/* CERRAR NOTIFICACIÓN */

if (notificationClose) {

    notificationClose.addEventListener("click", hideNotification);

}


/* CARGAR PRODUCTOS */

async function loadProducts(selectedId = "") {

    entryProduct.disabled = true;

    try {

        products = await getJSON("productos");

    } catch (error) {

        products = [];

        entryProduct.innerHTML = `<option value="">No se pudieron cargar los productos</option>`;

        updateStockPreview();

        console.error("Error al cargar productos:", error);

        return false;

    }

    entryProduct.innerHTML = `
        <option value="">${products.length === 0 ? "No hay productos registrados" : "Seleccionar producto"}</option>
        ${products.map(product => `
            <option value="${product.id}">${escapeHTML(product.nombre)} - ${escapeHTML(product.codigo)}</option>
        `).join("")}
    `;

    const isListed = products.some(product => String(product.id) === String(selectedId));

    entryProduct.value = isListed ? String(selectedId) : "";

    entryProduct.disabled = products.length === 0;

    updateStockPreview();

    return true;

}


/* EXISTENCIAS DESPUÉS DE GUARDAR */

function updateStockPreview() {

    const product = products.find(item => String(item.id) === entryProduct.value);

    stockPreview.hidden = !product;

    if (!product) return;

    const stock = Number(product.stock ?? 0);

    const quantity = Math.max(0, Number(entryQuantity.value) || 0);

    stockPreviewText.textContent = `Actual: ${stock} uds. → Después: ${stock + quantity} uds.`;

}


entryProduct.addEventListener("change", updateStockPreview);

entryQuantity.addEventListener("input", updateStockPreview);


/* LIMPIAR FORMULARIO */

entryForm.addEventListener("reset", () => {

    window.setTimeout(() => {

        entryDate.value = getLocalDate();

        updateStockPreview();

    }, 0);

});


/* MENSAJE DE ERROR DEL SERVIDOR */

/* REGISTRAR ENTRADA */

entryForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (isSubmitting) return;

    const productId = Number(entryProduct.value);

    const quantity = Number(entryQuantity.value);

    if (!productId || !Number.isInteger(quantity) || quantity <= 0) {

        showNotification(
            "Datos incorrectos",
            "Verifica el producto y la cantidad.",
            "warning"
        );

        return;

    }

    const saveButton = entryForm.querySelector(".save-button");

    isSubmitting = true;
    saveButton.disabled = true;

    try {

        const response = await apiFetch("entradas", {
            method: "POST",
            body: JSON.stringify({
                productoId: productId,
                cantidad: quantity
            })
        });

        if (!response.ok) {

            showNotification("No se registró la entrada", await readError(response), "error");

            await loadProducts(productId);

            return;

        }

        const movement = await response.json();

        entryForm.reset();

        currentPage = 1;

        showNotification(
            "Entrada registrada correctamente",
            `Se agregaron ${movement.cantidad} unidades de ${movement.producto}. Stock actual: ${movement.stockActual}.`,
            "success"
        );

        await Promise.all([loadProducts(), loadEntries()]);

    } catch (error) {

        showNotification(
            "No se pudo confirmar la entrada",
            "Comprueba que Spring Boot esté activo en localhost:8080 y revisa el stock antes de volver a intentarlo.",
            "error"
        );

        console.error("Error al registrar la entrada:", error);

    } finally {

        isSubmitting = false;
        saveButton.disabled = false;

    }

});


/* INICIALIZAR PANTALLA */

async function initializeEntries() {

    renderEntries();

    // Producto elegido desde Alertas de stock
    const selectedId = new URLSearchParams(window.location.search).get("producto") ?? "";

    const [productsLoaded] = await Promise.all([loadProducts(selectedId), loadEntries()]);

    if (entryProduct.value) {
        entryProduct.scrollIntoView({ block: "center" });
        entryQuantity.focus({ preventScroll: true });
    }

    if (!productsLoaded) {

        showNotification(
            "No se pudo cargar el formulario",
            "Confirma que Spring Boot esté activo en localhost:8080 y vuelve a cargar la página.",
            "error"
        );

    }

}


initializeEntries();
