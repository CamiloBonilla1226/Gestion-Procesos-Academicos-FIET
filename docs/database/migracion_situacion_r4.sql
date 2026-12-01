SET NAMES utf8mb4;

START TRANSACTION;

INSERT IGNORE INTO SITUACION_ACADEMICA_ASIGNATURA (uuidSituacionAcademica, codigo, nombre, ambito) VALUES
('052d8e16-91d2-420b-b44e-fadd6908c000', 'R4', '(R4) Cursada por cuarta vez', 'MATRICULA');

COMMIT;

SELECT codigo, nombre, ambito FROM SITUACION_ACADEMICA_ASIGNATURA ORDER BY ambito, codigo;
