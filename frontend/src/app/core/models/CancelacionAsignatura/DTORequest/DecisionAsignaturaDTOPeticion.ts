export interface DecisionAsignaturaDTOPeticion {
  asignaturaSolicitudUuid: string;
  aprobada: boolean;
  situacionCancelarUuid?: string | null;
  situacionNuevaMatriculaUuid?: string | null;
}
