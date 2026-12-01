SET NAMES utf8mb4;

START TRANSACTION;

INSERT IGNORE INTO ETAPA_SOLICITUD_ACADEMICA (uuidEtapa, codigo, TipoSolicitudAcademica_uuid) VALUES
('b43c7bf6-06ad-4a43-b340-3064e10c0010', 'RESOLUCION_PROYECTADA_APROBADA', '7b3d4347-3525-4ab7-a2b4-723b1ced80c8'),
('9bb43b93-a1fd-4f54-9b60-9b7943948f8c', 'RESOLUCION_PROYECTADA_NO_APROBADA', '7b3d4347-3525-4ab7-a2b4-723b1ced80c8');

INSERT IGNORE INTO ETAPA_ETIQUETA_ROL (Etapa_uuid, rol, etiqueta) VALUES
('b43c7bf6-06ad-4a43-b340-3064e10c0010', 'ESTUDIANTE', 'En trámite'),
('b43c7bf6-06ad-4a43-b340-3064e10c0010', 'FUNCIONARIO', 'Pendiente Notificar'),
('b43c7bf6-06ad-4a43-b340-3064e10c0010', 'DECANO', 'Respondida'),
('9bb43b93-a1fd-4f54-9b60-9b7943948f8c', 'ESTUDIANTE', 'En trámite'),
('9bb43b93-a1fd-4f54-9b60-9b7943948f8c', 'FUNCIONARIO', 'Pendiente Notificar'),
('9bb43b93-a1fd-4f54-9b60-9b7943948f8c', 'DECANO', 'Respondida');

UPDATE ETAPA_ETIQUETA_ROL SET etiqueta = 'Pendiente Resolución'
WHERE rol = 'FUNCIONARIO' AND Etapa_uuid IN ('88d34d62-6ba0-4815-b3c2-5e5a516b5ad4', '386500e7-2fc6-44bb-b76d-9a5e24a3a1ae');

INSERT IGNORE INTO TIPO_ANEXO_ACADEMICO (uuidTipoAnexoAcademico, TipoSolicitudAcademica_uuid, nombre, formatosPermitidos, obligatorio) VALUES
('1a86d60c-b3aa-4539-80ea-1700e1893fcf', '7b3d4347-3525-4ab7-a2b4-723b1ced80c8', 'Resolución proyectada', 'pdf', 0);

COMMIT;

SELECT e.codigo, r.rol, r.etiqueta FROM ETAPA_ETIQUETA_ROL r JOIN ETAPA_SOLICITUD_ACADEMICA e ON e.uuidEtapa = r.Etapa_uuid
WHERE e.codigo LIKE '%CONSEJO' OR e.codigo LIKE 'RESOLUCION_PROYECTADA%' ORDER BY e.codigo, r.rol;
SELECT nombre, formatosPermitidos, obligatorio, vigente FROM TIPO_ANEXO_ACADEMICO WHERE nombre = 'Resolución proyectada';
