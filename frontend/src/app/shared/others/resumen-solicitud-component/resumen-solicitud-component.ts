import { Component, Input } from '@angular/core';
import { textoProceso } from '../../../core/utils/formato';
import { SolicitudAcademicaDetalleDTORespuesta } from '../../../core/models/SolicitudAcademica/DTOResponse/SolicitudAcademicaDetalleDTORespuesta';

interface FilaResumen {
  etiqueta: string;
  valor: string;
}

@Component({
  selector: 'app-resumen-solicitud-component',
  templateUrl: './resumen-solicitud-component.html',
  styleUrl: './resumen-solicitud-component.css'
})
export class ResumenSolicitudComponent {
  @Input({ required: true }) solicitud!: SolicitudAcademicaDetalleDTORespuesta;

  get filas(): FilaResumen[] {
    const estudiante = this.solicitud?.estudiante;
    const nombre = `${estudiante?.nombres ?? ''} ${estudiante?.apellidos ?? ''}`.trim();
    return [
      { etiqueta: 'Estudiante', valor: nombre },
      { etiqueta: 'Número de CC', valor: this.solicitud?.numeroDocumento ?? '' },
      { etiqueta: 'Código estudiantil', valor: this.solicitud?.codigoEstudiantil ?? estudiante?.codigoEstudiantil ?? '' },
      { etiqueta: 'Tipo de proceso', valor: textoProceso(this.solicitud?.tipoSolicitud) },
      { etiqueta: 'Número de radicado', valor: this.solicitud?.radicado ?? '' }
    ].filter(fila => fila.valor.trim() !== '');
  }
}
