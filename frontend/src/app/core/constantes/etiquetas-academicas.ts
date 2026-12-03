import { ACCIONES_ACADEMICAS, AccionAcademica } from './procesos-academicos';

export const AVISO_OBSERVACION_DECANO = 'Esta observación solo será visible para el Funcionario Académico.';

export const ETIQUETAS_ESTUDIANTE = {
  EN_TRAMITE: 'En trámite',
  PENDIENTE_PAGO: 'Pendiente de pago',
  EN_VERIFICACION_PAGO: 'En verificación de pago',
  PENDIENTE_FIRMA: 'En gestión',
  APROBADA: 'Aprobada',
  RECHAZADA: 'No aprobada'
} as const;

export const ETIQUETAS_FINALES_ESTUDIANTE: readonly string[] = [ETIQUETAS_ESTUDIANTE.APROBADA, ETIQUETAS_ESTUDIANTE.RECHAZADA];

export const ETIQUETAS_DECISION_DECANO = {
  APROBADA: 'Aprobada por el Decano',
  RECHAZADA: 'No aprobada por el Decano'
} as const;

export const ETIQUETAS_DECISION_CONSEJO = {
  APROBADA: 'Aprobada por el Consejo',
  RECHAZADA: 'No aprobada por el Consejo'
} as const;

export const ETIQUETA_EN_CONSEJO = 'En Consejo';

function mismaEtiqueta(etiqueta: string | null | undefined, esperada: string): boolean {
  return (etiqueta ?? '').trim().normalize('NFC').toLowerCase() === esperada.normalize('NFC').toLowerCase();
}

export function esEtiqueta(etiqueta: string | null | undefined, ...esperadas: string[]): boolean {
  return esperadas.some(esperada => mismaEtiqueta(etiqueta, esperada));
}

export function claseInsigniaEtiquetaEstudiante(etiqueta: string | null | undefined): string {
  if (esEtiqueta(etiqueta, ETIQUETAS_ESTUDIANTE.APROBADA)) return 'text-bg-success';
  if (esEtiqueta(etiqueta, ETIQUETAS_ESTUDIANTE.RECHAZADA)) return 'text-bg-danger';
  if (esEtiqueta(etiqueta, ETIQUETAS_ESTUDIANTE.PENDIENTE_PAGO, ETIQUETAS_ESTUDIANTE.EN_VERIFICACION_PAGO)) return 'text-bg-warning';
  return 'text-bg-secondary';
}

export type CategoriaEstado = 'pendiente' | 'gestion' | 'notificar' | 'aprobada' | 'rechazada' | 'pago' | 'otro';

const CATEGORIAS_ESTADO: [CategoriaEstado, string[]][] = [
  ['aprobada', [ETIQUETAS_ESTUDIANTE.APROBADA, ETIQUETAS_DECISION_DECANO.APROBADA, ETIQUETAS_DECISION_CONSEJO.APROBADA, 'Respondida']],
  ['rechazada', [ETIQUETAS_ESTUDIANTE.RECHAZADA, ETIQUETAS_DECISION_DECANO.RECHAZADA, ETIQUETAS_DECISION_CONSEJO.RECHAZADA]],
  ['pago', [ETIQUETAS_ESTUDIANTE.PENDIENTE_PAGO]],
  ['notificar', ['Pendiente de Respuesta', 'Pendiente Notificar', 'Pendiente de notificación', 'Por notificar', 'Enviar Recibo']],
  ['gestion', [ETIQUETAS_ESTUDIANTE.EN_TRAMITE, ETIQUETAS_ESTUDIANTE.PENDIENTE_FIRMA, ETIQUETAS_ESTUDIANTE.EN_VERIFICACION_PAGO, 'En Gestión', ETIQUETA_EN_CONSEJO, 'Pendiente de Verificación', 'Recibo Pagado']],
  ['pendiente', ['Pendiente']]
];

export function categoriaEstado(etiqueta: string | null | undefined): CategoriaEstado {
  return CATEGORIAS_ESTADO.find(([, etiquetas]) => esEtiqueta(etiqueta, ...etiquetas))?.[0] ?? 'otro';
}

export interface CampoObservacion {
  etiqueta: string;
  obligatoria: boolean;
  aviso: string | null;
}

export const ETIQUETA_OBSERVACION_DECANO = 'Observaciones para el Decano';
export const ETIQUETA_OBSERVACION_CONSEJO = 'Observaciones para el Consejo de Facultad';
export const ETIQUETA_OBSERVACION_SECRETARIA = 'Observaciones para la Secretaria del Decano';
export const ETIQUETA_OBSERVACION_ESTUDIANTE = 'Observación solo para el estudiante (se entrega como respuesta)';

const CAMPOS_OBSERVACION: Partial<Record<AccionAcademica, CampoObservacion>> = {
  [ACCIONES_ACADEMICAS.RECHAZAR_FUNCIONARIO]: { etiqueta: ETIQUETA_OBSERVACION_ESTUDIANTE, obligatoria: true, aviso: null },
  [ACCIONES_ACADEMICAS.REMITIR_DECANO]: { etiqueta: ETIQUETA_OBSERVACION_DECANO, obligatoria: false, aviso: null },
  [ACCIONES_ACADEMICAS.REMITIR_CONSEJO]: { etiqueta: ETIQUETA_OBSERVACION_CONSEJO, obligatoria: false, aviso: null },
  [ACCIONES_ACADEMICAS.REMITIR_SECRETARIA]: { etiqueta: ETIQUETA_OBSERVACION_SECRETARIA, obligatoria: false, aviso: null },
  [ACCIONES_ACADEMICAS.APROBAR_DECANO]: { etiqueta: 'Observación (opcional)', obligatoria: false, aviso: AVISO_OBSERVACION_DECANO },
  [ACCIONES_ACADEMICAS.RECHAZAR_DECANO]: { etiqueta: 'Observación (opcional)', obligatoria: false, aviso: AVISO_OBSERVACION_DECANO },
  [ACCIONES_ACADEMICAS.ENVIAR_RESPUESTA]: { etiqueta: ETIQUETA_OBSERVACION_ESTUDIANTE, obligatoria: false, aviso: null },
  [ACCIONES_ACADEMICAS.RECHAZAR_COMPROBANTE]: { etiqueta: ETIQUETA_OBSERVACION_ESTUDIANTE, obligatoria: true, aviso: null },
  [ACCIONES_ACADEMICAS.APROBAR_COMPROBANTE]: { etiqueta: 'Observación para el estudiante (opcional)', obligatoria: false, aviso: null }
};

export function campoObservacion(accion: AccionAcademica | null | undefined): CampoObservacion | null {
  return accion ? CAMPOS_OBSERVACION[accion] ?? null : null;
}

export function etiquetaCampoObservacion(campo: CampoObservacion): string {
  return campo.etiqueta;
}

const ESPACIO_FACULTAD = 'Espacio a diligenciar por la Facultad a la que pertenece el estudiante';
const SITUACION_ACADEMICA = 'Situación académica de la(s) asignatura(s)';

export const RUTAS_ENCABEZADO_ASIGNATURAS: Record<string, string[]> = {
  'Faltas': [ESPACIO_FACULTAD, 'No. Faltas'],
  'Nota': [ESPACIO_FACULTAD, 'Nota'],
  'Situación en la matrícula': [ESPACIO_FACULTAD, SITUACION_ACADEMICA, 'En la matrícula'],
  'Situación al cancelar': [ESPACIO_FACULTAD, SITUACION_ACADEMICA, 'Al cancelar'],
  'Al matricularla de nuevo': [ESPACIO_FACULTAD, SITUACION_ACADEMICA, 'Al matricularla de nuevo']
};

export const NOTA_APROBAR_DECANO = 'Al aprobar, quedará registrada la decisión. El Funcionario Académico se encargará de redactar la Resolución correspondiente (si aplica) y de enviar la respuesta al estudiante.';
