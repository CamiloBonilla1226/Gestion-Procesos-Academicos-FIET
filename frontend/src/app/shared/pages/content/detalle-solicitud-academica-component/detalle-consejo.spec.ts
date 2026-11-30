import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { DetalleSolicitudAcademicaComponent } from './detalle-solicitud-academica-component';
import { SolicitudAcademicaService } from '../../../../core/services/solicitud-academica-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { SolicitudAcademicaDetalleDTORespuesta } from '../../../../core/models/SolicitudAcademica/DTOResponse/SolicitudAcademicaDetalleDTORespuesta';
import { HistorialSolicitudAcademicaDTORespuesta } from '../../../../core/models/SolicitudAcademica/DTOResponse/HistorialSolicitudAcademicaDTORespuesta';
import { categoriaEstado } from '../../../../core/constantes/etiquetas-academicas';
import { textoAccion, textoEtapa } from '../../../../core/constantes/procesos-academicos';

function solicitud(etapaCodigo: string, etiqueta: string): SolicitudAcademicaDetalleDTORespuesta {
  return {
    uuidSolicitudAcademica: 'u-1', radicado: '2026-CA-0009', uuidTipoSolicitudAcademica: 't', tipoSolicitud: 'Cancelación de Asignatura',
    fechaCreacion: '2026-11-20T00:00:00', etiqueta, etapaCodigo,
    estudiante: {
      uuidUsuario: 'e-1', nombres: 'Ana', apellidos: 'Gómez', codigoEstudiantil: '1', programaAcademico: 'P', semestre: '3',
      correoElectronico: 'ana@u.co'
    },
    anexos: [], tieneResolucion: false, puedeDescargarResolucion: false, accionesDisponibles: []
  };
}

function fila(accion: string, observaciones: string | null, fecha: string): HistorialSolicitudAcademicaDTORespuesta {
  return { accion, etapaCodigo: null, observaciones, fecha, nombresUsuario: 'Laura', apellidosUsuario: 'Díaz' };
}

describe('DetalleSolicitudAcademicaComponent con el Consejo de Facultad', () => {
  let servicio: jasmine.SpyObj<SolicitudAcademicaService>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj<SolicitudAcademicaService>('SolicitudAcademicaService', [
      'getSolicitud', 'getHistorial', 'getCorreosPendientes'
    ]);
    servicio.getCorreosPendientes.and.returnValue(of({ cantidad: 0 }));
    TestBed.configureTestingModule({
      imports: [DetalleSolicitudAcademicaComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: SolicitudAcademicaService, useValue: servicio },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ uuid: 'u-1' })) } }
      ]
    });
  });

  function crear(datos: SolicitudAcademicaDetalleDTORespuesta, historial: HistorialSolicitudAcademicaDTORespuesta[]): ComponentFixture<DetalleSolicitudAcademicaComponent> {
    servicio.getSolicitud.and.returnValue(of(datos));
    servicio.getHistorial.and.returnValue(of(historial));
    const fixture = TestBed.createComponent(DetalleSolicitudAcademicaComponent);
    fixture.componentRef.setInput('rol', 'FUNCIONARIO');
    fixture.detectChanges();
    return fixture;
  }

  it('la tarjeta de la decision dice Decision del Consejo y la observacion de la remision es para el Consejo', () => {
    const fixture = crear(solicitud('APROBADA_POR_CONSEJO', 'Pendiente Notificar'), [
      fila('RADICAR', null, '2026-11-20T00:00:00'),
      fila('REMITIR_CONSEJO', 'Caso para el Consejo', '2026-11-21T00:00:00'),
      fila('APROBAR_CONSEJO', null, '2026-11-25T00:00:00')
    ]);
    const elemento: HTMLElement = fixture.nativeElement;
    const decision = elemento.querySelector('[data-decision-decano]')!;
    expect(decision.querySelector('h3')?.textContent?.trim()).toBe('Decisión del Consejo');
    expect(decision.querySelector('[data-decision]')?.textContent?.trim()).toBe('Aprobada por el Consejo');
    expect(decision.querySelector('[data-sin-observacion-decano]')?.textContent?.trim()).toBe('El Consejo no dejó observación.');
    const remision = elemento.querySelector('[data-observacion-remision]')!;
    expect(remision.querySelector('h3')?.textContent?.trim()).toBe('Observación para el Consejo');
    expect(remision.textContent).toContain('Caso para el Consejo');
    expect(fixture.componentInstance.formatoEnEdicion).toBeTrue();
  });

  it('la no aprobacion del Consejo se nombra sin decir rechazada', () => {
    const fixture = crear(solicitud('NO_APROBADA_POR_CONSEJO', 'Pendiente Notificar'), [
      fila('REMITIR_CONSEJO', null, '2026-11-21T00:00:00'),
      fila('NO_APROBAR_CONSEJO', null, '2026-11-25T00:00:00')
    ]);
    const decision = fixture.nativeElement.querySelector('[data-decision-decano] [data-decision]');
    expect(decision.textContent.trim()).toBe('No aprobada por el Consejo');
    expect(fixture.nativeElement.textContent).not.toMatch(/rechazad/i);
  });

  it('despues del Decano conserva los textos del Decano', () => {
    const fixture = crear(solicitud('APROBADA_POR_DECANO', 'Pendiente Notificar'), [
      fila('REMITIR_DECANO', 'Para el Decano', '2026-11-21T00:00:00'),
      fila('APROBAR_DECANO', null, '2026-11-25T00:00:00')
    ]);
    const elemento: HTMLElement = fixture.nativeElement;
    expect(elemento.querySelector('[data-decision-decano] h3')?.textContent?.trim()).toBe('Decisión del Decano');
    expect(elemento.querySelector('[data-observacion-remision] h3')?.textContent?.trim()).toBe('Observación para el Decano');
  });

  it('las etapas y acciones del Consejo tienen texto propio', () => {
    expect(textoEtapa('EN_REVISION_CONSEJO')).toBe('En Consejo');
    expect(textoEtapa('APROBADA_POR_CONSEJO')).toBe('Aprobada por el Consejo');
    expect(textoEtapa('NO_APROBADA_POR_CONSEJO')).toBe('No aprobada por el Consejo');
    expect(textoAccion('REMITIR_CONSEJO')).toBe('Remisión al Consejo de Facultad');
    expect(textoAccion('NO_APROBAR_CONSEJO')).toBe('No aprobación del Consejo de Facultad');
    expect(categoriaEstado('En Consejo')).toBe('gestion');
    expect(categoriaEstado('No aprobada por el Consejo')).toBe('rechazada');
  });
});
