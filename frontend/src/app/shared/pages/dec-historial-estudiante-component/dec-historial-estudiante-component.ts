import { Component } from '@angular/core';
import { ContentComponent } from '../content/content-component/content-component';
import { DecBuscarEstudianteContentComponent } from '../content/dec-buscar-estudiante-content-component/dec-buscar-estudiante-content-component';

@Component({
  selector: 'app-dec-historial-estudiante-component',
  imports: [ContentComponent],
  templateUrl: './dec-historial-estudiante-component.html'
})
export class DecHistorialEstudianteComponent {
  content = DecBuscarEstudianteContentComponent;
}
