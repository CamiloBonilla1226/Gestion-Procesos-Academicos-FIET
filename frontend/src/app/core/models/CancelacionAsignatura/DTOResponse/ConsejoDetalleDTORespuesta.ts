import { EncargadoConsejoDTORespuesta } from './EncargadoConsejoDTORespuesta';

export interface ConsejoDetalleDTORespuesta {
  fechaSesion: string | null;
  numeroActa: string | null;
  consecutivo: string | null;
  mensaje: string | null;
  encargado: EncargadoConsejoDTORespuesta | null;
}
