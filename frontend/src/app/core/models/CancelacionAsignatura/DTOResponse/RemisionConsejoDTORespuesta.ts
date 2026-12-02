import { EncargadoConsejoDTORespuesta } from './EncargadoConsejoDTORespuesta';

export interface OrdenDelDiaConsejoDTORespuesta {
  uuidOrdenDelDia: string;
  nombre: string;
  fecha: string;
  numeroActa: string;
}

export interface AsignaturaConsejoDTORespuesta {
  asignaturaSolicitudUuid: string;
  codigoAsignatura: string;
  nombreAsignatura: string;
  numeroFaltas: string | null;
  nota: string | null;
  aprobada: boolean | null;
  situacionMatricula?: string | null;
  situacionCancelar?: string | null;
  situacionNuevaMatricula?: string | null;
}

export interface RespuestaConsejoDTORespuesta {
  uuidRespuesta: string;
  tipoRespuesta: string;
  consecutivoFiet: string | null;
  respuestaConsejo: string;
  indicaciones: string | null;
}

export interface RemisionConsejoDTORespuesta {
  uuidSolicitud: string;
  uuidSolicitudAcademica: string;
  radicado: string;
  etapaCodigo: string;
  nombresEstudiante: string;
  apellidosEstudiante: string;
  codigoEstudiantil: string | null;
  motivo: string | null;
  ordenDelDia: OrdenDelDiaConsejoDTORespuesta | null;
  asignaturas: AsignaturaConsejoDTORespuesta[];
  respuesta: RespuestaConsejoDTORespuesta | null;
  encargado: EncargadoConsejoDTORespuesta | null;
}
