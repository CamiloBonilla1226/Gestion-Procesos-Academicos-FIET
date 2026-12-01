import { RUTAS_REMISION, rutaDeRemision } from './ruta-remision';

describe('rutaDeRemision', () => {
  it('con todas en primera vez va al Decano', () => {
    expect(rutaDeRemision(['R1', 'R1'])).toBe(RUTAS_REMISION.DECANO);
  });

  it('con alguna repetida o en cuarta vez va al Consejo', () => {
    for (const codigo of ['R1R', 'R2', 'R3', 'R4']) expect(rutaDeRemision(['R1', codigo])).toBe(RUTAS_REMISION.CONSEJO);
  });

  it('sin situacion en alguna asignatura o sin asignaturas no hay ruta', () => {
    expect(rutaDeRemision(['R1', null])).toBeNull();
    expect(rutaDeRemision(['R2', undefined])).toBeNull();
    expect(rutaDeRemision([])).toBeNull();
  });

  it('con un codigo que no es de ninguna ruta no hay ruta', () => {
    expect(rutaDeRemision(['R1', 'R0'])).toBeNull();
  });
});
