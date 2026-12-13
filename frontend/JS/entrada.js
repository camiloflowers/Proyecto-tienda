
/* =========================================
   CASA MANGO - JAVASCRIPT DE ENTRADAS
   ========================================= */


/* ELEMENTOS DEL DOM */

const entryForm = document.getElementById("entry-form");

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


/* ESTADO INICIAL DEL HISTORIAL */

function showEmptyHistory(message = "Todavía no hay entradas registradas.") {

    if (!entriesList) return;

    entriesList.innerHTML = `
        <tr>
            <td colspan="4" class="entries-empty">
                ${message}
            </td>
        </tr>
    `;

}


/* MOSTRAR ESTADO VACÍO */

showEmptyHistory();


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


/* BUSCAR EN EL HISTORIAL */

if (entrySearch) {

    entrySearch.addEventListener("input", function () {

        const searchValue = this.value.trim().toLowerCase();

        const rows = entriesList.querySelectorAll("tr");

        let visibleRows = 0;

        rows.forEach(row => {

            if (row.querySelector(".entries-empty")) return;

            const rowText = row.textContent.toLowerCase();

            const matches = rowText.includes(searchValue);

            row.style.display = matches ? "" : "none";

            if (matches) visibleRows++;

        });

        const hasRecords = Array.from(rows).some(
            row => !row.querySelector(".entries-empty")
        );

        if (!hasRecords) {

            showEmptyHistory(
                searchValue
                    ? "No hay registros disponibles para buscar."
                    : "Todavía no hay entradas registradas."
            );

        } else if (visibleRows === 0) {

            showEmptyHistory("No se encontraron resultados.");

        }

    });

}


/* FILTRO POR PERÍODO */

if (entryPeriod) {

    entryPeriod.addEventListener("change", function () {

        const selectedPeriod = this.value;

        if (selectedPeriod === "7") {

            showEmptyHistory("No hay entradas registradas en los últimos 7 días.");

        } else if (selectedPeriod === "30") {

            showEmptyHistory("No hay entradas registradas en los últimos 30 días.");

        } else {

            showEmptyHistory("Todavía no hay entradas registradas.");

        }

    });

}


/* LIMPIAR FORMULARIO */

if (entryForm) {

    entryForm.addEventListener("reset", function () {

        window.setTimeout(() => {

            entryDate.value = getLocalDate();

            hideNotification();

            stockPreview.hidden = true;

        }, 0);

    });

}


/* PREPARAR REGISTRO DE ENTRADA */

if (entryForm) {

    entryForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const quantity = Number(
            document.getElementById("entry-quantity").value
        );

        const cost = Number(
            document.getElementById("entry-cost").value
        );

        if (quantity <= 0 || cost < 0) {

            showNotification(
                "Datos incorrectos",
                "Verifica la cantidad y el costo unitario.",
                "warning"
            );

            return;

        }

        showNotification(
            "Conexión pendiente",
            "El formulario está preparado, pero todavía debemos conectar el catálogo de productos, proveedores y la base de datos para registrar entradas reales.",
            "warning"
        );

    });

}
