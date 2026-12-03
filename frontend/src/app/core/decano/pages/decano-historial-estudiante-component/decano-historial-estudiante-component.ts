import { Component } from '@angular/core';
import { PageComponent } from '../../../../shared/pages/page-component/page-component';
import { SideBarDecanoComponent } from '../../components/side-bar-decano-component/side-bar-decano-component';
import { HeaderMainComponent } from '../../../../shared/headers/header-main-component/header-main-component';
import { BreadcrumbComponent } from '../../../../shared/breadcrumb/breadcrumb-component/breadcrumb-component';
import { DecHistorialEstudianteComponent } from '../../../../shared/pages/dec-historial-estudiante-component/dec-historial-estudiante-component';

@Component({
  selector: 'app-decano-historial-estudiante-component',
  imports: [PageComponent],
  templateUrl: './decano-historial-estudiante-component.html'
})
export class DecanoHistorialEstudianteComponent {
  sidebar = SideBarDecanoComponent;

  header = HeaderMainComponent;

  breadcrumb = BreadcrumbComponent;

  main = DecHistorialEstudianteComponent;
}
