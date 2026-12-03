import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Subject, of, throwError } from 'rxjs';
import { EstCancelacionAsignaturaContentComponent } from './est-cancelacion-asignatura-content-component';
import { CancelacionAsignaturaService } from '../../../../core/services/cancelacion-asignatura-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { ToastService } from '../../../../core/services/toast-service';
import { FormularioCancelacionAsignaturaDTORespuesta } from '../../../../core/models/CancelacionAsignatura/DTOResponse/FormularioCancelacionAsignaturaDTORespuesta';
import { environment } from '../../../../../enviroments/environment';
import { NOTIFICACION_CORREO_INSTITUCIONAL } from '../../../../core/constantes/textos-cancelacion-asignatura';

function formulario(asignaturas = 3): FormularioCancelacionAsignaturaDTORespuesta {
  return {
    asignaturas: Array.from({ length: asignaturas }, (_, i) => ({
      uuidAsignaturaMatriculada: `am-${i + 1}`,
      codigoAsignatura: `A${i + 1}`,
      nombreAsignatura: `Asignatura ${i + 1}`,
      grupo: 'A'
    })),
    soportes: [{
      uuidTipoAnexoAcademico: null, nombre: 'Soporte libre', formatosPermitidos: 'pdf,jpg,jpeg,png',
      tamanioMaximoBytes: 5242880, obligatorio: false
    }]
  };
}

function marcar(marcada = true): Event {
  return { target: { checked: marcada } } as unknown as Event;
}

describe('EstCancelacionAsignaturaContentComponent', () => {
  let servicio: jasmine.SpyObj<CancelacionAsignaturaService>;
  let errores: jasmine.SpyObj<ErrorHandlerService>;
  let toast: jasmine.SpyObj<ToastService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj<CancelacionAsignaturaService>('CancelacionAsignaturaService', ['getFormulario', 'radicar']);
    errores = jasmine.createSpyObj<ErrorHandlerService>('ErrorHandlerService', ['handleError']);
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['showError', 'showSuccess']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      imports: [EstCancelacionAsignaturaContentComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CancelacionAsignaturaService, useValue: servicio },
        { provide: ErrorHandlerService, useValue: errores },
        { provide: ToastService, useValue: toast },
        { provide: Router, useValue: router }
      ]
    });
  });

  function crear(datos = formulario()): ComponentFixture<EstCancelacionAsignaturaContentComponent> {
    servicio.getFormulario.and.returnValue(of(datos));
    const fixture = TestBed.createComponent(EstCancelacionAsignaturaContentComponent);
    fixture.detectChanges();
    return fixture;
  }

  function botonRadicar(fixture: ComponentFixture<EstCancelacionAsignaturaContentComponent>): HTMLButtonElement {
    return fixture.nativeElement.querySelector('[data-boton-radicar] button');
  }

  it('muestra las asignaturas activas con su grupo y no trae la advertencia de primer periodo', () => {
    const fixture = crear();
    const filas = fixture.nativeElement.querySelectorAll('[data-asignatura]');
    expect(filas.length).toBe(3);
    expect(filas[0].textContent).toContain('A1 - Asignatura 1 (grupo A)');
    expect(fixture.nativeElement.textContent).not.toContain('primer periodo');
  });

  it('muestra el articulo 5 al inicio, antes de los datos del estudiante', () => {
    const fixture = crear();
    const articulo = fixture.nativeElement.querySelector('[data-nota="articulo-5"]') as HTMLElement;
    expect(articulo.querySelector('b')!.textContent!.trim()).toBe('Acuerdo No. 002 de 1988, Capítulo VIII, Artículo 5.');
    expect(articulo.textContent!.trim()).toBe('Acuerdo No. 002 de 1988, Capítulo VIII, Artículo 5. El Decano podrá conceder, antes de la terminación del período académico, cancelación de una o varias asignaturas al estudiante que la solicite por escrito aduciendo los motivos que lo inducen a ello, siempre y cuando no se estén cursando en calidad de repitente, no se violen condiciones de co-requisitos y su nota promedio sea igual o superior a tres punto cero.');
    expect(articulo.classList).toContain('nota-aviso');
    const primeraSeccion = fixture.nativeElement.querySelector('section.tarjeta') as HTMLElement;
    expect(primeraSeccion.textContent).toContain('Datos del estudiante');
    expect(articulo.compareDocumentPosition(primeraSeccion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(articulo.compareDocumentPosition(fixture.nativeElement.querySelector('app-stepper-formulario-component')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('muestra la notificacion justo debajo de la lista de asignaturas, antes de las secciones siguientes', () => {
    const fixture = crear();
    const notificacion = fixture.nativeElement.querySelector('[data-nota="notificacion"]') as HTMLElement;
    expect(notificacion.textContent!.trim()).toBe(NOTIFICACION_CORREO_INSTITUCIONAL);
    expect(notificacion.textContent!.trim()).toBe('De conformidad a los Artículos 53 y 54 del Código Contencioso Administrativo, será notificado por medio del correo Electrónico institucional.');
    const lista = fixture.nativeElement.querySelector('[data-asignatura]').parentElement as HTMLElement;
    expect(lista.nextElementSibling).toBe(notificacion);
    const motivo = Array.from(fixture.nativeElement.querySelectorAll('section.tarjeta h3')).find((h: any) => h.textContent.includes('Motivo')) as HTMLElement;
    expect(notificacion.compareDocumentPosition(motivo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(notificacion.compareDocumentPosition(fixture.nativeElement.querySelector('.pie-formulario')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('con un error de asignaturas la notificacion queda despues del mensaje de la lista', () => {
    const fixture = crear();
    fixture.componentInstance.generarSolicitud();
    fixture.detectChanges();
    const error = fixture.nativeElement.querySelector('[data-error="asignaturas"]') as HTMLElement;
    expect(error.nextElementSibling).toBe(fixture.nativeElement.querySelector('[data-nota="notificacion"]'));
  });

  it('no muestra la nota de SIMCA porque el estudiante no escribe faltas ni nota, ni la normativa de Matricula', () => {
    const fixture = crear();
    const texto = fixture.nativeElement.textContent;
    const lista = fixture.nativeElement.querySelector('[data-asignatura]').parentElement as HTMLElement;
    const tipos = Array.from(lista.querySelectorAll('input, select, textarea')).map((e: any) => e.getAttribute('type'));
    expect(tipos.length).toBe(3);
    expect(tipos.every(t => t === 'checkbox')).toBeTrue();
    expect(fixture.nativeElement.querySelector('[data-nota="simca"], [data-normativa]')).toBeNull();
    expect(texto).not.toContain('SIMCA');
    expect(texto).not.toContain('Normativa aplicable');
    expect(texto).not.toContain('PAZ Y SALVOS');
  });

  it('sin asignaturas activas avisa y deshabilita el envio', () => {
    const fixture = crear(formulario(0));
    expect(fixture.nativeElement.querySelector('[data-estado="sin-asignaturas"]')).toBeTruthy();
    expect(botonRadicar(fixture).disabled).toBeTrue();
  });

  it('exige motivo y al menos una asignatura', () => {
    const fixture = crear();
    fixture.componentInstance.generarSolicitud();
    fixture.detectChanges();
    expect(Object.keys(fixture.componentInstance.errores).sort()).toEqual(['asignaturas', 'motivo']);
    expect(fixture.nativeElement.querySelector('[data-error="asignaturas"]').textContent).toContain('al menos una');
    expect(servicio.radicar).not.toHaveBeenCalled();
  });

  it('el motivo admite maximo 255 caracteres', () => {
    const componente = crear().componentInstance;
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarMotivo('a'.repeat(256));
    componente.generarSolicitud();
    expect(componente.errores['motivo']).toContain('255');
    expect(servicio.radicar).not.toHaveBeenCalled();
  });

  it('radica con el motivo y las asignaturas elegidas en orden, y muestra los pasos para firmar sin salir del formulario', () => {
    servicio.radicar.and.returnValue(of({ uuidSolicitudAcademica: 's-3', radicado: '2026-CA-0003' }));
    const componente = crear().componentInstance;
    componente.alCambiarSeleccion('am-3', marcar());
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarSeleccion('am-2', marcar());
    componente.alCambiarSeleccion('am-2', marcar(false));
    componente.alCambiarMotivo('  Cruce de horario laboral  ');
    componente.generarSolicitud();
    expect(servicio.radicar).toHaveBeenCalledWith({
      motivo: 'Cruce de horario laboral',
      asignaturas: ['am-1', 'am-3'],
      soportes: []
    });
    expect(toast.showSuccess).toHaveBeenCalledWith('Solicitud generada', 'Radicado 2026-CA-0003. El formato se descargará para su firma.');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('no permite un doble envio mientras el POST esta en curso', () => {
    const respuesta = new Subject<{ uuidSolicitudAcademica: string; radicado: string }>();
    servicio.radicar.and.returnValue(respuesta);
    const fixture = crear();
    const componente = fixture.componentInstance;
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarMotivo('Motivo');
    componente.generarSolicitud();
    componente.generarSolicitud();
    fixture.detectChanges();
    expect(servicio.radicar).toHaveBeenCalledTimes(1);
    expect(botonRadicar(fixture).disabled).toBeTrue();
    respuesta.error(new HttpErrorResponse({ status: 500 }));
    fixture.detectChanges();
    expect(botonRadicar(fixture).disabled).toBeFalse();
  });

  it('muestra el mapa de campos de un 400 junto a cada campo', () => {
    servicio.radicar.and.returnValue(throwError(() => new HttpErrorResponse({
      status: 400, error: { motivo: 'no debe estar vacío', asignaturas: 'lista inválida', extra: 'otro problema' }
    })));
    const fixture = crear();
    const componente = fixture.componentInstance;
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarMotivo('Motivo');
    componente.generarSolicitud();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-error="motivo"]').textContent).toContain('no debe estar vacío');
    expect(fixture.nativeElement.querySelector('[data-error="asignaturas"]').textContent).toContain('lista inválida');
    expect(fixture.nativeElement.querySelector('[data-error="servidor"]').textContent).toContain('extra: otro problema');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('un error con codigoError va al ErrorHandlerService', () => {
    const error = new HttpErrorResponse({ status: 500, error: { codigoError: '4', mensaje: 'Ya tienes una solicitud de Cancelación de Asignatura en curso...' } });
    servicio.radicar.and.returnValue(throwError(() => error));
    const componente = crear().componentInstance;
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarMotivo('Motivo');
    componente.generarSolicitud();
    expect(errores.handleError).toHaveBeenCalledWith(error, 'Error', 'No se pudo generar la solicitud');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('tras radicar reemplaza el formulario por el radicado', () => {
    servicio.radicar.and.returnValue(of({ uuidSolicitudAcademica: 's-3', radicado: '2026-CA-0003' }));
    const fixture = crear();
    const componente = fixture.componentInstance;
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarMotivo('Motivo');
    componente.generarSolicitud();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-estado="pendiente-firma"]').textContent).toContain('2026-CA-0003');
    expect(fixture.nativeElement.querySelectorAll('[data-asignatura]').length).toBe(0);
    expect(fixture.nativeElement.querySelector('[data-boton-radicar]')).toBeNull();
  });
});

@Component({ template: '<p data-destino>Detalle</p>' })
class DestinoComponent {}

describe('EstCancelacionAsignaturaContentComponent con el Router real', () => {
  function configurar(detallePermitido: boolean): void {
    const servicio = jasmine.createSpyObj<CancelacionAsignaturaService>('CancelacionAsignaturaService', ['getFormulario', 'radicar']);
    servicio.getFormulario.and.returnValue(of(formulario()));
    servicio.radicar.and.returnValue(of({ uuidSolicitudAcademica: 's-3', radicado: '2026-CA-0003' }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'estudiante/cancelacion-asignatura', component: EstCancelacionAsignaturaContentComponent },
          { path: 'estudiante/solicitudes/:uuid', component: DestinoComponent, canActivate: [() => detallePermitido] }
        ]),
        { provide: CancelacionAsignaturaService, useValue: servicio },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['showError', 'showSuccess']) }
      ]
    });
  }

  async function radicarDesdeLaRuta(): Promise<RouterTestingHarness> {
    const harness = await RouterTestingHarness.create();
    const componente = await harness.navigateByUrl('/estudiante/cancelacion-asignatura', EstCancelacionAsignaturaContentComponent);
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarMotivo('Cruce de horario laboral');
    componente.generarSolicitud();
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness;
  }

  it('al generar el formato se queda en el formulario y al subir el firmado navega de verdad al detalle', async () => {
    configurar(true);
    const harness = await radicarDesdeLaRuta();
    expect(TestBed.inject(Router).url).toBe('/estudiante/cancelacion-asignatura');
    harness.routeDebugElement!.componentInstance.irAlDetalle();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/estudiante/solicitudes/s-3');
  });

  it('tras generar el formato muestra el radicado y no el formulario', async () => {
    configurar(false);
    const harness = await radicarDesdeLaRuta();
    expect(TestBed.inject(Router).url).toBe('/estudiante/cancelacion-asignatura');
    const pantalla = harness.routeNativeElement as HTMLElement;
    expect(pantalla.querySelector('[data-estado="pendiente-firma"]')?.textContent).toContain('2026-CA-0003');
    expect(pantalla.querySelectorAll('[data-asignatura]').length).toBe(0);
  });
});

describe('EstCancelacionAsignaturaContentComponent con el servicio real', () => {
  it('envia solo motivo y asignaturas en el multipart', () => {
    TestBed.configureTestingModule({
      imports: [EstCancelacionAsignaturaContentComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['showError', 'showSuccess']) },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigate']) }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(EstCancelacionAsignaturaContentComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/cancelaciones-asignatura/formulario`).flush(formulario());
    const componente = fixture.componentInstance;
    componente.alCambiarSeleccion('am-1', marcar());
    componente.alCambiarSeleccion('am-2', marcar());
    componente.alCambiarMotivo('Motivo');
    componente.generarSolicitud();
    const req = http.expectOne(`${environment.apiUrl}/cancelaciones-asignatura`);
    const cuerpo = req.request.body as FormData;
    expect(Array.from(cuerpo.keys())).toEqual(['motivo', 'asignaturas', 'asignaturas']);
    expect(cuerpo.getAll('asignaturas')).toEqual(['am-1', 'am-2']);
    expect(req.request.headers.has('Content-Type')).toBeFalse();
    req.flush({ uuidSolicitudAcademica: 's', radicado: '2026-CA-0001' });
  });
});
