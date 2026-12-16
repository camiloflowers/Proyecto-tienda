# Backend

API REST de Spring Boot para PostgreSQL. Requiere Java 21, Maven y una base de datos `bdtiendamanguitos` creada con `Database/script_tienda.sql`.

## Iniciar en PowerShell

Desde la carpeta `Backend`, define la contraseña del usuario PostgreSQL y arranca la aplicación:

```powershell
$env:DB_PASSWORD = "1234"
mvn spring-boot:run
```

Opcionalmente puedes configurar `DB_URL` y `DB_USERNAME`. Por defecto usa `jdbc:postgresql://localhost:5432/bdtiendamanguitos` y el usuario `postgres`. No se generan ni alteran tablas desde Hibernate.

## Usuarios

El script de la base de datos pide los datos del primer usuario. Para crear otro, o cambiar una contraseña, usa `psql` conectado a `bdtiendamanguitos`:

```sql
-- Usuario nuevo
INSERT INTO tmusuarios (pkcedusua, nombre, usuario, clave)
VALUES ('CEDULA', 'Nombre completo', 'usuario', crypt('CONTRASEÑA', gen_salt('bf', 10)));

-- Cambiar la contraseña
UPDATE tmusuarios SET clave = crypt('CONTRASEÑA', gen_salt('bf', 10)) WHERE usuario = 'usuario';
```

La contraseña se guarda cifrada con BCrypt. Un usuario en estado `INACTIVO` no puede entrar.

## Rutas disponibles

Todas exigen haber iniciado sesión, excepto `POST /api/sesion`.

- `POST http://localhost:8080/api/sesion` — inicia sesión con `usuario` y `clave`.
- `GET http://localhost:8080/api/sesion` — usuario de la sesión actual.
- `DELETE http://localhost:8080/api/sesion` — cierra la sesión.

- `GET http://localhost:8080/api/productos` — lista productos.
- `GET http://localhost:8080/api/productos/1` — producto por ID.
- `GET http://localhost:8080/api/productos?nombre=leche` — busca por nombre.
- `GET http://localhost:8080/api/productos?categoriaId=4` — filtra por categoría.
- `GET http://localhost:8080/api/productos?stockBajo=true` — productos por debajo del stock mínimo.
- `GET http://localhost:8080/api/productos?eliminados=true` — productos eliminados. Las demás listas no los incluyen.
- `POST http://localhost:8080/api/productos` — agrega un producto. El stock inicial se registra como una entrada.
- `PUT http://localhost:8080/api/productos/1` — edita un producto. El stock solo cambia con entradas y salidas.
- `DELETE http://localhost:8080/api/productos/1` — elimina un producto: queda `INACTIVO` y conserva su historial.
- `POST http://localhost:8080/api/productos/1/restaurar` — restaura un producto eliminado.
- `GET http://localhost:8080/api/categorias` — lista categorías.
- `GET http://localhost:8080/api/entradas` — historial de entradas, de la más reciente a la más antigua.
- `GET http://localhost:8080/api/salidas` — historial de salidas, de la más reciente a la más antigua.
- `POST http://localhost:8080/api/entradas` — registra una entrada. Si el producto está vencido, hay que cambiar antes su fecha de vencimiento.
- `POST http://localhost:8080/api/salidas` — registra una salida (`VENTA` o `RETIRO`). Un producto vencido solo se puede retirar.

Para consumir la API desde el navegador, sirve el frontend en `localhost:5500` (por ejemplo, con Live Server). Esa dirección está permitida por CORS en `SeguridadConfig`.
