import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { CancelacionAsignaturaProcesoComponent } from './cancelacion-asignatura-proceso-component';
import { CancelacionAsignaturaService } from '../../../../core/services/cancelacion-asignatura-service';
import { SolicitudAcademicaService } from '../../../../core/services/solicitud-academica-service';
import { CatalogoAcademicoService } from '../../../../core/services/catalogo-academico-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { ToastService } from '../../../../core/services/toast-service';
import { SolicitudAcademicaDetalleDTORespuesta } from '../../../../core/models/SolicitudAcademica/DTOResponse/SolicitudAcademicaDetalleDTORespuesta';
import { AsignaturaSolicitadaDTORespuesta } from '../../../../core/models/CancelacionAsignatura/DTOResponse/AsignaturaSolicitadaDTORespuesta';

function solicitud(etapaCodigo: string): SolicitudAcademicaDetalleDTORespuesta {
  return {
    uuidSolicitudAcademica: 's-1', radicado: '2026-CA-0009', uuidTipoSolicitudAcademica: 't',
    tipoSolicitud: 'Cancelación de Asignatura', fechaCreacion: '2026-11-20T10:00:00', etiqueta: 'Pendiente Notificar', etapaCodigo,
    estudiante: {
      uuidUsuario: 'e', nombres: 'Ana', apellidos: 'Gómez', codigoEstudiantil: '1', programaAcademico: 'P',
      semestre: '3', correoElectronico: 'ana@u.co'
    },
    anexos: [], tieneResolucion: false, puedeDescargarResolucion: false, accionesDisponibles: ['ENVIAR_RESPUESTA'],
    formatoFirmadoDecanoUuid: null
  };
}

const ASIGNATURA: AsignaturaSolicitadaDTORespuesta = {
  uuidAsignaturaSolicitud: 'as-1', codigoAsignatura: 'C-1', nombreAsignatura: 'Cálculo II', numeroFaltas: '2', nota: '3.1',
  situacionMatricula: null, cumpleCondiciones: null, observacionEvaluacion: null, aprobadaPorDecano: true,
  observacionDecision: null, situacionCancelar: null
};

describe('CancelacionAsignaturaProcesoComponent formato para la firma del Decano', () => {
  let solicitudes: jasmine.SpyObj<SolicitudAcademicaService>;

  beforeEach(() => {
    const cancelaciones = jasmine.createSpyObj<CancelacionAsignaturaService>('CancelacionAsignaturaService', [
      'getDetalle', 'getNotificacion', 'getPlantillaNotificacion', 'getBorradoresResolucion'
    ]);
    cancelaciones.getNotificacion.and.returnValue(of(null));
    cancelaciones.getDetalle.and.returnValue(of({ solicitud: solicitud('APROBADA_POR_CONSEJO'), motivoCancelacion: 'Cruce', asignaturas: [ASIGNATURA], consejo: null }));
    solicitudes = jasmine.createSpyObj<SolicitudAcademicaService>('SolicitudAcademicaService', ['adjuntarResolucion', 'adjuntarAnexo', 'descargarFormatoCompuesto']);
    solicitudes.descargarFormatoCompuesto.and.returnValue(of(new Blob(['%PDF'], { type: 'application/pdf' })));
    const catalogo = jasmine.createSpyObj<CatalogoAcademicoService>('CatalogoAcademicoService', ['getSituaciones', 'getTiposAnexoPorTipo']);
    catalogo.getSituaciones.and.returnValue(of([]));
    catalogo.getTiposAnexoPorTipo.and.returnValue(of([]));
    TestBed.configureTestingModule({
      imports: [CancelacionAsignaturaProcesoComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: CancelacionAsignaturaService, useValue: cancelaciones },
        { provide: SolicitudAcademicaService, useValue: solicitudes },
        { provide: CatalogoAcademicoService, useValue: catalogo },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['showSuccess', 'showError']) }
      ]
    });
  });

  function crear(): ComponentFixture<CancelacionAsignaturaProcesoComponent> {
    const fixture = TestBed.createComponent(CancelacionAsignaturaProcesoComponent);
    fixture.componentRef.setInput('uuidSolicitud', 's-1');
    fixture.componentRef.setInput('solicitud', solicitud('APROBADA_POR_CONSEJO'));
    fixture.componentRef.setInput('rol', 'FUNCIONARIO');
    fixture.componentRef.setInput('recargar', () => {});
    fixture.detectChanges();
    return fixture;
  }

  function boton(fixture: ComponentFixture<CancelacionAsignaturaProcesoComponent>, accion: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`[data-tarjeta-formato-decano] [data-accion="${accion}"] button`);
  }

  it('la tarjeta del formato firmado ofrece ver y descargar el formato para la firma', () => {
    const fixture = crear();
    const tarjeta: HTMLElement = fixture.nativeElement.querySelector('[data-tarjeta-formato-decano]');
    expect(tarjeta.querySelector('[data-formato-para-firma]')).not.toBeNull();
    expect(boton(fixture, 'VER_FORMATO_DECANO').textContent?.trim()).toBe('Ver formato para firma');
    expect(boton(fixture, 'DESCARGAR_FORMATO_DECANO').textContent?.trim()).toBe('Descargar formato para firma');
    expect(tarjeta.textContent).not.toContain('Soporte adjunto');
  });

  it('descargar pide el formato con la decision', () => {
    const fixture = crear();
    boton(fixture, 'DESCARGAR_FORMATO_DECANO').click();
    expect(solicitudes.descargarFormatoCompuesto).toHaveBeenCalledWith('s-1');
    expect(fixture.componentInstance.procesandoFormatoParaFirma).toBeNull();
  });

  it('ver abre una pestana nueva con el formato', () => {
    const ventana = { closed: false, close: jasmine.createSpy('close'), location: { href: '' } };
    spyOn(window, 'open').and.returnValue(ventana as unknown as Window);
    const fixture = crear();
    boton(fixture, 'VER_FORMATO_DECANO').click();
    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(solicitudes.descargarFormatoCompuesto).toHaveBeenCalledWith('s-1');
    expect(ventana.location.href).toContain('blob:');
  });
});
