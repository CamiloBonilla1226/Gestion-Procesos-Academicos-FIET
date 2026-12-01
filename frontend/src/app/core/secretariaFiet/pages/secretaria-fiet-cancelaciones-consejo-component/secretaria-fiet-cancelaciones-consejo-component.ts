import { Component } from '@angular/core';
import { PageComponent } from '../../../../shared/pages/page-component/page-component';
import { SideBarSecretariaFietComponent } from '../../components/side-bar-secretaria-fiet-component/side-bar-secretaria-fiet-component';
import { HeaderMainComponent } from '../../../../shared/headers/header-main-component/header-main-component';
import { BreadcrumbComponent } from '../../../../shared/breadcrumb/breadcrumb-component/breadcrumb-component';
import { SecFietConsejoSolicitudesComponent } from '../../../../shared/pages/sec-fiet-consejo-solicitudes-component/sec-fiet-consejo-solicitudes-component';

@Component({
  selector: 'app-secretaria-fiet-cancelaciones-consejo-component',
  imports: [PageComponent],
  templateUrl: './secretaria-fiet-cancelaciones-consejo-component.html'
})
export class SecretariaFietCancelacionesConsejoComponent {
  sidebar = SideBarSecretariaFietComponent;

  header = HeaderMainComponent;

  breadcrumb = BreadcrumbComponent;

  main = SecFietConsejoSolicitudesComponent;
}
