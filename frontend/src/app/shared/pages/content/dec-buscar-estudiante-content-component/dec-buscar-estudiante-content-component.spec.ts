import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../../../enviroments/environment';
import { GoogleChartsService } from '../../../graficas/google-charts-service';
import { EstudianteDTORespuesta } from '../../../../core/models/Estudiante/DTOResponse/EstudianteDTORespuesta';
import { DecBuscarEstudianteContentComponent } from './dec-buscar-estudiante-content-component';

describe('DecBuscarEstudianteContentComponent', () => {
  const uuid = '4d2206e9-ca62-4dfa-816a-04894fe8c139';
  const estudiante = {
    uuidUsuario: uuid,
    nombres: 'Ana',
    apellidos: 'Pérez',
    codigoEstudiantil: '104619021',
    programaAcademico: 'Ingeniería de Sistemas',
    semestre: '6'
  } as EstudianteDTORespuesta;
  let fixture: ComponentFixture<DecBuscarEstudianteContentComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DecBuscarEstudianteContentComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ estudiante: uuid }) } } },
        { provide: GoogleChartsService, useValue: { esNavegador: () => false, cargar: () => Promise.resolve(null) } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(DecBuscarEstudianteContentComponent);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('abre el estudiante que llega en la ruta con su busqueda y sus solicitudes', () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/estudiantes/${uuid}`).flush(estudiante);

    const busqueda = http.expectOne(r => r.url === `${environment.apiUrl}/estudiantes/filtro`);
    expect(busqueda.request.params.get('codigo')).toBe('104619021');
    busqueda.flush({ content: [estudiante], totalElements: 1 });
    http.expectOne(`${environment.apiUrl}/dashboard-decano/estudiantes/${uuid}/solicitudes`).flush([
      {
        uuidSolicitudAcademica: 's-1', radicado: '2026-CA-0001', proceso: 'ASIGNATURA', etiqueta: 'Respondida', etapaCodigo: 'RECHAZADA',
        fechaRadicacion: '2026-03-02T10:15:00', fechaCierre: '2026-03-20T08:00:00', visibleParaDecano: true
      }
    ]);
    fixture.detectChanges();

    const html: HTMLElement = fixture.nativeElement;
    expect(html.querySelector('[data-ficha-estudiante]')?.textContent).toContain('Ana Pérez');
    expect(html.querySelector('[data-radicado="2026-CA-0001"]')?.textContent).toContain('No aprobada');
  });
});
