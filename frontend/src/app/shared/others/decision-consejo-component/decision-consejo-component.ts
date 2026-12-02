import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { finalize, map, switchMap } from 'rxjs';
import { GenericDialogFormComponent } from '../../generic-dialog-form-component/generic-dialog-form-component';
import { InputSelectComponent } from '../../inputs/input-select-component/input-select-component';
import { InputTextComponent } from '../../inputs/input-text-component/input-text-component';
import { InputTextTareaComponent } from '../../inputs/input-text-tarea-component/input-text-tarea-component';
import { CancelacionAsignaturaService } from '../../../core/services/cancelacion-asignatura-service';
import { CatalogoAcademicoService } from '../../../core/services/catalogo-academico-service';
import { ErrorHandlerService } from '../../../core/services/error-handler-service';
import { ToastService } from '../../../core/services/toast-service';
import {
  AsignaturaConsejoDTORespuesta,
  RemisionConsejoDTORespuesta
} from '../../../core/models/CancelacionAsignatura/DTOResponse/RemisionConsejoDTORespuesta';
import { DecisionConsejoDTOPeticion } from '../../../core/models/CancelacionAsignatura/DTORequest/DecisionConsejoDTOPeticion';
import { DecisionAsignaturaDTOPeticion } from '../../../core/models/CancelacionAsignatura/DTORequest/DecisionAsignaturaDTOPeticion';
import { TIPOS_RESPUESTAS } from '../../../core/constantes/constantes';
import { PROCESOS_ACADEMICOS, procesoDeTipoSolicitud } from '../../../core/constantes/procesos-academicos';
import { conEncargadoActual, etiquetaDeEncargado, opcionesDeEncargado } from '../../../core/utils/encargados-consejo';
import { AMBITOS_SITUACION, OpcionSituacion, opcionesDeSituacion } from '../../../core/utils/situaciones-academicas';

const TIPO_POR_DEFECTO = 'Resolución';
const MAXIMO_CONSECUTIVO = 1000;
const MAXIMO_MENSAJE = 5000;

interface SituacionesConsejo {
  cancelar: string | null;
  nuevaMatricula: string | null;
}

export type ErroresDecisionConsejo = Partial<Record<'tipoRespuesta' | 'consecutivoFiet' | 'indicaciones' | 'encargado', string>>;

export function textoDecisionConsejo(aprobada: boolean | null | undefined): string {
  if (aprobada === true) return 'Aprobada';
  if (aprobada === false) return 'No aprobada';
  return '—';
}

@Component({
  selector: 'app-decision-consejo-component',
  imports: [GenericDialogFormComponent, InputSelectComponent, InputTextComponent, InputTextTareaComponent],
  templateUrl: './decision-consejo-component.html',
  styleUrls: ['../../pages/content/estilos-academicos.css', '../../pages/content/tabla-asignaturas.css', './decision-consejo-component.css']
})
export class DecisionConsejoComponent implements OnChanges {
  @Input({ required: true }) remision!: RemisionConsejoDTORespuesta;
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() guardada = new EventEmitter<RemisionConsejoDTORespuesta>();

  readonly tiposRespuesta = TIPOS_RESPUESTAS;
  readonly textoDecision = textoDecisionConsejo;

  decisiones: Record<string, boolean | null> = {};
  situaciones: Record<string, SituacionesConsejo> = {};
  opcionesCancelar: OpcionSituacion[] = [];
  opcionesNuevaMatricula: OpcionSituacion[] = [];
  tipoRespuesta = TIPO_POR_DEFECTO;
  consecutivoFiet = '';
  indicaciones = '';
  encargadoUuid: string | null = null;
  opcionesEncargado: { label: string; value: string }[] = [];
  errores: ErroresDecisionConsejo = {};
  enviando = false;

  constructor(
    private cancelacionAsignaturaService: CancelacionAsignaturaService,
    private catalogoAcademicoService: CatalogoAcademicoService,
    private errorHandlerService: ErrorHandlerService,
    private toastService: ToastService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['remision'] && this.remision) this.preparar();
  }

  get decidida(): boolean {
    return !!this.remision?.respuesta;
  }

  get nombreEstudiante(): string {
    return `${this.remision?.nombresEstudiante ?? ''} ${this.remision?.apellidosEstudiante ?? ''}`.trim();
  }

  get nombreEncargado(): string {
    return etiquetaDeEncargado(this.remision?.encargado) || '—';
  }

  get asignaturas(): AsignaturaConsejoDTORespuesta[] {
    return this.remision?.asignaturas ?? [];
  }

  get decididas(): number {
    return this.asignaturas.length - this.pendientes;
  }

  get hayOpcionesSituacion(): boolean {
    return this.opcionesCancelar.length > 0 || this.opcionesNuevaMatricula.length > 0;
  }

  cambiarSituacion(asignatura: AsignaturaConsejoDTORespuesta, campo: keyof SituacionesConsejo, evento: Event): void {
    const valor = (evento.target as HTMLSelectElement).value;
    const actual = this.situaciones[asignatura.asignaturaSolicitudUuid] ?? { cancelar: null, nuevaMatricula: null };
    this.situaciones = { ...this.situaciones, [asignatura.asignaturaSolicitudUuid]: { ...actual, [campo]: valor || null } };
  }

  get pendientes(): number {
    return this.asignaturas.filter(asignatura => this.decisiones[asignatura.asignaturaSolicitudUuid] == null).length;
  }

  get botonDeshabilitado(): boolean {
    return this.enviando || this.asignaturas.length === 0 || this.pendientes > 0;
  }

  decidir(asignatura: AsignaturaConsejoDTORespuesta, aprobada: boolean): void {
    if (this.enviando) return;
    this.decisiones = { ...this.decisiones, [asignatura.asignaturaSolicitudUuid]: aprobada };
  }

  cambiarVisible(visible: boolean): void {
    this.visible = visible;
    this.visibleChange.emit(visible);
  }

  guardar(): void {
    if (this.decidida || this.botonDeshabilitado) return;
    this.errores = this.validar();
    if (Object.keys(this.errores).length > 0) return;
    this.enviando = true;
    this.cancelacionAsignaturaService
      .registrarDecisionConsejo(this.remision.uuidSolicitud, this.peticion())
      .pipe(finalize(() => (this.enviando = false)))
      .subscribe({
        next: remision => {
          this.toastService.showSuccess('Operación realizada', 'La decisión del Consejo quedó registrada.');
          this.guardada.emit(remision);
          this.cambiarVisible(false);
        },
        error: err => this.errorHandlerService.handleError(err, 'Error', 'No se pudo registrar la decisión del Consejo')
      });
  }

  private preparar(): void {
    const remision = this.remision;
    this.decisiones = Object.fromEntries(this.asignaturas.map(asignatura => [asignatura.asignaturaSolicitudUuid, null]));
    this.situaciones = Object.fromEntries(this.asignaturas.map(asignatura => [asignatura.asignaturaSolicitudUuid, { cancelar: null, nuevaMatricula: null }]));
    this.tipoRespuesta = TIPO_POR_DEFECTO;
    this.consecutivoFiet = '';
    this.indicaciones = '';
    this.errores = {};
    this.encargadoUuid = remision.encargado?.uuidUsuario ?? null;
    this.opcionesEncargado = conEncargadoActual([], remision.encargado);
    if (!this.decidida) {
      this.cargarEncargados(remision);
      this.cargarSituaciones(remision);
    }
  }

  private cargarSituaciones(remision: RemisionConsejoDTORespuesta): void {
    this.catalogoAcademicoService.getSituaciones().subscribe({
      next: situaciones => {
        if (this.remision !== remision) return;
        this.opcionesCancelar = opcionesDeSituacion(situaciones, AMBITOS_SITUACION.CANCELACION);
        this.opcionesNuevaMatricula = opcionesDeSituacion(situaciones, AMBITOS_SITUACION.MATRICULA);
      },
      error: () => {
        this.opcionesCancelar = [];
        this.opcionesNuevaMatricula = [];
      }
    });
  }

  private cargarEncargados(remision: RemisionConsejoDTORespuesta): void {
    this.catalogoAcademicoService.getTiposSolicitud().pipe(
      map(tipos => (tipos ?? []).find(tipo => procesoDeTipoSolicitud(tipo.nombre) === PROCESOS_ACADEMICOS.CANCELACION_ASIGNATURA)),
      switchMap(proceso => this.catalogoAcademicoService.getEncargadosConsejo(proceso?.uuidTipoSolicitudAcademica))
    ).subscribe({
      next: encargados => {
        if (this.remision !== remision) return;
        this.opcionesEncargado = conEncargadoActual(opcionesDeEncargado(encargados), remision.encargado);
      },
      error: err => this.errorHandlerService.handleError(err, 'Error', 'No se pudieron cargar los encargados del trámite')
    });
  }

  private validar(): ErroresDecisionConsejo {
    const errores: ErroresDecisionConsejo = {};
    if (!this.tipoRespuesta) errores.tipoRespuesta = 'Se debe seleccionar el tipo de respuesta.';
    if (!this.consecutivoFiet.trim()) errores.consecutivoFiet = 'Se debe escribir el consecutivo FIET.';
    else if (this.consecutivoFiet.trim().length > MAXIMO_CONSECUTIVO) {
      errores.consecutivoFiet = `El consecutivo FIET no puede superar los ${MAXIMO_CONSECUTIVO} caracteres.`;
    }
    if (this.indicaciones.trim().length > MAXIMO_MENSAJE) {
      errores.indicaciones = `El mensaje no puede superar los ${MAXIMO_MENSAJE} caracteres.`;
    }
    if (!this.encargadoUuid) errores.encargado = 'Se debe seleccionar el encargado del trámite.';
    return errores;
  }

  private decisionDe(asignatura: AsignaturaConsejoDTORespuesta): DecisionAsignaturaDTOPeticion {
    const uuid = asignatura.asignaturaSolicitudUuid;
    const aprobada = this.decisiones[uuid] === true;
    const decision: DecisionAsignaturaDTOPeticion = { asignaturaSolicitudUuid: uuid, aprobada };
    const situaciones = this.situaciones[uuid];
    if (aprobada && situaciones?.cancelar) decision.situacionCancelarUuid = situaciones.cancelar;
    if (aprobada && situaciones?.nuevaMatricula) decision.situacionNuevaMatriculaUuid = situaciones.nuevaMatricula;
    return decision;
  }

  private peticion(): DecisionConsejoDTOPeticion {
    const consecutivo = this.consecutivoFiet.trim();
    const mensaje = this.indicaciones.trim();
    const cambiaEncargado = this.encargadoUuid !== (this.remision.encargado?.uuidUsuario ?? null);
    return {
      decisiones: this.asignaturas.map(asignatura => this.decisionDe(asignatura)),
      tipoRespuesta: this.tipoRespuesta,
      consecutivoFiet: consecutivo === '' ? null : consecutivo,
      indicaciones: mensaje === '' ? null : mensaje,
      encargadoUuid: cambiaEncargado ? this.encargadoUuid : null
    };
  }
}
