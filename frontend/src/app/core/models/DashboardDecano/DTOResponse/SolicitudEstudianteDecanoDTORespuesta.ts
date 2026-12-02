export interface SolicitudEstudianteDecanoDTORespuesta {
  uuidSolicitudAcademica: string;
  radicado: string;
  proceso: string;
  etiqueta: string;
  fechaRadicacion: string;
  fechaCierre: string | null;
  visibleParaDecano: boolean;
}
