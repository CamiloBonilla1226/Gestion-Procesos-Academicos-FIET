import { Component } from '@angular/core';
import { DetalleSolicitudAcademicaComponent } from '../detalle-solicitud-academica-component/detalle-solicitud-academica-component';
import { RUTA_TRAMITE_CONSEJO_FUNCIONARIO } from '../../../../core/utils/encargados-consejo';

@Component({
  selector: 'app-fun-consejo-detalle-solicitud-content-component',
  imports: [DetalleSolicitudAcademicaComponent],
  templateUrl: './fun-consejo-detalle-solicitud-content-component.html'
})
export class FunConsejoDetalleSolicitudContentComponent {
  readonly rutaBase = RUTA_TRAMITE_CONSEJO_FUNCIONARIO;
}
