import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../enviroments/environment';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { ToastService } from '../../../../core/services/toast-service';
import { SecContentComponent } from './sec-content-component';

describe('SecContentComponent solicitud del Consejo', () => {
  let fixture: ComponentFixture<SecContentComponent>;
  let componente: SecContentComponent;
  let http: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;
  const api = environment.apiUrl;
  const consejo = `${api}/cancelaciones-asignatura/consejo`;
  const julian = { uuidUsuario: 'fun-1', nombres: 'Ana', apellidos: 'Ruiz', tipo: 'FUNCIONARIO' };
  const academico = { uuidUsuario: 'aca-1', nombres: 'Luis', apellidos: 'Paz', tipo: 'FUNCIONARIO_ACADEMICO' };
  const espejo = {
    uuidSolicitud: 'esp-1', nombre: 'Cancelación de asignatura - Radicado CA-1', descripcion: 'd', estado: 'AGREGADO EN EL ORDEN DEL DÍA',
    consecutivo: 'CA-1', objFuncionario: null, ordenDelDia: { uuidOrdenDelDia: 'od-1' }
  };
  const remision = (encargado: any) => ({ uuidSolicitud: 'esp-1', uuidSolicitudAcademica: 'sol-1', radicado: 'CA-1', encargado });

  function iniciar(filas: any[]): void {
    fixture.detectChanges();
    fixture.detectChanges();
    http.match(req => req.url.startsWith(`${api}/solicitudes/paginado`)).forEach(req => req.flush({ content: filas, totalElements: filas.length }));
    http.expectOne(`${api}/usuarios/funcionarios`).flush([{ uuidUsuario: 'fun-1', nombres: 'Ana', apellidos: 'Ruiz' }]);
  }

  function abrirEspejo(encargado: any): void {
    componente.abrirModalActualizarSolicitud(espejo);
    http.expectOne(`${consejo}/esp-1`).flush(remision(encargado));
    http.expectOne(`${api}/catalogos-academicos/tipos-solicitud`).flush([{ uuidTipoSolicitudAcademica: 'uuid-ca', nombre: 'Cancelación de Asignatura' }]);
    const req = http.expectOne(r => r.url === `${api}/catalogos-academicos/tipos-solicitud-consejo/encargados`);
    expect(req.request.params.get('procesoAcademico')).toBe('uuid-ca');
    req.flush([julian, academico]);
    fixture.detectChanges();
  }

  beforeEach(() => {
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['showSuccess', 'showError', 'showInfo']);
    TestBed.configureTestingModule({
      imports: [SecContentComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(),
        { provide: ToastService, useValue: toast },
        { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SecContentComponent);
    componente = fixture.componentInstance;
  });

  afterEach(() => http.verify());

  it('la tabla muestra a la encargada académica de una espejo sin Funcionario', () => {
    iniciar([espejo]);
    http.match(`${consejo}/esp-1`).forEach(req => req.flush(remision(academico)));
    expect(componente.paginatedData[0].Responsable).toBe('Luis Paz (Funcionario Académico)');
  });

  it('en una espejo pide el encargado del trámite y no el Funcionario Responsable', () => {
    iniciar([]);
    abrirEspejo(academico);
    const dialogo = document.body;
    expect(dialogo.querySelector('[data-campo="encargado-consejo"]')).not.toBeNull();
    expect(dialogo.querySelector('[data-nota="espejo-consejo"]')?.textContent).toContain('CA-1');
    expect(componente.encargadoConsejo).toBe('aca-1');
    expect(componente.encargadosConsejoOptions.map(o => o.label)).toEqual(['Ana Ruiz (Funcionario)', 'Luis Paz (Funcionario Académico)']);
  });

  it('guarda la espejo sin uuidFuncionario y reasigna el encargado si cambió', () => {
    iniciar([]);
    abrirEspejo(academico);
    componente.encargadoConsejo = 'fun-1';
    componente.guardarSolicitudActualizada();
    const actualizar = http.expectOne(`${api}/solicitudes/esp-1`);
    expect(actualizar.request.method).toBe('PUT');
    expect('uuidFuncionario' in actualizar.request.body).toBeFalse();
    expect(actualizar.request.body.estado).toBe('AGREGADO EN EL ORDEN DEL DÍA');
    actualizar.flush({});
    const reasignar = http.expectOne(`${consejo}/esp-1/encargado`);
    expect(reasignar.request.body).toEqual({ encargadoUuid: 'fun-1' });
    reasignar.flush(remision(julian));
    http.match(req => req.url.startsWith(`${api}/solicitudes/paginado`)).forEach(req => req.flush({ content: [], totalElements: 0 }));
    expect(toast.showSuccess).toHaveBeenCalled();
    expect(componente.actualizarSolicitudDialogVisible).toBeFalse();
  });

  it('sin cambio de encargado no llama la reasignación', () => {
    iniciar([]);
    abrirEspejo(academico);
    componente.guardarSolicitudActualizada();
    http.expectOne(`${api}/solicitudes/esp-1`).flush({});
    http.match(req => req.url.startsWith(`${api}/solicitudes/paginado`)).forEach(req => req.flush({ content: [], totalElements: 0 }));
    http.expectNone(`${consejo}/esp-1/encargado`);
  });

  it('sin encargado no envía nada', () => {
    iniciar([]);
    abrirEspejo(null);
    componente.guardarSolicitudActualizada();
    expect(toast.showError).toHaveBeenCalled();
    http.expectNone(`${api}/solicitudes/esp-1`);
  });

  it('una solicitud de Julián (204) sigue con el Funcionario Responsable de siempre', () => {
    iniciar([]);
    componente.abrirModalActualizarSolicitud({ ...espejo, uuidSolicitud: 'sol-j', objFuncionario: { uuidUsuario: 'fun-1' } });
    http.expectOne(`${consejo}/sol-j`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(componente.espejoConsejo).toBeNull();
    expect(document.body.querySelector('[data-campo="encargado-consejo"]')).toBeNull();
    componente.guardarSolicitudActualizada();
    const actualizar = http.expectOne(`${api}/solicitudes/sol-j`);
    expect(actualizar.request.body.uuidFuncionario).toBe('fun-1');
    actualizar.flush({});
    http.match(req => req.url.startsWith(`${api}/solicitudes/paginado`)).forEach(req => req.flush({ content: [], totalElements: 0 }));
  });
});
