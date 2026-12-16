/* =========================================
   CASA MANGO - CONEXIÓN CON SPRING BOOT
   ========================================= */

// Se carga antes del JavaScript de cada página.
// Usa el mismo nombre de equipo que la página (localhost o 127.0.0.1):
// si fueran distintos, el navegador no enviaría la cookie de sesión.
const API_URL = `http://${window.location.hostname || "localhost"}:8080/api`;

const isLoginPage = document.getElementById("loginForm") !== null;


// Todas las llamadas al servidor pasan por aquí: incluye la sesión
// y, si ya no es válida, vuelve al inicio de sesión.
async function apiFetch(path, options = {}) {

    const headers = { Accept: "application/json" };

    if (options.body) headers["Content-Type"] = "application/json";

    const response = await fetch(`${API_URL}/${path}`, {
        cache: "no-store",
        credentials: "include",
        headers,
        ...options
    });

    if (response.status === 401 && !isLoginPage) {
        window.location.replace("index.html");
    }

    return response;

}


async function getJSON(path) {

    const response = await apiFetch(path);

    if (!response.ok) {
        throw new Error(`El servidor respondió con código ${response.status}.`);
    }

    return response.json();

}


// Historial completo, del movimiento más reciente al más antiguo.
async function getMovements() {

    const [entries, exits] = await Promise.all([
        getJSON("entradas"),
        getJSON("salidas")
    ]);

    return { entries, exits };

}


// Folio visible de un movimiento: ENT-0001 o SAL-0001.
function getFolio(movement) {

    const prefix = movement.tipo === "ENTRADA" ? "ENT" : "SAL";

    return `${prefix}-${String(movement.id).padStart(4, "0")}`;

}


// Nombre visible del tipo guardado en la base de datos.
function getTypeLabel(movement) {

    const labels = { ENTRADA: "Recepción", VENTA: "Venta", RETIRO: "Retiro" };

    return labels[movement.tipo] ?? movement.tipo;

}


// Motivo del rechazo enviado por el servidor, listo para mostrarlo.
async function readError(response) {

    const fallback = `No se pudo completar la operación (HTTP ${response.status}).`;

    try {

        const body = await response.json();

        if (body.detail === "Invalid request content.") return "Revisa los datos del formulario.";

        return body.detail || body.message || body.title || fallback;

    } catch {

        return fallback;

    }

}



/* =========================================
   SESIÓN DEL USUARIO
   ========================================= */

async function loadSession() {

    try {

        const user = await getJSON("sesion");

        document.querySelectorAll("#user-name, .session-name").forEach(element => {
            element.textContent = user.nombre;
        });

        document.querySelectorAll("#user-role").forEach(element => {
            element.textContent = user.usuario;
        });

    } catch (error) {

        console.error("No se pudo consultar la sesión:", error);

    }

}


async function logout(event) {

    event.preventDefault();

    try {

        const response = await apiFetch("sesion", { method: "DELETE" });

        if (response.ok || response.status === 401) {
            window.location.replace("index.html");
            return;
        }

        throw new Error(`El servidor respondió con código ${response.status}.`);

    } catch (error) {

        console.error("Error al cerrar sesión:", error);

        alert("No se pudo cerrar la sesión. Comprueba que Spring Boot esté activo y vuelve a intentarlo.");

    }

}


if (!isLoginPage) {

    loadSession();

    document.querySelector(".logout-container a")?.addEventListener("click", logout);

    // Al volver con el botón Atrás, comprueba de nuevo que la sesión siga abierta.
    window.addEventListener("pageshow", event => {
        if (event.persisted) window.location.reload();
    });

}
