/* =========================================
   CASA MANGO - INICIO DE SESIÓN
   ========================================= */

const loginForm = document.getElementById("loginForm");
const userInput = document.getElementById("usuario");
const passwordInput = document.getElementById("contrasena");
const showPasswordButton = document.querySelector(".show-password");
const loginButton = loginForm.querySelector("button[type='submit']");
const loginError = document.getElementById("login-error");


function showLoginError(message) {

    loginError.textContent = message;

    loginError.hidden = !message;

}


showPasswordButton.addEventListener("click", () => {

    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";

    showPasswordButton.textContent = isHidden ? "Ocultar" : "Mostrar";

});


loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    showLoginError("");

    loginButton.disabled = true;

    try {

        const response = await apiFetch("sesion", {
            method: "POST",
            body: JSON.stringify({
                usuario: userInput.value.trim(),
                clave: passwordInput.value
            })
        });

        if (response.ok) {
            window.location.replace("dashboard.html");
            return;
        }

        passwordInput.value = "";

        showLoginError(
            response.status === 401 || response.status === 400
                ? "Usuario o contraseña incorrectos."
                : `No se pudo iniciar sesión (HTTP ${response.status}).`
        );

        passwordInput.focus();

    } catch (error) {

        showLoginError("No se pudo conectar con el servidor. Comprueba que Spring Boot esté activo.");

        console.error("Error al iniciar sesión:", error);

    } finally {

        loginButton.disabled = false;

    }

});


// Si ya hay una sesión abierta, no hace falta volver a entrar.
apiFetch("sesion")
    .then(response => {
        if (response.ok) window.location.replace("dashboard.html");
    })
    .catch(() => { /* El aviso se muestra al intentar entrar. */ });
