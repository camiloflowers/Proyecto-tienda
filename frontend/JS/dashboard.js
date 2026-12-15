const API_URL = "http://localhost:8080/api";

const numberFormatter = new Intl.NumberFormat("es-CO");
const dashboardElements = {
    totalProducts: document.getElementById("total-products"),
    availableProducts: document.getElementById("available-products"),
    totalUnits: document.getElementById("total-units"),
    registeredUnits: document.getElementById("registered-units"),
    lowStockProducts: document.getElementById("low-stock-products"),
    outOfStockProducts: document.getElementById("out-of-stock-products"),
    stockAlerts: document.getElementById("stock-alerts"),
    notification: document.getElementById("notification-area"),
    notificationTitle: document.getElementById("notification-title"),
    notificationDescription: document.getElementById("notification-description")
};

function showError(message) {
    dashboardElements.notificationTitle.textContent = "No se pudo actualizar el inventario";
    dashboardElements.notificationDescription.textContent = message;
    dashboardElements.notification.hidden = false;
}

function renderStockAlerts(products) {
    const productsToRestock = products.filter((product) => {
        const stock = Number(product.stock ?? 0);
        const minimum = Number(product.stockMin ?? 0);
        return stock <= minimum;
    });

    dashboardElements.stockAlerts.replaceChildren();

    if (productsToRestock.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "No hay productos por debajo del stock mínimo.";
        emptyMessage.className = "positive-text";
        dashboardElements.stockAlerts.append(emptyMessage);
        return;
    }

    productsToRestock.forEach((product) => {
        const alert = document.createElement("p");
        const stock = Number(product.stock ?? 0);
        const minimum = Number(product.stockMin ?? 0);
        alert.className = stock === 0 ? "danger-text" : "warning-text";
        alert.textContent = `${product.nombre} (${product.codigo}): ${numberFormatter.format(stock)} unidades, mínimo ${numberFormatter.format(minimum)}.`;
        dashboardElements.stockAlerts.append(alert);
    });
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

        const products = await response.json();
        const totalUnits = products.reduce((total, product) => {
            return total + Number(product.stock ?? 0);
        }, 0);
        const availableCount = products.filter((product) => {
            return product.status?.descripcion === "DISPONIBLE";
        }).length;
        const lowStockCount = products.filter((product) => {
            return Number(product.stock ?? 0) <= Number(product.stockMin ?? 0);
        }).length;
        const outOfStockCount = products.filter((product) => {
            return Number(product.stock ?? 0) === 0;
        }).length;

        dashboardElements.totalProducts.textContent = numberFormatter.format(products.length);
        dashboardElements.availableProducts.textContent = `${numberFormatter.format(availableCount)} disponibles`;
        dashboardElements.totalUnits.textContent = numberFormatter.format(totalUnits);
        dashboardElements.registeredUnits.textContent = "Unidades sumadas por producto";
        dashboardElements.lowStockProducts.textContent = numberFormatter.format(lowStockCount);
        dashboardElements.outOfStockProducts.textContent = numberFormatter.format(outOfStockCount);

        renderStockAlerts(products);
    } catch (error) {
        dashboardElements.stockAlerts.replaceChildren();
        const errorMessage = document.createElement("p");
        errorMessage.className = "danger-text";
        errorMessage.textContent = "No se pudieron cargar las alertas de stock.";
        dashboardElements.stockAlerts.append(errorMessage);
        showError("Confirma que Spring Boot esté activo en localhost:8080 y vuelve a cargar la página.");
        console.error("Error al consultar el inventario del dashboard:", error);
    }
}

document.getElementById("notification-close").addEventListener("click", () => {
    dashboardElements.notification.hidden = true;
});

loadDashboardInventory();
