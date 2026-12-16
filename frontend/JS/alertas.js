
/* =========================================
   CASA MANGO - JAVASCRIPT DE ALERTAS
   ========================================= */


/* =========================================
   CONFIGURACIÓN
   ========================================= */

const ALERTS_PER_PAGE = 6;

// Productos cargados desde Spring Boot (JS/api.js).
let products = [];

// Mensaje mientras no hay datos cargados.
let loadMessage = "Cargando alertas…";

let currentPage = 1;

let currentTab = "all";


/* =========================================
   ELEMENTOS DEL DOM
   ========================================= */

const alertsList = document.getElementById("alerts-list");

const alertsSearch = document.getElementById("alerts-search");

const categoryFilter = document.getElementById("category-filter");

const priorityFilter = document.getElementById("priority-filter");

const alertsPagination = document.getElementById("alerts-pagination");

const exportAlertsButton = document.getElementById("export-alerts");

const notificationArea = document.getElementById("alerts-notification");

const notificationTitle = document.getElementById("alerts-notification-title");

const notificationDescription = document.getElementById("alerts-notification-description");

const notificationClose = document.getElementById("alerts-notification-close");


/* =========================================
   NORMALIZAR DATOS
   ========================================= */

function getToday() {

    const date = new Date();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${date.getFullYear()}-${month}-${day}`;

}


function normalizeProduct(product) {

    return {

        id: product.id,

        name: product.name ?? product.nombre ?? "",

        code: product.code ?? product.codigo ?? "",

        category: product.category ?? product.categoria?.nombre ?? "Sin categoría",

        // Vence el día indicado: se considera vencido desde el día siguiente.
        expired: product.expired ??
            Boolean(product.fechaVencimiento && product.fechaVencimiento < getToday()),

        stock: Number(product.stock ?? product.stock_actual ?? 0),

        minimumStock: Number(
            product.minimumStock ??
            product.stockMin ??
            product.minStock ??
            product.stock_minimo ??
            product.minimum_stock ??
            0
        )

    };

}


/* =========================================
   OBTENER ALERTAS
   ========================================= */

function getAlerts() {

    return products
        .map(normalizeProduct)
        .filter(product => {

            return product.stock <= 0 ||
                product.stock <= product.minimumStock;

        })
        .map(product => {

            const isOutOfStock = product.stock <= 0;

            return {

                ...product,

                status: isOutOfStock ? "out" : "low",

                missing: Math.max(
                    0,
                    product.minimumStock - product.stock
                )

            };

        });

}


/* =========================================
   NOTIFICACIONES
   ========================================= */

function showNotification(title, description) {

    notificationTitle.textContent = title;

    notificationDescription.textContent = description;

    notificationArea.hidden = false;

}


function hideNotification() {

    notificationArea.hidden = true;

}


notificationClose.addEventListener("click", hideNotification);


/* =========================================
   ACTUALIZAR NOTIFICACIÓN GENERAL
   ========================================= */

function updateNotification() {

    const alerts = getAlerts();

    const outProducts = alerts.filter(
        product => product.status === "out"
    );

    const lowProducts = alerts.filter(
        product => product.status === "low"
    );


    if (alerts.length === 0) {

        notificationArea.hidden = true;

        return;

    }


    notificationTitle.textContent =
        `${alerts.length} productos necesitan reposición`;


    notificationDescription.textContent =
        `${outProducts.length} productos están agotados y ${lowProducts.length} tienen existencias iguales o menores a su stock mínimo.`;


    notificationArea.hidden = false;

}


/* =========================================
   ACTUALIZAR ESTADÍSTICAS
   ========================================= */

function updateStatistics() {

    const alerts = getAlerts();


    const outProducts = alerts.filter(
        product => product.status === "out"
    );


    const lowProducts = alerts.filter(
        product => product.status === "low"
    );


    const normalProducts = products.filter(product => {

        const normalized = normalizeProduct(product);

        return normalized.stock > normalized.minimumStock;

    });


    document.getElementById("out-of-stock-count").textContent =
        outProducts.length;


    document.getElementById("low-stock-count").textContent =
        lowProducts.length;


    document.getElementById("normal-stock-count").textContent =
        normalProducts.length;


    document.getElementById("all-alerts-tab-count").textContent =
        `(${alerts.length})`;


    document.getElementById("out-alerts-tab-count").textContent =
        `(${outProducts.length})`;


    document.getElementById("low-alerts-tab-count").textContent =
        `(${lowProducts.length})`;


    updateNotification();

}


/* =========================================
   CARGAR CATEGORÍAS
   ========================================= */

function loadCategories() {

    const selectedCategory = categoryFilter.value;

    const categories = [

        ...new Set(

            products.map(product => {

                return normalizeProduct(product).category;

            })

        )

    ].sort((a, b) => a.localeCompare(b));


    categoryFilter.innerHTML = `

        <option value="all">
            Todas las categorías
        </option>

        ${categories.map(category => `

            <option value="${escapeHTML(category)}">
                ${escapeHTML(category)}
            </option>

        `).join("")}

    `;


    if (categories.includes(selectedCategory)) {

        categoryFilter.value = selectedCategory;

    }

}


/* =========================================
   ESCAPAR TEXTO HTML
   ========================================= */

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
   FILTRAR ALERTAS
   ========================================= */

function getFilteredAlerts() {

    let alerts = getAlerts();


    /* FILTRO POR PESTAÑA */

    if (currentTab === "out") {

        alerts = alerts.filter(
            product => product.status === "out"
        );

    }

    if (currentTab === "low") {

        alerts = alerts.filter(
            product => product.status === "low"
        );

    }


    /* BÚSQUEDA */

    const search = alertsSearch.value.trim().toLowerCase();


    if (search) {

        alerts = alerts.filter(product => {

            return (

                product.name.toLowerCase().includes(search) ||

                product.code.toLowerCase().includes(search)

            );

        });

    }


    /* CATEGORÍA */

    const category = categoryFilter.value;


    if (category !== "all") {

        alerts = alerts.filter(
            product => product.category === category
        );

    }


    /* ORDENAMIENTO */

    const priority = priorityFilter.value;


    if (priority === "high-to-low") {

        alerts.sort((a, b) => {

            if (a.status !== b.status) {

                return a.status === "out" ? -1 : 1;

            }

            return b.missing - a.missing;

        });

    }


    if (priority === "low-to-high") {

        alerts.sort((a, b) => {

            if (a.status !== b.status) {

                return a.status === "low" ? -1 : 1;

            }

            return a.missing - b.missing;

        });

    }


    if (priority === "name") {

        alerts.sort((a, b) => {

            return a.name.localeCompare(b.name);

        });

    }


    return alerts;

}


/* =========================================
   MOSTRAR TABLA
   ========================================= */

function renderAlerts() {

    const filteredAlerts = getFilteredAlerts();


    const totalPages = Math.ceil(
        filteredAlerts.length / ALERTS_PER_PAGE
    );


    if (totalPages > 0 && currentPage > totalPages) {

        currentPage = totalPages;

    }


    const startIndex = (currentPage - 1) * ALERTS_PER_PAGE;


    const visibleAlerts = filteredAlerts.slice(

        startIndex,

        startIndex + ALERTS_PER_PAGE

    );


    /* ESTADO VACÍO */

    if (visibleAlerts.length === 0) {

        let message = "No hay alertas para mostrar.";

        let description = "Todos los productos tienen existencias suficientes.";


        if (loadMessage) {

            message = loadMessage;

            description = "";

        } else if (products.length === 0) {

            message = "Todavía no hay productos registrados.";

            description = "Las alertas aparecerán cuando se registren productos en el inventario.";

        } else if (getAlerts().length === 0) {

            message = "Inventario sin alertas.";

            description = "Todos los productos tienen existencias por encima de su mínimo.";

        } else {

            description = "No encontramos resultados con los filtros seleccionados.";

        }


        alertsList.innerHTML = `

            <tr>

                <td colspan="7" class="alerts-empty">

                    <strong>${escapeHTML(message)}</strong>

                    ${escapeHTML(description)}

                </td>

            </tr>

        `;

    } else {

        alertsList.innerHTML = visibleAlerts.map(product => {

            const statusLabel = product.status === "out"
                ? "Agotado"
                : "Stock bajo";


            return `

                <tr>

                    <td>

                        <div class="alert-product-cell">

                            <strong>
                                ${escapeHTML(product.name)}
                            </strong>

                            <span>
                                ${escapeHTML(product.code)}
                            </span>

                            ${product.expired
                                ? `<span class="expired-note">Vencido: retira las unidades y <a href="productos.html?editar=${encodeURIComponent(product.id)}">cambia la fecha</a> antes de reponer</span>`
                                : ""}

                        </div>

                    </td>


                    <td>
                        ${escapeHTML(product.category)}
                    </td>


                    <td>
                        ${product.stock}
                    </td>


                    <td>
                        ${product.minimumStock}
                    </td>


                    <td class="missing-units">
                        ${product.missing} uds.
                    </td>


                    <td>

                        <span class="alert-status ${product.status}">

                            ${statusLabel}

                        </span>

                    </td>


                    <td>

                        <a
                            href="entrada.html?producto=${encodeURIComponent(product.id)}"
                            class="register-entry-link">

                            Registrar entrada

                        </a>

                    </td>

                </tr>

            `;

        }).join("");

    }


    renderPagination(filteredAlerts.length);

}


/* =========================================
   PAGINACIÓN
   ========================================= */

function renderPagination(totalItems) {

    const totalPages = Math.ceil(
        totalItems / ALERTS_PER_PAGE
    );


    if (totalItems === 0) {

        alertsPagination.innerHTML = "";

        return;

    }


    const start = (currentPage - 1) * ALERTS_PER_PAGE + 1;

    const end = Math.min(
        currentPage * ALERTS_PER_PAGE,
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


    alertsPagination.innerHTML = buttons;

}


alertsPagination.addEventListener("click", event => {

    const button = event.target.closest("button[data-page]");

    if (!button || button.disabled) return;


    currentPage = Number(button.dataset.page);

    renderAlerts();

});


/* =========================================
   CAMBIAR PESTAÑAS
   ========================================= */

document.querySelectorAll(".alert-tab").forEach(tab => {

    tab.addEventListener("click", () => {

        currentTab = tab.dataset.tab;

        currentPage = 1;


        document.querySelectorAll(".alert-tab").forEach(item => {

            item.classList.remove("active");

        });


        tab.classList.add("active");


        renderAlerts();

    });

});


/* =========================================
   BUSCADOR Y FILTROS
   ========================================= */

alertsSearch.addEventListener("input", () => {

    currentPage = 1;

    renderAlerts();

});


categoryFilter.addEventListener("change", () => {

    currentPage = 1;

    renderAlerts();

});


priorityFilter.addEventListener("change", () => {

    currentPage = 1;

    renderAlerts();

});


/* =========================================
   EXPORTAR ALERTAS CSV
   ========================================= */

exportAlertsButton.addEventListener("click", () => {

    const alerts = getFilteredAlerts();


    if (alerts.length === 0) {

        showNotification(
            "No hay alertas para exportar",
            "No existen registros que coincidan con los filtros actuales."
        );

        return;

    }


    const headers = [

        "Producto",
        "Código",
        "Categoría",
        "Stock actual",
        "Stock mínimo",
        "Unidades faltantes",
        "Estado"

    ];


    const rows = alerts.map(product => [

        product.name,

        product.code,

        product.category,

        product.stock,

        product.minimumStock,

        product.missing,

        product.status === "out" ? "Agotado" : "Stock bajo"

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

    link.download = "alertas_stock_casa_mango.csv";

    link.click();


    URL.revokeObjectURL(url);


    showNotification(
        "Exportación completada",
        "Las alertas se exportaron correctamente."
    );

});


/* =========================================
   ACTUALIZAR DATOS DE PRODUCTOS
   ========================================= */

function setAlertProducts(newProducts) {

    if (!Array.isArray(newProducts)) {

        console.error("Los productos deben recibirse como un arreglo.");

        return;

    }


    products = newProducts.map(normalizeProduct);

    currentPage = 1;

    loadCategories();

    updateStatistics();

    renderAlerts();

}


/* =========================================
   INICIALIZAR PANTALLA
   ========================================= */

async function initializeAlerts() {

    renderAlerts();

    try {

        const data = await getJSON("productos");

        loadMessage = null;

        setAlertProducts(data);

    } catch (error) {

        loadMessage = "No se pudieron cargar las alertas.";

        renderAlerts();

        showNotification(
            "No se pudo consultar el inventario",
            "Confirma que Spring Boot esté activo en localhost:8080 y vuelve a cargar la página."
        );

        console.error("Error al cargar las alertas:", error);

    }

}


initializeAlerts();
