const FECHA_HORA = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/;
const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatearFechaHora(valor: string | null | undefined): string {
  if (!valor) return '';
  const partes = FECHA_HORA.exec(valor.trim());
  if (!partes) return valor;
  const [, anio, mes, dia, hora, minuto] = partes;
  return `${dia}/${mes}/${anio} ${hora}:${minuto}`;
}

const ETIQUETAS_EN_ORACION: Record<string, string> = {
  'en gestión': 'En gestión',
  'pendiente notificar': 'Pendiente de notificación',
  'pendiente resolución': 'Pendiente de resolución',
  'pendiente de respuesta': 'Pendiente de respuesta',
  'pendiente de verificación': 'Pendiente de verificación',
  'recibo pagado': 'Recibo pagado',
  'enviar recibo': 'Enviar recibo'
};

export function textoProceso(nombre: string | null | undefined): string {
  const texto = (nombre ?? '').trim();
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase() : '';
}

export function procesoEnFrase(nombre: string | null | undefined): string {
  return (nombre ?? '').trim().toLowerCase();
}

export function textoEtiqueta(etiqueta: string | null | undefined): string {
  const texto = (etiqueta ?? '').trim();
  return ETIQUETAS_EN_ORACION[texto.toLowerCase()] ?? texto;
}

export function formatearFecha(valor: string | null | undefined): string {
  if (!valor) return '';
  const partes = FECHA.exec(valor.trim());
  if (!partes) return valor;
  const [, anio, mes, dia] = partes;
  return `${dia}/${mes}/${anio}`;
}

export function formatearTamanio(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return '';
  const megabyte = 1024 * 1024;
  if (bytes >= megabyte) return `${conDecimal(bytes / megabyte)} MB`;
  return `${conDecimal(bytes / 1024)} KB`;
}

function conDecimal(valor: number): string {
  return valor.toFixed(1).replace('.', ',');
}
