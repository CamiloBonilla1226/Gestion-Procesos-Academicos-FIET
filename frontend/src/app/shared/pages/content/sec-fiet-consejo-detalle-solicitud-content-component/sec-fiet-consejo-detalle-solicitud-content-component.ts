import { Component } from '@angular/core';
import { DetalleSolicitudAcademicaComponent } from '../detalle-solicitud-academica-component/detalle-solicitud-academica-component';
import { RUTA_TRAMITE_CONSEJO_SECRETARIA } from '../../../../core/utils/encargados-consejo';

@Component({
  selector: 'app-sec-fiet-consejo-detalle-solicitud-content-component',
  imports: [DetalleSolicitudAcademicaComponent],
  templateUrl: './sec-fiet-consejo-detalle-solicitud-content-component.html'
})
export class SecFietConsejoDetalleSolicitudContentComponent {
  readonly rutaBase = RUTA_TRAMITE_CONSEJO_SECRETARIA;
}
