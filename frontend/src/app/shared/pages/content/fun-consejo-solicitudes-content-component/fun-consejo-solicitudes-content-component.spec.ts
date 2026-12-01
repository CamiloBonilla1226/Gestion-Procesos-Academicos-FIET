import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { FunConsejoSolicitudesContentComponent } from './fun-consejo-solicitudes-content-component';
import { FunAcadSolicitudesContentComponent } from '../fun-acad-solicitudes-content-component/fun-acad-solicitudes-content-component';
import { SolicitudAcademicaService } from '../../../../core/services/solicitud-academica-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { SolicitudAcademicaResumenDTORespuesta } from '../../../../core/models/SolicitudAcademica/DTOResponse/SolicitudAcademicaResumenDTORespuesta';

const SOLICITUD: SolicitudAcademicaResumenDTORespuesta = {
  uuidSolicitudAcademica: 'sol-1',
  radicado: '2026-CA-0011',
  uuidTipoSolicitudAcademica: 't',
  tipoSolicitud: 'Cancelación de Asignatura',
  fechaCreacion: '2026-11-20T08:00:00',
  etiqueta: 'Pendiente Notificar',
  etapaCodigo: 'APROBADA_POR_CONSEJO',
  nombreEstudiante: 'Ana Gómez',
  codigoEstudiantil: '104600'
};

describe('FunConsejoSolicitudesContentComponent', () => {
  let servicio: jasmine.SpyObj<SolicitudAcademicaService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj<SolicitudAcademicaService>('SolicitudAcademicaService', ['getSolicitudesFuncionario', 'getCorreosPendientes']);
    servicio.getSolicitudesFuncionario.and.returnValue(of([SOLICITUD]));
    servicio.getCorreosPendientes.and.returnValue(of({ cantidad: 2 }));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        { provide: SolicitudAcademicaService, useValue: servicio },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: Router, useValue: router }
      ]
    });
  });

  async function montar<T>(componente: new (...args: any[]) => T) {
    const fixture = TestBed.createComponent(componente);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('abre el detalle en la ruta del Funcionario de Julian', async () => {
    const elemento = await montar(FunConsejoSolicitudesContentComponent);
    expect(elemento.textContent).toContain('2026-CA-0011');
    (elemento.querySelector('.btn-ojo') as HTMLButtonElement).click();
    expect(router.navigate).toHaveBeenCalledWith(['/funcionario/cancelaciones-consejo', 'sol-1']);
  });

  it('no consulta los correos pendientes ni ofrece el borrado por rango', async () => {
    const elemento = await montar(FunConsejoSolicitudesContentComponent);
    expect(servicio.getCorreosPendientes).not.toHaveBeenCalled();
    expect(elemento.querySelector('app-aviso-correos-pendientes-component')).toBeNull();
    expect(elemento.querySelector('app-eliminacion-respuestas-component')).toBeNull();
  });

  it('la bandeja del Funcionario Academico sigue con su ruta y su aviso de correos', async () => {
    const elemento = await montar(FunAcadSolicitudesContentComponent);
    expect(elemento.querySelector('app-aviso-correos-pendientes-component')).not.toBeNull();
    (elemento.querySelector('.btn-ojo') as HTMLButtonElement).click();
    expect(router.navigate).toHaveBeenCalledWith(['/funcionario-academico/solicitudes', 'sol-1']);
  });
});
