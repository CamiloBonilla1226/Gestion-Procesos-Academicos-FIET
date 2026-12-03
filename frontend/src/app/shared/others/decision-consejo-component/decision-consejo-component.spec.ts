import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../enviroments/environment';
import { DecisionConsejoComponent, textoDecisionConsejo } from './decision-consejo-component';
import { ErrorHandlerService } from '../../../core/services/error-handler-service';
import { ToastService } from '../../../core/services/toast-service';
import { RemisionConsejoDTORespuesta } from '../../../core/models/CancelacionAsignatura/DTOResponse/RemisionConsejoDTORespuesta';

const CATALOGO = `${environment.apiUrl}/catalogos-academicos`;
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
    ordenDelDia: { uuidOrdenDelDia: 'od-1', nombre: 'Sesión', fecha: '2026-11-28', numeroActa: '12' },
    asignaturas: [
      { asignaturaSolicitudUuid: 'as-1', codigoAsignatura: 'PIS-001', nombreAsignatura: 'Cálculo I', numeroFaltas: '2', nota: '2.5', aprobada: null },
      { asignaturaSolicitudUuid: 'as-2', codigoAsignatura: 'PIS-002', nombreAsignatura: 'Física I', numeroFaltas: null, nota: null, aprobada: null }
    ],
    respuesta: null,
    encargado: { uuidUsuario: 'jf-1', nombres: 'Juan', apellidos: 'Pérez', tipo: 'FUNCIONARIO' },
    ...cambios
  };
}

describe('DecisionConsejoComponent', () => {
  let http: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;
  let errores: jasmine.SpyObj<ErrorHandlerService>;

  beforeEach(() => {
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['showSuccess', 'showError']);
    errores = jasmine.createSpyObj<ErrorHandlerService>('ErrorHandlerService', ['handleError']);
    TestBed.configureTestingModule({
      imports: [DecisionConsejoComponent],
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

  function crear(datos: RemisionConsejoDTORespuesta, conEncargados = true): ComponentFixture<DecisionConsejoComponent> {
    const fixture = TestBed.createComponent(DecisionConsejoComponent);
    fixture.componentRef.setInput('remision', datos);
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
    if (conEncargados) {
      http.expectOne(`${CATALOGO}/tipos-solicitud`).flush([
        { uuidTipoSolicitudAcademica: 'tipo-ca', nombre: 'Cancelación de Asignatura', descripcion: '', uuidFuncionarioAcademico: null, nombreFuncionarioAcademico: null }
      ]);
      http.expectOne(req => req.url === `${CATALOGO}/tipos-solicitud-consejo/encargados` && req.params.get('procesoAcademico') === 'tipo-ca').flush([
        { uuidUsuario: 'jf-1', nombres: 'Juan', apellidos: 'Pérez', tipo: 'FUNCIONARIO' },
        { uuidUsuario: 'fa-1', nombres: 'Laura', apellidos: 'Díaz', tipo: 'FUNCIONARIO_ACADEMICO' }
      ]);
      http.expectOne(`${CATALOGO}/situaciones`).flush([
        { uuidSituacionAcademica: 'r1', codigo: 'R1', nombre: 'Cursada por primera vez', ambito: 'MATRICULA' },
        { uuidSituacionAcademica: 'r2', codigo: 'R2', nombre: '(R2) Cursada por segunda vez', ambito: 'MATRICULA' },
        { uuidSituacionAcademica: 'c1', codigo: 'C1', nombre: 'No cursada', ambito: 'CANCELACION' },
        { uuidSituacionAcademica: 'c2', codigo: 'C2', nombre: 'Como perdida', ambito: 'CANCELACION' }
      ]);
      fixture.detectChanges();
    }
    return fixture;
  }

  function boton(): HTMLButtonElement | null {
    return document.querySelector('[data-boton-dialogo] button');
  }

  function elegir(uuid: string, opcion: 'aprobada' | 'no-aprobada', fixture: ComponentFixture<DecisionConsejoComponent>): void {
    (document.querySelector(`[data-asignatura="${uuid}"] [data-opcion="${opcion}"]`) as HTMLInputElement).click();
    fixture.detectChanges();
  }

  it('arranca sin ninguna decision elegida y con Guardar decision deshabilitado hasta decidir todas', () => {
    const fixture = crear(remision());
    const radios = Array.from(document.querySelectorAll('[data-tabla-consejo] input[type="radio"]')) as HTMLInputElement[];
    expect(radios.length).toBe(4);
    expect(radios.every(radio => !radio.checked)).toBeTrue();
    expect(boton()?.textContent?.trim()).toBe('Guardar decisión');
    expect(boton()?.disabled).toBeTrue();
    expect(document.querySelector('[data-aviso-pendientes]')?.textContent?.trim()).toBe('Quedan 2 asignaturas pendientes de decisión.');
    elegir('as-1', 'aprobada', fixture);
    expect(boton()?.disabled).toBeTrue();
    elegir('as-2', 'no-aprobada', fixture);
    expect(boton()?.disabled).toBeFalse();
    expect(document.querySelector('[data-aviso-pendientes]')).toBeNull();
  });

  it('envia la decision por asignatura con Resolucion por defecto y sin encargado si no cambio', () => {
    const fixture = crear(remision());
    const guardadas: RemisionConsejoDTORespuesta[] = [];
    const cierres: boolean[] = [];
    fixture.componentInstance.guardada.subscribe(valor => guardadas.push(valor));
    fixture.componentInstance.visibleChange.subscribe(valor => cierres.push(valor));
    elegir('as-1', 'aprobada', fixture);
    elegir('as-2', 'no-aprobada', fixture);
    fixture.componentInstance.consecutivoFiet = '  CF-15 ';
    fixture.componentInstance.indicaciones = '  Revisar la nota  ';
    boton()!.click();
    const req = http.expectOne(`${CONSEJO}/esp-1/decision`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      decisiones: [
        { asignaturaSolicitudUuid: 'as-1', aprobada: true },
        { asignaturaSolicitudUuid: 'as-2', aprobada: false }
      ],
      tipoRespuesta: 'Resolución',
      consecutivoFiet: 'CF-15',
      indicaciones: 'Revisar la nota',
      encargadoUuid: null
    });
    const respondida = remision({ respuesta: { uuidRespuesta: 'r-1', tipoRespuesta: 'Resolución', consecutivoFiet: 'CF-15', respuestaConsejo: 'Texto', indicaciones: null } });
    req.flush(respondida);
    expect(toast.showSuccess).toHaveBeenCalled();
    expect(guardadas).toEqual([respondida]);
    expect(cierres).toEqual([false]);
  });

  it('envia el encargado nuevo cuando se cambia y el mensaje vacio como null', () => {
    const fixture = crear(remision());
    elegir('as-1', 'no-aprobada', fixture);
    elegir('as-2', 'no-aprobada', fixture);
    fixture.componentInstance.encargadoUuid = 'fa-1';
    fixture.componentInstance.tipoRespuesta = 'Oficio';
    fixture.componentInstance.consecutivoFiet = '009';
    boton()!.click();
    const req = http.expectOne(`${CONSEJO}/esp-1/decision`);
    expect(req.request.body.encargadoUuid).toBe('fa-1');
    expect(req.request.body.tipoRespuesta).toBe('Oficio');
    expect(req.request.body.consecutivoFiet).toBe('009');
    expect(req.request.body.indicaciones).toBeNull();
    req.flush(remision());
  });

  it('exige el consecutivo FIET y no envia sin el', () => {
    const fixture = crear(remision());
    expect(document.querySelector('[data-ayuda-consecutivo]')).not.toBeNull();
    elegir('as-1', 'aprobada', fixture);
    elegir('as-2', 'aprobada', fixture);
    fixture.componentInstance.consecutivoFiet = '   ';
    boton()!.click();
    fixture.detectChanges();
    http.expectNone(`${CONSEJO}/esp-1/decision`);
    expect(document.querySelector('[data-campo="consecutivoFiet"] .text-danger')?.textContent?.trim()).toBe('Se debe escribir el consecutivo FIET.');
  });

  it('muestra el error del backend y no cierra si la solicitud no esta en una orden del dia', () => {
    const fixture = crear(remision({ ordenDelDia: null }));
    expect(document.querySelector('[data-aviso-sin-orden]')?.textContent?.trim()).toBe('La solicitud aún no ha sido incluida en una orden del día.');
    const cierres: boolean[] = [];
    fixture.componentInstance.visibleChange.subscribe(valor => cierres.push(valor));
    elegir('as-1', 'aprobada', fixture);
    elegir('as-2', 'aprobada', fixture);
    fixture.componentInstance.consecutivoFiet = '010';
    boton()!.click();
    http.expectOne(`${CONSEJO}/esp-1/decision`).flush(
      { codigoError: 4, mensaje: 'La solicitud 2026-CA-0011 todavía no está en una orden del día' },
      { status: 500, statusText: 'Error' }
    );
    expect(errores.handleError).toHaveBeenCalled();
    expect(cierres).toEqual([]);
    expect(fixture.componentInstance.enviando).toBeFalse();
  });

  it('con la decision ya registrada la muestra de solo lectura y no deja decidir de nuevo', () => {
    crear(remision({
      asignaturas: [
        { asignaturaSolicitudUuid: 'as-1', codigoAsignatura: 'PIS-001', nombreAsignatura: 'Cálculo I', numeroFaltas: '2', nota: '2.5', aprobada: true },
        { asignaturaSolicitudUuid: 'as-2', codigoAsignatura: 'PIS-002', nombreAsignatura: 'Física I', numeroFaltas: null, nota: null, aprobada: false }
      ],
      respuesta: { uuidRespuesta: 'r-1', tipoRespuesta: 'Resolución', consecutivoFiet: 'CF-15', respuestaConsejo: 'El Consejo de Facultad aprueba la cancelación', indicaciones: 'Mensaje' }
    }), false);
    expect(boton()).toBeNull();
    expect(document.querySelector('[data-tabla-consejo] input')).toBeNull();
    const leidas = Array.from(document.querySelectorAll('[data-decision-leida]')).map(e => e.textContent?.trim());
    expect(leidas).toEqual(['Aprobada', 'No aprobada']);
    expect(document.querySelector('[data-texto-decision]')?.textContent).toContain('El Consejo de Facultad aprueba');
    expect(document.querySelector('[data-boton-cancelar]')?.textContent?.trim()).toBe('Cerrar');
  });

  it('en las aprobadas ofrece las situaciones al cancelar y al matricular de nuevo, opcionales, y las envia si se eligen', () => {
    const fixture = crear(remision());
    expect(document.querySelector('[data-situaciones]')).toBeNull();
    elegir('as-1', 'aprobada', fixture);
    elegir('as-2', 'no-aprobada', fixture);
    expect(document.querySelector('[data-situaciones="as-1"]')).not.toBeNull();
    expect(document.querySelector('[data-situaciones="as-2"]')).toBeNull();
    expect(document.querySelector('[data-progreso]')?.textContent?.trim()).toBe('2 de 2 decididas');
    const cancelar = document.querySelector('[data-situaciones="as-1"] [data-situacion="cancelar"]') as HTMLSelectElement;
    const nueva = document.querySelector('[data-situaciones="as-1"] [data-situacion="nueva"]') as HTMLSelectElement;
    expect(Array.from(cancelar.options).map(o => o.textContent?.trim())).toEqual(['Sin definir', 'No cursada', 'Como perdida']);
    cancelar.value = 'c2';
    cancelar.dispatchEvent(new Event('change'));
    nueva.value = 'r2';
    nueva.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    fixture.componentInstance.consecutivoFiet = '11';
    boton()!.click();
    const req = http.expectOne(`${CONSEJO}/esp-1/decision`);
    expect(req.request.body.decisiones).toEqual([
      { asignaturaSolicitudUuid: 'as-1', aprobada: true, situacionCancelarUuid: 'c2', situacionNuevaMatriculaUuid: 'r2' },
      { asignaturaSolicitudUuid: 'as-2', aprobada: false }
    ]);
    req.flush(remision());
  });

  it('si la aprobada vuelve a no aprobada no envia sus situaciones', () => {
    const fixture = crear(remision());
    elegir('as-1', 'aprobada', fixture);
    const cancelar = document.querySelector('[data-situaciones="as-1"] [data-situacion="cancelar"]') as HTMLSelectElement;
    cancelar.value = 'c1';
    cancelar.dispatchEvent(new Event('change'));
    elegir('as-1', 'no-aprobada', fixture);
    elegir('as-2', 'aprobada', fixture);
    fixture.componentInstance.consecutivoFiet = '12';
    boton()!.click();
    const req = http.expectOne(`${CONSEJO}/esp-1/decision`);
    expect(req.request.body.decisiones).toEqual([
      { asignaturaSolicitudUuid: 'as-1', aprobada: false },
      { asignaturaSolicitudUuid: 'as-2', aprobada: true }
    ]);
    req.flush(remision());
  });

  it('nombra la decision sin decir rechazada', () => {
    expect([true, false, null].map(textoDecisionConsejo)).toEqual(['Aprobada', 'No aprobada', '—']);
    crear(remision());
    expect(document.querySelector('[data-decision-consejo]')?.textContent?.toLowerCase()).not.toContain('rechaz');
  });
});
