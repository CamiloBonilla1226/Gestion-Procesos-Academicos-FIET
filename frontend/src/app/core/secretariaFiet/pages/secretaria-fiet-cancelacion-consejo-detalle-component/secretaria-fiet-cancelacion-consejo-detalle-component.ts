import { Component } from '@angular/core';
import { PageComponent } from '../../../../shared/pages/page-component/page-component';
import { SideBarSecretariaFietComponent } from '../../components/side-bar-secretaria-fiet-component/side-bar-secretaria-fiet-component';
import { HeaderMainComponent } from '../../../../shared/headers/header-main-component/header-main-component';
import { BreadcrumbComponent } from '../../../../shared/breadcrumb/breadcrumb-component/breadcrumb-component';
import { SecFietConsejoDetalleSolicitudComponent } from '../../../../shared/pages/sec-fiet-consejo-detalle-solicitud-component/sec-fiet-consejo-detalle-solicitud-component';

@Component({
  selector: 'app-secretaria-fiet-cancelacion-consejo-detalle-component',
  imports: [PageComponent],
  templateUrl: './secretaria-fiet-cancelacion-consejo-detalle-component.html'
})
export class SecretariaFietCancelacionConsejoDetalleComponent {
  sidebar = SideBarSecretariaFietComponent;

  header = HeaderMainComponent;

  breadcrumb = BreadcrumbComponent;

  main = SecFietConsejoDetalleSolicitudComponent;
}
