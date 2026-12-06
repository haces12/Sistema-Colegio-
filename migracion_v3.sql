-- =====================================================================
-- MIGRACIÓN v3 - Control de cupo y horarios estructurados
-- Requiere haber ejecutado migracion_v2.sql antes.
-- Ejecutar UNA sola vez:   mysql -u root -p < migracion_v3.sql
-- =====================================================================
USE colegio2;

-- ---------------------------------------------------------------------
-- 1. La matrícula ahora pertenece a una SECCIÓN (para controlar el cupo)
-- ---------------------------------------------------------------------
ALTER TABLE matricula ADD COLUMN cod_sec VARCHAR(15) NULL AFTER cod_cur;

-- Cada matrícula existente se asigna a la primera sección activa de su curso
UPDATE matricula m
SET m.cod_sec = (
    SELECT s.cod_sec FROM seccion s
    WHERE s.cod_cur = m.cod_cur AND s.estado = 'Activo'
    ORDER BY s.cod_sec LIMIT 1
);

ALTER TABLE matricula ADD CONSTRAINT fk_matricula_seccion
    FOREIGN KEY (cod_sec) REFERENCES seccion(cod_sec);

-- Matrículas que no pudieron asignarse (su curso no tiene secciones activas):
SELECT id_mat, id_est, cod_cur AS curso_sin_seccion
FROM matricula WHERE cod_sec IS NULL;

-- ---------------------------------------------------------------------
-- 2. Horario de clase estructurado: hora de inicio, hora de fin y días
-- ---------------------------------------------------------------------
ALTER TABLE clase
    ADD COLUMN hora_inicio TIME NULL AFTER nom_cl,
    ADD COLUMN hora_fin    TIME NULL AFTER hora_inicio,
    ADD COLUMN dias SET('Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo') NULL AFTER hora_fin;

-- Convierte "08:00-10:00" en hora_inicio / hora_fin
UPDATE clase
SET hora_inicio = CAST(TRIM(SUBSTRING_INDEX(horario_cl, '-', 1)) AS TIME),
    hora_fin    = CAST(TRIM(SUBSTRING_INDEX(horario_cl, '-', -1)) AS TIME)
WHERE horario_cl REGEXP '^ *[0-9]{1,2}:[0-9]{2} *- *[0-9]{1,2}:[0-9]{2} *$';

-- Convierte "Lunes y Miércoles" en el conjunto de días
UPDATE clase
SET dias = NULLIF(CONCAT_WS(',',
    IF(LOWER(dias_cl) LIKE '%lunes%', 'Lunes', NULL),
    IF(LOWER(dias_cl) LIKE '%martes%', 'Martes', NULL),
    IF(LOWER(dias_cl) LIKE '%miércoles%' OR LOWER(dias_cl) LIKE '%miercoles%', 'Miércoles', NULL),
    IF(LOWER(dias_cl) LIKE '%jueves%', 'Jueves', NULL),
    IF(LOWER(dias_cl) LIKE '%viernes%', 'Viernes', NULL),
    IF(LOWER(dias_cl) LIKE '%sábado%' OR LOWER(dias_cl) LIKE '%sabado%', 'Sábado', NULL),
    IF(LOWER(dias_cl) LIKE '%domingo%', 'Domingo', NULL)
), '')
WHERE dias_cl IS NOT NULL;

-- Clases cuyo horario no se pudo convertir (corrígelas desde la app):
SELECT cod_cl, nom_cl, horario_cl, dias_cl
FROM clase WHERE horario_cl IS NOT NULL AND (hora_inicio IS NULL OR dias IS NULL);

-- Las columnas de texto viejas se eliminan solo si TODO se convirtió bien
SET @pendientes := (SELECT COUNT(*) FROM clase
                    WHERE horario_cl IS NOT NULL AND (hora_inicio IS NULL OR dias IS NULL));
SET @sql := IF(@pendientes = 0,
               'ALTER TABLE clase DROP COLUMN horario_cl, DROP COLUMN dias_cl',
               'SELECT ''Se conservaron horario_cl y dias_cl porque hay clases sin convertir'' AS aviso');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SELECT 'Migración v3 completada' AS resultado;
