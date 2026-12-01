import { Component } from '@angular/core';
import { BandejaSolicitudesAcademicasComponent } from '../bandeja-solicitudes-academicas-component/bandeja-solicitudes-academicas-component';
import { RUTA_TRAMITE_CONSEJO_FUNCIONARIO } from '../../../../core/utils/encargados-consejo';

@Component({
  selector: 'app-fun-consejo-solicitudes-content-component',
  imports: [BandejaSolicitudesAcademicasComponent],
  templateUrl: './fun-consejo-solicitudes-content-component.html'
})
export class FunConsejoSolicitudesContentComponent {
  readonly rutaBase = RUTA_TRAMITE_CONSEJO_FUNCIONARIO;
}
