import { AnexoAcademicoDTORespuesta } from './AnexoAcademicoDTORespuesta';
import { EstudianteSolicitudDTORespuesta } from './EstudianteSolicitudDTORespuesta';

export interface SolicitudAcademicaDetalleDTORespuesta {
  uuidSolicitudAcademica: string;
  radicado: string;
  uuidTipoSolicitudAcademica: string;
  tipoSolicitud: string;
  fechaCreacion: string;
  etiqueta: string;
  etapaCodigo: string;
  numeroDocumento?: string | null;
  codigoEstudiantil?: string | null;
  estudiante: EstudianteSolicitudDTORespuesta;
  anexos: AnexoAcademicoDTORespuesta[];
  tieneResolucion: boolean;
  puedeDescargarResolucion: boolean;
  formatoFirmadoEstudianteUuid?: string | null;
  formatoFirmadoDecanoUuid?: string | null;
  ajusteFormatoXmm?: number | null;
  ajusteFormatoYmm?: number | null;
  soloConsulta?: boolean;
  accionesDisponibles: string[];
}
