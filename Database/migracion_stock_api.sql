\set ON_ERROR_STOP on

-- Esta migración conserva los datos existentes.
-- Spring Boot actualiza el stock dentro de la misma transacción que registra cada movimiento.
BEGIN;

-- Quita las modificaciones automáticas de stock para evitar descontar o sumar dos veces.
DROP TRIGGER IF EXISTS trg_entrada_stock ON tmentrada;
DROP TRIGGER IF EXISTS trg_salida_stock ON tmsalida;

-- El historial permite insertar nuevos movimientos, pero no alterar ni borrar los existentes.
DROP TRIGGER IF EXISTS trg_entrada_inmutable ON tmentrada;
DROP TRIGGER IF EXISTS trg_salida_inmutable ON tmsalida;

CREATE TRIGGER trg_entrada_inmutable
BEFORE UPDATE OR DELETE ON tmentrada
FOR EACH ROW
EXECUTE FUNCTION fhistorial_inmutable();

CREATE TRIGGER trg_salida_inmutable
BEFORE UPDATE OR DELETE ON tmsalida
FOR EACH ROW
EXECUTE FUNCTION fhistorial_inmutable();

COMMIT;
