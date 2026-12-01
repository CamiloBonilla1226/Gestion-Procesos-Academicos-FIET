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
      { uuidSituacionAcademica: 'r4', codigo: 'R4', nombre: '(R4) Cursada por cuarta vez', ambito: 'MATRICULA' },
      { uuidSituacionAcademica: 'r3', codigo: 'C1', nombre: 'No cursada', ambito: 'CANCELACION' }
    ]));
    TestBed.configureTestingModule({
      imports: [CancelacionAsignaturaProcesoComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: CancelacionAsignaturaService, useValue: cancelaciones },
        { provide: SolicitudAcademicaService, useValue: jasmine.createSpyObj('SolicitudAcademicaService', ['adjuntarResolucion', 'adjuntarAnexo', 'descargarAnexo']) },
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

  it('ofrece R4 entre las situaciones en la matricula', () => {
    const fixture = crear(solicitud(['REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'), [asignatura('as-1', 'Cálculo II', null)]);
    const opciones = Array.from(fixture.nativeElement.querySelectorAll('[data-campo="situacion"] option')).map((o: any) => o.textContent.trim());
    expect(opciones).toContain('(R4) Cursada por cuarta vez');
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

  it('con alguna en cuarta vez solo habilita Remitir al Consejo y nombra la asignatura', () => {
    const fixture = crear(solicitud(['REMITIR_DECANO', 'REMITIR_CONSEJO'], 'RADICADA'),
      [asignatura('as-1', 'Cálculo II', null), asignatura('as-2', 'Física I', null)]);
    elegirSituacion(fixture, 'as-1', 'r0');
    elegirSituacion(fixture, 'as-2', 'r4');
    expect(deshabilitado(fixture, 'REMITIR_DECANO')).toBeTrue();
    expect(deshabilitado(fixture, 'REMITIR_CONSEJO')).toBeFalse();
    const aviso = fixture.nativeElement.querySelector('[data-aviso-ruta]');
    expect(aviso.getAttribute('data-ruta')).toBe('CONSEJO');
    expect(aviso.textContent).toContain('Física I');
    expect(aviso.textContent).toContain('(R4) Cursada por cuarta vez');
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
    expect(componente.pideFormatoDecano).toBeFalse();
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

    beforeEach(() => {
      router = { url: '/funcionario-academico/solicitudes/s-1?resultado=x', navigateByUrl: jasmine.createSpy('navigateByUrl') };
      TestBed.overrideProvider(Router, { useValue: router });
    });

    function pdf(nombre = 'resolucion.pdf', tamanio = 1024): File {
      return new File([new Uint8Array(tamanio)], nombre, { type: 'application/pdf' });
    }

    const entrada = { reset: jasmine.createSpy('reset') } as any;

    it('ofrece Remitir a la Secretaria del Decano, sin formato firmado ni Enviar respuesta', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      expect(botones(fixture)).toEqual(['REMITIR_SECRETARIA']);
      expect(fixture.nativeElement.querySelector('[data-accion="REMITIR_SECRETARIA"]').textContent).toContain('Remitir a la Secretaria del Decano');
      expect(fixture.nativeElement.querySelector('[data-tarjeta-formato-decano]')).toBeNull();
      expect(fixture.nativeElement.querySelector('[data-aviso-secretaria]')?.textContent).toContain('Secretaria del Decano');
      expect(fixture.componentInstance.pideFormatoDecano).toBeFalse();
      expect(fixture.nativeElement.textContent).not.toMatch(/rechazad/i);
    });

    it('tambien sin formato firmado cuando el Consejo no aprobo', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'NO_APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', false)], CONSEJO);
      expect(fixture.nativeElement.querySelector('[data-tarjeta-formato-decano]')).toBeNull();
      expect(botones(fixture)).toEqual(['REMITIR_SECRETARIA']);
    });

    it('despues del Decano el formato firmado se sigue pidiendo', () => {
      const fixture = crear(solicitud(['ENVIAR_RESPUESTA'], 'APROBADA_POR_DECANO'), [asignatura('as-1', 'Cálculo II', true)]);
      expect(fixture.componentInstance.pideFormatoDecano).toBeTrue();
      expect(fixture.nativeElement.querySelector('[data-aviso-secretaria]')).toBeNull();
    });

    it('sin la Resolucion proyectada no remite', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const componente = fixture.componentInstance;
      componente.abrir('REMITIR_SECRETARIA');
      expect(componente.dialogoVisible).toBeTrue();
      expect(componente.etiquetaObservacion).toBe('Observaciones para la Secretaria del Decano');
      componente.confirmar();
      expect(componente.errores['proyectada']).toBe('Se debe adjuntar la Resolución proyectada en PDF.');
      expect(cancelaciones.remitirASecretaria).not.toHaveBeenCalled();
    });

    it('rechaza un archivo que no es PDF o pasa de 10 MB', () => {
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const componente = fixture.componentInstance;
      componente.abrir('REMITIR_SECRETARIA');
      componente.alSeleccionarProyectada(new File(['x'], 'r.docx'), entrada);
      expect(componente.archivoProyectada).toBeNull();
      expect(componente.errores['proyectada']).toBeTruthy();
      componente.alSeleccionarProyectada(pdf('r.pdf', 10485761), entrada);
      expect(componente.archivoProyectada).toBeNull();
      componente.alSeleccionarProyectada(pdf(), entrada);
      expect(componente.archivoProyectada).not.toBeNull();
      expect(componente.errores['proyectada']).toBeUndefined();
    });

    it('remite el PDF con la observacion y vuelve a la bandeja en lugar de recargar', () => {
      cancelaciones.remitirASecretaria.and.returnValue(of({ uuidSolicitudAcademica: 's-1', radicado: '2026-CA-0009', etapaCodigo: 'RESOLUCION_PROYECTADA_APROBADA' }));
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const componente = fixture.componentInstance;
      componente.abrir('REMITIR_SECRETARIA');
      const archivo = pdf();
      componente.alSeleccionarProyectada(archivo, entrada);
      componente.observacion = '  Revisar el considerando  ';
      componente.confirmar();
      expect(cancelaciones.remitirASecretaria).toHaveBeenCalledWith('s-1', archivo, 'Revisar el considerando');
      expect(toast.showSuccess).toHaveBeenCalledWith('Operación realizada', 'La Resolución proyectada fue remitida a la Secretaria del Decano.');
      expect(router.navigateByUrl).toHaveBeenCalledWith('/funcionario-academico/solicitudes');
      expect(recargar).not.toHaveBeenCalled();
      expect(componente.dialogoVisible).toBeFalse();
    });

    it('sin observacion la manda como null', () => {
      cancelaciones.remitirASecretaria.and.returnValue(of({ uuidSolicitudAcademica: 's-1', radicado: 'r', etapaCodigo: 'RESOLUCION_PROYECTADA_NO_APROBADA' }));
      router.url = '/funcionario/cancelaciones-consejo/s-1';
      const fixture = crear(solicitud(['REMITIR_SECRETARIA'], 'NO_APROBADA_POR_CONSEJO'), [asignatura('as-1', 'Cálculo II', false)], CONSEJO);
      const componente = fixture.componentInstance;
      componente.abrir('REMITIR_SECRETARIA');
      const archivo = pdf();
      componente.alSeleccionarProyectada(archivo, entrada);
      componente.confirmar();
      expect(cancelaciones.remitirASecretaria).toHaveBeenCalledWith('s-1', archivo, null);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/funcionario/cancelaciones-consejo');
    });
  });

  describe('Secretaria del Decano con la Resolucion proyectada', () => {
    const PROYECTADA = {
      uuidAnexoAcademico: 'an-9', nombreArchivo: 'Resolucion-proyectada.pdf', uuidTipoAnexoAcademico: 'tp', tipoAnexo: 'Resolución proyectada',
      tipoArchivo: 'application/pdf', tamanioBytes: 2048, fechaSubida: '2026-11-29T10:30:00'
    };

    function conProyectada(acciones: string[], etapa: string) {
      return { ...solicitud(acciones, etapa), anexos: [PROYECTADA] };
    }

    it('aprobada: muestra la Resolucion proyectada y el formato para firma, sin generar resolucion, y pide las situaciones', () => {
      const fixture = crear(conProyectada(['ENVIAR_RESPUESTA'], 'RESOLUCION_PROYECTADA_APROBADA'),
        [asignatura('as-1', 'Cálculo II', true), asignatura('as-2', 'Física I', false)], CONSEJO);
      const componente = fixture.componentInstance;
      const elemento: HTMLElement = fixture.nativeElement;
      const tarjeta = elemento.querySelector('[data-tarjeta-proyectada]');
      expect(tarjeta?.textContent).toContain('29/11/2026 10:30');
      expect(tarjeta?.textContent).toContain('firma del Decano');
      expect(componente.pideFormatoDecano).toBeTrue();
      expect(elemento.querySelector('[data-tarjeta-formato-decano]')).not.toBeNull();
      expect(componente.muestraResoluciones).toBeFalse();
      expect(componente.decididaPorConsejo).toBeTrue();
      expect(encabezados(fixture)).toContain('Decisión del Consejo');
      expect(componente.asignaturasConAjuste.map(a => a.uuidAsignaturaSolicitud)).toEqual(['as-1']);
      expect(botones(fixture)).toEqual(['ENVIAR_RESPUESTA']);
      expect(elemento.querySelector('[data-aviso-secretaria]')).toBeNull();
    });

    it('no aprobada: la respuesta exige la observacion y no hay situaciones que pedir', () => {
      const fixture = crear(conProyectada(['ENVIAR_RESPUESTA'], 'RESOLUCION_PROYECTADA_NO_APROBADA'), [asignatura('as-1', 'Cálculo II', false)], CONSEJO);
      expect(fixture.componentInstance.respuestaExigeObservacion).toBeTrue();
      expect(fixture.componentInstance.asignaturasConAjuste).toEqual([]);
      expect(fixture.nativeElement.textContent).not.toMatch(/rechazad/i);
    });

    it('descarga la Resolucion proyectada con su nombre', () => {
      const solicitudes = TestBed.inject(SolicitudAcademicaService) as jasmine.SpyObj<SolicitudAcademicaService>;
      solicitudes.descargarAnexo.and.returnValue(of(new Blob(['%PDF'])));
      const fixture = crear(conProyectada(['ENVIAR_RESPUESTA'], 'RESOLUCION_PROYECTADA_APROBADA'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      spyOn(URL, 'createObjectURL').and.returnValue('blob:x');
      spyOn(URL, 'revokeObjectURL');
      spyOn(HTMLAnchorElement.prototype, 'click');
      fixture.componentInstance.resolucionProyectadaEn('descargar');
      expect(solicitudes.descargarAnexo).toHaveBeenCalledWith('s-1', 'an-9');
    });

    it('ya respondida conserva la tarjeta sin la indicacion de firma y abre el panel de la notificacion', () => {
      const fixture = crear(conProyectada([], 'APROBADA'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      const tarjeta = fixture.nativeElement.querySelector('[data-tarjeta-proyectada]');
      expect(tarjeta).not.toBeNull();
      expect(tarjeta.textContent).not.toContain('firma del Decano');
      expect(fixture.componentInstance.muestraPanelNotificacion).toBeTrue();
    });

    it('el Decano no ve la tarjeta de la Resolucion proyectada', () => {
      const fixture = crear(conProyectada([], 'RESOLUCION_PROYECTADA_APROBADA'), [asignatura('as-1', 'Cálculo II', true)], CONSEJO);
      fixture.componentRef.setInput('rol', 'DECANO');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[data-tarjeta-proyectada]')).toBeNull();
    });
  });

  it('sin devolucion no hay aviso', () => {
    const fixture = crear(solicitud(['RECHAZAR_FUNCIONARIO', 'REMITIR_DECANO'], 'RADICADA'), [asignatura('as-1', 'Cálculo II', null)]);
    expect(fixture.nativeElement.querySelector('[data-aviso-devolucion]')).toBeNull();
  });
});
