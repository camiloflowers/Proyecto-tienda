const API_URL = "http://localhost:8080/api";

const productForm = document.getElementById("products-filter-form");
const productSearch = document.getElementById("product-search");
const categoryFilter = document.getElementById("category-filter");
const lowStockFilter = document.getElementById("low-stock-filter");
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
        createCell(formatDate(product.fechaVencimiento))
    );

    productsList.append(row);
}

function selectedFilter() {
    if (lowStockFilter.checked) return { stockBajo: "true" };
    if (categoryFilter.value) return { categoriaId: categoryFilter.value };
    const name = productSearch.value.trim();
    return name ? { nombre: name } : {};
}

function updateFilterDescription(filter) {
    if (filter.stockBajo) {
        productsDescription.textContent = "Productos con stock igual o menor al mínimo establecido";
    } else if (filter.categoriaId) {
        productsDescription.textContent = `Productos de la categoría ${categoryFilter.selectedOptions[0].textContent}`;
    } else if (filter.nombre) {
        productsDescription.textContent = `Resultados para “${filter.nombre}”`;
    } else {
        productsDescription.textContent = "Productos registrados en la base de datos";
    }
}

async function loadProducts(filter = selectedFilter()) {
    productsList.replaceChildren();
    updateProductCount("—");
    setProductMessage("Cargando productos…");
    updateFilterDescription(filter);

    const query = new URLSearchParams(filter);

    try {
        const response = await fetch(`${API_URL}/productos${query.size ? `?${query}` : ""}`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        if (!response.ok) throw new Error(`El servidor respondió con código ${response.status}.`);

        const products = await response.json();
        updateProductCount(products.length);

        if (products.length === 0) {
            setProductMessage("No se encontraron productos con ese filtro.");
            return;
        }

        products.forEach(appendProductRow);
        setProductMessage("");
    } catch (error) {
        updateProductCount("—");
        setProductMessage("No se pudieron cargar los productos. Comprueba que Spring Boot esté ejecutándose en localhost:8080.", true);
        console.error("Error al consultar productos:", error);
    }
}

async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categorias`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        if (!response.ok) throw new Error(`El servidor respondió con código ${response.status}.`);

        const categories = await response.json();
        categories.forEach((category) => {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.nombre;
            categoryFilter.append(option);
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
        const response = await fetch(`${API_URL}/productos?stockBajo=true`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        if (!response.ok) throw new Error(`El servidor respondió con código ${response.status}.`);

        const products = await response.json();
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

productSearch.addEventListener("input", () => {
    if (productSearch.value.trim()) {
        categoryFilter.value = "";
        lowStockFilter.checked = false;
    }
});

categoryFilter.addEventListener("change", () => {
    if (categoryFilter.value) {
        productSearch.value = "";
        lowStockFilter.checked = false;
    }
});

lowStockFilter.addEventListener("change", () => {
    if (lowStockFilter.checked) {
        productSearch.value = "";
        categoryFilter.value = "";
    }
});

document.getElementById("clear-filters").addEventListener("click", () => {
    productForm.reset();
    loadProducts({});
});

document.getElementById("refresh-products").addEventListener("click", () => {
    loadProducts();
    loadStockAlerts();
});

document.getElementById("low-stock-shortcut").addEventListener("click", (event) => {
    event.preventDefault();
    lowStockFilter.checked = true;
    productSearch.value = "";
    categoryFilter.value = "";
    loadProducts({ stockBajo: "true" });
    document.getElementById("stock-alerts").scrollIntoView({ behavior: "smooth" });
});

loadCategories();
loadProducts({});
loadStockAlerts();
