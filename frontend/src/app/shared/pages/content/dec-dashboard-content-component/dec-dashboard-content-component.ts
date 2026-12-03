import { Component, OnInit } from '@angular/core';
import { InputDateComponent } from '../../../inputs/input-date-component/input-date-component';
import { InputSelectComponent } from '../../../inputs/input-select-component/input-select-component';
import { SimpleButtonComponent } from '../../../buttons/simple-button-component/simple-button-component';
import { GraficaGoogleComponent } from '../../../graficas/grafica-google-component/grafica-google-component';
import { CatalogoAcademicoService } from '../../../../core/services/catalogo-academico-service';
import { DashboardDecanoService } from '../../../../core/services/dashboard-decano-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { EstadisticasDecanoDTORespuesta } from '../../../../core/models/DashboardDecano/DTOResponse/EstadisticasDecanoDTORespuesta';
import { TIPOS_SOLICITUD_ACADEMICA } from '../../../../core/constantes/procesos-academicos';
import { procesoEnFrase, textoProceso } from '../../../../core/utils/formato';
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
  mensaje: string;
}

interface FiltrosAplicados {
  fechaInicio: string;
  fechaFin: string;
  programa: string | null;
  proceso: CodigoProceso | null;
}

interface ElementoLeyenda {
  nombre: string;
  cantidad: number;
  porcentaje: string;
  color: string;
}

interface ResumenConsejo {
  remitidas: number;
  aprobadas: number;
  noAprobadas: number;
  pendientes: number;
  tasa: string | null;
}

const SERIES_PROCESO: { codigo: CodigoProceso; nombre: string; campo: 'matricula' | 'asignatura' | 'supletorio' }[] = [
  { codigo: 'MATRICULA', nombre: textoProceso(TIPOS_SOLICITUD_ACADEMICA.CANCELACION_MATRICULA), campo: 'matricula' },
  { codigo: 'ASIGNATURA', nombre: textoProceso(TIPOS_SOLICITUD_ACADEMICA.CANCELACION_ASIGNATURA), campo: 'asignatura' },
  { codigo: 'SUPLETORIO', nombre: textoProceso(TIPOS_SOLICITUD_ACADEMICA.EXAMEN_SUPLETORIO), campo: 'supletorio' }
];

const TEXTO_EJE = { color: '#6E7480', fontSize: 12 };

const OPCIONES_COMUNES = {
  fontName: 'Segoe UI',
  fontSize: 12,
  backgroundColor: 'transparent',
  legend: { position: 'top', alignment: 'start', maxLines: 3, textStyle: { color: '#2C3038', fontSize: 12 } },
  tooltip: { isHtml: true, trigger: 'focus', showColorCode: true, textStyle: { fontSize: 12 } },
  bar: { groupWidth: '58%' },
  animation: { duration: 400, easing: 'out', startup: true }
};

const EJE_VALORES = {
  minValue: 0,
  format: '0',
  textStyle: TEXTO_EJE,
  gridlines: { color: '#EDEFF3' },
  minorGridlines: { count: 0 },
  baselineColor: '#E3E6EC'
};

const EJE_CATEGORIAS = { textStyle: TEXTO_EJE, gridlines: { color: 'transparent' }, baselineColor: '#E3E6EC' };

const OPCIONES_BARRAS = {
  ...OPCIONES_COMUNES,
  focusTarget: 'category'
};

const OPCIONES_BASE = {
  ...OPCIONES_BARRAS,
  chartArea: { left: 44, right: 12, top: 44, bottom: 36 },
  vAxis: EJE_VALORES,
  hAxis: EJE_CATEGORIAS
};

const OPCIONES_HORIZONTAL = {
  ...OPCIONES_BARRAS,
  chartArea: { left: '38%', right: 16, top: 44, bottom: 32 },
  hAxis: EJE_VALORES,
  vAxis: EJE_CATEGORIAS
};

export function fechaLocal(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

export function filtrosPorDefecto(hoy: Date = new Date()): FiltrosDashboard {
  return { fechaInicio: `${hoy.getFullYear()}-01-01`, fechaFin: fechaLocal(hoy), programa: TODOS, proceso: TODOS };
}

function porcentaje(parte: number, total: number): string {
  return `${(parte * 100 / total).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

function hayValores(filas: any[][]): boolean {
  return filas.some(fila => fila.slice(1).some(valor => typeof valor === 'number' && valor > 0));
}

function conEncabezado(encabezado: any[], filas: any[][]): any[][] {
  return hayValores(filas) ? [encabezado, ...filas] : [];
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function fechaEnTexto(valor: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
  if (!partes) return valor ?? '';
  return `${Number(partes[3])} de ${MESES[Number(partes[2]) - 1]} de ${partes[1]}`;
}

const NOMBRE_ASIGNATURA = textoProceso(TIPOS_SOLICITUD_ACADEMICA.CANCELACION_ASIGNATURA);

const VACIA: Grafica = { datos: [], opciones: {}, mensaje: '' };

@Component({
  selector: 'app-dec-dashboard-content-component',
  imports: [InputDateComponent, InputSelectComponent, SimpleButtonComponent, GraficaGoogleComponent, DecBuscarEstudianteContentComponent],
  templateUrl: './dec-dashboard-content-component.html',
  styleUrls: ['../estilos-academicos.css', './dec-dashboard-content-component.css']
})
export class DecDashboardContentComponent implements OnInit {
  filtros: FiltrosDashboard = filtrosPorDefecto();

  procesoAplicado = TODOS;

  aplicados: FiltrosAplicados | null = null;

  opcionesPrograma: OpcionSelect[] = [{ label: 'Todos', value: TODOS }];

  readonly opcionesProceso: OpcionSelect[] = [
    { label: 'Todos', value: TODOS },
    ...SERIES_PROCESO.map(serie => ({ label: serie.nombre, value: serie.codigo }))
  ];

  errorFiltros = '';

  cargando = false;

  errorCarga = false;

  estadisticas: EstadisticasDecanoDTORespuesta | null = null;

  porProgramaYProceso: Grafica = VACIA;

  resultadoPorPrograma: Grafica = VACIA;

  topCanceladas: Grafica = VACIA;

  situaciones: Grafica = VACIA;

  leyendaSituaciones: ElementoLeyenda[] = [];

  consejoPorSituacion: Grafica = VACIA;

  resumenConsejo: ResumenConsejo = { remitidas: 0, aprobadas: 0, noAprobadas: 0, pendientes: 0, tasa: null };

  constructor(
    private dashboardService: DashboardDecanoService,
    private catalogoService: CatalogoAcademicoService,
    private errorHandler: ErrorHandlerService
  ) {}

  ngOnInit(): void {
    this.cargarProgramas();
    this.aplicar();
  }

  get consejoAplica(): boolean {
    return this.procesoAplicado === TODOS || this.procesoAplicado === 'ASIGNATURA';
  }

  get noAprobadas(): number {
    const indicadores = this.estadisticas?.indicadores;
    return indicadores ? Math.max(0, indicadores.cerradas - indicadores.aprobadas) : 0;
  }

  get tasaAprobacion(): string | null {
    const tasa = this.estadisticas?.indicadores.tasaAprobacion;
    if (tasa === null || tasa === undefined) return null;
    return `${Number(tasa).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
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
    const consulta: FiltrosAplicados = {
      fechaInicio: this.filtros.fechaInicio,
      fechaFin: this.filtros.fechaFin,
      programa: this.valorDeFiltro(this.filtros.programa),
      proceso: this.valorDeFiltro(proceso) as CodigoProceso | null
    };
    this.dashboardService.getEstadisticas({
      fechaInicio: this.filtros.fechaInicio,
      fechaFin: this.filtros.fechaFin,
      uuidProgramaAcademico: this.valorDeFiltro(this.filtros.programa),
      proceso: this.valorDeFiltro(proceso)
    }).subscribe({
      next: estadisticas => {
        this.cargando = false;
        this.procesoAplicado = proceso ?? TODOS;
        this.aplicados = consulta;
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
      opciones: { ...OPCIONES_BASE, isStacked: true, colors: series.map(serie => COLORES_PROCESO[serie.codigo]) },
      mensaje: `No se registran solicitudes radicadas${this.textoProceso()}${this.textoPrograma()} ${this.textoPeriodo()}. `
        + 'Para consultar información, amplíe el rango de fechas o modifique los filtros aplicados.'
    };
    this.resultadoPorPrograma = {
      datos: conEncabezado(
        ['Programa', 'Aprobadas', 'No aprobadas'],
        estadisticas.resultadoPorPrograma.map(fila => [fila.sigla, fila.aprobadas, fila.noAprobadas])
      ),
      opciones: {
        ...OPCIONES_HORIZONTAL,
        chartArea: { left: 64, right: 16, top: 44, bottom: 32 },
        isStacked: 'percent',
        hAxis: { ...EJE_VALORES, ticks: [0, 0.25, 0.5, 0.75, 1], format: 'percent' },
        colors: [COLORES_RESULTADO.APROBADAS, COLORES_RESULTADO.NO_APROBADAS]
      },
      mensaje: `No se registran solicitudes cerradas${this.textoProceso()}${this.textoPrograma()} ${this.textoPeriodo()}. `
        + 'Esta gráfica solo considera las solicitudes que ya recibieron una respuesta final, aprobada o no aprobada.'
    };
    this.topCanceladas = {
      datos: conEncabezado(
        ['Asignatura', 'Cancelaciones'],
        estadisticas.topAsignaturasCanceladas.map(fila => [`${fila.codigoAsignatura} ${fila.nombreAsignatura}`, fila.cantidad])
      ),
      opciones: { ...OPCIONES_HORIZONTAL, legend: { position: 'none' }, colors: [COLORES_PROCESO.ASIGNATURA] },
      mensaje: this.mensajeSoloAsignatura()
        ?? `No se registran solicitudes de ${procesoEnFrase(NOMBRE_ASIGNATURA)}${this.textoPrograma()} ${this.textoPeriodo()}.`
    };
    const colorSituacion = (codigo: string) => COLORES_SITUACION[codigo] ?? COLORES_SITUACION['SIN_SITUACION'];
    const situacionesConDatos = estadisticas.situacionMatriculaCanceladas.filter(fila => fila.cantidad > 0);
    const totalSituaciones = situacionesConDatos.reduce((suma, fila) => suma + fila.cantidad, 0);
    this.situaciones = {
      datos: conEncabezado(['Situación', 'Asignaturas'], situacionesConDatos.map(fila => [fila.nombre, fila.cantidad])),
      opciones: {
        ...OPCIONES_COMUNES,
        pieHole: 0.62,
        pieSliceText: 'none',
        pieSliceBorderColor: '#FFFFFF',
        legend: { position: 'none' },
        chartArea: { left: 8, right: 8, top: 8, bottom: 8, width: '100%', height: '100%' },
        colors: situacionesConDatos.map(fila => colorSituacion(fila.codigo))
      },
      mensaje: this.mensajeSoloAsignatura()
        ?? `No se registran asignaturas con cancelación aprobada${this.textoPrograma()} ${this.textoPeriodo()}. `
        + `La gráfica solo incluye las asignaturas de solicitudes de ${procesoEnFrase(NOMBRE_ASIGNATURA)} que finalizaron con respuesta aprobatoria.`
    };
    this.leyendaSituaciones = situacionesConDatos.map(fila => ({
      nombre: fila.nombre,
      cantidad: fila.cantidad,
      porcentaje: porcentaje(fila.cantidad, totalSituaciones),
      color: colorSituacion(fila.codigo)
    }));
    this.armarConsejo(estadisticas);
  }

  private armarConsejo(estadisticas: EstadisticasDecanoDTORespuesta): void {
    const filas = estadisticas.consejoPorSituacion;
    const sumar = (campo: 'aprobadas' | 'noAprobadas' | 'pendientes') => filas.reduce((suma, fila) => suma + fila[campo], 0);
    const aprobadas = sumar('aprobadas');
    const noAprobadas = sumar('noAprobadas');
    const pendientes = sumar('pendientes');
    const decididas = aprobadas + noAprobadas;
    this.resumenConsejo = {
      remitidas: decididas + pendientes,
      aprobadas,
      noAprobadas,
      pendientes,
      tasa: decididas === 0 ? null : porcentaje(aprobadas, decididas)
    };
    this.consejoPorSituacion = {
      datos: conEncabezado(
        ['Situación en la matrícula', 'Aprobadas', 'No aprobadas', 'Pendientes de decisión'],
        filas.map(fila => [fila.nombre, fila.aprobadas, fila.noAprobadas, fila.pendientes])
      ),
      opciones: {
        ...OPCIONES_HORIZONTAL,
        chartArea: { left: 190, right: 16, top: 44, bottom: 32 },
        isStacked: true,
        colors: [COLORES_RESULTADO.APROBADAS, COLORES_RESULTADO.NO_APROBADAS, COLORES_RESULTADO.PENDIENTES]
      },
      mensaje: this.mensajeSoloAsignatura()
        ?? `No se registran asignaturas remitidas al Consejo de Facultad${this.textoPrograma()} ${this.textoPeriodo()}. `
        + 'Solo se contabilizan las asignaturas que el estudiante cursa en calidad de repitente.'
    };
  }

  private textoPeriodo(): string {
    const aplicados = this.aplicados;
    return aplicados ? `entre el ${fechaEnTexto(aplicados.fechaInicio)} y el ${fechaEnTexto(aplicados.fechaFin)}` : 'en el periodo seleccionado';
  }

  private textoPrograma(): string {
    const uuid = this.aplicados?.programa;
    if (!uuid) return '';
    const opcion = this.opcionesPrograma.find(programa => programa.value === uuid);
    return opcion ? ` en el programa ${opcion.label}` : ' en el programa seleccionado';
  }

  private textoProceso(): string {
    const serie = SERIES_PROCESO.find(item => item.codigo === this.aplicados?.proceso);
    return serie ? ` de ${procesoEnFrase(serie.nombre)}` : '';
  }

  private mensajeSoloAsignatura(): string | null {
    const serie = SERIES_PROCESO.find(item => item.codigo === this.aplicados?.proceso);
    if (!serie || serie.codigo === 'ASIGNATURA') return null;
    return `Esta gráfica corresponde únicamente al proceso de ${procesoEnFrase(NOMBRE_ASIGNATURA)}. `
      + `Con el filtro de proceso «${serie.nombre}» no hay información que mostrar; seleccione «Todos» o «${NOMBRE_ASIGNATURA}» para consultarla.`;
  }
}
