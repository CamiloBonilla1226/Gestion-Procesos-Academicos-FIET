import { Component } from '@angular/core';
import { ContentComponent } from '../content/content-component/content-component';
import { SecFietConsejoDetalleSolicitudContentComponent } from '../content/sec-fiet-consejo-detalle-solicitud-content-component/sec-fiet-consejo-detalle-solicitud-content-component';

@Component({
  selector: 'app-sec-fiet-consejo-detalle-solicitud-component',
  imports: [ContentComponent],
  templateUrl: './sec-fiet-consejo-detalle-solicitud-component.html'
})
export class SecFietConsejoDetalleSolicitudComponent {
  content = SecFietConsejoDetalleSolicitudContentComponent;
}
