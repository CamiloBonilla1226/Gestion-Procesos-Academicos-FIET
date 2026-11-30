import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/environment';
import { CancelacionAsignaturaService } from './cancelacion-asignatura-service';

describe('CancelacionAsignaturaService solicitud del Consejo', () => {
  let servicio: CancelacionAsignaturaService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/cancelaciones-asignatura/consejo`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(CancelacionAsignaturaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta la espejo y entrega null cuando no viene de una remision (204)', () => {
    let recibido: unknown = 'sin respuesta';
    servicio.getRemisionConsejo('esp-1').subscribe(remision => (recibido = remision));
    const req = http.expectOne(`${base}/esp-1`);
    expect(req.request.method).toBe('GET');
    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(recibido).toBeNull();
  });

  it('reasigna el encargado con PUT y el uuid en el cuerpo', () => {
    servicio.reasignarEncargadoConsejo('esp-1', { encargadoUuid: 'aca-1' }).subscribe();
    const req = http.expectOne(`${base}/esp-1/encargado`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ encargadoUuid: 'aca-1' });
    req.flush({});
  });
});
