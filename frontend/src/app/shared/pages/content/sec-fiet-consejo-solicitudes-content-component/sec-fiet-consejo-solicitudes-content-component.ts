import { Component } from '@angular/core';
import { BandejaSolicitudesAcademicasComponent } from '../bandeja-solicitudes-academicas-component/bandeja-solicitudes-academicas-component';
import { RUTA_TRAMITE_CONSEJO_SECRETARIA } from '../../../../core/utils/encargados-consejo';

@Component({
  selector: 'app-sec-fiet-consejo-solicitudes-content-component',
  imports: [BandejaSolicitudesAcademicasComponent],
  templateUrl: './sec-fiet-consejo-solicitudes-content-component.html'
})
export class SecFietConsejoSolicitudesContentComponent {
  readonly rutaBase = RUTA_TRAMITE_CONSEJO_SECRETARIA;
}
