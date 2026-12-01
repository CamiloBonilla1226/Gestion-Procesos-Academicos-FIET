import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../enviroments/environment';
import { DevolucionConsejoComponent, remisionDevolvible } from './devolucion-consejo-component';
import { ErrorHandlerService } from '../../../core/services/error-handler-service';
import { ToastService } from '../../../core/services/toast-service';
import { RemisionConsejoDTORespuesta } from '../../../core/models/CancelacionAsignatura/DTOResponse/RemisionConsejoDTORespuesta';
import { DevolucionConsejoDTORespuesta } from '../../../core/models/CancelacionAsignatura/DTOResponse/DevolucionConsejoDTORespuesta';

const CONSEJO = `${environment.apiUrl}/cancelaciones-asignatura/consejo`;

function remision(cambios: Partial<RemisionConsejoDTORespuesta> = {}): RemisionConsejoDTORespuesta {
  return {
    uuidSolicitud: 'esp-1',
    uuidSolicitudAcademica: 'sol-1',
    radicado: '2026-CA-0011',
    etapaCodigo: 'EN_REVISION_CONSEJO',
    nombresEstudiante: 'Ana',
    apellidosEstudiante: 'Gómez',
    codigoEstudiantil: '104600',
    motivo: 'Motivo',
    ordenDelDia: null,
    asignaturas: [
      { asignaturaSolicitudUuid: 'as-1', codigoAsignatura: 'PIS-001', nombreAsignatura: 'Cálculo I', numeroFaltas: null, nota: null, aprobada: null }
    ],
    respuesta: null,
    encargado: null,
    ...cambios
  };
}

describe('DevolucionConsejoComponent', () => {
  let http: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;
  let errores: jasmine.SpyObj<ErrorHandlerService>;

  beforeEach(() => {
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['showSuccess', 'showError']);
    errores = jasmine.createSpyObj<ErrorHandlerService>('ErrorHandlerService', ['handleError']);
    TestBed.configureTestingModule({
      imports: [DevolucionConsejoComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: ToastService, useValue: toast },
        { provide: ErrorHandlerService, useValue: errores }
      ]
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function crear(): ComponentFixture<DevolucionConsejoComponent> {
    const fixture = TestBed.createComponent(DevolucionConsejoComponent);
    fixture.componentRef.setInput('remision', remision());
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
    return fixture;
  }

  function boton(): HTMLButtonElement | null {
    return document.querySelector('[data-boton-dialogo] button');
  }

  it('solo se puede devolver mientras la espejo esta pendiente al orden del dia', () => {
    expect(remisionDevolvible(remision())).toBeTrue();
    expect(remisionDevolvible(null)).toBeFalse();
    expect(remisionDevolvible(remision({ ordenDelDia: { uuidOrdenDelDia: 'od-1', nombre: 'S', fecha: '2026-11-28', numeroActa: '12' } }))).toBeFalse();
    expect(remisionDevolvible(remision({ respuesta: { uuidRespuesta: 'r', tipoRespuesta: 'Resolución', consecutivoFiet: '1', respuestaConsejo: 'T', indicaciones: null } }))).toBeFalse();
    expect(remisionDevolvible(remision({ etapaCodigo: 'APROBADA_POR_CONSEJO' }))).toBeFalse();
  });

  it('muestra el resumen y el boton Devolver al Funcionario Academico', () => {
    crear();
    expect(document.querySelector('[data-resumen-devolucion]')?.textContent).toContain('2026-CA-0011');
    expect(document.querySelector('[data-devolucion-asignaturas]')?.textContent).toContain('PIS-001 Cálculo I');
    expect(boton()?.textContent?.trim()).toBe('Devolver al Funcionario Académico');
  });

  it('sin motivo no envia nada y marca el campo', () => {
    const fixture = crear();
    fixture.componentInstance.motivo = '   ';
    boton()!.click();
    fixture.detectChanges();
    http.expectNone(`${CONSEJO}/esp-1/devolver`);
    expect(document.querySelector('[data-error="motivo"]')?.textContent).toContain('El motivo de la devolución es obligatorio.');
  });

  it('un motivo de mas de 500 caracteres no se envia', () => {
    const fixture = crear();
    fixture.componentInstance.motivo = 'a'.repeat(501);
    boton()!.click();
    fixture.detectChanges();
    http.expectNone(`${CONSEJO}/esp-1/devolver`);
    expect(document.querySelector('[data-error="motivo"]')?.textContent).toContain('500');
  });

  it('envia el motivo sin espacios, avisa, emite la devolucion y cierra', () => {
    const fixture = crear();
    const devueltas: DevolucionConsejoDTORespuesta[] = [];
    const cierres: boolean[] = [];
    fixture.componentInstance.devuelta.subscribe(valor => devueltas.push(valor));
    fixture.componentInstance.visibleChange.subscribe(valor => cierres.push(valor));
    fixture.componentInstance.motivo = '  Falta el soporte del motivo  ';
    boton()!.click();
    const req = http.expectOne(`${CONSEJO}/esp-1/devolver`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ motivo: 'Falta el soporte del motivo' });
    expect(fixture.componentInstance.enviando).toBeTrue();
    boton()!.click();
    http.expectNone(`${CONSEJO}/esp-1/devolver`);
    const respuesta = { uuidSolicitudAcademica: 'sol-1', radicado: '2026-CA-0011', etapaCodigo: 'RADICADA' };
    req.flush(respuesta);
    expect(toast.showSuccess).toHaveBeenCalledWith('Operación realizada', 'La solicitud 2026-CA-0011 volvió al Funcionario Académico.');
    expect(devueltas).toEqual([respuesta]);
    expect(cierres).toEqual([false]);
  });

  it('si el backend la rechaza muestra el error y no cierra', () => {
    const fixture = crear();
    const cierres: boolean[] = [];
    fixture.componentInstance.visibleChange.subscribe(valor => cierres.push(valor));
    fixture.componentInstance.motivo = 'No cumple';
    boton()!.click();
    http.expectOne(`${CONSEJO}/esp-1/devolver`).flush({ codigoError: 4, mensaje: 'ya no está pendiente' }, { status: 500, statusText: 'Error' });
    expect(errores.handleError).toHaveBeenCalled();
    expect(cierres).toEqual([]);
    expect(fixture.componentInstance.enviando).toBeFalse();
  });
});
