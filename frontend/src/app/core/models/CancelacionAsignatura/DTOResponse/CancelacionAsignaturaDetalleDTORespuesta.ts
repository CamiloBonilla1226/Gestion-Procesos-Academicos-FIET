import { AsignaturaSolicitadaDTORespuesta } from './AsignaturaSolicitadaDTORespuesta';
import { ConsejoDetalleDTORespuesta } from './ConsejoDetalleDTORespuesta';
import { DevolucionConsejoDetalleDTORespuesta } from './DevolucionConsejoDetalleDTORespuesta';
import { SolicitudAcademicaDetalleDTORespuesta } from '../../SolicitudAcademica/DTOResponse/SolicitudAcademicaDetalleDTORespuesta';

export interface CancelacionAsignaturaDetalleDTORespuesta {
  solicitud: SolicitudAcademicaDetalleDTORespuesta;
  motivoCancelacion: string;
  asignaturas: AsignaturaSolicitadaDTORespuesta[];
  consejo?: ConsejoDetalleDTORespuesta | null;
  devolucionConsejo?: DevolucionConsejoDetalleDTORespuesta | null;
}
