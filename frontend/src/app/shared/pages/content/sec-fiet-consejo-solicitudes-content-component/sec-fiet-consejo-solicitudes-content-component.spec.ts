import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { SecFietConsejoSolicitudesContentComponent } from './sec-fiet-consejo-solicitudes-content-component';
import { SolicitudAcademicaService } from '../../../../core/services/solicitud-academica-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { SolicitudAcademicaResumenDTORespuesta } from '../../../../core/models/SolicitudAcademica/DTOResponse/SolicitudAcademicaResumenDTORespuesta';

function solicitud(uuid: string, radicado: string, etapaCodigo: string, etiqueta: string): SolicitudAcademicaResumenDTORespuesta {
  return {
    uuidSolicitudAcademica: uuid, radicado, uuidTipoSolicitudAcademica: 't', tipoSolicitud: 'Cancelación de Asignatura',
    fechaCreacion: '2026-11-20T08:00:00', etiqueta, etapaCodigo, nombreEstudiante: 'Ana Gómez', codigoEstudiantil: '104600'
  };
}

describe('SecFietConsejoSolicitudesContentComponent', () => {
  let servicio: jasmine.SpyObj<SolicitudAcademicaService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj<SolicitudAcademicaService>('SolicitudAcademicaService', [
      'getSolicitudesSecretaria', 'getSolicitudesFuncionario', 'getCorreosPendientes'
    ]);
    servicio.getSolicitudesSecretaria.and.returnValue(of([
      solicitud('sol-1', '2026-CA-0011', 'RESOLUCION_PROYECTADA_APROBADA', 'Pendiente Notificar'),
      solicitud('sol-2', '2026-CA-0012', 'APROBADA', 'Aprobada')
    ]));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        { provide: SolicitudAcademicaService, useValue: servicio },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: Router, useValue: router }
      ]
    });
  });

  async function montar() {
    const fixture = TestBed.createComponent(SecFietConsejoSolicitudesContentComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('lee la bandeja de la Secretaria y muestra tambien las ya respondidas', async () => {
    const elemento = await montar();
    expect(servicio.getSolicitudesSecretaria).toHaveBeenCalled();
    expect(servicio.getSolicitudesFuncionario).not.toHaveBeenCalled();
    expect(elemento.textContent).toContain('2026-CA-0011');
    expect(elemento.textContent).toContain('2026-CA-0012');
  });

  it('abre el detalle en la ruta de la Secretaria sin avisos de correos ni borrado por rango', async () => {
    const elemento = await montar();
    expect(servicio.getCorreosPendientes).not.toHaveBeenCalled();
    expect(elemento.querySelector('app-aviso-correos-pendientes-component')).toBeNull();
    expect(elemento.querySelector('app-eliminacion-respuestas-component')).toBeNull();
    (elemento.querySelector('.btn-ojo') as HTMLButtonElement).click();
    expect(router.navigate).toHaveBeenCalledWith(['/sec-fiet/cancelaciones-consejo', jasmine.any(String)]);
  });
});
