import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../enviroments/environment';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { ToastService } from '../../../../core/services/toast-service';
import { TipoSolicitudesContentComponent } from './tipo-solicitudes-content-component';

describe('TipoSolicitudesContentComponent proceso académico y encargado', () => {
  let fixture: ComponentFixture<TipoSolicitudesContentComponent>;
  let componente: TipoSolicitudesContentComponent;
  let http: HttpTestingController;
  let errores: jasmine.SpyObj<ErrorHandlerService>;
  const api = environment.apiUrl;
  const consejo = `${api}/catalogos-academicos/tipos-solicitud-consejo`;
  const julian = { uuidUsuario: 'fun-1', nombres: 'Ana', apellidos: 'Ruiz', tipo: 'FUNCIONARIO' };
  const academico = { uuidUsuario: 'aca-1', nombres: 'Luis', apellidos: 'Paz', tipo: 'FUNCIONARIO_ACADEMICO' };

  function tipoJulian(uuid: string, funcionario: any) {
    return {
      uuidTipoSolicitud: uuid, nombre: 'Cancelación ante el Consejo', descripcion: 'd', seccion: 'Asuntos pregrado',
      perfilSolicitante: 'Estudiante', anexos: [{ nombre: 'Formato', descripcion: '', formato: 'pdf', obligatoriedad: true }],
      objFuncionarioEncargado: funcionario
    };
  }

  function cargarInicio(filas: any[] = []): void {
    fixture.detectChanges();
    http.expectOne(req => req.url.startsWith(`${api}/tipos/solicitudes/paginado`)).flush({ content: filas, totalElements: filas.length });
    http.expectOne(`${api}/usuarios/funcionarios`).flush([{ uuidUsuario: 'fun-1', nombres: 'Ana', apellidos: 'Ruiz' }]);
    http.expectOne(`${api}/roles`).flush([]);
    http.expectOne(`${api}/catalogos-academicos/tipos-solicitud`).flush([
      { uuidTipoSolicitudAcademica: 'uuid-cm', nombre: 'Cancelación de Matrícula' },
      { uuidTipoSolicitudAcademica: 'uuid-ca', nombre: 'Cancelación de Asignatura' },
      { uuidTipoSolicitudAcademica: 'uuid-es', nombre: 'Examen Supletorio' }
    ]);
  }

  function encargados(): void {
    const req = http.expectOne(r => r.url === `${consejo}/encargados`);
    expect(req.request.params.get('procesoAcademico')).toBe('uuid-ca');
    req.flush([julian, academico]);
  }

  beforeEach(() => {
    errores = jasmine.createSpyObj<ErrorHandlerService>('ErrorHandlerService', ['handleError']);
    TestBed.configureTestingModule({
      imports: [TipoSolicitudesContentComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(),
        { provide: ErrorHandlerService, useValue: errores },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['showSuccess', 'showError', 'showInfo']) }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TipoSolicitudesContentComponent);
    componente = fixture.componentInstance;
  });

  afterEach(() => http.verify());

  it('ofrece Ninguno y solo Cancelación de Asignatura como proceso', () => {
    cargarInicio();
    expect(componente.procesosConsejoOptions).toEqual([
      { label: 'Ninguno', value: '' },
      { label: 'Cancelación de Asignatura', value: 'uuid-ca' }
    ]);
  });

  it('crea un tipo enlazado con un Funcionario Académico y uno sin proceso como antes', () => {
    cargarInicio();
    componente.abrirDialogCrearTipoSolicitud();
    Object.assign(componente.nuevoTipoSolicitud, { nombre: 'Cancelación ante el Consejo', seccion: 'Asuntos pregrado', perfilSolicitante: 'Estudiante' });
    componente.tiposAnexos = [{ nombre: 'Formato', descripcion: '', formato: 'pdf', obligatoriedad: true }];
    componente.cambiarProcesoConsejo(componente.nuevoTipoSolicitud, 'uuid-ca');
    encargados();
    expect(componente.encargadosConsejoOptions.map(o => o.label)).toEqual(['Ana Ruiz (Funcionario)', 'Luis Paz (Funcionario Académico)']);
    componente.nuevoTipoSolicitud.uuidFuncionario = 'aca-1';
    (componente as any).guardarTipoSolicitud();
    const crear = http.expectOne(`${api}/tipos/solicitudes`);
    expect(crear.request.body.uuidFuncionario).toBe('aca-1');
    expect(crear.request.body.procesoAcademicoUuid).toBe('uuid-ca');
    crear.flush({});
    http.expectOne(req => req.url.startsWith(`${api}/tipos/solicitudes/paginado`)).flush({ content: [], totalElements: 0 });

    Object.assign(componente.nuevoTipoSolicitud, { nombre: 'Otro tipo', seccion: 'Asuntos pregrado', perfilSolicitante: 'Estudiante', uuidFuncionario: 'fun-1' });
    componente.tiposAnexos = [{ nombre: 'Formato', descripcion: '', formato: 'pdf', obligatoriedad: true }];
    (componente as any).guardarTipoSolicitud();
    const sinProceso = http.expectOne(`${api}/tipos/solicitudes`);
    expect('procesoAcademicoUuid' in JSON.parse(JSON.stringify(sinProceso.request.body))).toBeFalse();
    sinProceso.flush({});
    http.expectOne(req => req.url.startsWith(`${api}/tipos/solicitudes/paginado`)).flush({ content: [], totalElements: 0 });
  });

  it('al cambiar de proceso conserva al Funcionario de Julián y quita al académico', () => {
    cargarInicio();
    const formulario: any = { uuidFuncionario: 'fun-1' };
    componente.cambiarProcesoConsejo(formulario, 'uuid-ca');
    encargados();
    expect(formulario.uuidFuncionario).toBe('fun-1');
    formulario.uuidFuncionario = 'aca-1';
    componente.cambiarProcesoConsejo(formulario, '');
    expect(formulario.procesoAcademicoUuid).toBe('');
    expect(formulario.uuidFuncionario).toBeNull();
  });

  it('un segundo enlace muestra el error del backend', () => {
    cargarInicio();
    componente.abrirDialogCrearTipoSolicitud();
    Object.assign(componente.nuevoTipoSolicitud, { nombre: 'Segundo enlace', seccion: 'Asuntos pregrado', perfilSolicitante: 'Estudiante', uuidFuncionario: 'fun-1', procesoAcademicoUuid: 'uuid-ca' });
    componente.tiposAnexos = [{ nombre: 'Formato', descripcion: '', formato: 'pdf', obligatoriedad: true }];
    (componente as any).guardarTipoSolicitud();
    http.expectOne(`${api}/tipos/solicitudes`).flush({ codigoError: 'GC-0004', mensaje: 'Ya hay un tipo de solicitud enlazado' }, { status: 500, statusText: 'Error' });
    expect(errores.handleError).toHaveBeenCalled();
  });

  it('al editar precarga el enlace y la encargada académica, y Ninguno quita el enlace', () => {
    cargarInicio();
    (componente as any).abrirModalActualizarTipoSolicitud({ uuidTipoSolicitud: 'tipo-1' });
    http.expectOne(`${api}/tipos/solicitudes/tipo-1`).flush(tipoJulian('tipo-1', null));
    http.expectOne(`${consejo}/tipo-1`).flush({ uuidTipoSolicitud: 'tipo-1', procesoAcademicoUuid: 'uuid-ca', procesoAcademicoNombre: 'Cancelación de Asignatura', encargadoAcademico: academico });
    encargados();
    expect(componente.nuevoTipoSolicitudUpdate.procesoAcademicoUuid).toBe('uuid-ca');
    expect(componente.nuevoTipoSolicitudUpdate.uuidFuncionario).toBe('aca-1');
    expect(componente.encargadoAcademicoActual).toBe('Luis Paz (Funcionario Académico)');

    componente.cambiarProcesoConsejo(componente.nuevoTipoSolicitudUpdate, '');
    componente.nuevoTipoSolicitudUpdate.uuidFuncionario = 'fun-1';
    (componente as any).actualizarTipoSolicitud();
    const actualizar = http.expectOne(`${api}/tipos/solicitudes/tipo-1`);
    expect(actualizar.request.method).toBe('PUT');
    expect(actualizar.request.body.procesoAcademicoUuid).toBe('');
    actualizar.flush({});
    http.expectOne(req => req.url.startsWith(`${api}/tipos/solicitudes/paginado`)).flush({ content: [], totalElements: 0 });
  });

  it('al editar un tipo sin enlace (204) no lo cambia si no se elige proceso', () => {
    cargarInicio();
    (componente as any).abrirModalActualizarTipoSolicitud({ uuidTipoSolicitud: 'tipo-2' });
    http.expectOne(`${api}/tipos/solicitudes/tipo-2`).flush(tipoJulian('tipo-2', julian));
    http.expectOne(`${consejo}/tipo-2`).flush(null, { status: 204, statusText: 'No Content' });
    expect(componente.nuevoTipoSolicitudUpdate.procesoAcademicoUuid).toBe('');
    expect(componente.nuevoTipoSolicitudUpdate.uuidFuncionario).toBe('fun-1');
    expect(componente.encargadoAcademicoActual).toBe('');
  });

  it('la tabla muestra al encargado académico cuando el tipo no tiene Funcionario de Julián', () => {
    cargarInicio([tipoJulian('tipo-1', null), tipoJulian('tipo-2', julian)]);
    http.expectOne(`${consejo}/tipo-1`).flush({ uuidTipoSolicitud: 'tipo-1', procesoAcademicoUuid: 'uuid-ca', procesoAcademicoNombre: 'Cancelación de Asignatura', encargadoAcademico: academico });
    expect(componente.paginatedData[0].Funcionario).toBe('Luis Paz (Funcionario Académico)');
    expect(componente.paginatedData[1].Funcionario).toBe('Ana Ruiz');
  });
});
