SET NAMES utf8mb4;

SET @tiene_fk_funcionario = (SELECT COUNT(*) FROM information_schema.table_constraints
    WHERE table_schema = DATABASE() AND table_name = 'RESOLUCION_ACADEMICA'
      AND constraint_name = 'fk_resolucion_funcionario' AND constraint_type = 'FOREIGN KEY');

SET @sql = IF(@tiene_fk_funcionario = 1,
    'ALTER TABLE RESOLUCION_ACADEMICA DROP FOREIGN KEY fk_resolucion_funcionario',
    'DO 0');
PREPARE sentencia FROM @sql;
EXECUTE sentencia;
DEALLOCATE PREPARE sentencia;

SET @tiene_fk_usuario = (SELECT COUNT(*) FROM information_schema.table_constraints
    WHERE table_schema = DATABASE() AND table_name = 'RESOLUCION_ACADEMICA'
      AND constraint_name = 'fk_resolucion_usuario' AND constraint_type = 'FOREIGN KEY');

SET @sql = IF(@tiene_fk_usuario = 0,
    'ALTER TABLE RESOLUCION_ACADEMICA ADD CONSTRAINT fk_resolucion_usuario FOREIGN KEY (FuncionarioAcademico_uuid) REFERENCES usuarios (uuidUsuario)',
    'DO 0');
PREPARE sentencia FROM @sql;
EXECUTE sentencia;
DEALLOCATE PREPARE sentencia;
