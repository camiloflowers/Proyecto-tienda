
# Importamos Flask para crear nuestro servidor
from flask import Flask, jsonify

# Creamos la aplicación
app = Flask(__name__)


# Ruta principal para comprobar que el servidor funciona
@app.route("/")
def inicio():
    return """
    <h1>Casa Mango</h1>
    <p>El servidor backend está funcionando correctamente.</p>
    """


# Ruta para obtener la información del Dashboard
@app.route("/api/dashboard", methods=["GET"])
def obtener_dashboard():

    # Por ahora no esta conectada a la BD
    

    datos_dashboard = {
        "datos_disponibles": False,
        "total_productos": None,
        "total_unidades": None,
        "productos_bajo_stock": None,
        "productos_agotados": None,
        "movimientos": [],
        "alertas": []
    }

    return jsonify(datos_dashboard)


# Iniciamos el servidor
if __name__ == "__main__":
    app.run(debug=True)
