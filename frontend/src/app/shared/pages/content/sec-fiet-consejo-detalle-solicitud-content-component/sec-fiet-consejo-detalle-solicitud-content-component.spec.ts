import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { SecFietConsejoDetalleSolicitudContentComponent } from './sec-fiet-consejo-detalle-solicitud-content-component';
import { SolicitudAcademicaService } from '../../../../core/services/solicitud-academica-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { SolicitudAcademicaDetalleDTORespuesta } from '../../../../core/models/SolicitudAcademica/DTOResponse/SolicitudAcademicaDetalleDTORespuesta';

function solicitud(etapaCodigo: string, etiqueta: string): SolicitudAcademicaDetalleDTORespuesta {
  return {
    uuidSolicitudAcademica: 'sol-1', radicado: '2026-CA-0011', uuidTipoSolicitudAcademica: 't', tipoSolicitud: 'Otro proceso',
    fechaCreacion: '2026-11-20T00:00:00', etiqueta, etapaCodigo,
    estudiante: {
      uuidUsuario: 'e-1', nombres: 'Ana', apellidos: 'Gómez', codigoEstudiantil: '1', programaAcademico: 'P', semestre: '3',
      correoElectronico: 'ana@u.co'
    },
    anexos: [], tieneResolucion: false, puedeDescargarResolucion: false, accionesDisponibles: []
  };
}

describe('SecFietConsejoDetalleSolicitudContentComponent', () => {
  let servicio: jasmine.SpyObj<SolicitudAcademicaService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj<SolicitudAcademicaService>('SolicitudAcademicaService', ['getSolicitud', 'getHistorial', 'getCorreosPendientes']);
    servicio.getHistorial.and.returnValue(of([]));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: SolicitudAcademicaService, useValue: servicio },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ uuid: 'sol-1' })) } }
      ]
    });
  });

  async function montar(datos: SolicitudAcademicaDetalleDTORespuesta) {
    servicio.getSolicitud.and.returnValue(of(datos));
    const fixture = TestBed.createComponent(SecFietConsejoDetalleSolicitudContentComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('vuelve a Cancelaciones del Consejo de la Secretaria aunque la solicitud este cerrada', async () => {
    const elemento = await montar(solicitud('APROBADA', 'Aprobada'));
    const volver = elemento.querySelector('[data-volver]') as HTMLAnchorElement;
    expect(volver.getAttribute('href')).toBe('/sec-fiet/cancelaciones-consejo');
    volver.click();
    expect(router.navigate).toHaveBeenCalledWith(['/sec-fiet/cancelaciones-consejo']);
  });

  it('no consulta los correos pendientes del Funcionario Academico', async () => {
    const elemento = await montar(solicitud('RESOLUCION_PROYECTADA_APROBADA', 'Pendiente Notificar'));
    expect(elemento.textContent).toContain('2026-CA-0011');
    expect(servicio.getCorreosPendientes).not.toHaveBeenCalled();
  });
});
