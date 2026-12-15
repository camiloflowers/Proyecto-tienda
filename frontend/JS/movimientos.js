const API_URL = "http://localhost:8080/api";
const processName = document.documentElement.dataset.process;
const endpoint = processName === "entrada" ? "entradas" : "salidas";
const processLabel = processName === "entrada" ? "entrada" : "salida";

const form = document.getElementById("movement-form");
const productSelect = document.getElementById("product-id");
const quantityInput = document.getElementById("quantity");
const userInput = document.getElementById("user-id");
const selectedProductInfo = document.getElementById("selected-product-info");
const submitButton = document.getElementById("submit-movement");
const feedback = document.getElementById("movement-feedback");
const feedbackTitle = document.getElementById("feedback-title");
const feedbackMessage = document.getElementById("feedback-message");

const numberFormatter = new Intl.NumberFormat("es-CO");
let productById = new Map();
let isSubmitting = false;

function showFeedback(title, message, isError = false) {
    feedbackTitle.textContent = title;
    feedbackMessage.textContent = message;
    feedback.classList.toggle("is-error", isError);
    feedback.hidden = false;
}

function clearFeedback() {
    feedback.hidden = true;
    feedback.classList.remove("is-error");
}

function updateProductInfo() {
    const product = productById.get(productSelect.value);
    selectedProductInfo.classList.remove("stock-low", "stock-empty");

    if (!product) {
        selectedProductInfo.textContent = "Selecciona un producto para ver su stock actual.";
        return;
    }

    const stock = Number(product.stock ?? 0);
    const minimum = Number(product.stockMin ?? 0);
    selectedProductInfo.textContent = `${product.nombre} · Stock actual: ${numberFormatter.format(stock)} unidades · Mínimo: ${numberFormatter.format(minimum)}.`;

    if (stock === 0) {
        selectedProductInfo.classList.add("stock-empty");
    } else if (stock <= minimum) {
        selectedProductInfo.classList.add("stock-low");
    }
}

async function loadProducts(selectedId = "") {
    productSelect.disabled = true;
    productSelect.replaceChildren(new Option("Cargando productos…", ""));
    productById = new Map();

    try {
        const response = await fetch(`${API_URL}/productos`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        if (!response.ok) throw new Error(`El servidor respondió con código ${response.status}.`);

        const products = await response.json();
        productSelect.replaceChildren(new Option("Selecciona un producto", ""));

        products.forEach((product) => {
            productById.set(String(product.id), product);
            const stock = numberFormatter.format(Number(product.stock ?? 0));
            const option = new Option(`${product.nombre} · Stock: ${stock}`, String(product.id));
            productSelect.add(option);
        });

        if (products.length === 0) {
            productSelect.replaceChildren(new Option("No hay productos registrados", ""));
        } else if (selectedId && productById.has(String(selectedId))) {
            productSelect.value = String(selectedId);
        }

        productSelect.disabled = products.length === 0;
        submitButton.disabled = products.length === 0 || isSubmitting;
        updateProductInfo();
    } catch (error) {
        productSelect.replaceChildren(new Option("No se pudieron cargar los productos", ""));
        productSelect.disabled = true;
        submitButton.disabled = true;
        selectedProductInfo.textContent = "Comprueba que Spring Boot esté activo en localhost:8080 y vuelve a intentarlo.";
        showFeedback("No se pudo cargar el formulario", "No fue posible consultar los productos. Confirma que el backend está ejecutándose.", true);
        console.error("Error al cargar productos para el movimiento:", error);
    }
}

async function readError(response) {
    try {
        const body = await response.json();
        return body.detail || body.message || body.title || `No se pudo registrar el movimiento (HTTP ${response.status}).`;
    } catch {
        return `No se pudo registrar el movimiento (HTTP ${response.status}).`;
    }
}

productSelect.addEventListener("change", () => {
    updateProductInfo();
    clearFeedback();
});

document.getElementById("reset-form").addEventListener("click", () => {
    clearFeedback();
    window.setTimeout(updateProductInfo, 0);
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFeedback();

    const product = productById.get(productSelect.value);
    if (!product) {
        showFeedback("Selecciona un producto", "Elige un producto antes de guardar el movimiento.", true);
        return;
    }

    const payload = {
        productoId: Number(productSelect.value),
        cantidad: Number(quantityInput.value),
        usuarioId: userInput.value.trim()
    };

    if (processName === "salida") {
        payload.tipo = document.getElementById("movement-type").value;
    }

    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.textContent = "Guardando…";

    try {
        const response = await fetch(`${API_URL}/${endpoint}`, {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const message = await readError(response);
            showFeedback("No se registró el movimiento", message, true);
            await loadProducts(product.id);
            return;
        }

        const movement = await response.json();
        const movementDescription = processName === "salida"
            ? `${numberFormatter.format(movement.cantidad)} unidades registradas como ${movement.tipo.toLowerCase()}.`
            : `${numberFormatter.format(movement.cantidad)} unidades agregadas al inventario.`;
        showFeedback(
            processName === "entrada" ? "Entrada registrada" : "Salida registrada",
            `${movementDescription} Stock actual de ${movement.producto}: ${numberFormatter.format(movement.stockActual)} unidades.`
        );

        quantityInput.value = "";
        await loadProducts(product.id);
    } catch (error) {
        showFeedback(
            "No se pudo conectar con el servidor",
            "Comprueba que Spring Boot esté activo en localhost:8080 y vuelve a intentarlo.",
            true
        );
        console.error("Error al registrar el movimiento:", error);
    } finally {
        isSubmitting = false;
        submitButton.disabled = productById.size === 0;
        submitButton.textContent = processName === "entrada" ? "Registrar entrada" : "Registrar salida";
    }
});

loadProducts();
