import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { TableGenericComponent, TableHeader } from '../../../table-generic-component/table-generic-component';
import { Paginator } from '../../../paginator/paginator';
import { SimpleButtonComponent } from '../../../buttons/simple-button-component/simple-button-component';
import { InputTextComponent } from '../../../inputs/input-text-component/input-text-component';
import { GraficaGoogleComponent } from '../../../graficas/grafica-google-component/grafica-google-component';
import { EstudianteService } from '../../../../core/services/estudiante-service';
import { DashboardDecanoService } from '../../../../core/services/dashboard-decano-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { EstudianteDTORespuesta } from '../../../../core/models/Estudiante/DTOResponse/EstudianteDTORespuesta';
import { SolicitudEstudianteDecanoDTORespuesta } from '../../../../core/models/DashboardDecano/DTOResponse/SolicitudEstudianteDecanoDTORespuesta';
import { TAMANIO_PAGINA_ADMINISTRACION, TIPOS_SOLICITUD_ACADEMICA } from '../../../../core/constantes/procesos-academicos';
import { totalDePaginas } from '../../../../core/utils/usuarios-academicos';
import { COLORES_PROCESO } from '../dec-dashboard-content-component/colores-dashboard';

const NOMBRES_PROCESO: Record<string, string> = {
  MATRICULA: TIPOS_SOLICITUD_ACADEMICA.CANCELACION_MATRICULA,
  ASIGNATURA: TIPOS_SOLICITUD_ACADEMICA.CANCELACION_ASIGNATURA,
  SUPLETORIO: TIPOS_SOLICITUD_ACADEMICA.EXAMEN_SUPLETORIO
};

export const SIN_SOLICITUDES = 'El estudiante no tiene solicitudes que hayan llegado al Funcionario Académico';

interface Grafica {
  datos: any[][];
  opciones: Record<string, any>;
  alto: number;
}

export function nombreProceso(codigo: string): string {
  return NOMBRES_PROCESO[codigo] ?? codigo;
}

export function fechaCorta(fecha: Date): string {
  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${fecha.getFullYear()}`;
}

function aFecha(valor: string | null): Date | null {
  if (!valor) return null;
  const fecha = new Date(valor);
  return isNaN(fecha.getTime()) ? null : fecha;
}

@Component({
  selector: 'app-dec-buscar-estudiante-content-component',
  imports: [TableGenericComponent, Paginator, SimpleButtonComponent, InputTextComponent, GraficaGoogleComponent],
  templateUrl: './dec-buscar-estudiante-content-component.html',
  styleUrls: ['../estilos-academicos.css', './dec-buscar-estudiante-content-component.css']
})
export class DecBuscarEstudianteContentComponent {
  readonly encabezados: TableHeader[] = [
    { title: 'Código estudiantil' },
    { title: 'Nombres' },
    { title: 'Apellidos' },
    { title: 'Programa' },
    { title: 'Semestre' }
  ];

  readonly sinSolicitudes = SIN_SOLICITUDES;

  filtro = { nombre: '', apellido: '', codigo: '' };

  buscado = false;

  buscando = false;

  errorBusqueda = false;

  estudiantes: EstudianteDTORespuesta[] = [];

  filas: Record<string, string>[] = [];

  paginaActual = 1;

  totalPaginas = 1;

  totalElementos = 0;

  estudiante: EstudianteDTORespuesta | null = null;

  solicitudes: SolicitudEstudianteDecanoDTORespuesta[] = [];

  cargandoSolicitudes = false;

  errorSolicitudes = false;

  avisoSeleccion = '';

  tabla: Grafica = { datos: [], opciones: {}, alto: 0 };

  linea: Grafica = { datos: [], opciones: {}, alto: 0 };

  constructor(
    private estudianteService: EstudianteService,
    private dashboardService: DashboardDecanoService,
    private errorHandler: ErrorHandlerService,
    private router: Router
  ) {}

  buscar(): void {
    this.paginaActual = 1;
    this.cargarEstudiantes();
  }

  cambiarPagina(pagina: number): void {
    this.paginaActual = pagina;
    this.cargarEstudiantes();
  }

  cargarEstudiantes(): void {
    if (this.buscando) return;
    this.buscando = true;
    this.buscado = true;
    this.errorBusqueda = false;
    this.estudianteService
      .getEstudiantesFiltrados(
        { nombre: this.filtro.nombre.trim(), apellido: this.filtro.apellido.trim(), codigo: this.filtro.codigo.trim() },
        this.paginaActual - 1,
        TAMANIO_PAGINA_ADMINISTRACION
      )
      .pipe(finalize(() => (this.buscando = false)))
      .subscribe({
        next: pagina => {
          this.estudiantes = pagina.content ?? [];
          this.totalElementos = pagina.totalElements ?? 0;
          this.totalPaginas = totalDePaginas(this.totalElementos, TAMANIO_PAGINA_ADMINISTRACION);
          this.filas = this.estudiantes.map(e => ({
            uuid: e.uuidUsuario,
            'Código estudiantil': e.codigoEstudiantil,
            'Nombres': e.nombres,
            'Apellidos': e.apellidos,
            'Programa': e.programaAcademico,
            'Semestre': e.semestre
          }));
        },
        error: err => {
          this.estudiantes = [];
          this.filas = [];
          this.errorBusqueda = true;
          this.errorHandler.handleError(err, 'Buscar estudiante', 'No se pudieron cargar los estudiantes');
        }
      });
  }

  elegir(fila: Record<string, string>): void {
    const estudiante = this.estudiantes.find(e => e.uuidUsuario === fila['uuid']);
    if (!estudiante) return;
    this.estudiante = estudiante;
    this.cargarSolicitudes();
  }

  cargarSolicitudes(): void {
    if (!this.estudiante) return;
    this.cargandoSolicitudes = true;
    this.errorSolicitudes = false;
    this.avisoSeleccion = '';
    this.solicitudes = [];
    this.dashboardService
      .getSolicitudesEstudiante(this.estudiante.uuidUsuario)
      .pipe(finalize(() => (this.cargandoSolicitudes = false)))
      .subscribe({
        next: solicitudes => {
          this.solicitudes = solicitudes ?? [];
          this.armarGraficas();
        },
        error: err => {
          this.errorSolicitudes = true;
          this.errorHandler.handleError(err, 'Buscar estudiante', 'No se pudieron cargar las solicitudes del estudiante');
        }
      });
  }

  abrirSolicitud(indice: number): void {
    const solicitud = this.solicitudes[indice];
    if (!solicitud) return;
    if (!solicitud.visibleParaDecano) {
      this.avisoSeleccion = `La solicitud ${solicitud.radicado} no ha pasado por el Decano; su detalle no está disponible.`;
      return;
    }
    this.router.navigate(['/decano/solicitudes', solicitud.uuidSolicitudAcademica]);
  }

  private armarGraficas(): void {
    const ahora = new Date();
    const filas = this.solicitudes.map(solicitud => {
      const radicacion = aFecha(solicitud.fechaRadicacion) ?? ahora;
      const cierre = aFecha(solicitud.fechaCierre);
      return { solicitud, radicacion, cierre };
    });
    this.tabla = {
      datos: [
        [
          { label: 'Radicado', type: 'string' },
          { label: 'Proceso', type: 'string' },
          { label: 'Estado', type: 'string' },
          { label: 'Radicación', type: 'datetime' },
          { label: 'Cierre', type: 'datetime' }
        ],
        ...filas.map(({ solicitud, radicacion, cierre }) => [
          solicitud.radicado,
          nombreProceso(solicitud.proceso),
          solicitud.etiqueta,
          { v: radicacion, f: fechaCorta(radicacion) },
          { v: cierre, f: cierre ? fechaCorta(cierre) : '—' }
        ])
      ],
      opciones: { width: '100%', allowHtml: false, sortColumn: 3, sortAscending: false },
      alto: Math.min(360, 42 + filas.length * 34)
    };
    const procesos = [...new Set(filas.map(({ solicitud }) => solicitud.proceso))];
    this.linea = {
      datos: [
        [
          { id: 'Radicado', type: 'string' },
          { id: 'Proceso', type: 'string' },
          { id: 'Inicio', type: 'datetime' },
          { id: 'Fin', type: 'datetime' }
        ],
        ...filas.map(({ solicitud, radicacion, cierre }) => {
          const fin = cierre ?? ahora;
          return [solicitud.radicado, nombreProceso(solicitud.proceso), radicacion, fin < radicacion ? radicacion : fin];
        })
      ],
      opciones: {
        timeline: { colorByRowLabel: false, showBarLabels: true },
        colors: procesos.map(proceso => COLORES_PROCESO[proceso as keyof typeof COLORES_PROCESO] ?? '#9AA0A6'),
        avoidOverlappingGridLines: false
      },
      alto: 60 + filas.length * 42
    };
  }
}
