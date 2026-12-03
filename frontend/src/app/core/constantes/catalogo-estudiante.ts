export interface AnexoCatalogo {
  texto: string;
  formato?: string;
}

export interface TramiteCatalogo {
  titulo: string;
  icono: string;
  ruta: string;
  descripcion: string;
  requisitos: string[];
  anexos: AnexoCatalogo[];
}

export const TRAMITES_ESTUDIANTE: TramiteCatalogo[] = [
  {
    titulo: 'Solicitud de cancelación de matrícula',
    icono: 'buttons/folder.svg',
    ruta: '/estudiante/cancelacion-matricula',
    descripcion: 'Retiro de la totalidad de las asignaturas matriculadas en el periodo académico vigente.',
    requisitos: [
      'Contar con matrícula vigente en el periodo académico.',
      'Exponer el motivo de la solicitud.',
      'Encontrarse a paz y salvo con la Universidad.'
    ],
    anexos: [
      { texto: 'Formato oficial PA-GA-4-FOR-83, generado por el sistema al enviar la solicitud. Debe imprimirse, firmarse y cargarse escaneado.' },
      { texto: 'Documento en PDF con los paz y salvos de Bibliotecas, Deportes y Recreación, Salud Integral y División de Gestión Financiera.' },
      { texto: 'Carné estudiantil o constancia de no trámite.' }
    ]
  },
  {
    titulo: 'Solicitud de cancelación de asignatura',
    icono: 'buttons/remove_selection.svg',
    ruta: '/estudiante/cancelacion-asignatura',
    descripcion: 'Retiro de una o varias asignaturas del periodo académico vigente, sin afectar el resto de la matrícula.',
    requisitos: [
      'Estar matriculado en la asignatura que se solicita cancelar.',
      'Exponer el motivo de la solicitud.'
    ],
    anexos: [
      { texto: 'Formato oficial PA-GA-4-FOR-84, generado por el sistema al enviar la solicitud. Debe imprimirse, firmarse y cargarse escaneado.' },
      { texto: 'Soporte que respalde el motivo (opcional).' }
    ]
  },
  {
    titulo: 'Solicitud de examen supletorio',
    icono: 'buttons/historial.svg',
    ruta: '/estudiante/examen-supletorio',
    descripcion: 'Autorización para presentar en una fecha distinta un examen que no fue presentado en la fecha programada.',
    requisitos: [
      'Justificar la inasistencia o acreditar el cruce con otro examen.',
      'Contar con la firma del docente de la asignatura y, en caso de cruce, con la del docente de la asignatura cruzada.',
      'En caso de aprobación, pagar los derechos correspondientes y presentar el comprobante antes del examen.'
    ],
    anexos: [
      { texto: 'Formato oficial PM-FO-4-FOR-23. Debe imprimirse, contar con las firmas requeridas y cargarse escaneado.' }
    ]
  }
];
