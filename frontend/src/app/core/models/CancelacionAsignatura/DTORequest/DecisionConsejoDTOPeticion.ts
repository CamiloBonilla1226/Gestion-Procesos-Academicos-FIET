import { DecisionAsignaturaDTOPeticion } from './DecisionAsignaturaDTOPeticion';

export interface DecisionConsejoDTOPeticion {
  decisiones: DecisionAsignaturaDTOPeticion[];
  tipoRespuesta: string;
  consecutivoFiet: string | null;
  indicaciones: string | null;
  encargadoUuid: string | null;
}
