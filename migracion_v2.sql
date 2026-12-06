-- =====================================================================
-- MIGRACIÓN v2 - Sistema Colegio
-- Actualiza una base colegio2 YA EXISTENTE sin borrar datos.
-- Ejecutar UNA sola vez:   mysql -u root -p < migracion_v2.sql
-- =====================================================================
USE colegio2;

-- ---------------------------------------------------------------------
-- 1. Estado uniforme: solo 'Activo' o 'Inactivo' en todas las tablas
-- ---------------------------------------------------------------------
UPDATE estudiante SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');
UPDATE empleado   SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');
UPDATE profesor   SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');
UPDATE curso      SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');
UPDATE seccion    SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');
UPDATE matricula  SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');
UPDATE aula       SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');
UPDATE clase      SET estado = IF(LOWER(TRIM(estado)) = 'inactivo', 'Inactivo', 'Activo');

ALTER TABLE estudiante MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
ALTER TABLE empleado   MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
ALTER TABLE profesor   MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
ALTER TABLE curso      MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
ALTER TABLE seccion    MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
ALTER TABLE matricula  MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
ALTER TABLE aula       MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
ALTER TABLE clase      MODIFY estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';

-- ---------------------------------------------------------------------
-- 2. Sexo solo 'M' o 'F' / correos únicos (vacíos pasan a NULL)
-- ---------------------------------------------------------------------
UPDATE estudiante SET sexo_est = IF(UPPER(sexo_est) IN ('M','F'), UPPER(sexo_est), NULL);
UPDATE empleado   SET sexo_emp = IF(UPPER(sexo_emp) IN ('M','F'), UPPER(sexo_emp), NULL);
ALTER TABLE estudiante MODIFY sexo_est ENUM('M','F') NULL;
ALTER TABLE empleado   MODIFY sexo_emp ENUM('M','F') NULL;

UPDATE estudiante SET cor_est = NULL WHERE TRIM(cor_est) = '';
UPDATE empleado   SET cor_emp = NULL WHERE TRIM(cor_emp) = '';
-- Si alguno de estos falla es porque hay correos repetidos: corrígelos y vuelve a ejecutar desde aquí.
ALTER TABLE estudiante ADD CONSTRAINT uq_estudiante_correo UNIQUE (cor_est);
ALTER TABLE empleado   ADD CONSTRAINT uq_empleado_correo   UNIQUE (cor_emp);

-- ---------------------------------------------------------------------
-- 3. curso.id_emp ahora apunta a PROFESOR (antes apuntaba a empleado)
-- ---------------------------------------------------------------------
SET @fk := (SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = 'colegio2' AND TABLE_NAME = 'curso'
              AND COLUMN_NAME = 'id_emp' AND REFERENCED_TABLE_NAME = 'empleado' LIMIT 1);
SET @sql := IF(@fk IS NULL, 'SELECT 1', CONCAT('ALTER TABLE curso DROP FOREIGN KEY ', @fk));
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Cursos cuyo encargado no es profesor (se quedarán sin encargado):
SELECT cod_cur, nom_cur, id_emp AS encargado_que_no_es_profesor
FROM curso WHERE id_emp IS NOT NULL AND id_emp NOT IN (SELECT id_emp FROM profesor);
UPDATE curso SET id_emp = NULL
WHERE id_emp IS NOT NULL AND id_emp NOT IN (SELECT id_emp FROM profesor);

ALTER TABLE curso ADD CONSTRAINT fk_curso_profesor
    FOREIGN KEY (id_emp) REFERENCES profesor(id_emp);

-- ---------------------------------------------------------------------
-- 4. Roles y usuarios (claves con hash bcrypt, estado, rol con llave foránea)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id_roles INT AUTO_INCREMENT PRIMARY KEY,
    nom_rol  VARCHAR(40) NOT NULL UNIQUE,
    estado   ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo'
);
INSERT IGNORE INTO roles (id_roles, nom_rol) VALUES (1, 'Administrador'), (2, 'Profesor guía');

-- La clave pasa a 100 caracteres para guardar el hash de bcrypt.
-- Las claves actuales en texto plano se convierten a hash solas en el primer login.
ALTER TABLE usuarios MODIFY clave VARCHAR(100) NOT NULL;
ALTER TABLE usuarios MODIFY token_activo VARCHAR(500) NULL;
ALTER TABLE usuarios ADD COLUMN estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo';
UPDATE usuarios SET ctipousuario = 2 WHERE ctipousuario IS NULL OR ctipousuario NOT IN (SELECT id_roles FROM roles);
ALTER TABLE usuarios MODIFY ctipousuario INT NOT NULL;
ALTER TABLE usuarios ADD CONSTRAINT fk_usuarios_rol
    FOREIGN KEY (ctipousuario) REFERENCES roles(id_roles);
UPDATE usuarios SET token_activo = NULL;

SELECT 'Migración v2 completada' AS resultado;
