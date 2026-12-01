import { Component } from '@angular/core';
import { ContentComponent } from '../content/content-component/content-component';
import { FunConsejoDetalleSolicitudContentComponent } from '../content/fun-consejo-detalle-solicitud-content-component/fun-consejo-detalle-solicitud-content-component';

@Component({
  selector: 'app-fun-consejo-detalle-solicitud-component',
  imports: [ContentComponent],
  templateUrl: './fun-consejo-detalle-solicitud-component.html'
})
export class FunConsejoDetalleSolicitudComponent {
  content = FunConsejoDetalleSolicitudContentComponent;
}
