import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { GoogleChartsService, PAQUETES_GOOGLE_CHARTS, URL_GOOGLE_CHARTS } from './google-charts-service';

describe('GoogleChartsService', () => {
  let servicio: GoogleChartsService;
  let documento: Document;
  let googleAnterior: any;

  const scripts = () => Array.from(documento.head.querySelectorAll(`script[src="${URL_GOOGLE_CHARTS}"]`)) as HTMLScriptElement[];

  beforeEach(() => {
    googleAnterior = (window as any).google;
    delete (window as any).google;
    TestBed.configureTestingModule({});
    servicio = TestBed.inject(GoogleChartsService);
    documento = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    scripts().forEach(script => script.remove());
    if (googleAnterior === undefined) delete (window as any).google;
    else (window as any).google = googleAnterior;
  });

  it('inyecta el script una sola vez y carga los paquetes en español una sola vez', async () => {
    const primera = servicio.cargar();
    const segunda = servicio.cargar();
    expect(segunda).toBe(primera);
    expect(scripts().length).toBe(1);

    const load = jasmine.createSpy('load');
    (window as any).google = { charts: { load, setOnLoadCallback: (callback: () => void) => callback() } };
    scripts()[0].dispatchEvent(new Event('load'));

    const [google1, google2] = await Promise.all([primera, segunda]);
    expect(google1).toBe((window as any).google);
    expect(google2).toBe(google1);
    expect(load).toHaveBeenCalledOnceWith('current', { packages: PAQUETES_GOOGLE_CHARTS, language: 'es' });

    await servicio.cargar();
    expect(scripts().length).toBe(1);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
