export const ETAPAS_ACADEMICAS = {
  PENDIENTE_FIRMA_ESTUDIANTE: 'PENDIENTE_FIRMA_ESTUDIANTE',
  RADICADA: 'RADICADA',
  EN_REVISION_DECANO: 'EN_REVISION_DECANO',
  APROBADA_POR_DECANO: 'APROBADA_POR_DECANO',
  RECHAZADA_POR_DECANO: 'RECHAZADA_POR_DECANO',
  EN_REVISION_CONSEJO: 'EN_REVISION_CONSEJO',
  APROBADA_POR_CONSEJO: 'APROBADA_POR_CONSEJO',
  NO_APROBADA_POR_CONSEJO: 'NO_APROBADA_POR_CONSEJO',
  RESOLUCION_PROYECTADA_APROBADA: 'RESOLUCION_PROYECTADA_APROBADA',
  RESOLUCION_PROYECTADA_NO_APROBADA: 'RESOLUCION_PROYECTADA_NO_APROBADA',
  PENDIENTE_PAGO: 'PENDIENTE_PAGO',
  EN_VERIFICACION_PAGO: 'EN_VERIFICACION_PAGO',
  APROBADA: 'APROBADA',
  RECHAZADA: 'RECHAZADA'
} as const;

export type EtapaAcademica = (typeof ETAPAS_ACADEMICAS)[keyof typeof ETAPAS_ACADEMICAS];

export const ETAPAS_FINALES: readonly string[] = [ETAPAS_ACADEMICAS.APROBADA, ETAPAS_ACADEMICAS.RECHAZADA];

export const ACCIONES_ACADEMICAS = {
  RADICAR: 'RADICAR',
  RECHAZAR_FUNCIONARIO: 'RECHAZAR_FUNCIONARIO',
  REMITIR_DECANO: 'REMITIR_DECANO',
  APROBAR_DECANO: 'APROBAR_DECANO',
  RECHAZAR_DECANO: 'RECHAZAR_DECANO',
  ENVIAR_RESPUESTA: 'ENVIAR_RESPUESTA',
  ENVIAR_RECIBO: 'ENVIAR_RECIBO',
  SUBIR_COMPROBANTE: 'SUBIR_COMPROBANTE',
  APROBAR_COMPROBANTE: 'APROBAR_COMPROBANTE',
  RECHAZAR_COMPROBANTE: 'RECHAZAR_COMPROBANTE',
  GENERAR_FORMATO: 'GENERAR_FORMATO',
  DESCARTAR: 'DESCARTAR',
  REMITIR_CONSEJO: 'REMITIR_CONSEJO',
  APROBAR_CONSEJO: 'APROBAR_CONSEJO',
  NO_APROBAR_CONSEJO: 'NO_APROBAR_CONSEJO',
  DEVOLVER_CONSEJO: 'DEVOLVER_CONSEJO',
  REMITIR_SECRETARIA: 'REMITIR_SECRETARIA'
} as const;

export type AccionAcademica = (typeof ACCIONES_ACADEMICAS)[keyof typeof ACCIONES_ACADEMICAS];

export const TIPOS_SOLICITUD_ACADEMICA = {
  CANCELACION_MATRICULA: 'Cancelación de Matrícula',
  CANCELACION_ASIGNATURA: 'Cancelación de Asignatura',
  EXAMEN_SUPLETORIO: 'Examen Supletorio'
} as const;

export type TipoSolicitudAcademica = (typeof TIPOS_SOLICITUD_ACADEMICA)[keyof typeof TIPOS_SOLICITUD_ACADEMICA];

export const PROCESOS_ACADEMICOS = {
  CANCELACION_MATRICULA: 'cancelaciones-matricula',
  CANCELACION_ASIGNATURA: 'cancelaciones-asignatura',
  EXAMEN_SUPLETORIO: 'examenes-supletorios'
} as const;

export type ProcesoAcademico = (typeof PROCESOS_ACADEMICOS)[keyof typeof PROCESOS_ACADEMICOS];

const PROCESO_POR_TIPO: Record<string, ProcesoAcademico> = {
  [TIPOS_SOLICITUD_ACADEMICA.CANCELACION_MATRICULA]: PROCESOS_ACADEMICOS.CANCELACION_MATRICULA,
  [TIPOS_SOLICITUD_ACADEMICA.CANCELACION_ASIGNATURA]: PROCESOS_ACADEMICOS.CANCELACION_ASIGNATURA,
  [TIPOS_SOLICITUD_ACADEMICA.EXAMEN_SUPLETORIO]: PROCESOS_ACADEMICOS.EXAMEN_SUPLETORIO
};

export function procesoDeTipoSolicitud(nombreTipo: string | null | undefined): ProcesoAcademico | undefined {
  if (!nombreTipo) return undefined;
  return PROCESO_POR_TIPO[nombreTipo.trim().normalize('NFC')];
}

export { ROLES_ACADEMICOS } from './roles-academicos';

export const ROLES_ETIQUETA = {
  ESTUDIANTE: 'ESTUDIANTE',
  FUNCIONARIO: 'FUNCIONARIO',
  DECANO: 'DECANO'
} as const;

export type RolEtiqueta = (typeof ROLES_ETIQUETA)[keyof typeof ROLES_ETIQUETA];

export const RUTAS_SOLICITUDES_POR_ROL: Record<RolEtiqueta, string> = {
  [ROLES_ETIQUETA.ESTUDIANTE]: '/estudiante/solicitudes',
  [ROLES_ETIQUETA.FUNCIONARIO]: '/funcionario-academico/solicitudes',
  [ROLES_ETIQUETA.DECANO]: '/decano/solicitudes'
};

export const RUTA_RESPUESTAS_FUNCIONARIO = '/funcionario-academico/respuestas';

export const PARAMETRO_RESULTADO = 'resultado';

export const RESULTADOS_FILA = {
  APROBADA: 'aprobada',
  RECHAZADA: 'rechazada'
} as const;

export type ResultadoFila = (typeof RESULTADOS_FILA)[keyof typeof RESULTADOS_FILA];

export function resultadoFilaValido(valor: string | null | undefined): ResultadoFila | null {
  return valor === RESULTADOS_FILA.APROBADA || valor === RESULTADOS_FILA.RECHAZADA ? valor : null;
}

export const TEXTOS_ACCIONES: Record<AccionAcademica, string> = {
  [ACCIONES_ACADEMICAS.RADICAR]: 'Radicación de la solicitud',
  [ACCIONES_ACADEMICAS.RECHAZAR_FUNCIONARIO]: 'No aprobación del Funcionario Académico',
  [ACCIONES_ACADEMICAS.REMITIR_DECANO]: 'Remisión al Decano',
  [ACCIONES_ACADEMICAS.APROBAR_DECANO]: 'Aprobación del Decano',
  [ACCIONES_ACADEMICAS.RECHAZAR_DECANO]: 'No aprobación del Decano',
  [ACCIONES_ACADEMICAS.ENVIAR_RESPUESTA]: 'Envío de la respuesta al estudiante',
  [ACCIONES_ACADEMICAS.ENVIAR_RECIBO]: 'Envío del recibo de pago',
  [ACCIONES_ACADEMICAS.SUBIR_COMPROBANTE]: 'Envío del comprobante de pago',
  [ACCIONES_ACADEMICAS.APROBAR_COMPROBANTE]: 'Aprobación del comprobante de pago',
  [ACCIONES_ACADEMICAS.RECHAZAR_COMPROBANTE]: 'No aprobación del comprobante de pago',
  [ACCIONES_ACADEMICAS.GENERAR_FORMATO]: 'Generación del formato para firmar',
  [ACCIONES_ACADEMICAS.DESCARTAR]: 'Descarte de la solicitud',
  [ACCIONES_ACADEMICAS.REMITIR_CONSEJO]: 'Remisión al Consejo de Facultad',
  [ACCIONES_ACADEMICAS.APROBAR_CONSEJO]: 'Aprobación del Consejo de Facultad',
  [ACCIONES_ACADEMICAS.NO_APROBAR_CONSEJO]: 'No aprobación del Consejo de Facultad',
  [ACCIONES_ACADEMICAS.DEVOLVER_CONSEJO]: 'Devolución del Secretario General al Funcionario Académico',
  [ACCIONES_ACADEMICAS.REMITIR_SECRETARIA]: 'Remisión de la Resolución proyectada a la Secretaria del Decano'
};

export const TEXTOS_ETAPAS: Record<EtapaAcademica, string> = {
  [ETAPAS_ACADEMICAS.PENDIENTE_FIRMA_ESTUDIANTE]: 'Pendiente de firma',
  [ETAPAS_ACADEMICAS.RADICADA]: 'Radicada',
  [ETAPAS_ACADEMICAS.EN_REVISION_DECANO]: 'En revisión del Decano',
  [ETAPAS_ACADEMICAS.APROBADA_POR_DECANO]: 'Aprobada por el Decano',
  [ETAPAS_ACADEMICAS.RECHAZADA_POR_DECANO]: 'No aprobada por el Decano',
  [ETAPAS_ACADEMICAS.EN_REVISION_CONSEJO]: 'En Consejo',
  [ETAPAS_ACADEMICAS.APROBADA_POR_CONSEJO]: 'Aprobada por el Consejo',
  [ETAPAS_ACADEMICAS.NO_APROBADA_POR_CONSEJO]: 'No aprobada por el Consejo',
  [ETAPAS_ACADEMICAS.RESOLUCION_PROYECTADA_APROBADA]: 'Resolución proyectada, aprobada por el Consejo',
  [ETAPAS_ACADEMICAS.RESOLUCION_PROYECTADA_NO_APROBADA]: 'Resolución proyectada, no aprobada por el Consejo',
  [ETAPAS_ACADEMICAS.PENDIENTE_PAGO]: 'Pendiente de pago',
  [ETAPAS_ACADEMICAS.EN_VERIFICACION_PAGO]: 'En verificación de pago',
  [ETAPAS_ACADEMICAS.APROBADA]: 'Aprobada',
  [ETAPAS_ACADEMICAS.RECHAZADA]: 'No aprobada'
};

export function textoAccion(codigo: string | null | undefined): string {
  if (!codigo) return 'Acción sin registrar';
  return TEXTOS_ACCIONES[codigo as AccionAcademica] ?? codigo;
}

export function textoEtapa(codigo: string | null | undefined): string {
  if (!codigo) return 'Etapa no determinada';
  return TEXTOS_ETAPAS[codigo as EtapaAcademica] ?? codigo;
}

export function claseInsigniaEtapa(codigo: string | null | undefined): string {
  switch (codigo) {
    case ETAPAS_ACADEMICAS.APROBADA:
      return 'text-bg-success';
    case ETAPAS_ACADEMICAS.RECHAZADA:
      return 'text-bg-danger';
    case ETAPAS_ACADEMICAS.PENDIENTE_PAGO:
    case ETAPAS_ACADEMICAS.EN_VERIFICACION_PAGO:
      return 'text-bg-warning';
    default:
      return 'text-bg-secondary';
  }
}

export const CAUSAS_SUPLETORIO = {
  CRUCE: 'cruce',
  OTRA: 'otra'
} as const;

export type CausaSupletorio = (typeof CAUSAS_SUPLETORIO)[keyof typeof CAUSAS_SUPLETORIO];

export const ESTADOS_ASIGNATURA_MATRICULADA = {
  ACTIVA: 'activa',
  CANCELADA: 'cancelada',
  APROBADA: 'aprobada',
  PERDIDA: 'perdida'
} as const;

export const ANEXOS_PAGO_SUPLETORIO = {
  RECIBO: 'Recibo de pago',
  COMPROBANTE: 'Comprobante de pago'
} as const;

export const DOCUMENTO_ADICIONAL_RESPUESTA = 'Documento adicional de la respuesta';

export const ACCIONES_CON_DOCUMENTO_ADICIONAL: AccionAcademica[] = [
  ACCIONES_ACADEMICAS.RECHAZAR_FUNCIONARIO,
  ACCIONES_ACADEMICAS.ENVIAR_RESPUESTA,
  ACCIONES_ACADEMICAS.APROBAR_COMPROBANTE,
  ACCIONES_ACADEMICAS.RECHAZAR_COMPROBANTE
];

export const TAMANIO_MAXIMO_ARCHIVO_BYTES = 5242880;
export const TAMANIO_MAXIMO_PAZ_Y_SALVOS_BYTES = 10485760;
export const MAXIMO_CARACTERES_MOTIVO = 255;
export const MAXIMO_CARACTERES_OBSERVACION = 500;
export const MAXIMO_CARACTERES_OBSERVACION_ASIGNATURA = 255;
export const PLAZO_SUPLETORIO_DIAS_HABILES = 3;
export const TAMANIO_MAXIMO_PETICION_BYTES = 20971520;
export const FORMATOS_SOPORTE_LIBRE = 'pdf,jpg,jpeg,png';
export const FORMATOS_RESOLUCION = 'pdf';
export const NOTA_MINIMA = 0;
export const NOTA_MAXIMA = 5;
export const FALTAS_MINIMAS = 0;
export const MAXIMO_CARACTERES_VALOR_ASIGNATURA = 20;
export const FACULTAD_ESTUDIANTE = 'FIET';

export const TAMANIO_PAGINA_ADMINISTRACION = 10;

export const ENCABEZADOS_EXCEL_ESTUDIANTES = [
  'nombres', 'apellidos', 'tipoDocumento', 'numeroDocumento', 'telefono', 'correoElectronico', 'username', 'password',
  'codigoEstudiantil', 'programaAcademico', 'semestre', 'codigoAsignatura', 'grupo'
];

export const ENCABEZADOS_EXCEL_ASIGNATURAS = ['nombreAsignatura', 'programaAcademico'];

export const ENCABEZADOS_EXCEL_FUNCIONARIOS = [
  'nombres', 'apellidos', 'tipoDocumento', 'numeroDocumento', 'telefono', 'correoElectronico', 'username', 'password',
  'cargo'
];

export const OPCIONES_SI_NO: { label: string; value: boolean }[] = [
  { label: 'Sí', value: true },
  { label: 'No', value: false }
];

export const CODIGOS_ERROR = {
  GENERICO: 1,
  ENTIDAD_EXISTE: 2,
  ENTIDAD_NO_EXISTE: 3,
  REGLA_NEGOCIO_VIOLADA: 4,
  MAL_FORMATO: 6,
  SIN_INFORMACION: 7
} as const;

export const SIGNIFICADO_CODIGOS_ERROR: Record<number, string> = {
  [CODIGOS_ERROR.GENERICO]: 'Error genérico',
  [CODIGOS_ERROR.ENTIDAD_EXISTE]: 'La entidad ya existe',
  [CODIGOS_ERROR.ENTIDAD_NO_EXISTE]: 'La entidad no existe',
  [CODIGOS_ERROR.REGLA_NEGOCIO_VIOLADA]: 'Regla de negocio violada',
  [CODIGOS_ERROR.MAL_FORMATO]: 'Mal formato',
  [CODIGOS_ERROR.SIN_INFORMACION]: 'Sin información'
};
