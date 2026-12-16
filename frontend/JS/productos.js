
const productForm = document.getElementById("products-filter-form");
const productSearch = document.getElementById("product-search");
const categoryFilter = document.getElementById("category-filter");
const lowStockFilter = document.getElementById("low-stock-filter");
const deletedFilter = document.getElementById("deleted-filter");
const productsList = document.getElementById("products-list");
const productsMessage = document.getElementById("products-message");
const productsCount = document.getElementById("products-count");
const productsCountLabel = document.getElementById("products-count-label");
const productsDescription = document.getElementById("products-description");
const stockAlertsList = document.getElementById("stock-alerts-list");
const filterHint = document.getElementById("filter-hint");

const currencyFormatter = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

function createCell(value, className = "") {
    const cell = document.createElement("td");
    if (className) cell.className = className;
    cell.textContent = value;
    return cell;
}

function statusClass(status) {
    return (status || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function formatDate(value) {
    if (!value) return "No aplica";

    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat("es-CO", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(new Date(year, month - 1, day));
}

function setProductMessage(message, isError = false) {
    productsMessage.textContent = message;
    productsMessage.classList.toggle("error-message", isError);
}

function updateProductCount(count) {
    productsCount.textContent = count;
    productsCountLabel.textContent = count === 1 ? "producto" : "productos";
}

function appendProductRow(product) {
    const row = document.createElement("tr");
    const stock = Number(product.stock ?? 0);
    const minimum = Number(product.stockMin ?? 0);

    const nameCell = document.createElement("td");
    const name = document.createElement("span");
    name.className = "product-name";
    name.textContent = product.nombre || "Sin nombre";
    const code = document.createElement("span");
    code.className = "product-code";
    code.textContent = product.codigo || "Sin código";
    nameCell.append(name, code);

    const statusDescription = product.status?.descripcion || "Sin estado";
    const statusCell = document.createElement("td");
    const statusBadge = document.createElement("span");
    statusBadge.className = `product-status status-${statusClass(statusDescription)}`;
    statusBadge.textContent = statusDescription;
    statusCell.append(statusBadge);

    const stockCell = document.createElement("td");
    stockCell.className = stock === 0 ? "stock-empty" : stock <= minimum ? "stock-low" : "";
    const stockValue = document.createElement("span");
    stockValue.className = "product-stock-value";
    stockValue.textContent = stock.toLocaleString("es-CO");
    const stockMinimum = document.createElement("span");
    stockMinimum.className = "product-stock-minimum";
    stockMinimum.textContent = `Mínimo: ${minimum.toLocaleString("es-CO")}`;
    stockCell.append(stockValue, stockMinimum);

    row.append(
        nameCell,
        createCell(product.categoria?.nombre || "Sin categoría"),
        createCell(currencyFormatter.format(Number(product.precio || 0))),
        stockCell,
        statusCell,
        createCell(formatDate(product.fechaVencimiento)),
        createActionsCell(product)
    );

    productsList.append(row);
}

function createActionsCell(product) {
    const cell = document.createElement("td");
    const addButton = (text, className, action) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = className;
        button.textContent = text;
        button.setAttribute("aria-label", `${text} ${product.nombre}`);
        button.addEventListener("click", () => action(product, button));
        cell.append(button);
    };

    if (product.status?.descripcion === "INACTIVO") {
        addButton("Restaurar", "edit-product-button", restoreProduct);
    } else {
        addButton("Editar", "edit-product-button", openProductForm);
        addButton("Eliminar", "remove-product-button", openDeleteDialog);
    }
    return cell;
}

function selectedFilter() {
    if (deletedFilter.checked) return { eliminados: "true" };
    if (lowStockFilter.checked) return { stockBajo: "true" };
    if (categoryFilter.value) return { categoriaId: categoryFilter.value };
    const name = productSearch.value.trim();
    return name ? { nombre: name } : {};
}

function updateFilterDescription(filter) {
    if (filter.eliminados) {
        productsDescription.textContent = "Productos eliminados: no aparecen en el resto del sistema";
    } else if (filter.stockBajo) {
        productsDescription.textContent = "Productos con stock igual o menor al mínimo establecido";
    } else if (filter.categoriaId) {
        productsDescription.textContent = `Productos de la categoría ${categoryFilter.selectedOptions[0].textContent}`;
    } else if (filter.nombre) {
        productsDescription.textContent = `Resultados para “${filter.nombre}”`;
    } else {
        productsDescription.textContent = "Productos registrados en la base de datos";
    }
}

// Identifica la última consulta: al escribir rápido, una respuesta
// atrasada no debe reemplazar los resultados más recientes.
let lastRequest = 0;
let searchTimer = null;

async function loadProducts(filter = selectedFilter()) {
    const request = ++lastRequest;
    clearTimeout(searchTimer);

    // La lista anterior sigue a la vista hasta que llega la nueva, para que no parpadee.
    if (!productsList.hasChildNodes()) setProductMessage("Cargando productos…");

    const query = new URLSearchParams(filter);

    try {
        const products = await getJSON(`productos${query.size ? `?${query}` : ""}`);
        if (request !== lastRequest) return;

        productsList.replaceChildren();
        updateFilterDescription(filter);
        updateProductCount(products.length);

        if (products.length === 0) {
            setProductMessage(filter.eliminados ? "No hay productos eliminados." : "No se encontraron productos con ese filtro.");
            return;
        }

        products.forEach(appendProductRow);
        setProductMessage("");
    } catch (error) {
        if (request !== lastRequest) return;

        productsList.replaceChildren();
        updateFilterDescription(filter);
        updateProductCount("—");
        setProductMessage("No se pudieron cargar los productos. Comprueba que Spring Boot esté ejecutándose en localhost:8080.", true);
        console.error("Error al consultar productos:", error);
    }
}

async function loadCategories() {
    try {
        const categories = await getJSON("categorias");
        categories.forEach((category) => {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.nombre;
            categoryFilter.append(option);
            productCategory.append(option.cloneNode(true));
        });
    } catch (error) {
        categoryFilter.disabled = true;
        filterHint.textContent = "No se pudieron cargar las categorías. Puedes buscar por nombre o volver a intentar.";
        console.error("Error al consultar categorías:", error);
    }
}

async function loadStockAlerts() {
    stockAlertsList.replaceChildren();

    try {
        const products = await getJSON("productos?stockBajo=true");
        if (products.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-alerts";
            emptyMessage.textContent = "No hay productos que requieran reposición.";
            stockAlertsList.append(emptyMessage);
            return;
        }

        products.forEach((product) => {
            const item = document.createElement("div");
            item.className = "stock-alert-item";

            const description = document.createElement("p");
            description.textContent = `${product.nombre} · ${product.codigo}`;

            const amount = document.createElement("strong");
            amount.textContent = `${product.stock} unidades (mínimo: ${product.stockMin})`;

            item.append(description, amount);
            stockAlertsList.append(item);
        });
    } catch (error) {
        const errorMessage = document.createElement("p");
        errorMessage.className = "alert-error";
        errorMessage.textContent = "No se pudieron cargar las alertas de stock.";
        stockAlertsList.append(errorMessage);
        console.error("Error al consultar alertas:", error);
    }
}

productForm.addEventListener("submit", (event) => {
    event.preventDefault();
    loadProducts();
});

// Los filtros son excluyentes: al usar uno se limpian los demás.
function useOnlyFilter(active) {
    if (active !== productSearch) productSearch.value = "";
    if (active !== categoryFilter) categoryFilter.value = "";
    if (active !== lowStockFilter) lowStockFilter.checked = false;
    if (active !== deletedFilter) deletedFilter.checked = false;
}

productSearch.addEventListener("input", () => {
    if (productSearch.value.trim()) useOnlyFilter(productSearch);

    // Espera una pausa breve para no consultar al servidor en cada tecla.
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadProducts(), 250);
});

categoryFilter.addEventListener("change", () => {
    if (categoryFilter.value) useOnlyFilter(categoryFilter);
    loadProducts();
});

lowStockFilter.addEventListener("change", () => {
    if (lowStockFilter.checked) useOnlyFilter(lowStockFilter);
    loadProducts();
});

deletedFilter.addEventListener("change", () => {
    if (deletedFilter.checked) useOnlyFilter(deletedFilter);
    loadProducts();
});

document.getElementById("clear-filters").addEventListener("click", () => {
    productForm.reset();
    loadProducts({});
});

document.getElementById("refresh-products").addEventListener("click", () => {
    loadProducts();
    loadStockAlerts();
});


/* =========================================
   AVISOS
   ========================================= */

const CONNECTION_ERROR = "No se pudo conectar con el servidor. Comprueba que Spring Boot esté activo y revisa la lista antes de repetir la operación.";

const notificationArea = document.getElementById("notification-area");

function showNotification(title, description, type = "success") {
    document.getElementById("notification-title").textContent = title;
    document.getElementById("notification-description").textContent = description;
    notificationArea.className = type;
    notificationArea.hidden = false;
    notificationArea.scrollIntoView({ block: "nearest" });
}

document.getElementById("notification-close").addEventListener("click", () => {
    notificationArea.hidden = true;
});

function setFormError(element, message) {
    element.textContent = message;
    element.hidden = !message;
}

async function refreshProducts() {
    await Promise.all([loadProducts(), loadStockAlerts()]);
}


/* =========================================
   AGREGAR Y EDITAR
   ========================================= */

const productDialog = document.getElementById("product-dialog");
const productEditor = document.getElementById("product-form");
const productName = document.getElementById("product-name");
const productCode = document.getElementById("product-code");
const productCategory = document.getElementById("product-category");
const productPrice = document.getElementById("product-price");
const productExpiry = document.getElementById("product-expiry");
const productExpiryHint = document.getElementById("product-expiry-hint");
const productStock = document.getElementById("product-stock");
const productMinimum = document.getElementById("product-minimum");
const productFormError = document.getElementById("product-form-error");
const productSave = document.getElementById("product-save");

// Producto que se está editando; null cuando se agrega uno nuevo.
let editedProduct = null;

function getToday() {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

function openProductForm(product = null) {
    editedProduct = product;
    productEditor.reset();
    setFormError(productFormError, "");

    document.getElementById("product-dialog-title").textContent = product ? "Editar producto" : "Nuevo producto";
    productSave.textContent = product ? "Guardar cambios" : "Agregar producto";

    productName.value = product?.nombre ?? "";
    productCode.value = product?.codigo ?? "";
    productCategory.value = product?.categoria?.id ?? "";
    productPrice.value = product?.precio ?? "";
    productExpiry.value = product?.fechaVencimiento ?? "";
    productStock.value = product?.stock ?? 0;
    productMinimum.value = product?.stockMin ?? 0;

    // El stock de un producto existente solo cambia con entradas y salidas.
    productStock.disabled = Boolean(product);
    document.getElementById("product-stock-label").textContent = product ? "Stock actual" : "Stock inicial";
    document.getElementById("product-stock-hint").textContent = product
        ? "Se cambia desde Entradas y Salidas."
        : "Se registra como una entrada.";

    const hasExpiredUnits = Boolean(
        product?.fechaVencimiento && product.fechaVencimiento < getToday() && product.stock > 0
    );
    productExpiryHint.textContent = hasExpiredUnits
        ? `Vencido: retira primero las ${product.stock} unidades en Salidas.`
        : "Déjala vacía si no vence.";
    productExpiryHint.classList.toggle("expiry-warning", hasExpiredUnits);

    productDialog.showModal();
    productName.focus();
}

document.getElementById("new-product").addEventListener("click", () => openProductForm());
document.getElementById("product-dialog-close").addEventListener("click", () => productDialog.close());
document.getElementById("product-cancel").addEventListener("click", () => productDialog.close());

productEditor.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (productSave.disabled) return;

    const isEditing = editedProduct !== null;
    const data = {
        nombre: productName.value.trim(),
        codigo: productCode.value.trim(),
        precio: Number(productPrice.value),
        stockMin: Number(productMinimum.value),
        fechaVencimiento: productExpiry.value || null,
        categoriaId: Number(productCategory.value)
    };
    if (!isEditing) data.stock = Number(productStock.value);

    if (!data.nombre || !data.codigo) {
        setFormError(productFormError, "El nombre y el código no pueden estar vacíos.");
        return;
    }

    setFormError(productFormError, "");
    productSave.disabled = true;

    try {
        const response = await apiFetch(isEditing ? `productos/${editedProduct.id}` : "productos", {
            method: isEditing ? "PUT" : "POST",
            body: JSON.stringify(data)
        });
        if (!response.ok) {
            setFormError(productFormError, await readError(response));
            return;
        }

        const saved = await response.json();
        productDialog.close();
        showNotification(
            isEditing ? "Producto actualizado" : "Producto agregado",
            `${saved.nombre} (${saved.codigo}) · Stock: ${saved.stock}.`
        );
        await refreshProducts();
    } catch (error) {
        setFormError(productFormError, CONNECTION_ERROR);
        console.error("Error al guardar el producto:", error);
    } finally {
        productSave.disabled = false;
    }
});


/* =========================================
   ELIMINAR Y RESTAURAR
   ========================================= */

const deleteDialog = document.getElementById("delete-dialog");
const deleteConfirm = document.getElementById("delete-confirm");
const deleteError = document.getElementById("delete-error");

let productToDelete = null;

function openDeleteDialog(product) {
    productToDelete = product;
    document.getElementById("delete-description").textContent = `${product.nombre} (${product.codigo})`;
    setFormError(
        document.getElementById("delete-stock-warning"),
        product.stock > 0
            ? `Todavía tiene ${product.stock} unidades, que dejarán de contarse en el inventario.`
            : ""
    );
    setFormError(deleteError, "");
    deleteDialog.showModal();
}

document.getElementById("delete-cancel").addEventListener("click", () => deleteDialog.close());

deleteConfirm.addEventListener("click", async () => {
    deleteConfirm.disabled = true;

    try {
        const response = await apiFetch(`productos/${productToDelete.id}`, { method: "DELETE" });
        if (!response.ok) {
            setFormError(deleteError, await readError(response));
            return;
        }

        deleteDialog.close();
        showNotification("Producto eliminado", `${productToDelete.nombre} ya no aparece en el inventario.`);
        await refreshProducts();
    } catch (error) {
        setFormError(deleteError, CONNECTION_ERROR);
        console.error("Error al eliminar el producto:", error);
    } finally {
        deleteConfirm.disabled = false;
    }
});

async function restoreProduct(product, button) {
    button.disabled = true;

    try {
        const response = await apiFetch(`productos/${product.id}/restaurar`, { method: "POST" });
        if (!response.ok) {
            showNotification("No se restauró el producto", await readError(response), "warning");
            return;
        }

        showNotification("Producto restaurado", `${product.nombre} vuelve a estar en el inventario.`);
        await refreshProducts();
    } catch (error) {
        showNotification("No se pudo confirmar la operación", CONNECTION_ERROR, "warning");
        console.error("Error al restaurar el producto:", error);
    } finally {
        button.disabled = false;
    }
}


/* =========================================
   INICIALIZAR PANTALLA
   ========================================= */

async function initializeProducts() {
    loadProducts({});
    loadStockAlerts();
    await loadCategories();

    // Producto elegido desde Alertas de stock
    const requestedId = new URLSearchParams(window.location.search).get("editar");
    if (!requestedId) return;

    // Se quita de la dirección para que no se vuelva a abrir al recargar.
    window.history.replaceState(null, "", window.location.pathname);

    try {
        const product = await getJSON(`productos/${encodeURIComponent(requestedId)}`);
        if (product.status?.descripcion !== "INACTIVO") openProductForm(product);
    } catch (error) {
        showNotification("No se encontró el producto", "Puede que ya no exista. Búscalo en la lista.", "warning");
        console.error("Error al abrir el producto:", error);
    }
}

initializeProducts();
