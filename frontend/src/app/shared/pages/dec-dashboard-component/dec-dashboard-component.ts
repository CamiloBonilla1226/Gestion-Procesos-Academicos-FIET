import { Component } from '@angular/core';
import { ContentComponent } from '../content/content-component/content-component';
import { DecDashboardContentComponent } from '../content/dec-dashboard-content-component/dec-dashboard-content-component';

@Component({
  selector: 'app-dec-dashboard-component',
  imports: [ContentComponent],
  templateUrl: './dec-dashboard-component.html'
})
export class DecDashboardComponent {
  content = DecDashboardContentComponent;
}
