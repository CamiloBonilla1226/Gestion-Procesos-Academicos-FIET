import { Component } from '@angular/core';
import { ContentComponent } from '../content/content-component/content-component';
import { FunConsejoSolicitudesContentComponent } from '../content/fun-consejo-solicitudes-content-component/fun-consejo-solicitudes-content-component';

@Component({
  selector: 'app-fun-consejo-solicitudes-component',
  imports: [ContentComponent],
  templateUrl: './fun-consejo-solicitudes-component.html'
})
export class FunConsejoSolicitudesComponent {
  content = FunConsejoSolicitudesContentComponent;
}
