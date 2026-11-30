import { conEncargadoActual, etiquetaDeEncargado, nombreDeEncargado, opcionesDeEncargado, rutaTramiteConsejo } from './encargados-consejo';

describe('encargados-consejo', () => {
  const julian = { uuidUsuario: 'u-1', nombres: 'Ana', apellidos: 'Ruiz', tipo: 'FUNCIONARIO' };
  const academico = { uuidUsuario: 'u-2', nombres: 'Luis', apellidos: 'Paz', tipo: 'FUNCIONARIO_ACADEMICO' };

  it('arma el nombre y la etiqueta con el tipo de encargado', () => {
    expect(nombreDeEncargado(julian)).toBe('Ana Ruiz');
    expect(etiquetaDeEncargado(julian)).toBe('Ana Ruiz (Funcionario)');
    expect(etiquetaDeEncargado(academico)).toBe('Luis Paz (Funcionario Académico)');
    expect(etiquetaDeEncargado({ ...julian, tipo: 'OTRO' })).toBe('Ana Ruiz');
    expect(etiquetaDeEncargado(null)).toBe('');
  });

  it('convierte la lista en opciones con el uuid del usuario', () => {
    expect(opcionesDeEncargado([julian, academico])).toEqual([
      { label: 'Ana Ruiz (Funcionario)', value: 'u-1' },
      { label: 'Luis Paz (Funcionario Académico)', value: 'u-2' }
    ]);
    expect(opcionesDeEncargado(null)).toEqual([]);
  });

  it('agrega al encargado actual cuando no esta entre las opciones', () => {
    const opciones = opcionesDeEncargado([julian]);
    expect(conEncargadoActual(opciones, julian)).toBe(opciones);
    expect(conEncargadoActual(opciones, null)).toBe(opciones);
    expect(conEncargadoActual(opciones, academico).map(o => o.value)).toEqual(['u-2', 'u-1']);
  });

  it('arma la ruta del tramite del Funcionario de Julian', () => {
    expect(rutaTramiteConsejo('sol-1')).toBe('/funcionario/cancelaciones-consejo/sol-1');
  });
});
