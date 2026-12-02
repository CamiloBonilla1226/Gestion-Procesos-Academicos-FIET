import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../../../enviroments/environment';
import { GoogleChartsService } from '../../../graficas/google-charts-service';
import { EstadisticasDecanoDTORespuesta } from '../../../../core/models/DashboardDecano/DTOResponse/EstadisticasDecanoDTORespuesta';
import { DecDashboardContentComponent, fechaLocal } from './dec-dashboard-content-component';

@Component({ template: '' })
class VacioComponent {}

describe('DecDashboardContentComponent', () => {
  let fixture: ComponentFixture<DecDashboardContentComponent>;
  let http: HttpTestingController;

  const estadisticas: EstadisticasDecanoDTORespuesta = {
    indicadores: { pendientesDecision: 3, enConsejo: 2, radicadas: 14, cerradas: 8, aprobadas: 6, tasaAprobacion: 75 },
    porProgramaYProceso: [{ sigla: 'PIS', nombrePrograma: 'Ingeniería de Sistemas', matricula: 2, asignatura: 9, supletorio: 3 }],
    matriculaPorCienEstudiantes: [{ sigla: 'PIS', nombrePrograma: 'Ingeniería de Sistemas', cancelaciones: 1, estudiantes: 50, tasa: 2 }],
    resultadoPorPrograma: [{ sigla: 'PIS', nombrePrograma: 'Ingeniería de Sistemas', aprobadas: 6, noAprobadas: 2 }],
    topAsignaturasCanceladas: [],
    situacionMatriculaCanceladas: [],
    asignaturasConsejo: []
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DecDashboardContentComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'decano/solicitudes', component: VacioComponent },
          { path: 'decano/solicitudes-consejo', component: VacioComponent }
        ]),
        { provide: GoogleChartsService, useValue: { esNavegador: () => true, cargar: () => new Promise(() => {}) } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(DecDashboardContentComponent);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta las estadisticas con los filtros por defecto y muestra las tarjetas', async () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/catalogos-academicos/programas`).flush([]);

    const req = http.expectOne(r => r.url === `${environment.apiUrl}/dashboard-decano/estadisticas`);
    const hoy = new Date();
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('fechaInicio')).toBe(`${hoy.getFullYear()}-01-01`);
    expect(req.request.params.get('fechaFin')).toBe(fechaLocal(hoy));
    expect(req.request.params.has('uuidProgramaAcademico')).toBeFalse();
    expect(req.request.params.has('proceso')).toBeFalse();
    req.flush(estadisticas);
    fixture.detectChanges();

    const html: HTMLElement = fixture.nativeElement;
    expect(html.querySelector('[data-aviso="borrado"]')?.textContent).toContain('borrado por rango');
    expect(html.querySelector('[data-indicador="radicadas"]')?.textContent).toContain('14');
    expect(html.querySelector('[data-indicador="tasa"]')?.textContent).toContain('75,0 %');
    expect(html.querySelectorAll('app-grafica-google-component').length).toBe(6);

    (html.querySelector('[data-indicador="pendientes"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/decano/solicitudes');
  });
});
