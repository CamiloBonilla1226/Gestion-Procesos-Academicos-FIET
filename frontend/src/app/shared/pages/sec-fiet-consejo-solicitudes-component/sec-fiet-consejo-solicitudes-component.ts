import { Component } from '@angular/core';
import { ContentComponent } from '../content/content-component/content-component';
import { SecFietConsejoSolicitudesContentComponent } from '../content/sec-fiet-consejo-solicitudes-content-component/sec-fiet-consejo-solicitudes-content-component';

@Component({
  selector: 'app-sec-fiet-consejo-solicitudes-component',
  imports: [ContentComponent],
  templateUrl: './sec-fiet-consejo-solicitudes-component.html'
})
export class SecFietConsejoSolicitudesComponent {
  content = SecFietConsejoSolicitudesContentComponent;
}
