# Backend

API REST de Spring Boot para PostgreSQL. Requiere Java 21, Maven y una base de datos `bdtiendamanguitos` creada con `Database/script_tienda.sql`.

## Iniciar en PowerShell

Desde la carpeta `Backend`, define la contraseña del usuario PostgreSQL y arranca la aplicación:

```powershell
$env:DB_PASSWORD = "1234"
mvn spring-boot:run
```

Opcionalmente puedes configurar `DB_URL` y `DB_USERNAME`. Por defecto usa `jdbc:postgresql://localhost:5432/bdtiendamanguitos` y el usuario `postgres`. No se generan ni alteran tablas desde Hibernate.

## Rutas disponibles

- `GET http://localhost:8080/api/productos` — lista productos.
- `GET http://localhost:8080/api/productos/1` — producto por ID.
- `GET http://localhost:8080/api/productos?nombre=leche` — busca por nombre.
- `GET http://localhost:8080/api/productos?categoriaId=4` — filtra por categoría.
- `GET http://localhost:8080/api/productos?stockBajo=true` — productos por debajo del stock mínimo.
- `GET http://localhost:8080/api/categorias` — lista categorías.

Para consumir la API desde el navegador, sirve el frontend en `localhost:5500` (por ejemplo, con Live Server). Esa dirección está permitida por CORS en los controladores.
