import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../enviroments/environment';
import { OrdenDelDiaVisualizadorComponent } from './orden-del-dia-visualizador-component';
import { ToastService } from '../../../services/toast-service';
import { ErrorHandlerService } from '../../../services/error-handler-service';
import { SolicitudDTORespuesta } from '../../../models/Solicitudes/DTOResponse/SolicitudDTORespuesta';

const CONSEJO = `${environment.apiUrl}/cancelaciones-asignatura/consejo`;

describe('OrdenDelDiaVisualizadorComponent con la solicitud del Consejo', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<OrdenDelDiaVisualizadorComponent>;
  let errores: jasmine.SpyObj<ErrorHandlerService>;

  beforeEach(() => {
    errores = jasmine.createSpyObj<ErrorHandlerService>('ErrorHandlerService', ['handleError']);
    TestBed.configureTestingModule({
      imports: [OrdenDelDiaVisualizadorComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ToastService, useValue: jasmine.createSpyObj<ToastService>('ToastService', ['showSuccess', 'showError']) },
        { provide: ErrorHandlerService, useValue: errores }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(OrdenDelDiaVisualizadorComponent);
    fixture.detectChanges();
  });

  const solicitud = { uuidSolicitud: 'esp-1', nombre: 'Cancelación de asignatura 2026-CA-0011' } as SolicitudDTORespuesta;

  it('una solicitud del Consejo abre la decision por asignatura y no el formulario de respuesta', () => {
    fixture.componentInstance.abrirFormularioRespuesta(solicitud);
    http.expectOne(`${CONSEJO}/esp-1`).flush({
      uuidSolicitud: 'esp-1', uuidSolicitudAcademica: 'sol-1', radicado: '2026-CA-0011', etapaCodigo: 'EN_REVISION_CONSEJO',
      nombresEstudiante: 'Ana', apellidosEstudiante: 'Gómez', codigoEstudiantil: null, motivo: null, ordenDelDia: null,
      asignaturas: [], respuesta: { uuidRespuesta: 'r-1', tipoRespuesta: 'Resolución', consecutivoFiet: null, respuestaConsejo: 'Texto', indicaciones: null },
      encargado: null
    });
    fixture.detectChanges();
    expect(fixture.componentInstance.decisionConsejoVisible).toBeTrue();
    expect(fixture.componentInstance.respuestaFormDialogVisible).toBeFalse();
    expect(document.querySelector('[data-decision-consejo]')).not.toBeNull();
    http.expectNone(req => req.url.includes('/respuestas'));
  });

  it('cualquier otra solicitud (204) sigue con el formulario de respuesta de siempre', () => {
    fixture.componentInstance.abrirFormularioRespuesta(solicitud);
    http.expectOne(`${CONSEJO}/esp-1`).flush(null, { status: 204, statusText: 'No Content' });
    expect(fixture.componentInstance.respuestaFormDialogVisible).toBeTrue();
    expect(fixture.componentInstance.decisionConsejoVisible).toBeFalse();
    expect(http.match(req => req.url.includes('/respuestas') && req.url.includes('esp-1')).length).toBe(1);
  });

  it('si la consulta falla muestra el error y no abre ningun formulario', () => {
    fixture.componentInstance.abrirFormularioRespuesta(solicitud);
    http.expectOne(`${CONSEJO}/esp-1`).flush({}, { status: 500, statusText: 'Error' });
    expect(errores.handleError).toHaveBeenCalled();
    expect(fixture.componentInstance.respuestaFormDialogVisible).toBeFalse();
    expect(fixture.componentInstance.decisionConsejoVisible).toBeFalse();
  });

  function espejo(ordenDelDia: { uuidOrdenDelDia: string; nombre: string; fecha: string; numeroActa: string } | null) {
    return {
      uuidSolicitud: 'esp-1', uuidSolicitudAcademica: 'sol-1', radicado: '2026-CA-0011', etapaCodigo: 'EN_REVISION_CONSEJO',
      nombresEstudiante: 'Ana', apellidosEstudiante: 'Gómez', codigoEstudiantil: null, motivo: null, ordenDelDia,
      asignaturas: [], respuesta: null, encargado: null
    };
  }

  it('al elegir una solicitud del Consejo pendiente ofrece devolverla al Funcionario Academico', () => {
    const componente = fixture.componentInstance;
    componente.visible = true;
    componente.solicitudesDisponiblesOpciones = [{ label: 'Cancelación', value: 'esp-1' }, { label: 'Otra', value: 'otra' }];
    componente.onSolicitudSeleccionada('esp-1');
    http.expectOne(`${CONSEJO}/esp-1`).flush(espejo(null));
    fixture.detectChanges();
    const aviso = fixture.nativeElement.ownerDocument.querySelector('[data-remision-pendiente]');
    expect(aviso?.textContent).toContain('2026-CA-0011');
    expect(aviso?.textContent).toContain('Devolver al Funcionario Académico');
    expect(componente.puedeDevolverSeleccionada).toBeTrue();
    componente.alDevolverConsejo();
    fixture.detectChanges();
    expect(componente.solicitudesDisponiblesOpciones.map(opcion => opcion.value)).toEqual(['otra']);
    expect(componente.remisionPendiente).toBeNull();
    expect(fixture.nativeElement.ownerDocument.querySelector('[data-remision-pendiente]')).toBeNull();
  });

  it('no ofrece devolver una solicitud de Julian ni una espejo que ya esta en una orden del dia', () => {
    const componente = fixture.componentInstance;
    componente.onSolicitudSeleccionada('esp-1');
    http.expectOne(`${CONSEJO}/esp-1`).flush(espejo({ uuidOrdenDelDia: 'od-1', nombre: 'Sesión', fecha: '2026-11-28', numeroActa: '12' }));
    expect(componente.puedeDevolverSeleccionada).toBeFalse();
    componente.onSolicitudSeleccionada('sol-j');
    http.expectOne(`${CONSEJO}/sol-j`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(componente.puedeDevolverSeleccionada).toBeFalse();
    expect(fixture.nativeElement.ownerDocument.querySelector('[data-remision-pendiente]')).toBeNull();
  });
});
