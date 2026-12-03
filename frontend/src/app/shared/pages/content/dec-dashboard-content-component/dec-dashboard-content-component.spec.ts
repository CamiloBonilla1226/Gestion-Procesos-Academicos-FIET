import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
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
    situacionMatriculaCanceladas: [
      { codigo: 'R1', nombre: 'Cursada por primera vez', cantidad: 48 },
      { codigo: 'R2', nombre: '(R2) Cursada por segunda vez', cantidad: 2 }
    ],
    consejoPorSituacion: [
      { codigo: 'R2', nombre: '(R2) Cursada por segunda vez', aprobadas: 3, noAprobadas: 1, pendientes: 1 },
      { codigo: 'R3', nombre: '(R3) Cursada por tercera vez', aprobadas: 0, noAprobadas: 2, pendientes: 0 }
    ]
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
    expect(html.querySelector('[data-aviso="borrado"]')).toBeNull();
    expect(html.querySelector('[data-indicador="radicadas"]')?.textContent).toContain('14');
    expect(html.querySelector('[data-indicador="tasa"]')?.textContent).toContain('75,0 %');
    expect(html.querySelectorAll('app-grafica-google-component').length).toBe(5);

    const leyenda = html.querySelectorAll('[data-leyenda="situaciones"] li');
    expect(leyenda.length).toBe(2);
    expect(leyenda[0].textContent).toContain('Cursada por primera vez');
    expect(leyenda[0].textContent).toContain('48');
    expect(leyenda[0].textContent).toContain('96,0 %');
    expect(leyenda[1].textContent).toContain('4,0 %');

    const consejo = html.querySelector('[data-grafica="consejo"]');
    expect(consejo?.querySelector('[data-consejo="remitidas"]')?.textContent).toContain('7');
    expect(consejo?.querySelector('[data-consejo="tasa"]')?.textContent).toContain('50,0 %');
    expect(consejo?.querySelector('[data-consejo="pendientes"]')?.textContent).toContain('1');

    expect(html.querySelector('[data-indicador="pendientes"]')?.tagName).toBe('DIV');
    expect(html.querySelectorAll('[data-seccion="tarjetas"] button, [data-seccion="tarjetas"] a').length).toBe(0);
  });

  function consultar(filtros: { fechaInicio: string; fechaFin: string; programa: string; proceso: string }, respuesta: EstadisticasDecanoDTORespuesta) {
    fixture.componentInstance.filtros = filtros;
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/catalogos-academicos/programas`).flush([
      { uuidProgramaAcademico: 'p-pis', nombre: 'Ingeniería de Sistemas', sigla: 'PIS' }
    ]);
    http.expectOne(r => r.url === `${environment.apiUrl}/dashboard-decano/estadisticas`).flush(respuesta);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('sin datos explica el periodo, el programa y el proceso aplicados', () => {
    const vacio: EstadisticasDecanoDTORespuesta = {
      ...estadisticas,
      porProgramaYProceso: [{ sigla: 'PIS', nombrePrograma: 'Ingeniería de Sistemas', matricula: 0, asignatura: 0, supletorio: 0 }],
      resultadoPorPrograma: [{ sigla: 'PIS', nombrePrograma: 'Ingeniería de Sistemas', aprobadas: 0, noAprobadas: 0 }],
      situacionMatriculaCanceladas: [],
      consejoPorSituacion: []
    };
    const componente = consultar({ fechaInicio: '2026-01-01', fechaFin: '2026-03-15', programa: 'p-pis', proceso: 'TODOS' }, vacio);

    expect(componente.porProgramaYProceso.datos).toEqual([]);
    expect(componente.porProgramaYProceso.mensaje).toBe('No se registran solicitudes radicadas en el programa Ingeniería de Sistemas (PIS) '
      + 'entre el 1 de enero de 2026 y el 15 de marzo de 2026. Para consultar información, amplíe el rango de fechas o modifique los filtros aplicados.');
    expect(componente.resultadoPorPrograma.mensaje).toContain('No se registran solicitudes cerradas en el programa Ingeniería de Sistemas (PIS)');
    expect(componente.resultadoPorPrograma.mensaje).toContain('respuesta final');
    expect(componente.situaciones.mensaje).toContain('No se registran asignaturas con cancelación aprobada');
    expect(componente.consejoPorSituacion.mensaje).toContain('No se registran asignaturas remitidas al Consejo de Facultad');

    const consejo: HTMLElement | null = fixture.nativeElement.querySelector('[data-grafica="consejo"]');
    expect(consejo).not.toBeNull();
    expect(consejo?.querySelector('[data-consejo="remitidas"]')).toBeNull();
    expect(consejo?.querySelector('app-grafica-google-component')).not.toBeNull();
  });

  it('con otro proceso explica que las graficas de asignatura no aplican', () => {
    const componente = consultar({ fechaInicio: '2026-01-01', fechaFin: '2026-12-31', programa: 'TODOS', proceso: 'MATRICULA' },
      { ...estadisticas, situacionMatriculaCanceladas: [], consejoPorSituacion: [] });

    for (const grafica of [componente.topCanceladas, componente.situaciones, componente.consejoPorSituacion]) {
      expect(grafica.mensaje).toContain('corresponde únicamente al proceso de cancelación de asignatura');
      expect(grafica.mensaje).toContain('«Cancelación de matrícula»');
    }
    expect(componente.porProgramaYProceso.mensaje).toContain('solicitudes radicadas de cancelación de matrícula entre el 1 de enero de 2026');
    expect(fixture.nativeElement.querySelector('[data-grafica="consejo"] [data-consejo="remitidas"]')).toBeNull();
  });

  it('las graficas de barras muestran el detalle de toda la categoria al pasar el mouse', () => {
    const componente = consultar({ fechaInicio: '2026-01-01', fechaFin: '2026-12-31', programa: 'TODOS', proceso: 'TODOS' }, estadisticas);

    for (const grafica of [componente.porProgramaYProceso, componente.resultadoPorPrograma, componente.consejoPorSituacion]) {
      expect(grafica.opciones['focusTarget']).toBe('category');
    }
  });
});
