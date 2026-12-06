-- =====================================================================
-- Sistema de Gestión Escolar - base de datos colegio2 (instalación nueva)
-- Uso:  mysql -u root -p < Colegio2.sql
-- Si ya tienes la base creada, usa migracion_v2.sql y luego migracion_v3.sql.
-- =====================================================================
CREATE DATABASE colegio2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE colegio2;

CREATE TABLE estudiante(
    id_est   INT AUTO_INCREMENT PRIMARY KEY,
    pnom_est VARCHAR(30) NOT NULL,
    snom_est VARCHAR(30),
    pape_est VARCHAR(30) NOT NULL,
    sape_est VARCHAR(30),
    sexo_est ENUM('M','F'),
    tel_est  VARCHAR(15),
    cor_est  VARCHAR(80),
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT uq_estudiante_correo UNIQUE (cor_est)
);

CREATE TABLE empleado(
    id_emp   INT AUTO_INCREMENT PRIMARY KEY,
    pnom_emp VARCHAR(30) NOT NULL,
    snom_emp VARCHAR(30),
    pape_emp VARCHAR(30) NOT NULL,
    sape_emp VARCHAR(30),
    sexo_emp ENUM('M','F'),
    tel_emp  VARCHAR(15),
    cor_emp  VARCHAR(80),
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT uq_empleado_correo UNIQUE (cor_emp)
);

CREATE TABLE profesor(
    id_emp          INT PRIMARY KEY,
    especialidad_pr VARCHAR(60),
    exp_pr          INT,
    titulo_pr       VARCHAR(80),
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_profesor_empleado FOREIGN KEY (id_emp) REFERENCES empleado(id_emp)
);

CREATE TABLE curso(
    cod_cur      INT AUTO_INCREMENT PRIMARY KEY,
    nom_cur      VARCHAR(60) NOT NULL,
    descrip_cur  VARCHAR(150),
    horas_cur    INT,
    creditos_cur INT,
    id_emp       INT,
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_curso_profesor FOREIGN KEY (id_emp) REFERENCES profesor(id_emp)
);

CREATE TABLE seccion(
    cod_sec      VARCHAR(15) PRIMARY KEY,
    cupomax_sec  INT NOT NULL,
    edificio_sec VARCHAR(30),
    aula_sec     VARCHAR(20),
    cod_cur      INT NOT NULL,
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_seccion_curso FOREIGN KEY (cod_cur) REFERENCES curso(cod_cur)
);

CREATE TABLE matricula(
    id_mat     INT AUTO_INCREMENT PRIMARY KEY,
    fecha_mat  DATE NOT NULL,
    costo_mat  DECIMAL(10,2),
    estado_mat VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    id_est     INT NOT NULL,
    cod_cur    INT NOT NULL,                  -- se toma de la sección
    cod_sec    VARCHAR(15) NOT NULL,
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_matricula_estudiante FOREIGN KEY (id_est) REFERENCES estudiante(id_est),
    CONSTRAINT fk_matricula_curso FOREIGN KEY (cod_cur) REFERENCES curso(cod_cur),
    CONSTRAINT fk_matricula_seccion FOREIGN KEY (cod_sec) REFERENCES seccion(cod_sec)
);

CREATE TABLE aula(
    cod_aula  INT AUTO_INCREMENT PRIMARY KEY,
    num_aula  VARCHAR(20) NOT NULL,
    edf_aula  VARCHAR(20),
    piso_aula INT,
    cap_aula  INT,
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo'
);

CREATE TABLE clase(
    cod_cl       INT AUTO_INCREMENT PRIMARY KEY,
    nom_cl       VARCHAR(60) NOT NULL,
    hora_inicio  TIME NOT NULL,
    hora_fin     TIME NOT NULL,
    dias         SET('Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo') NOT NULL,
    modalidad_cl VARCHAR(30),
    cod_sec      VARCHAR(15) NOT NULL,
    id_emp       INT NOT NULL,
    cod_aula     INT,
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_clase_seccion FOREIGN KEY (cod_sec) REFERENCES seccion(cod_sec),
    CONSTRAINT fk_clase_profesor FOREIGN KEY (id_emp) REFERENCES profesor(id_emp),
    CONSTRAINT fk_clase_aula FOREIGN KEY (cod_aula) REFERENCES aula(cod_aula)
);

CREATE TABLE roles(
    id_roles INT AUTO_INCREMENT PRIMARY KEY,
    nom_rol  VARCHAR(40) NOT NULL UNIQUE,
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo'
);

CREATE TABLE usuarios(
    cusuario     INT AUTO_INCREMENT PRIMARY KEY,
    usuario      VARCHAR(30) NOT NULL UNIQUE,
    clave        VARCHAR(100) NOT NULL,          -- hash bcrypt, nunca texto plano
    ctipousuario INT NOT NULL,
    token_activo VARCHAR(500),
    estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (ctipousuario) REFERENCES roles(id_roles)
);

-- ==========================
-- ROLES Y USUARIOS
-- admin / dba1      -> Administrador
-- prof_guia / prof1 -> Profesor guía
-- (cámbialas después del primer ingreso)
-- ==========================
INSERT INTO roles (id_roles, nom_rol) VALUES (1, 'Administrador'), (2, 'Profesor guía');

INSERT INTO usuarios (usuario, clave, ctipousuario) VALUES
('admin',     '$2b$10$aOLs3K/dYJ/ikHdIohAftOZwUynbSRhA7XPlY4lIDsJt7pF/7oLFm', 1),
('prof_guia', '$2b$10$qETm7rA8Wtf6RwC4OW2cROUV6fqAmhSSkqW1D1X.d6DGNEA2hXJy.', 2);

-- ==========================
-- ESTUDIANTE
-- ==========================
INSERT INTO estudiante
(pnom_est, snom_est, pape_est, sape_est, sexo_est, tel_est, cor_est, estado)
VALUES
('Carlos', 'Alberto', 'Martinez', 'Lopez', 'M', '98765432', 'carlos@gmail.com', 'Activo'),
('María', 'Fernanda', 'Gomez', 'Castro', 'F', '99887766', 'maria@gmail.com', 'Activo');

-- ==========================
-- EMPLEADO
-- ==========================
INSERT INTO empleado
(pnom_emp, snom_emp, pape_emp, sape_emp, sexo_emp, tel_emp, cor_emp, estado)
VALUES
('Juan', 'José', 'Pérez', 'Ramirez', 'M', '99990011', 'juan@universidad.edu', 'Activo'),
('Ana', 'Lucía', 'Santos', 'Mejia', 'F', '99990022', 'ana@universidad.edu', 'Activo');

-- ==========================
-- PROFESOR
-- ==========================
INSERT INTO profesor
(id_emp, especialidad_pr, exp_pr, titulo_pr, estado)
VALUES
(1, 'Ingeniería en Sistemas', 10, 'Máster en Informática', 'Activo'),
(2, 'Matemáticas', 8, 'Licenciada en Matemáticas', 'Activo');

-- ==========================
-- CURSO
-- ==========================
INSERT INTO curso
(nom_cur, descrip_cur, horas_cur, creditos_cur, id_emp, estado)
VALUES
('Base de Datos', 'Diseño y administración de bases de datos', 60, 4, 1, 'Activo'),
('Programación I', 'Fundamentos de programación', 80, 5, 2, 'Activo');

-- ==========================
-- SECCION
-- ==========================
INSERT INTO seccion
(cod_sec, cupomax_sec, edificio_sec, aula_sec, cod_cur, estado)
VALUES
('BD-101', 30, 'Edificio A', 'A101', 1, 'Activo'),
('PR-102', 35, 'Edificio B', 'B201', 2, 'Activo');

-- ==========================
-- MATRICULA
-- ==========================
INSERT INTO matricula
(fecha_mat, costo_mat, estado_mat, id_est, cod_cur, cod_sec, estado)
VALUES
('2026-07-31', 2500.00, 'Pagada', 1, 1, 'BD-101', 'Activo'),
('2026-07-31', 2800.00, 'Pendiente', 2, 2, 'PR-102', 'Activo');

-- ==========================
-- AULA
-- ==========================
INSERT INTO aula
(num_aula, edf_aula, piso_aula, cap_aula, estado)
VALUES
('101', 'Edificio A', 1, 35, 'Activo'),
('201', 'Edificio B', 2, 40, 'Activo');

-- ==========================
-- CLASE
-- ==========================
INSERT INTO clase
(nom_cl, hora_inicio, hora_fin, dias, modalidad_cl, cod_sec, id_emp, cod_aula, estado)
VALUES
('Base de Datos - Grupo A', '08:00', '10:00', 'Lunes,Miércoles', 'Presencial', 'BD-101', 1, 1, 'Activo'),
('Programación I - Grupo A', '10:00', '12:00', 'Martes,Jueves', 'Presencial', 'PR-102', 2, 2, 'Activo');
