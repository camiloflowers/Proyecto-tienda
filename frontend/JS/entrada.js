
/* =========================================
   CASA MANGO - JAVASCRIPT DE ENTRADAS
   ========================================= */


/* CONFIGURACIÓN */

const API_URL = "http://localhost:8080/api";

// Productos cargados desde Spring Boot
let products = [];

// Entradas registradas en esta sesión
// (el servidor todavía no ofrece una consulta del historial)
let entries = [];

let isSubmitting = false;


/* ELEMENTOS DEL DOM */

const entryForm = document.getElementById("entry-form");

const entryProduct = document.getElementById("entry-product");

const entryQuantity = document.getElementById("entry-quantity");

const entryUser = document.getElementById("entry-user");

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

    if (visible.length === 0) {

        entriesList.innerHTML = `
            <tr>
                <td colspan="4" class="entries-empty">
                    ${entries.length === 0
                        ? "Todavía no hay entradas registradas en esta sesión."
                        : "No se encontraron resultados."}
                </td>
            </tr>
        `;

        return;

    }

    entriesList.innerHTML = visible.map(entry => `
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


entrySearch.addEventListener("input", renderEntries);

entryPeriod.addEventListener("change", renderEntries);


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

        const response = await fetch(`${API_URL}/productos`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`El servidor respondió con código ${response.status}.`);
        }

        products = await response.json();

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

    entryProduct.value = String(selectedId);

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

async function readError(response) {

    const fallback = `No se pudo registrar el movimiento (HTTP ${response.status}).`;

    try {
        const body = await response.json();
        return body.detail || body.message || body.title || fallback;
    } catch {
        return fallback;
    }

}


/* REGISTRAR ENTRADA */

entryForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (isSubmitting) return;

    const productId = Number(entryProduct.value);

    const quantity = Number(entryQuantity.value);

    const userId = entryUser.value.trim();

    if (!productId || !Number.isInteger(quantity) || quantity <= 0 || !userId) {

        showNotification(
            "Datos incorrectos",
            "Verifica el producto, la cantidad y la cédula del responsable.",
            "warning"
        );

        return;

    }

    const saveButton = entryForm.querySelector(".save-button");

    isSubmitting = true;
    saveButton.disabled = true;

    try {

        const response = await fetch(`${API_URL}/entradas`, {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                productoId: productId,
                cantidad: quantity,
                usuarioId: userId
            })
        });

        if (!response.ok) {

            showNotification("No se registró la entrada", await readError(response), "error");

            await loadProducts(productId);

            return;

        }

        const movement = await response.json();

        entries.unshift({
            date: movement.fecha,
            folio: `ENT-${String(movement.id).padStart(4, "0")}`,
            product: movement.producto,
            quantity: movement.cantidad,
            responsible: movement.usuario ?? movement.usuarioId
        });

        entryForm.reset();

        renderEntries();

        showNotification(
            "Entrada registrada correctamente",
            `Se agregaron ${movement.cantidad} unidades de ${movement.producto}. Stock actual: ${movement.stockActual}.`,
            "success"
        );

        await loadProducts();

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

    if (!await loadProducts()) {

        showNotification(
            "No se pudo cargar el formulario",
            "Confirma que Spring Boot esté activo en localhost:8080 y vuelve a cargar la página.",
            "error"
        );

    }

}


initializeEntries();
