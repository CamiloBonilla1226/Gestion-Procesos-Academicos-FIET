import { Component } from '@angular/core';
import { PageComponent } from '../../../../shared/pages/page-component/page-component';
import { SideBarFuncionarioComponent } from '../../components/side-bar-funcionario-component/side-bar-funcionario-component';
import { HeaderMainComponent } from '../../../../shared/headers/header-main-component/header-main-component';
import { BreadcrumbComponent } from '../../../../shared/breadcrumb/breadcrumb-component/breadcrumb-component';
import { FunConsejoDetalleSolicitudComponent } from '../../../../shared/pages/fun-consejo-detalle-solicitud-component/fun-consejo-detalle-solicitud-component';

@Component({
  selector: 'app-funcionario-cancelacion-consejo-detalle-component',
  imports: [PageComponent],
  templateUrl: './funcionario-cancelacion-consejo-detalle-component.html'
})
export class FuncionarioCancelacionConsejoDetalleComponent {
  sidebar = SideBarFuncionarioComponent;

  header = HeaderMainComponent;

  breadcrumb = BreadcrumbComponent;

  main = FunConsejoDetalleSolicitudComponent;
}
