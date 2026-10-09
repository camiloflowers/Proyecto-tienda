
const formulario = document.getElementById("loginForm");

formulario.addEventListener("submit", function(event) {
    event.preventDefault();

    const usuario = document.getElementById("usuario").value;
    const contrasena = document.getElementById("contrasena").value;

    // Credenciales provisionales para las pruebas
    const usuarioCorrecto = "admin";
    const contrasenaCorrecta = "CasaMango123";

    if (
        usuario === usuarioCorrecto &&
        contrasena === contrasenaCorrecta
    ) {
        alert("¡Bienvenido al sistema de Casa Mango!");

        window.location.href = "dashboard.html";
    } else {
        alert("Usuario o contraseña incorrectos.");
    }
});