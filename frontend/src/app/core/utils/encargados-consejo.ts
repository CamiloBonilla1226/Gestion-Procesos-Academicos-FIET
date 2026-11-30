import { EncargadoTipoSolicitudDTORespuesta } from '../models/TipoSolicitudConsejo/DTOResponse/EncargadoTipoSolicitudDTORespuesta';

export const TIPOS_ENCARGADO_CONSEJO = {
  FUNCIONARIO: 'FUNCIONARIO',
  FUNCIONARIO_ACADEMICO: 'FUNCIONARIO_ACADEMICO'
} as const;

const ROL_ENCARGADO: Record<string, string> = {
  [TIPOS_ENCARGADO_CONSEJO.FUNCIONARIO]: 'Funcionario',
  [TIPOS_ENCARGADO_CONSEJO.FUNCIONARIO_ACADEMICO]: 'Funcionario Académico'
};

export const OPCION_SIN_PROCESO = { label: 'Ninguno', value: '' };

export function nombreDeEncargado(encargado: EncargadoTipoSolicitudDTORespuesta | null | undefined): string {
  if (!encargado) return '';
  return `${encargado.nombres ?? ''} ${encargado.apellidos ?? ''}`.trim();
}

export function etiquetaDeEncargado(encargado: EncargadoTipoSolicitudDTORespuesta | null | undefined): string {
  const nombre = nombreDeEncargado(encargado);
  const rol = encargado ? ROL_ENCARGADO[encargado.tipo] : undefined;
  return rol ? `${nombre} (${rol})` : nombre;
}

export function opcionesDeEncargado(encargados: EncargadoTipoSolicitudDTORespuesta[] | null | undefined): { label: string; value: string }[] {
  return (encargados ?? []).map(encargado => ({ label: etiquetaDeEncargado(encargado), value: encargado.uuidUsuario }));
}
