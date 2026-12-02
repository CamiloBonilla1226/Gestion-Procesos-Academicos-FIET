import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { InputDateComponent } from '../../../inputs/input-date-component/input-date-component';
import { InputSelectComponent } from '../../../inputs/input-select-component/input-select-component';
import { SimpleButtonComponent } from '../../../buttons/simple-button-component/simple-button-component';
import { GraficaGoogleComponent } from '../../../graficas/grafica-google-component/grafica-google-component';
import { CatalogoAcademicoService } from '../../../../core/services/catalogo-academico-service';
import { DashboardDecanoService } from '../../../../core/services/dashboard-decano-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { EstadisticasDecanoDTORespuesta } from '../../../../core/models/DashboardDecano/DTOResponse/EstadisticasDecanoDTORespuesta';
import { TIPOS_SOLICITUD_ACADEMICA } from '../../../../core/constantes/procesos-academicos';
import { OpcionSelect, opcionesDePrograma } from '../../../../core/utils/programas-academicos';
import { COLORES_PROCESO, COLORES_RESULTADO, COLORES_SITUACION } from './colores-dashboard';
import { DecBuscarEstudianteContentComponent } from '../dec-buscar-estudiante-content-component/dec-buscar-estudiante-content-component';

export const TODOS = 'TODOS';

type CodigoProceso = 'MATRICULA' | 'ASIGNATURA' | 'SUPLETORIO';

interface FiltrosDashboard {
  fechaInicio: string;
  fechaFin: string;
  programa: string;
  proceso: string;
}

interface Grafica {
  datos: any[][];
  opciones: Record<string, any>;
}

const SERIES_PROCESO: { codigo: CodigoProceso; nombre: string; campo: 'matricula' | 'asignatura' | 'supletorio' }[] = [
  { codigo: 'MATRICULA', nombre: TIPOS_SOLICITUD_ACADEMICA.CANCELACION_MATRICULA, campo: 'matricula' },
  { codigo: 'ASIGNATURA', nombre: TIPOS_SOLICITUD_ACADEMICA.CANCELACION_ASIGNATURA, campo: 'asignatura' },
  { codigo: 'SUPLETORIO', nombre: TIPOS_SOLICITUD_ACADEMICA.EXAMEN_SUPLETORIO, campo: 'supletorio' }
];

const OPCIONES_BASE = {
  fontName: 'inherit',
  legend: { position: 'top', maxLines: 3 },
  chartArea: { left: 60, right: 20, top: 50, bottom: 40 },
  vAxis: { minValue: 0, format: '0' }
};

const OPCIONES_HORIZONTAL = {
  fontName: 'inherit',
  legend: { position: 'top', maxLines: 3 },
  chartArea: { left: '40%', right: 20, top: 50, bottom: 40 },
  hAxis: { minValue: 0, format: '0' }
};

export function fechaLocal(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

export function filtrosPorDefecto(hoy: Date = new Date()): FiltrosDashboard {
  return { fechaInicio: `${hoy.getFullYear()}-01-01`, fechaFin: fechaLocal(hoy), programa: TODOS, proceso: TODOS };
}

function hayValores(filas: any[][]): boolean {
  return filas.some(fila => fila.slice(1).some(valor => typeof valor === 'number' && valor > 0));
}

function conEncabezado(encabezado: any[], filas: any[][]): any[][] {
  return hayValores(filas) ? [encabezado, ...filas] : [];
}

@Component({
  selector: 'app-dec-dashboard-content-component',
  imports: [InputDateComponent, InputSelectComponent, SimpleButtonComponent, GraficaGoogleComponent, DecBuscarEstudianteContentComponent],
  templateUrl: './dec-dashboard-content-component.html',
  styleUrls: ['../estilos-academicos.css', './dec-dashboard-content-component.css']
})
export class DecDashboardContentComponent implements OnInit {
  filtros: FiltrosDashboard = filtrosPorDefecto();

  procesoAplicado = TODOS;

  opcionesPrograma: OpcionSelect[] = [{ label: 'Todos', value: TODOS }];

  readonly opcionesProceso: OpcionSelect[] = [
    { label: 'Todos', value: TODOS },
    ...SERIES_PROCESO.map(serie => ({ label: serie.nombre, value: serie.codigo }))
  ];

  errorFiltros = '';

  cargando = false;

  errorCarga = false;

  estadisticas: EstadisticasDecanoDTORespuesta | null = null;

  porProgramaYProceso: Grafica = { datos: [], opciones: {} };

  matriculaPorCien: Grafica = { datos: [], opciones: {} };

  resultadoPorPrograma: Grafica = { datos: [], opciones: {} };

  topCanceladas: Grafica = { datos: [], opciones: {} };

  situaciones: Grafica = { datos: [], opciones: {} };

  asignaturasConsejo: Grafica = { datos: [], opciones: {} };

  constructor(
    private dashboardService: DashboardDecanoService,
    private catalogoService: CatalogoAcademicoService,
    private errorHandler: ErrorHandlerService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cargarProgramas();
    this.aplicar();
  }

  get mostrarConsejo(): boolean {
    return this.procesoAplicado === TODOS || this.procesoAplicado === 'ASIGNATURA';
  }

  get tasaAprobacion(): string | null {
    const tasa = this.estadisticas?.indicadores.tasaAprobacion;
    if (tasa === null || tasa === undefined) return null;
    return `${Number(tasa).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
  }

  ir(ruta: string): void {
    this.router.navigate([ruta]);
  }

  cargarProgramas(): void {
    this.catalogoService.getProgramas().subscribe({
      next: programas => (this.opcionesPrograma = [{ label: 'Todos', value: TODOS }, ...opcionesDePrograma(programas)]),
      error: err => this.errorHandler.handleError(err, 'Programas académicos', 'No se pudieron cargar los programas académicos')
    });
  }

  aplicar(): void {
    if (this.cargando) return;
    this.errorFiltros = this.validarFiltros();
    if (this.errorFiltros) return;
    this.cargando = true;
    this.errorCarga = false;
    const proceso = this.filtros.proceso;
    this.dashboardService.getEstadisticas({
      fechaInicio: this.filtros.fechaInicio,
      fechaFin: this.filtros.fechaFin,
      uuidProgramaAcademico: this.valorDeFiltro(this.filtros.programa),
      proceso: this.valorDeFiltro(proceso)
    }).subscribe({
      next: estadisticas => {
        this.cargando = false;
        this.procesoAplicado = proceso ?? TODOS;
        this.estadisticas = estadisticas;
        this.armarGraficas(estadisticas);
      },
      error: err => {
        this.cargando = false;
        this.errorCarga = true;
        this.errorHandler.handleError(err, 'Dashboard', 'No se pudieron cargar las estadísticas');
      }
    });
  }

  private validarFiltros(): string {
    const { fechaInicio, fechaFin } = this.filtros;
    if (!fechaInicio || !fechaFin) return 'La fecha de inicio y la fecha de fin son obligatorias.';
    if (fechaInicio > fechaFin) return 'La fecha de inicio no puede ser posterior a la fecha de fin.';
    return '';
  }

  private valorDeFiltro(valor: string | null): string | null {
    return !valor || valor === TODOS ? null : valor;
  }

  private armarGraficas(estadisticas: EstadisticasDecanoDTORespuesta): void {
    const series = SERIES_PROCESO.filter(serie => this.procesoAplicado === TODOS || serie.codigo === this.procesoAplicado);
    this.porProgramaYProceso = {
      datos: conEncabezado(
        ['Programa', ...series.map(serie => serie.nombre)],
        estadisticas.porProgramaYProceso.map(fila => [fila.sigla, ...series.map(serie => fila[serie.campo])])
      ),
      opciones: { ...OPCIONES_BASE, isStacked: true, colors: series.map(serie => COLORES_PROCESO[serie.codigo]) }
    };
    this.matriculaPorCien = {
      datos: conEncabezado(
        ['Programa', 'Cancelaciones por cada 100 estudiantes', { role: 'tooltip', type: 'string' }],
        estadisticas.matriculaPorCienEstudiantes.map(fila => [
          fila.sigla,
          Number(fila.tasa),
          `${fila.nombrePrograma}: ${fila.cancelaciones} cancelaciones aprobadas de ${fila.estudiantes} estudiantes (${Number(fila.tasa).toLocaleString('es-CO')})`
        ])
      ),
      opciones: {
        ...OPCIONES_HORIZONTAL,
        legend: { position: 'none' },
        chartArea: { left: 70, right: 20, top: 20, bottom: 40 },
        hAxis: { minValue: 0 },
        colors: [COLORES_PROCESO.MATRICULA]
      }
    };
    this.resultadoPorPrograma = {
      datos: conEncabezado(
        ['Programa', 'Aprobadas', 'No aprobadas'],
        estadisticas.resultadoPorPrograma.map(fila => [fila.sigla, fila.aprobadas, fila.noAprobadas])
      ),
      opciones: {
        ...OPCIONES_HORIZONTAL,
        chartArea: { left: 70, right: 20, top: 50, bottom: 40 },
        isStacked: 'percent',
        hAxis: { minValue: 0, ticks: [0, 0.25, 0.5, 0.75, 1], format: 'percent' },
        colors: [COLORES_RESULTADO.APROBADAS, COLORES_RESULTADO.NO_APROBADAS]
      }
    };
    this.topCanceladas = {
      datos: conEncabezado(
        ['Asignatura', 'Cancelaciones'],
        estadisticas.topAsignaturasCanceladas.map(fila => [`${fila.codigoAsignatura} ${fila.nombreAsignatura}`, fila.cantidad])
      ),
      opciones: { ...OPCIONES_HORIZONTAL, legend: { position: 'none' }, colors: [COLORES_PROCESO.ASIGNATURA] }
    };
    this.situaciones = {
      datos: conEncabezado(
        ['Situación', 'Asignaturas'],
        estadisticas.situacionMatriculaCanceladas.map(fila => [fila.nombre, fila.cantidad])
      ),
      opciones: {
        fontName: 'inherit',
        pieHole: 0.45,
        legend: { position: 'right' },
        chartArea: { left: 10, right: 10, top: 20, bottom: 20 },
        colors: estadisticas.situacionMatriculaCanceladas.map(fila => COLORES_SITUACION[fila.codigo] ?? COLORES_SITUACION['SIN_SITUACION'])
      }
    };
    this.asignaturasConsejo = {
      datos: conEncabezado(
        ['Asignatura', 'Aprobadas', 'No aprobadas', 'Pendientes de decisión'],
        estadisticas.asignaturasConsejo.map(fila => [`${fila.codigoAsignatura} ${fila.nombreAsignatura}`, fila.aprobadas, fila.noAprobadas, fila.pendientes])
      ),
      opciones: {
        ...OPCIONES_HORIZONTAL,
        isStacked: true,
        colors: [COLORES_RESULTADO.APROBADAS, COLORES_RESULTADO.NO_APROBADAS, COLORES_RESULTADO.PENDIENTES]
      }
    };
  }
}
