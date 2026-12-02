import { AjusteAsignaturaDTOPeticion } from './AjusteAsignaturaDTOPeticion';

export interface RemisionSecretariaDTOPeticion {
  observacion: string | null;
  ajustes: AjusteAsignaturaDTOPeticion[];
}
