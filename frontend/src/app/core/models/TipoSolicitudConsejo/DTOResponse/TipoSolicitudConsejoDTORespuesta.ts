import { EncargadoTipoSolicitudDTORespuesta } from './EncargadoTipoSolicitudDTORespuesta';

export interface TipoSolicitudConsejoDTORespuesta {
  uuidTipoSolicitud: string;
  procesoAcademicoUuid: string | null;
  procesoAcademicoNombre: string | null;
  encargadoAcademico: EncargadoTipoSolicitudDTORespuesta | null;
}
