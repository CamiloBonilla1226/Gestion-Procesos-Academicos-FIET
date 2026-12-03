import { Component, ElementRef, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { TableGenericComponent, TableHeader } from '../../../table-generic-component/table-generic-component';
import { Paginator } from '../../../paginator/paginator';
import { SimpleButtonComponent } from '../../../buttons/simple-button-component/simple-button-component';
import { InputTextComponent } from '../../../inputs/input-text-component/input-text-component';
import { EstudianteService } from '../../../../core/services/estudiante-service';
import { DashboardDecanoService } from '../../../../core/services/dashboard-decano-service';
import { ErrorHandlerService } from '../../../../core/services/error-handler-service';
import { EstudianteDTORespuesta } from '../../../../core/models/Estudiante/DTOResponse/EstudianteDTORespuesta';
import { SolicitudEstudianteDecanoDTORespuesta } from '../../../../core/models/DashboardDecano/DTOResponse/SolicitudEstudianteDecanoDTORespuesta';
import { TAMANIO_PAGINA_ADMINISTRACION, TIPOS_SOLICITUD_ACADEMICA } from '../../../../core/constantes/procesos-academicos';
import { textoProceso } from '../../../../core/utils/formato';
import { totalDePaginas } from '../../../../core/utils/usuarios-academicos';
import { COLORES_PROCESO } from '../dec-dashboard-content-component/colores-dashboard';

const NOMBRES_PROCESO: Record<string, string> = {
  MATRICULA: TIPOS_SOLICITUD_ACADEMICA.CANCELACION_MATRICULA,
  ASIGNATURA: TIPOS_SOLICITUD_ACADEMICA.CANCELACION_ASIGNATURA,
  SUPLETORIO: TIPOS_SOLICITUD_ACADEMICA.EXAMEN_SUPLETORIO
};

export const SIN_SOLICITUDES = 'El estudiante no registra solicitudes radicadas ante el Funcionario Académico.';

export const PARAMETRO_ESTUDIANTE = 'estudiante';

interface FilaSolicitud {
  indice: number;
  radicado: string;
  proceso: string;
  color: string;
  estado: string;
  radicacion: string;
  cierre: string;
  visible: boolean;
}

export function estadoSolicitud(etapaCodigo: string | null | undefined): string {
  if (etapaCodigo === 'APROBADA') return 'Aprobada';
  if (etapaCodigo === 'RECHAZADA') return 'No aprobada';
  return 'Pendiente';
}

export function nombreProceso(codigo: string): string {
  return textoProceso(NOMBRES_PROCESO[codigo] ?? codigo);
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
  imports: [TableGenericComponent, Paginator, SimpleButtonComponent, InputTextComponent],
  templateUrl: './dec-buscar-estudiante-content-component.html',
  styleUrls: ['../estilos-academicos.css', './dec-buscar-estudiante-content-component.css']
})
export class DecBuscarEstudianteContentComponent implements OnInit {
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

  filasSolicitudes: FilaSolicitud[] = [];

  private desplazarAlCargar = false;

  constructor(
    private estudianteService: EstudianteService,
    private dashboardService: DashboardDecanoService,
    private errorHandler: ErrorHandlerService,
    private router: Router,
    private route: ActivatedRoute,
    private elemento: ElementRef<HTMLElement>
  ) {}

  ngOnInit(): void {
    const uuid = this.route.snapshot.queryParamMap.get(PARAMETRO_ESTUDIANTE);
    if (uuid) {
      this.desplazarAlCargar = true;
      this.abrirEstudiante(uuid);
    }
  }

  abrirEstudiante(uuid: string): void {
    this.cargandoSolicitudes = true;
    this.estudianteService.getEstudiante(uuid).subscribe({
      next: estudiante => {
        this.filtro = { nombre: '', apellido: '', codigo: estudiante.codigoEstudiantil ?? '' };
        this.buscar();
        this.estudiante = estudiante;
        this.cargarSolicitudes();
      },
      error: err => {
        this.cargandoSolicitudes = false;
        this.errorHandler.handleError(err, 'Consulta de solicitudes por estudiante', 'No se pudo cargar la información del estudiante');
      }
    });
  }

  private desplazar(): void {
    if (typeof window === 'undefined') return;
    setTimeout(() => this.elemento.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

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
          this.errorHandler.handleError(err, 'Consulta de solicitudes por estudiante', 'No se pudieron cargar los estudiantes');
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
    this.filasSolicitudes = [];
    this.dashboardService
      .getSolicitudesEstudiante(this.estudiante.uuidUsuario)
      .pipe(finalize(() => (this.cargandoSolicitudes = false)))
      .subscribe({
        next: solicitudes => {
          this.solicitudes = solicitudes ?? [];
          this.armarFilas();
          if (this.desplazarAlCargar) {
            this.desplazarAlCargar = false;
            this.desplazar();
          }
        },
        error: err => {
          this.errorSolicitudes = true;
          this.errorHandler.handleError(err, 'Consulta de solicitudes por estudiante', 'No se pudieron cargar las solicitudes del estudiante');
        }
      });
  }

  abrirSolicitud(indice: number): void {
    const solicitud = this.solicitudes[indice];
    if (!solicitud) return;
    if (!solicitud.visibleParaDecano) {
      this.avisoSeleccion = `El detalle de la solicitud ${solicitud.radicado} no está disponible porque no ha sido remitida al Decano.`;
      return;
    }
    this.router.navigate(['/decano/solicitudes', solicitud.uuidSolicitudAcademica]);
  }

  get iniciales(): string {
    const e = this.estudiante;
    if (!e) return '';
    return `${e.nombres?.trim()[0] ?? ''}${e.apellidos?.trim()[0] ?? ''}`.toUpperCase();
  }

  get abiertas(): number {
    return this.solicitudes.filter(solicitud => !solicitud.fechaCierre).length;
  }

  private armarFilas(): void {
    this.filasSolicitudes = this.solicitudes.map((solicitud, indice) => {
      const radicacion = aFecha(solicitud.fechaRadicacion);
      const cierre = aFecha(solicitud.fechaCierre);
      return {
        indice,
        radicado: solicitud.radicado,
        proceso: nombreProceso(solicitud.proceso),
        color: COLORES_PROCESO[solicitud.proceso as keyof typeof COLORES_PROCESO] ?? '#9AA0A6',
        estado: estadoSolicitud(solicitud.etapaCodigo),
        radicacion: radicacion ? fechaCorta(radicacion) : '—',
        cierre: cierre ? fechaCorta(cierre) : '—',
        visible: solicitud.visibleParaDecano
      };
    });
  }
}
