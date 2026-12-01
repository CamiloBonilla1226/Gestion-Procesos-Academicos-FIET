import { Component } from '@angular/core';
import { PageComponent } from '../../../../shared/pages/page-component/page-component';
import { SideBarFuncionarioComponent } from '../../components/side-bar-funcionario-component/side-bar-funcionario-component';
import { HeaderMainComponent } from '../../../../shared/headers/header-main-component/header-main-component';
import { BreadcrumbComponent } from '../../../../shared/breadcrumb/breadcrumb-component/breadcrumb-component';
import { FunConsejoSolicitudesComponent } from '../../../../shared/pages/fun-consejo-solicitudes-component/fun-consejo-solicitudes-component';

@Component({
  selector: 'app-funcionario-cancelaciones-consejo-component',
  imports: [PageComponent],
  templateUrl: './funcionario-cancelaciones-consejo-component.html'
})
export class FuncionarioCancelacionesConsejoComponent {
  sidebar = SideBarFuncionarioComponent;

  header = HeaderMainComponent;

  breadcrumb = BreadcrumbComponent;

  main = FunConsejoSolicitudesComponent;
}
