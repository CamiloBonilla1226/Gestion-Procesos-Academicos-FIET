export const RUTAS_REMISION = {
  DECANO: 'DECANO',
  CONSEJO: 'CONSEJO'
} as const;

export type RutaRemision = (typeof RUTAS_REMISION)[keyof typeof RUTAS_REMISION];

export const SITUACION_RUTA_DECANO = 'R1';
export const SITUACIONES_RUTA_CONSEJO: readonly string[] = ['R1R', 'R2', 'R3', 'R4'];

export function rutaDeRemision(codigos: (string | null | undefined)[]): RutaRemision | null {
  if (codigos.length === 0 || codigos.some(codigo => !codigo)) return null;
  if (codigos.every(codigo => codigo === SITUACION_RUTA_DECANO)) return RUTAS_REMISION.DECANO;
  if (codigos.some(codigo => SITUACIONES_RUTA_CONSEJO.includes(codigo as string))) return RUTAS_REMISION.CONSEJO;
  return null;
}
