import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { CancelacionAsignaturaProcesoComponent } from './cancelacion-asignatura-proceso-component';
import { CancelacionAsignaturaService } from '../../../../core/services/cancelacion-asignatura-service';
import { SolicitudAcademicaService } from '../../../../core/services/solicitud-academica-service';
import { CatalogoAcademicoService } from '../../../../core/services/catalogo-academico-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { ToastService } from '../../../../core/services/toast-service';
import { SolicitudAcademicaDetalleDTORespuesta } from '../../../../core/models/SolicitudAcademica/DTOResponse/SolicitudAcademicaDetalleDTORespuesta';
import { CancelacionAsignaturaDetalleDTORespuesta } from '../../../../core/models/CancelacionAsignatura/DTOResponse/CancelacionAsignaturaDetalleDTORespuesta';
import { AsignaturaSolicitadaDTORespuesta } from '../../../../core/models/CancelacionAsignatura/DTOResponse/AsignaturaSolicitadaDTORespuesta';
import { ConsejoDetalleDTORespuesta } from '../../../../core/models/CancelacionAsignatura/DTOResponse/ConsejoDetalleDTORespuesta';

function solicitud(acciones: string[], etapaCodigo: string): SolicitudAcademicaDetalleDTORespuesta {
  return {
    uuidSolicitudAcademica: 's-1', radicado: '2026-CA-0009', uuidTipoSolicitudAcademica: 't',
    tipoSolicitud: 'Cancelación de Asignatura', fechaCreacion: '2026-11-20T10:00:00', etiqueta: 'Pendiente', etapaCodigo,
    estudiante: {
      uuidUsuario: 'e', nombres: 'Ana', apellidos: 'Gómez', codigoEstudiantil: '1', programaAcademico: 'P',
      semestre: '3', correoElectronico: 'ana@u.co'
    },
    anexos: [], tieneResolucion: false, puedeDescargarResolucion: false, accionesDisponibles: acciones,
    formatoFirmadoDecanoUuid: null
  };
}

function asignatura(uuid: string, nombre: string, aprobada: boolean | null): AsignaturaSolicitadaDTORespuesta {
  return {
    uuidAsignaturaSolicitud: uuid, codigoAsignatura: `C-${uuid}`, nombreAsignatura: nombre, numeroFaltas: '2', nota: '3.1',
    situacionMatricula: null, cumpleCondiciones: null, observacionEvaluacion: null, aprobadaPorDecano: aprobada,
    observacionDecision: null, situacionCancelar: null
  };
}

const CONSEJO: ConsejoDetalleDTORespuesta = {
  fechaSesion: '2026-11-25',
  numeroActa: '42',
  consecutivo: '8.4.2-90/321',
  mensaje: 'Revisar la situación de la segunda asignatura.',
  encargado: { uuidUsuario: 'f-1', nombres: 'Pedro', apellidos: 'Gómez', tipo: 'Funcionario' }
};

describe('CancelacionAsignaturaProcesoComponent con el Consejo de Facultad', () => {
  let cancelaciones: jasmine.SpyObj<CancelacionAsignaturaService>;
  let toast: jasmine.SpyObj<ToastService>;
  let recargar: jasmine.Spy;

  beforeEach(() => {
    cancelaciones = jasmine.createSpyObj<CancelacionAsignaturaService>('CancelacionAsignaturaService', [
      'getDetalle', 'remitirADecano', 'remitirAConsejo', 'getPlantillaNotificacion', 'getNotificacion', 'getBorradoresResolucion',
      'remitirASecretaria'
    ]);
    cancelaciones.getNotificacion.and.returnValue(of(null));
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['showSuccess', 'showError']);
    recargar = jasmine.createSpy('recargar');
    const catalogo = jasmine.createSpyObj<CatalogoAcademicoService>('CatalogoAcademicoService', ['getSituaciones', 'getTiposAnexoPorTipo']);
    catalogo.getSituaciones.and.returnValue(of([
      { uuidSituacionAcademica: 'r0', codigo: 'R1', nombre: 'Cursada por primera vez', ambito: 'MATRICULA' },
      { uuidSituacionAcademica: 'r2', codigo: 'R2', nombre: '(R2) Cursada por segunda vez', ambito: 'MATRICULA' },
      { uuidSituacionAcademica: 'r3m', codigo: 'R3', nombre: '(R3) Cursada por tercera vez', ambito: 'MATRICULA' },
      { uuidSituacionAcademica: 'r4', codigo: 'R4', nombre: '(R4) Cursada por cuarta vez', ambito: null },
      { uuidSituacionAcademica: 'r3', codigo: 'C1', nombre: 'No cursada', ambito: 'CANCELACION' }
    ]));
    TestBed.configureTestingModule({
      imports: [CancelacionAsignaturaProcesoComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: CancelacionAsignaturaService, useValue: cancelaciones },
        { provide: SolicitudAcademicaService, useValue: jasmine.createSpyObj('SolicitudAcademicaService', ['adjuntarResolucion', 'adjuntarAnexo', 'descargarAnexo', 'descargarResolucion']) },
        { provide: CatalogoAcademicoService, useValue: catalogo },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: ToastService, useValue: toast }
      ]
    });
  });

  function crear(
    datos: SolicitudAcademicaDetalleDTORespuesta,
    asignaturas: AsignaturaSolicitadaDTORespuesta[],
    consejo: ConsejoDetalleDTORespuesta | null = null
  ): ComponentFixture<CancelacionAsignaturaProcesoComponent> {
    const respuesta: CancelacionAsignaturaDetalleDTORespuesta = { solicitud: datos, motivoCancelacion: 'Cruce laboral', asignaturas, consejo };
    cancelaciones.getDetalle.and.returnValue(of(respuesta));
    const fixture = TestBed.createComponent(CancelacionAsignaturaProcesoComponent);
    fixture.componentRef.setInput('uuidSolicitud', 's-1');
    fixture.componentRef.setInput('solicitud', datos);
    fixture.componentRef.setInput('rol', 'FUNCIONARIO');
    fixture.componentRef.setInput('recargar', recargar);
    fixture.detectChanges();
    return fixture;
  }

  function botones(fixture: ComponentFixture<CancelacionAsignaturaProcesoComponent>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('[data-acciones] [data-accion]')).map((b: any) => b.getAttribute('data-accion'));
  }

  function encabezados(fixture: ComponentFixture<CancelacionAsignaturaProcesoComponent>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th: any) => th.textContent.trim());
  }

  it('en RADICADA ofrece Remitir al Consejo junto a Remitir al Decano solo si el backend la trae', () => {
    const asignaturas = [asignatura('as-1', 'Cálculo II', null)];
    const conConsejo = crear(solicitud(['RECHAZAR_FUNCIONARIO', 'REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'), asignaturas);
    expect(botones(conConsejo)).toEqual(['RECHAZAR_FUNCIONARIO', 'REMITIR_DECANO', 'REMITIR_CONSEJO']);
    expect(conConsejo.nativeElement.querySelector('[data-accion="REMITIR_CONSEJO"]').textContent).toContain('Remitir al Consejo');
    expect(conConsejo.componentInstance.editable).toBeTrue();

    const sinConsejo = crear(solicitud(['RECHAZAR_FUNCIONARIO', 'REMITIR_DECANO'], 'RADICADA'), asignaturas);
    expect(botones(sinConsejo)).not.toContain('REMITIR_CONSEJO');
  });

  it('remite al Consejo con la misma evaluacion de la tabla y recarga', () => {
    cancelaciones.remitirAConsejo.and.returnValue(of({ solicitud: solicitud([], 'EN_REVISION_CONSEJO'), motivoCancelacion: '', asignaturas: [] }));
    const fixture = crear(solicitud(['REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'), [asignatura('as-1', 'Cálculo II', null)]);
    const componente = fixture.componentInstance;
    componente.evaluaciones['as-1'].situacion = 'r2';
    componente.abrir('REMITIR_CONSEJO');
    expect(componente.dialogoVisible).toBeTrue();
    expect(componente.tituloDialogo).toBe('Remitir la solicitud al Consejo de Facultad');
    expect(componente.textoBotonDialogo).toBe('Remitir al Consejo');
    expect(componente.etiquetaObservacion).toBe('Observaciones para el Consejo de Facultad');
    componente.observacion = '  Caso para el Consejo ';
    componente.confirmar();
    expect(cancelaciones.remitirADecano).not.toHaveBeenCalled();
    expect(cancelaciones.remitirAConsejo).toHaveBeenCalledWith('s-1', {
      observacion: 'Caso para el Consejo',
      evaluaciones: [{
        asignaturaSolicitudUuid: 'as-1', numeroFaltas: '2', nota: '3.1', situacionMatriculaUuid: 'r2', situacionCancelarUuid: null,
        observacionEvaluacion: null
      }]
    });
    expect(toast.showSuccess).toHaveBeenCalledWith('Operación realizada', 'La solicitud fue remitida al Consejo de Facultad.');
    expect(recargar).toHaveBeenCalled();
  });

  it('no abre la remision al Consejo si faltan datos validos en la tabla', () => {
    const fixture = crear(solicitud(['REMITIR_CONSEJO'], 'RADICADA'), [asignatura('as-1', 'Cálculo II', null)]);
    const componente = fixture.componentInstance;
    componente.evaluaciones['as-1'].nota = '9.5';
    componente.abrir('REMITIR_CONSEJO');
    fixture.detectChanges();
    expect(componente.dialogoVisible).toBeFalse();
    expect(fixture.nativeElement.querySelector('[data-error="tabla"]').textContent).toContain('antes de remitir la solicitud.');
    expect(cancelaciones.remitirAConsejo).not.toHaveBeenCalled();
  });

  function deshabilitado(fixture: ComponentFixture<CancelacionAsignaturaProcesoComponent>, accion: string): boolean {
    return fixture.nativeElement.querySelector(`[data-accion="${accion}"] button`).disabled;
  }

  function elegirSituacion(fixture: ComponentFixture<CancelacionAsignaturaProcesoComponent>, fila: string, valor: string): void {
    const select: HTMLSelectElement = fixture.nativeElement.querySelector(`[data-fila="${fila}"] [data-campo="situacion"]`);
    select.value = valor;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('no ofrece R4, retirada, entre las situaciones en la matricula', () => {
    const fixture = crear(solicitud(['REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'), [asignatura('as-1', 'Cálculo II', null)]);
    const opciones = Array.from(fixture.nativeElement.querySelectorAll('[data-campo="situacion"] option')).map((o: any) => o.textContent.trim());
    expect(opciones).toContain('(R3) Cursada por tercera vez');
    expect(opciones).not.toContain('(R4) Cursada por cuarta vez');
  });

  it('sin situacion en todas las asignaturas no habilita ninguna remision y lo explica', () => {
    const fixture = crear(solicitud(['RECHAZAR_FUNCIONARIO', 'REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'),
      [asignatura('as-1', 'Cálculo II', null), asignatura('as-2', 'Física I', null)]);
    elegirSituacion(fixture, 'as-1', 'r0');
    expect(deshabilitado(fixture, 'REMITIR_DECANO')).toBeTrue();
    expect(deshabilitado(fixture, 'REMITIR_CONSEJO')).toBeTrue();
    expect(deshabilitado(fixture, 'RECHAZAR_FUNCIONARIO')).toBeFalse();
    const aviso = fixture.nativeElement.querySelector('[data-aviso-ruta]');
    expect(aviso.getAttribute('data-ruta')).toBe('sin-ruta');
    expect(aviso.textContent).toContain('Se debe seleccionar la situación en la matrícula de cada asignatura');
  });

  it('con todas en primera vez solo habilita Remitir al Decano', () => {
    const fixture = crear(solicitud(['REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'),
      [asignatura('as-1', 'Cálculo II', null), asignatura('as-2', 'Física I', null)]);
    elegirSituacion(fixture, 'as-1', 'r0');
    elegirSituacion(fixture, 'as-2', 'r0');
    expect(deshabilitado(fixture, 'REMITIR_DECANO')).toBeFalse();
    expect(deshabilitado(fixture, 'REMITIR_CONSEJO')).toBeTrue();
    expect(fixture.nativeElement.querySelector('[data-aviso-ruta]').textContent).toContain('se remite al Decano');
    fixture.componentInstance.abrir('REMITIR_CONSEJO');
    expect(fixture.componentInstance.dialogoVisible).toBeFalse();
  });

  it('con alguna en tercera vez solo habilita Remitir al Consejo y nombra la asignatura', () => {
    const fixture = crear(solicitud(['REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'),
      [asignatura('as-1', 'Cálculo II', null), asignatura('as-2', 'Física I', null)]);
    elegirSituacion(fixture, 'as-1', 'r0');
    elegirSituacion(fixture, 'as-2', 'r3m');
    expect(deshabilitado(fixture, 'REMITIR_DECANO')).toBeTrue();
    expect(deshabilitado(fixture, 'REMITIR_CONSEJO')).toBeFalse();
    const aviso = fixture.nativeElement.querySelector('[data-aviso-ruta]');
    expect(aviso.getAttribute('data-ruta')).toBe('CONSEJO');
    expect(aviso.textContent).toContain('Física I');
    expect(aviso.textContent).toContain('(R3) Cursada por tercera vez');
    fixture.componentInstance.abrir('REMITIR_DECANO');
    expect(fixture.componentInstance.dialogoVisible).toBeFalse();
    expect(cancelaciones.remitirADecano).not.toHaveBeenCalled();
  });

  it('el Decano no ve el aviso de la ruta', () => {
    const fixture = crear(solicitud(['APROBAR_DECANO', 'RECHAZAR_DECANO'], 'EN_REVISION_DECANO'), [asignatura('as-1', 'Cálculo II', null)]);
    expect(fixture.nativeElement.querySelector('[data-aviso-ruta]')).toBeNull();
  });

  it('con la decision del Consejo muestra sus datos, la columna del Consejo y pide las situaciones de las aprobadas', () => {
    const fixture = crear(
      solicitud(['ENVIAR_RESPUESTA'], 'APROBADA_POR_CONSEJO'),
      [asignatura('as-1', 'Cálculo II', true), asignatura('as-2', 'Física I', false)],
      CONSEJO
    );
    const componente = fixture.componentInstance;
    const elemento: HTMLElement = fixture.nativeElement;
    expect(encabezados(fixture)).toContain('Decisión del Consejo');
    expect(encabezados(fixture)).not.toContain('Decisión del Decano');
    expect(componente.asignaturasConAjuste.map(a => a.uuidAsignaturaSolicitud)).toEqual(['as-1']);
    expect(componente.pideFormatoDecano).toBeTrue();
    expect(componente.muestraResoluciones).toBeTrue();
    expect(componente.respuestaExigeObservacion).toBeTrue();
    expect(elemento.querySelector('[data-ayuda-ajustes]')?.textContent).toContain('aprobada por el Consejo');
    const tarjeta = elemento.querySelector('[data-tarjeta-consejo]')!;
    expect(tarjeta.querySelector('h3')?.textContent).toBe('Decisión del Consejo');
    expect(tarjeta.querySelector('[data-consejo="sesion"]')?.textContent?.trim()).toBe('2026-11-25');
    expect(tarjeta.querySelector('[data-consejo="acta"]')?.textContent?.trim()).toBe('42');
    expect(tarjeta.querySelector('[data-consejo="consecutivo"]')?.textContent?.trim()).toBe('8.4.2-90/321');
    expect(tarjeta.querySelector('[data-consejo="encargado"]')?.textContent?.trim()).toBe('Pedro Gómez (Funcionario)');
    expect(tarjeta.querySelector('[data-consejo="mensaje"]')?.textContent).toContain('segunda asignatura');
  });

  it('no aprobada por el Consejo exige la observacion de la respuesta y no ofrece situaciones', () => {
    const fixture = crear(solicitud(['ENVIAR_RESPUESTA'], 'NO_APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', false)],
      { ...CONSEJO, mensaje: null });
    const componente = fixture.componentInstance;
    expect(componente.respuestaExigeObservacion).toBeTrue();
    expect(componente.etapaAprobadaConDecision).toBeFalse();
    expect(componente.asignaturasConAjuste).toEqual([]);
    expect(fixture.nativeElement.querySelector('[data-consejo="sin-mensaje"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toMatch(/rechazad/i);
  });

  it('despues del Decano sigue igual: sin tarjeta del Consejo y con la columna del Decano', () => {
    const fixture = crear(solicitud(['ENVIAR_RESPUESTA'], 'APROBADA_POR_DECANO'), [asignatura('as-1', 'Cálculo II', true)]);
    expect(fixture.nativeElement.querySelector('[data-tarjeta-consejo]')).toBeNull();
    expect(encabezados(fixture)).toContain('Decisión del Decano');
    expect(fixture.nativeElement.querySelector('[data-ayuda-ajustes]')?.textContent).toContain('aprobada por el Decano');
  });

  it('devuelta por el Secretario General muestra el aviso con quien, cuando y el motivo', () => {
    const datos = solicitud(['RECHAZAR_FUNCIONARIO', 'REMITIR_CONSEJO'], 'RADICADA');
    cancelaciones.getDetalle.and.returnValue(of({
      solicitud: datos, motivoCancelacion: 'Cruce laboral', asignaturas: [asignatura('as-1', 'Cálculo II', null)], consejo: null,
      devolucionConsejo: { motivo: 'Falta el soporte del motivo', fecha: '2026-11-28T09:15:00', nombresUsuario: 'Marta', apellidosUsuario: 'Ruiz' }
    }));
    const fixture = TestBed.createComponent(CancelacionAsignaturaProcesoComponent);
    fixture.componentRef.setInput('uuidSolicitud', 's-1');
    fixture.componentRef.setInput('solicitud', datos);
    fixture.componentRef.setInput('rol', 'FUNCIONARIO');
    fixture.componentRef.setInput('recargar', recargar);
    fixture.detectChanges();
    const aviso = fixture.nativeElement.querySelector('[data-aviso-devolucion]');
    expect(aviso?.textContent).toContain('Marta Ruiz, Secretario General, devolvió la solicitud el 28/11/2026 09:15');
    expect(aviso?.querySelector('[data-devolucion="motivo"]')?.textContent).toContain('Falta el soporte del motivo');
  });

  describe('encargado con la decision del Consejo', () => {
    let router: { url: string; navigateByUrl: jasmine.Spy };
    let solicitudes: jasmine.SpyObj<SolicitudAcademicaService>;

    beforeEach(() => {
      router = { url: '/funcionario-academico/solicitudes/s-1?resultado=x', navigateByUrl: jasmine.createSpy('navigateByUrl') };
      TestBed.overrideProvider(Router, { useValue: router });
      solicitudes = TestBed.inject(SolicitudAcademicaService) as jasmine.SpyObj<SolicitudAcademicaService>;
      solicitudes.adjuntarAnexo.and.returnValue(of({} as any));
      solicitudes.adjuntarResolucion.and.returnValue(of({} as any));
      const catalogo = TestBed.inject(CatalogoAcademicoService) as jasmine.SpyObj<CatalogoAcademicoService>;
      catalogo.getTiposAnexoPorTipo.and.returnValue(of([{ uuidTipoAnexoAcademico: 'tf', nombre: 'Formato firmado por el Decano' } as any]));
      cancelaciones.remitirASecretaria.and.returnValue(of({ uuidSolicitudAcademica: 's-1', radicado: '2026-CA-0009', etapaCodigo: 'RESOLUCION_PROYECTADA_APROBADA' }));
    });

    function pdf(nombre = 'firmada.pdf', tamanio = 1024): File {
      return new File([new Uint8Array(tamanio)], nombre, { type: 'application/pdf' });
    }

    const entrada = { reset: jasmine.createSpy('reset') } as any;

    it('pide el formato y la Resolucion firmados y las situaciones; Remitir queda deshabilitado hasta tenerlo todo', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const componente = fixture.componentInstance;
      expect(botones(fixture)).toEqual(['REMITIR_SECRETARIA']);
      expect(fixture.nativeElement.querySelector('[data-accion="REMITIR_SECRETARIA"]').textContent).toContain('Remitir a la Secretaria del Decano');
      expect(fixture.nativeElement.querySelector('[data-tarjeta-formato-decano]')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('[data-tarjeta-resolucion-firmada]')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('[data-aviso-secretaria]')).not.toBeNull();
      expect(componente.ajustable).toBeTrue();
      expect(componente.botonDeshabilitado('REMITIR_SECRETARIA')).toBeTrue();
      componente.archivoFormatoDecano = pdf('formato.pdf');
      componente.alSeleccionarResolucionFirmada(pdf(), entrada);
      expect(componente.botonDeshabilitado('REMITIR_SECRETARIA')).toBeTrue();
      componente.cambiarAjuste('as-1', 'matricula', 'r2');
      componente.cambiarAjuste('as-1', 'situacion', 'r3');
      componente.cambiarAjuste('as-1', 'nuevaMatricula', 'r0');
      expect(componente.botonDeshabilitado('REMITIR_SECRETARIA')).toBeFalse();
      expect(fixture.nativeElement.textContent).not.toMatch(/rechazad/i);
    });

    it('al remitir sube el formato y la Resolucion firmados, manda las situaciones y vuelve a la bandeja', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const componente = fixture.componentInstance;
      const resolucion = pdf();
      componente.archivoFormatoDecano = pdf('formato.pdf');
      componente.alSeleccionarResolucionFirmada(resolucion, entrada);
      componente.cambiarAjuste('as-1', 'matricula', 'r2');
      componente.cambiarAjuste('as-1', 'situacion', 'r3');
      componente.cambiarAjuste('as-1', 'nuevaMatricula', 'r0');
      componente.abrir('REMITIR_SECRETARIA');
      expect(componente.archivoResolucion).toBe(resolucion);
      expect(componente.etiquetaObservacion).toBe('Observaciones para la Secretaria del Decano');
      componente.observacion = '  Revisar el considerando  ';
      componente.confirmar();
      expect(solicitudes.adjuntarAnexo).toHaveBeenCalled();
      expect(solicitudes.adjuntarResolucion).toHaveBeenCalledWith('s-1', resolucion);
      expect(cancelaciones.remitirASecretaria).toHaveBeenCalledWith('s-1', {
        observacion: 'Revisar el considerando',
        ajustes: [{ asignaturaSolicitudUuid: 'as-1', situacionMatriculaUuid: 'r2', situacionCancelarUuid: 'r3', situacionNuevaMatriculaUuid: 'r0', observacionDecision: null }]
      });
      expect(router.navigateByUrl).toHaveBeenCalledWith('/funcionario-academico/solicitudes');
      expect(recargar).not.toHaveBeenCalled();
    });

    it('no aprobada por el Consejo: sin situaciones y con los documentos ya cargados remite directo', () => {
      router.url = '/funcionario/cancelaciones-consejo/s-1';
      const datos = { ...solicitud(['REMITIR_SECRETARIA'], 'NO_APROBADA_POR_CONSEJO'), tieneResolucion: true, formatoFirmadoDecanoUuid: 'an-fd' };
      const fixture = crear(datos, [asignatura('as-1', 'Cálculo II', false)], CONSEJO);
      const componente = fixture.componentInstance;
      expect(componente.ajustable).toBeFalse();
      expect(componente.botonDeshabilitado('REMITIR_SECRETARIA')).toBeFalse();
      componente.abrir('REMITIR_SECRETARIA');
      componente.confirmar();
      expect(solicitudes.adjuntarAnexo).not.toHaveBeenCalled();
      expect(solicitudes.adjuntarResolucion).not.toHaveBeenCalled();
      expect(cancelaciones.remitirASecretaria).toHaveBeenCalledWith('s-1', { observacion: null, ajustes: [] });
      expect(router.navigateByUrl).toHaveBeenCalledWith('/funcionario/cancelaciones-consejo');
    });

    it('la Resolucion firmada debe ser PDF de hasta 10 MB', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const componente = fixture.componentInstance;
      componente.alSeleccionarResolucionFirmada(new File(['x'], 'r.docx'), entrada);
      expect(componente.archivoResolucion).toBeNull();
      expect(componente.errores['resolucion-firmada']).toBeTruthy();
      componente.alSeleccionarResolucionFirmada(pdf('r.pdf', 10485761), entrada);
      expect(componente.archivoResolucion).toBeNull();
    });

    it('muestra el resultado de la decision del Consejo una sola vez, en su tarjeta', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'),
        [asignatura('as-1', 'Cálculo II', true), asignatura('as-2', 'Física I', false)], CONSEJO);
      expect(fixture.nativeElement.querySelectorAll('[data-tarjeta-consejo]').length).toBe(1);
      expect(fixture.nativeElement.querySelector('[data-resultado-consejo]')?.textContent?.trim()).toBe('Aprobada parcialmente por el Consejo');
    });

    it('despues del Decano el formato firmado se sigue pidiendo al responder y no hay remision a la Secretaria', () => {
      const fixture = crear(solicitud(['ENVIAR_RESPUESTA'], 'APROBADA_POR_DECANO'), [asignatura('as-1', 'Cálculo II', true)]);
      expect(fixture.componentInstance.pideFormatoDecano).toBeTrue();
      expect(fixture.nativeElement.querySelector('[data-tarjeta-resolucion-firmada]')).toBeNull();
      expect(fixture.nativeElement.querySelector('[data-aviso-secretaria]')).toBeNull();
    });
  });

  describe('Secretaria del Decano solo notifica', () => {
    function enProyectada(etapa = 'RESOLUCION_PROYECTADA_APROBADA', acciones = ['ENVIAR_RESPUESTA']) {
      return { ...solicitud(acciones, etapa), tieneResolucion: true, formatoFirmadoDecanoUuid: 'an-fd' };
    }

    it('no edita: sin formato, sin Resolucion por subir, sin situaciones ni generar resolucion; ve los documentos firmados', () => {
      const fixture = crear(enProyectada(), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const componente = fixture.componentInstance;
      const elemento: HTMLElement = fixture.nativeElement;
      expect(componente.pideFormatoDecano).toBeFalse();
      expect(componente.ajustable).toBeFalse();
      expect(componente.muestraResoluciones).toBeFalse();
      expect(elemento.querySelector('[data-tarjeta-formato-decano]')).toBeNull();
      expect(elemento.querySelector('[data-tarjeta-resolucion-firmada]')).toBeNull();
      expect(elemento.querySelector('[data-tarjeta-firmados]')).not.toBeNull();
      expect(elemento.querySelector('thead select, tbody select')).toBeNull();
      expect(componente.botonDeshabilitado('ENVIAR_RESPUESTA')).toBeFalse();
      expect(botones(fixture)).toEqual(['ENVIAR_RESPUESTA']);
    });

    it('al enviar la respuesta no pide la Resolucion ni situaciones', () => {
      const fixture = crear(enProyectada(), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const errores = (fixture.componentInstance as any).validar('ENVIAR_RESPUESTA') as Record<string, string>;
      expect(errores['resolucion']).toBeUndefined();
      expect(Object.keys(errores).filter(clave => clave.startsWith('ajuste-'))).toEqual([]);
    });

    it('descarga la Resolucion y el formato firmados', () => {
      const solicitudes = TestBed.inject(SolicitudAcademicaService) as jasmine.SpyObj<SolicitudAcademicaService>;
      solicitudes.descargarResolucion.and.returnValue(of(new Blob(['%PDF'])));
      solicitudes.descargarAnexo.and.returnValue(of(new Blob(['%PDF'])));
      spyOn(URL, 'createObjectURL').and.returnValue('blob:x');
      spyOn(URL, 'revokeObjectURL');
      spyOn(HTMLAnchorElement.prototype, 'click');
      const fixture = crear(enProyectada('RESOLUCION_PROYECTADA_NO_APROBADA'), [asignatura('as-1', 'Cálculo II', false)], CONSEJO);
      fixture.componentInstance.descargarFirmado('resolucion');
      fixture.componentInstance.descargarFirmado('formato');
      expect(solicitudes.descargarResolucion).toHaveBeenCalledWith('s-1');
      expect(solicitudes.descargarAnexo).toHaveBeenCalledWith('s-1', 'an-fd');
    });

    it('ya respondida conserva el panel de la notificacion y no la tarjeta de documentos', () => {
      const fixture = crear(enProyectada('APROBADA', []), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      expect(fixture.componentInstance.muestraPanelNotificacion).toBeTrue();
      expect(fixture.nativeElement.querySelector('[data-tarjeta-firmados]')).toBeNull();
    });
  });

  describe('Funcionario Academico del proceso en consulta', () => {
    it('ve la solicitud en el Consejo sin acciones ni tarjetas de edicion', () => {
      const datos = { ...solicitud([], 'EN_REVISION_CONSEJO'), etiqueta: 'En Consejo', soloConsulta: true };
      const fixture = crear(datos, [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const elemento: HTMLElement = fixture.nativeElement;
      expect(elemento.querySelector('[data-aviso-consulta]')?.textContent).toContain('Solicitud remitida al Consejo de Facultad');
      expect(elemento.querySelector('[data-acciones]')).toBeNull();
      expect(elemento.querySelector('[data-tarjeta-formato-decano]')).toBeNull();
      expect(fixture.componentInstance.muestraResoluciones).toBeFalse();
      expect(elemento.querySelector('[data-tarjeta-consejo]')).not.toBeNull();
    });

    it('ya respondida la ve sin el panel de la notificacion', () => {
      const datos = { ...solicitud([], 'APROBADA'), soloConsulta: true };
      const fixture = crear(datos, [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      expect(fixture.componentInstance.muestraPanelNotificacion).toBeFalse();
    });
  });

  it('sin devolucion no hay aviso', () => {
    const fixture = crear(solicitud(['RECHAZAR_FUNCIONARIO', 'REMITIR_DECANO'], 'RADICADA'), [asignatura('as-1', 'Cálculo II', null)]);
    expect(fixture.nativeElement.querySelector('[data-aviso-devolucion]')).toBeNull();
  });
});
