import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/environment';
import { CatalogoAcademicoService } from './catalogo-academico-service';

describe('CatalogoAcademicoService tipo de solicitud del Consejo', () => {
  let servicio: CatalogoAcademicoService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/catalogos-academicos/tipos-solicitud-consejo`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(CatalogoAcademicoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pide los encargados con el proceso como parametro y sin el cuando no hay proceso', () => {
    servicio.getEncargadosConsejo('uuid-ca').subscribe();
    const conProceso = http.expectOne(req => req.url === `${base}/encargados`);
    expect(conProceso.request.method).toBe('GET');
    expect(conProceso.request.params.get('procesoAcademico')).toBe('uuid-ca');
    conProceso.flush([]);

    servicio.getEncargadosConsejo(null).subscribe();
    const sinProceso = http.expectOne(req => req.url === `${base}/encargados`);
    expect(sinProceso.request.params.keys()).toEqual([]);
    sinProceso.flush([]);
  });

  it('entrega null cuando el tipo no esta enlazado (204)', () => {
    let recibido: unknown = 'sin respuesta';
    servicio.getEnlaceConsejo('uuid-tipo').subscribe(enlace => (recibido = enlace));
    http.expectOne(`${base}/uuid-tipo`).flush(null, { status: 204, statusText: 'No Content' });
    expect(recibido).toBeNull();
  });
});
