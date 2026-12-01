import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/environment';
import { SolicitudAcademicaService } from './solicitud-academica-service';

describe('SolicitudAcademicaService bandeja de la Secretaria', () => {
  it('consulta solicitudes-academicas/secretaria', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    let recibidas: unknown[] = [];
    TestBed.inject(SolicitudAcademicaService).getSolicitudesSecretaria().subscribe(lista => (recibidas = lista));
    const req = http.expectOne(`${environment.apiUrl}/solicitudes-academicas/secretaria`);
    expect(req.request.method).toBe('GET');
    req.flush([{ uuidSolicitudAcademica: 'sol-1' }]);
    expect(recibidas.length).toBe(1);
    http.verify();
  });
});
