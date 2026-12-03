import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/environment';
import { DashboardDecanoService } from './dashboard-decano-service';
import { SolicitudEstudianteDecanoDTORespuesta } from '../models/DashboardDecano/DTOResponse/SolicitudEstudianteDecanoDTORespuesta';

describe('DashboardDecanoService', () => {
  it('pide las solicitudes del estudiante con su uuid', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const servicio = TestBed.inject(DashboardDecanoService);
    const http = TestBed.inject(HttpTestingController);
    const uuid = '0f8fad5b-d9cb-469f-a165-70867728950e';
    const respuesta: SolicitudEstudianteDecanoDTORespuesta[] = [{
      uuidSolicitudAcademica: 's-1', radicado: '2026-CA-0001', proceso: 'ASIGNATURA', etiqueta: 'Respondida', etapaCodigo: 'APROBADA',
      fechaRadicacion: '2026-03-02T10:15:00', fechaCierre: '2026-03-20T08:00:00', visibleParaDecano: true
    }];
    let recibido: SolicitudEstudianteDecanoDTORespuesta[] = [];

    servicio.getSolicitudesEstudiante(uuid).subscribe(solicitudes => (recibido = solicitudes));

    const req = http.expectOne(`${environment.apiUrl}/dashboard-decano/estudiantes/${uuid}/solicitudes`);
    expect(req.request.method).toBe('GET');
    req.flush(respuesta);
    expect(recibido).toEqual(respuesta);
    http.verify();
  });
});
