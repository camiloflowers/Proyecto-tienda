# Borrador de arquitectura de software

**Asignatura:** Desarrollo de Plataformas  
**Proyecto:** Sistema de gestión de inventarios para tiendas de barrio

## Clase 01. Decisiones de arquitectura

### 1. Descripción de la arquitectura actual

Nuestro proyecto es un sistema web de inventarios con arquitectura cliente-servidor que permite consultar y gestionar productos mediante una interfaz de usuario y una base de datos centralizada que mantiene las restricciones de la información.

### 2. Cinco decisiones de arquitectura y alternativas descartadas

A partir de los avances del proyecto, identificamos las siguientes decisiones y justificamos las alternativas que no se priorizarían en esta etapa.

| N.º | Decisión | Alternativa descartada o no priorizada | Justificación |
| --- | --- | --- | --- |
| 1 | Desarrollar una aplicación web. | Crear una aplicación de escritorio en Java. | Una aplicación web permite acceder desde el navegador sin instalar un programa diferente en cada equipo. |
| 2 | Utilizar PostgreSQL como gestor de base de datos. | Utilizar una base de datos no relacional, como MongoDB. | Los productos y sus existencias requieren información estructurada, restricciones y operaciones que mantengan la consistencia de los datos. |
| 3 | Desarrollar la interfaz con HTML, CSS y JavaScript. | Utilizar un framework de frontend desde el inicio. | Estas tecnologías permiten construir una interfaz sencilla sin añadir complejidad innecesaria al proyecto. |
| 4 | Trabajar con infraestructura local durante el desarrollo. | Desplegar desde el inicio en un servicio en la nube. | Nos permite realizar pruebas y corregir errores sin asumir costos de alojamiento en esta primera etapa. |
| 5 | Mantener restricciones de los productos en la base de datos. | Depender únicamente de las validaciones de la interfaz. | Las restricciones en la base de datos ayudan a evitar información incorrecta, incluso si una validación de la interfaz falla. |

Las alternativas de las decisiones 2 a 5 se plantean como parte de este análisis; deben validarse con el equipo si ya se habían evaluado otras opciones.

### 3. Decisión más costosa de cambiar

Consideramos que la decisión más costosa de cambiar sería el gestor de base de datos, especialmente si se pasa de una base de datos relacional a una no relacional. Tendríamos que adaptar la estructura de los datos, las consultas, las restricciones y la forma en que el sistema realiza las operaciones del inventario. También sería necesario migrar los registros existentes y hacer pruebas para comprobar que no se pierda información ni se alteren las cantidades de los productos.

## Clase 02. Plataformas y ecosistema

### 1. Plataformas de ejecución, desarrollo e infraestructura

| Tipo | Plataforma o tecnología | Función |
| --- | --- | --- |
| Ejecución | Navegador web | Permite al usuario acceder a la interfaz y realizar las operaciones del inventario. |
| Desarrollo | HTML, CSS y JavaScript | Permiten construir la estructura, el diseño y la interacción de la interfaz web. |
| Desarrollo y gestión de datos | PostgreSQL | Permite almacenar, consultar y gestionar la información de los productos. |
| Infraestructura | Entorno local | Actualmente es el entorno en el que se desarrolla y se prueba el sistema. |

La tecnología específica del servidor de aplicaciones queda pendiente de confirmar con el código del proyecto.

### 2. ¿Es una aplicación o una plataforma?

Actualmente nuestro proyecto es una aplicación web, ya que está enfocado en resolver una necesidad específica: mejorar la gestión del inventario de una tienda.

Sin embargo, podría evolucionar a una plataforma que permita a diferentes tiendas utilizar el servicio de manera independiente. Para lograrlo, sería necesario separar la información de cada negocio, gestionar usuarios y permisos y ofrecer mecanismos de integración para terceros. De esta manera, otros negocios y servicios podrían aprovechar las capacidades del sistema.

### 3. Terceros y capacidades que les ofreceríamos

| Tercero | Capacidad que se le podría ofrecer |
| --- | --- |
| Tiendas de barrio | Registrar productos, consultar existencias y llevar un mejor control del inventario. |
| Proveedores de mercancía | Consultar, con autorización, qué productos necesitan reposición para facilitar el abastecimiento. |
| Desarrolladores de sistemas de ventas o facturación | Integrar sus aplicaciones con el inventario mediante una API para consultar productos o registrar movimientos autorizados. |

Estas integraciones son posibilidades de crecimiento del proyecto y no funcionalidades que se afirmen como implementadas actualmente.

### 4. Propuesta de tres endpoints públicos

Proponemos una API que permita conectar la interfaz del sistema y, a futuro, aplicaciones externas autorizadas.

| Método | Endpoint | Función |
| --- | --- | --- |
| GET | `/api/productos` | Consultar el listado de productos disponibles y sus existencias. |
| POST | `/api/productos` | Registrar un nuevo producto en el inventario. |
| POST | `/api/movimientos` | Registrar una entrada o salida de mercancía y actualizar las existencias. |

Que los endpoints sean públicos significa que se ofrecen mediante una interfaz documentada; no significa que cualquier persona pueda modificar el inventario. Se propone que requieran autenticación y permisos según la operación. Las rutas son propuestas y todavía deben comprobarse o implementarse en el backend.

## Clase 03. Atributos de calidad

### 1. Tres atributos de calidad y su justificación

- **Seguridad:** Es importante proteger los datos del negocio y evitar que personas no autorizadas consulten o modifiquen el inventario.
- **Rendimiento:** Necesitamos que el sistema responda rápidamente al listar o buscar productos, para no generar demoras durante las actividades de la tienda.
- **Fiabilidad:** El sistema debe mostrar cantidades correctas de los productos y mantener la consistencia del inventario después de cada entrada o salida de mercancía.

### 2. Escenarios de calidad

| Atributo | Estímulo | Entorno | Respuesta del sistema | Medida verificable propuesta |
| --- | --- | --- | --- | --- |
| Seguridad | Un usuario sin permisos intenta modificar las existencias. | Sistema en funcionamiento durante la jornada de la tienda. | El sistema rechaza la solicitud y no modifica los datos. | Rechazar el 100 % de 10 intentos de modificación no autorizada, sin cambios en el inventario. |
| Rendimiento | Un usuario solicita el listado de productos. | Entorno local, con 1.000 productos registrados y 5 usuarios realizando consultas simultáneas. | El sistema consulta los datos y devuelve el listado solicitado. | Al menos 95 de 100 solicitudes deben completarse en menos de 2 segundos. |
| Fiabilidad | Un usuario registra entradas y salidas de mercancía, incluyendo intentos de retirar más unidades de las disponibles. | Sistema en funcionamiento con existencias registradas. | El sistema actualiza correctamente las cantidades y rechaza las salidas que generarían existencias negativas. | En 20 operaciones de prueba, el stock final debe coincidir con el valor esperado y no debe existir ningún stock negativo. |

Las medidas anteriores son objetivos de calidad propuestos. No corresponden a resultados de pruebas ya ejecutadas.

### 3. Atributo que estamos dispuestos a sacrificar

Estamos dispuestos a sacrificar la disponibilidad continua de 24 horas al día durante la etapa inicial, ya que el sistema está pensado para utilizarse principalmente durante la jornada laboral de la tienda, de aproximadamente 8 horas diarias.

Esto permitiría realizar actividades de mantenimiento fuera del horario de atención y reducir la necesidad de infraestructura adicional. Sin embargo, el sistema debe procurar mantenerse disponible durante las horas en las que el negocio lo necesita.

## Clase 04. Estilos de arquitectura

### 1. Estilos que utiliza el proyecto

- **Arquitectura cliente-servidor:** El usuario interactúa con el sistema desde el navegador y las solicitudes deben ser atendidas por un servidor encargado de acceder a los datos del inventario.
- **Arquitectura en capas:** Proponemos separar la presentación, la lógica del negocio y el acceso a los datos para facilitar el mantenimiento y evitar que todas las responsabilidades se encuentren mezcladas.
- **Arquitectura monolítica:** Es el estilo que proponemos para el backend en esta etapa, porque las funcionalidades del inventario pueden mantenerse dentro de una sola aplicación, sin necesidad de distribuirlas en varios servicios independientes.

La arquitectura cliente-servidor se identifica en el avance entregado; la organización en capas y el monolito son decisiones propuestas que deben confirmarse al revisar el código del backend.

### 2. Diagrama de las capas del backend

El siguiente diagrama muestra la organización conocida del proyecto y las capas propuestas para el backend.

```text
+-------------------------------------------+
| FRONTEND - Navegador web                  |
| HTML, CSS y JavaScript                    |
+---------------------+---------------------+
                      |
                 HTTP / API
                      v
+-------------------------------------------+
| BACKEND - Capa de entrada (propuesta)      |
| Recibir solicitudes y devolver respuestas |
+---------------------+---------------------+
                      |
                      v
+-------------------------------------------+
| BACKEND - Lógica del negocio (propuesta)   |
| Productos, stock y validaciones           |
+---------------------+---------------------+
                      |
                      v
+-------------------------------------------+
| BACKEND - Acceso a datos (propuesta)       |
| Consultas y operaciones del inventario    |
+---------------------+---------------------+
                      |
                      v
+-------------------------------------------+
| BASE DE DATOS - PostgreSQL                |
| Información y restricciones de productos  |
+-------------------------------------------+
```

**Módulos o carpetas reales:** en los avances se confirma la existencia del frontend y de la base de datos PostgreSQL, pero no se incluye el árbol de archivos del repositorio ni la estructura del backend. Por ello, los bloques del backend representan responsabilidades propuestas, no nombres de carpetas confirmados. Al revisar el repositorio se deben sustituir estos nombres por los módulos o carpetas reales que correspondan. Si aún no existe backend, estas capas quedan como diseño para su implementación.

### 3. Justificación de monolito frente a microservicios

Elegimos una arquitectura monolítica para el backend porque necesitamos una solución sencilla de desarrollar y mantener en esta etapa del proyecto. No consideramos necesario separar cada funcionalidad en un microservicio independiente por el tamaño y alcance actual del sistema.

Esta decisión se relaciona con los atributos de calidad definidos en la clase anterior:

- **Seguridad:** Una sola aplicación facilita centralizar la autenticación y los permisos de acceso al inventario.
- **Rendimiento:** Se evitan las comunicaciones de red adicionales entre microservicios para realizar las operaciones habituales.
- **Fiabilidad:** Los cambios de existencias pueden realizarse mediante transacciones en una base de datos centralizada, lo cual ayuda a mantener la consistencia.

Aceptamos que, a medida que el sistema crezca, podría ser más difícil escalar cada funcionalidad por separado. También aceptamos que una falla del backend podría afectar a toda la aplicación.

### 4. Tarea adecuada para eventos o serverless

Una tarea que podría manejarse mediante eventos es la generación de alertas por bajo stock. Cuando se registre una salida de mercancía y las existencias de un producto queden por debajo de una cantidad mínima definida, el sistema podría generar un evento para notificar al encargado de la tienda.

```text
Salida de mercancía
        |
        v
Actualización del stock
        |
        v
¿Stock por debajo del mínimo?
        |
        +--- No ---> Finaliza la operación
        |
        +--- Sí ---> Evento de stock bajo ---> Notificación al encargado
```

Esta tarea es adecuada porque la notificación puede realizarse después de confirmar la actualización del inventario, sin retrasar la operación principal. En una futura implementación, una función serverless podría procesar el evento y enviar una notificación al encargado. Por ahora, esta funcionalidad se plantea como una mejora y no como un servicio ya implementado.

**Decisión final:** Elegimos una arquitectura monolítica organizada en capas porque necesitamos mantener la seguridad, el rendimiento y la fiabilidad del inventario con una complejidad de desarrollo reducida, y aceptamos una menor facilidad de escalamiento independiente y la posibilidad de evolucionar la arquitectura cuando aumenten las necesidades del proyecto.
