-- Script para crear la base de datos ----> bdtiendamanguitos		              
-- Autor. Camilo florez            
-- Fecha de última actualización: Martes 15/Dic/2026 

-- Abrir_Postgres_desde_consola
-- 1.- Cmd
-- 2.- C:\...> psql --version
-- 3.- C:\...> chcp 1252
--	Esto de hace para evitar que se genere una advertencia  
--	por codificación en la consola (850)
-- 4.- C:\....>  psql -h localhost -U username/postgres -d Name_BD/BDRetardados  -p port
-- postgres=# SELECT version();


-- ATENCIÓN: este es el único script de la base de datos y la crea DESDE CERO.
-- Si bdtiendamanguitos ya existe, la ELIMINA con todos sus datos.
-- Antes de ejecutarlo, detén Spring Boot y cierra otras conexiones a la base.

-- Detiene el script en el primer error, para no dejar la base a medias.
\set ON_ERROR_STOP on

\! cls
\echo ' '
\echo ' '
\echo '================================================================'
\echo '     Bienvenido al Script para construir  BDTIENDAMANGUITOS      '
\echo '================================================================'
-- SELECT ' '  AS paso, pg_sleep(10);





-----------------------------------------------------------------------------
--  01.- BLOQUE PARA CREAR bdtiendamanguitos
-----------------------------------------------------------------------------
\echo ' '
\echo ' '
\echo ' '
\echo ' '
\echo 'Paso 01: BLOQUE PARA CREAR BDTIENDAMANGUITOS    '
-- SELECT ' '  AS paso, pg_sleep(05);



\echo ' '
\echo ' '
\echo 'Paso 01.01: Conectando a la BD postgres .....'
-- SELECT ' '  AS paso, pg_sleep(02);
\c postgres

 

\echo ' '
\echo ' '
\echo 'Paso 01.02: Listando las BDs Actuales de postgres.....'
-- SELECT ' '  AS paso, pg_sleep(02);
-- \l (ele minúscula)---> Muestra todas las BDs 
SELECT datname AS "Base de Datos" FROM pg_database ORDER BY datname;



\echo ' '
\echo ' '
\echo 'Paso 01.03: Eliminando  BDTIENDAMANGUITOS si Existe .....'
-- SELECT ' '  AS paso, pg_sleep(02);
DROP DATABASE IF EXISTS bdtiendamanguitos;



\echo ' '
\echo ' '
\echo 'Paso 01.04: Listando las BDs de postgres.....'
-- SELECT ' '  AS paso, pg_sleep(02);
-- \l (ele minúscula)---> Muestra todas las BDs 
SELECT datname AS "Base de Datos" FROM pg_database ORDER BY datname;



\echo ' '
\echo ' '
\echo 'Paso 01.05: Creando BDTIENDAMANGUITOS .....'
-- SELECT ' '  AS paso, pg_sleep(02);
CREATE DATABASE  bdtiendamanguitos with ENCODING='UTF8';

/*
CREATE DATABASE bdtiendamanguitos
       OWNER = postgres
       ENCODING = 'UTF8'
       TABLESPACE = pg_default
       LC_COLLATE = 'Spanish_Colombia.1252'
       LC_CTYPE = 'Spanish_Colombia.1252'
       CONNECTION LIMIT = -1;
*/



\echo ' '
\echo ' '
\echo 'Paso 01.06: Listando las BDs de postgres.....'
-- SELECT ' '  AS paso, pg_sleep(02);
-- \l (ele minúscula)---> Muestra todas las BDs 
SELECT datname AS "Base de Datos" FROM pg_database ORDER BY datname;



\echo ' '
\echo ' '
\echo 'Paso 01.07: Conectando con  bdtiendamanguitos .....'
-- SELECT ' '  AS paso, pg_sleep(02);
\c bdtiendamanguitos





----------------------------------------------------------------------------
-- 02.- BLOQUE DE CREACIÓN DE TABLAS
----------------------------------------------------------------------------
\echo ' '
\echo ' '
\echo ' '
\echo ' '
\echo 'Paso 02: BLOQUE CREAR TABLAS    '
-- SELECT ' '  AS paso, pg_sleep(05);



-- TMSTATUS
\echo ' '
\echo ' '
\echo 'Paso 02.01: Creando TMSTATUS .....................'
-- SELECT ' '  AS paso, pg_sleep(02);
CREATE  TABLE  tmstatus(
	pkcods	 SERIAL	  not null  primary key ,
	dstatus varchar(50)    not null  UNIQUE);

INSERT    INTO   tmstatus  (pkcods,dstatus)  VALUES  (0,  'DISPONIBLE'); 
INSERT    INTO   tmstatus  (pkcods,dstatus)  VALUES  (1,  'AGOTADO'); 
INSERT    INTO   tmstatus  (pkcods,dstatus)  VALUES  (2,  'ACTIVO'); 
INSERT    INTO   tmstatus  (pkcods,dstatus)  VALUES  (3,  'INACTIVO'); 

SELECT  *   FROM  tmstatus ;     

\d tmstatus
--INSERTAR DATOS EN CAMPOS SERIALES QUE INICIAN EN CERO
--OPCIÓN 1: Modificar la estructura del campo secuencia (tmstatus_pkcods_seq)
--          de la tabla tmstatus con el comando ALTER TABLE
--          El número 2 indica que el siguiente valor a insertar es el 3
--       ALTER SEQUENCE mi_tabla_id_seq RESTART WITH 2;
--       Ejemplo: ALTER SEQUENCE tmstatus_pkcods_seq RESTART WITH 2;

ALTER SEQUENCE  public.tmstatus_pkcods_seq RESTART WITH 4;

--OPCION 2: para continuar insertando registros en el campo pkcods
--      se debe usar  nextval('tmstatus_pkcods_seq'::regclass)
--      eso se debe usar pues mis registros los estoy iniciando en 0
--Desglose técnico
--nextval(...): Es una función de PostgreSQL que le pide a una secuencia 
--    que "salte" al siguiente número disponible y lo devuelva. 
--    Cada vez que se llama, el contador interno de la secuencia aumenta (SERIAL).
--'tmstatus_pkcods_seq': Este es el nombre del objeto Sequence (secuencia) 
--    en tu base de datos. Es un contador independiente que lleva el registro 
--    de por qué número va la cuenta (por ejemplo: 1, 2, 3...)
-- ::regclass: Es un "cast" o conversión de tipo. 
--    Le dice a PostgreSQL que trate esa cadena de texto no solo como palabras, 
--    sino como un identificador de un objeto real del sistema 
--    (en este caso, una clase de registro que representa a la secuencia).
--    La otra forma CAST('tmstatus_pkcods_seq' AS regclass)
--Ejemplo: 
--    insert into tmstatus(pkcods, dstatus) values (nextval('tmstatus_pkcods_seq'::regclass), 'Nueva Solicitud');
--    insert into tmstatus(pkcods, dstatus) values (CAST('tmstatus_pkcods_seq' AS regclass), 'Nueva Solicitud');
--OJO OJO: Si el campo SERIAL INICIA EN UNO(1), ESTO NO ES NECESARIO.

-- TDCATEGORIA
\echo ' '
\echo ' '
\echo 'Paso 02.02: Creando TDCATEGORIA ......................'
-- SELECT ' '  AS paso, pg_sleep(02);
CREATE   TABLE    tdcategoria(
	pkidcatego SERIAL primary key  not null,
       nombre varchar(30) not null UNIQUE,
	dcategoria	  varchar(30) 	 not null UNIQUE,
	fkcods	  INTEGER	 	 not null DEFAULT 2,
	foreign  key(fkcods)  references  tmstatus(pkcods)  
			on  update  cascade  on  delete    restrict );
 
INSERT INTO tdcategoria (nombre, dcategoria) VALUES
	('Gaseosas',    'Bebidas gasificadas'),
	('Jugos',       'Jugos y néctares'),
	('Agua',        'Agua natural y saborizada'),
	('Lácteos',     'Leche, queso y yogurt'),
	('Panadería',   'Pan y productos de panadería'),
	('Snacks',      'Papas, galletas y similares'),
	('Aseo',        'Productos de limpieza'),
	('Carnes',      'Carnes, pollo y embutidos'),
	('Granos',      'Arroz, frijol y pastas'),
	('Dulces',      'Chocolates y confitería');

SELECT c.pkidcatego, c.nombre, c.dcategoria, s.dstatus
FROM   tdcategoria c
JOIN   tmstatus s ON s.pkcods = c.fkcods
ORDER BY c.pkidcatego;


-- TMUSUARIOS
\echo ' '
\echo ' '
\echo 'Paso 02.03: Creando TMUSUARIOS ......................'
-- pgcrypto permite cifrar las contraseñas con crypt()
CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- SELECT ' '  AS paso, pg_sleep(02);
CREATE   TABLE    tmusuarios(
	pkcedusua  varchar(15)   not null  primary key,
	nombre     varchar(50)   not null,
	usuario    varchar(30)   UNIQUE,   -- nombre para iniciar sesión
	clave      varchar(60),            -- contraseña cifrada con BCrypt, nunca en texto plano
	fkcods     INTEGER       not null  DEFAULT 2,
	foreign  key(fkcods)  references  tmstatus(pkcods)
			on  update  cascade  on  delete    restrict );


-- TMPRODUCTO
\echo ' '
\echo ' '
\echo 'Paso 02.04: Creando TMPRODUCTO ......................'
-- SELECT ' '  AS paso, pg_sleep(02);
CREATE   TABLE    tmproducto(
	pkidproduct        SERIAL         not null  primary key,
	nombre             varchar(50)    not null,
	codigo             varchar(20)    not null  UNIQUE,
	precio             decimal(12,2)  not null  CHECK (precio >= 0),
	stock              INTEGER        not null  DEFAULT 0  CHECK (stock >= 0),
	stockmin           INTEGER        not null  DEFAULT 0  CHECK (stockmin >= 0),
	fecha_vencimiento  date ,
	fkidcatego         INTEGER        not null,
	fkcods             INTEGER        not null  DEFAULT 1,
	foreign  key(fkidcatego)  references  tdcategoria(pkidcatego)
			on  update  cascade  on  delete    restrict,
	foreign  key(fkcods)      references  tmstatus(pkcods)
			on  update  cascade  on  delete    restrict );

INSERT INTO tmproducto
	(nombre, codigo, precio, stock, stockmin, fecha_vencimiento, fkidcatego, fkcods)
VALUES
	-- 1 Gaseosas
	('Coca-Cola 1.5L',            'GAS001',  6500, 40, 10, '2027-06-30', 1, 0),
	('Postobón Manzana 1.5L',     'GAS002',  5800, 25, 10, '2027-06-30', 1, 0),
	-- 2 Jugos
	('Jugo Hit Mango 1L',         'JUG001',  4200, 30,  8, '2027-05-01', 2, 0),
	('Jugo del Valle Naranja 1L', 'JUG002',  4800,  0,  8, '2027-05-01', 2, 1),
	-- 3 Agua
	('Agua Cristal 600ml',        'AGU001',  2000, 60, 20, '2027-11-02', 3, 0),
	-- 4 Lácteos
	('Leche Alquería 1L',         'LAC001',  4500, 35, 15, '2026-11-22', 4, 0),
	('Yogurt Alpina Fresa 1L',    'LAC002',  7200,  6, 10, '2026-11-27', 4, 0),
	-- 5 Panadería
	('Pan tajado Bimbo',          'PAN001',  6900, 18, 10, '2026-11-14', 5, 0),
	-- 6 Snacks
	('Papas Margarita Pollo 105g','SNA001',  4000, 50, 15, '2027-04-01', 6, 0),
	('Galletas Festival Fresa',   'SNA002',  1800,  0, 12, '2027-05-21', 6, 1),
	-- 7 Aseo (sin vencimiento)
	('Detergente Fab 1kg',        'ASE001', 12500, 22,  6, NULL,         7, 0),
	('Jabón Rey en barra',        'ASE002',  2500, 45, 10, NULL,         7, 0),
	-- 8 Carnes
	('Pechuga de pollo (kg)',     'CAR001', 14500,  8, 10, '2026-11-08', 8, 0),
	-- 9 Granos
	('Arroz Diana 500g',          'GRA001',  3200, 80, 25, '2027-12-27', 9, 0),
	('Frijol cargamanto 500g',    'GRA002',  6800, 12, 15, '2027-12-27', 9, 0),
	-- 10 Dulces
	('Chocolatina Jet',           'DUL001',  1200,  0, 30, '2027-08-29', 10, 1);

SELECT p.pkidproduct, p.codigo, p.nombre, p.precio, p.stock, p.stockmin,
       p.fecha_vencimiento, c.nombre AS categoria, s.dstatus
FROM   tmproducto p
JOIN   tdcategoria c ON c.pkidcatego = p.fkidcatego
JOIN   tmstatus s    ON s.pkcods = p.fkcods
ORDER BY p.pkidproduct;

-- TMENTRADA
\echo ' '
\echo ' '
\echo 'Paso 02.05: Creando TMENTRADA ......................'
-- SELECT ' '  AS paso, pg_sleep(02);
CREATE   TABLE    tmentrada(
	pkidentrada   SERIAL       not null  primary key,
	fecha         timestamp    not null  DEFAULT CURRENT_TIMESTAMP,
	cantidad      INTEGER      not null  CHECK (cantidad > 0),
	fkidproduct   INTEGER      not null,
	fkcedusua     varchar(15)  not null,
	foreign  key(fkidproduct)  references  tmproducto(pkidproduct)
			on  update  cascade  on  delete    restrict,
	foreign  key(fkcedusua)    references  tmusuarios(pkcedusua)
			on  update  cascade  on  delete    restrict );


-- TMSALIDA
\echo ' '
\echo ' '
\echo 'Paso 02.06: Creando TMSALIDA ......................'
-- SELECT ' '  AS paso, pg_sleep(02);
CREATE   TABLE    tmsalida(
	pkidsalida    SERIAL       not null  primary key,
	fecha         timestamp    not null  DEFAULT CURRENT_TIMESTAMP,
	cantidad      INTEGER      not null  CHECK (cantidad > 0),
	tipos         varchar(10)  not null  CHECK (tipos IN ('VENTA','RETIRO')),
	fkidproduct   INTEGER      not null,
	fkcedusua     varchar(15)  not null,
	foreign  key(fkidproduct)  references  tmproducto(pkidproduct)
			on  update  cascade  on  delete    restrict,
	foreign  key(fkcedusua)    references  tmusuarios(pkcedusua)
			on  update  cascade  on  delete    restrict );


-- ÍNDICES (RNF02: respuesta rápida en consultas de historial)
CREATE INDEX idx_tmentrada_producto ON tmentrada (fkidproduct);
CREATE INDEX idx_tmsalida_producto  ON tmsalida  (fkidproduct);

----------------------------------------------------------------------------
-- 03.- BLOQUE DE FUNCIONES Y TRIGGERS
----------------------------------------------------------------------------
\echo ' '
\echo ' '
\echo 'Paso 03: BLOQUE FUNCIONES Y TRIGGERS    '

\echo 'Paso 03.01: fproducto_estado y trg_producto_estado .....'

create or replace function fproducto_estado()
returns trigger as $$
declare
	v_disponible integer;
	v_agotado integer;
begin
	select pkcods into v_disponible from tmstatus where dstatus = 'DISPONIBLE';
	select pkcods into v_agotado from tmstatus where dstatus = 'AGOTADO';

	if new.fkcods in (v_disponible, v_agotado) then
		if new.stock = 0 then
			new.fkcods := v_agotado;
		else
			new.fkcods := v_disponible;
		end if;
	end if;

	return new;
end;
$$ language plpgsql;

create trigger trg_producto_estado
before insert or update on tmproducto
for each row
execute function fproducto_estado();


\echo ' '
\echo ' '
-- El stock NO se modifica con triggers: Spring Boot lo actualiza en la misma
-- transacción que registra cada movimiento. Un trigger aquí lo contaría dos veces.
\echo 'Paso 03.02: el stock de entradas lo gestiona Spring Boot .....'

\echo ' '
\echo ' '
\echo 'Paso 03.03: el stock de salidas lo gestiona Spring Boot .....'

\echo ' '
\echo ' '
\echo 'Paso 03.04: fproducto_vencimiento y trg_producto_vencimiento .....'

create or replace function fproducto_vencimiento()
returns trigger as $$
begin
	-- Si la fecha no cambia, no se revisa: así se puede retirar el stock ya vencido.
	if TG_OP = 'UPDATE' and new.fecha_vencimiento is not distinct from old.fecha_vencimiento then
		return new;
	end if;

	if new.fecha_vencimiento is not null
		and new.fecha_vencimiento < current_date then
		raise exception 'no se puede registrar un producto ya vencido (vence: %)', new.fecha_vencimiento;
	end if;
	return new;
end;
$$ language plpgsql;

create trigger trg_producto_vencimiento
before insert or update on tmproducto	
for each row
execute function fproducto_vencimiento();

\echo ' '
\echo ' '
\echo 'Paso 03.05: fhistorial_inmutable y trg_historial_inmutable .....'

create or replace function fhistorial_inmutable()
returns trigger as $$
begin
	raise exception 'no se permite % en %: el historial es inmutable', TG_OP, TG_TABLE_NAME;
	return null;
end;
$$ language plpgsql;

-- Solo UPDATE o DELETE: con INSERT se bloquearían los movimientos nuevos.
create trigger trg_entrada_inmutable
before update or delete on tmentrada
for each row
execute function fhistorial_inmutable();

create trigger trg_salida_inmutable
before update or delete on tmsalida
for each row
execute function fhistorial_inmutable();


----------------------------------------------------------------------------
-- 04.- PRIMER USUARIO
----------------------------------------------------------------------------
-- Se pide por teclado para no dejar ninguna contraseña escrita en el script.
\echo ' '
\echo ' '
\echo 'Paso 04: PRIMER USUARIO PARA INICIAR SESIÓN (contraseña de 8 a 72 caracteres)'

\prompt 'Cédula: ' cedula
\prompt 'Nombre completo: ' nombre
\prompt 'Nombre de usuario: ' usuario
\prompt 'Contraseña: ' clave

SELECT trim(:'cedula') <> '' AND trim(:'nombre') <> '' AND trim(:'usuario') <> ''
   AND length(:'clave') >= 8 AND octet_length(:'clave') <= 72 AS datos_ok \gset

\if :datos_ok
	INSERT INTO tmusuarios (pkcedusua, nombre, usuario, clave)
	VALUES (trim(:'cedula'), trim(:'nombre'), trim(:'usuario'), crypt(:'clave', gen_salt('bf', 10)));
	\echo 'Usuario creado. Ya puedes iniciar sesión.'
\else
	\echo 'No se creó el usuario: faltan datos o la contraseña no tiene entre 8 y 72 caracteres.'
	\echo 'La base de datos quedó lista. En Backend/README.md se explica cómo crear usuarios.'
\endif

\unset clave
