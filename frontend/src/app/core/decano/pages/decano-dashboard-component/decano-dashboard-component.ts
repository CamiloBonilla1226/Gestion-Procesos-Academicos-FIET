import { Component } from '@angular/core';
import { PageComponent } from '../../../../shared/pages/page-component/page-component';
import { SideBarDecanoComponent } from '../../components/side-bar-decano-component/side-bar-decano-component';
import { HeaderMainComponent } from '../../../../shared/headers/header-main-component/header-main-component';
import { BreadcrumbComponent } from '../../../../shared/breadcrumb/breadcrumb-component/breadcrumb-component';
import { DecDashboardComponent } from '../../../../shared/pages/dec-dashboard-component/dec-dashboard-component';

@Component({
  selector: 'app-decano-dashboard-component',
  imports: [PageComponent],
  templateUrl: './decano-dashboard-component.html'
})
export class DecanoDashboardComponent {
  sidebar = SideBarDecanoComponent;

  header = HeaderMainComponent;

  breadcrumb = BreadcrumbComponent;

  main = DecDashboardComponent;
}
