import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { finalize } from 'rxjs';
import { GenericDialogFormComponent } from '../../generic-dialog-form-component/generic-dialog-form-component';
import { InputTextTareaComponent } from '../../inputs/input-text-tarea-component/input-text-tarea-component';
import { CancelacionAsignaturaService } from '../../../core/services/cancelacion-asignatura-service';
import { ErrorHandlerService } from '../../../core/services/error-handler-service';
import { ToastService } from '../../../core/services/toast-service';
import { RemisionConsejoDTORespuesta } from '../../../core/models/CancelacionAsignatura/DTOResponse/RemisionConsejoDTORespuesta';
import { DevolucionConsejoDTORespuesta } from '../../../core/models/CancelacionAsignatura/DTOResponse/DevolucionConsejoDTORespuesta';
import { errorDeTexto } from '../../../core/utils/validaciones-academicas';

const MAXIMO_MOTIVO = 500;
const ETAPA_EN_REVISION_CONSEJO = 'EN_REVISION_CONSEJO';

export function remisionDevolvible(remision: RemisionConsejoDTORespuesta | null | undefined): boolean {
  return !!remision && !remision.ordenDelDia && !remision.respuesta && remision.etapaCodigo === ETAPA_EN_REVISION_CONSEJO;
}

@Component({
  selector: 'app-devolucion-consejo-component',
  imports: [GenericDialogFormComponent, InputTextTareaComponent],
  templateUrl: './devolucion-consejo-component.html',
  styleUrls: ['../../pages/content/estilos-academicos.css', '../decision-consejo-component/decision-consejo-component.css']
})
export class DevolucionConsejoComponent implements OnChanges {
  @Input({ required: true }) remision!: RemisionConsejoDTORespuesta;
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() devuelta = new EventEmitter<DevolucionConsejoDTORespuesta>();

  readonly maximoMotivo = MAXIMO_MOTIVO;

  motivo = '';
  error: string | null = null;
  enviando = false;

  constructor(
    private cancelacionAsignaturaService: CancelacionAsignaturaService,
    private errorHandlerService: ErrorHandlerService,
    private toastService: ToastService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['remision']) {
      this.motivo = '';
      this.error = null;
    }
  }

  get nombreEstudiante(): string {
    return `${this.remision?.nombresEstudiante ?? ''} ${this.remision?.apellidosEstudiante ?? ''}`.trim();
  }

  get asignaturas(): string {
    return (this.remision?.asignaturas ?? []).map(asignatura => `${asignatura.codigoAsignatura} ${asignatura.nombreAsignatura}`).join(', ');
  }

  cambiarVisible(visible: boolean): void {
    this.visible = visible;
    this.visibleChange.emit(visible);
  }

  devolver(): void {
    if (this.enviando) return;
    this.error = errorDeTexto(this.motivo, MAXIMO_MOTIVO, true, 'El motivo de la devolución');
    if (this.error) return;
    this.enviando = true;
    this.cancelacionAsignaturaService
      .devolverConsejo(this.remision.uuidSolicitud, { motivo: this.motivo.trim() })
      .pipe(finalize(() => (this.enviando = false)))
      .subscribe({
        next: devolucion => {
          this.toastService.showSuccess('Operación realizada', `La solicitud ${devolucion.radicado} volvió al Funcionario Académico.`);
          this.devuelta.emit(devolucion);
          this.cambiarVisible(false);
        },
        error: err => this.errorHandlerService.handleError(err, 'Error', 'No se pudo devolver la solicitud al Funcionario Académico')
      });
  }
}
