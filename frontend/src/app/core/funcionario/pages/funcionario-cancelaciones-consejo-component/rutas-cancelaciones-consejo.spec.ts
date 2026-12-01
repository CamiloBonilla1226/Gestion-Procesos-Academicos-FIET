import { RenderMode } from '@angular/ssr';
import { routes } from '../../../../app.routes';
import { serverRoutes } from '../../../../app.routes.server';
import { AuthGuard } from '../../../auth/guards/auth-guard';
import { RoleGuard } from '../../../auth/guards/role-guard';
import { FuncionarioCancelacionesConsejoComponent } from './funcionario-cancelaciones-consejo-component';
import { FuncionarioCancelacionConsejoDetalleComponent } from '../funcionario-cancelacion-consejo-detalle-component/funcionario-cancelacion-consejo-detalle-component';

function ruta(path: string) {
  return routes.find(r => r.path === path)!;
}

describe('Rutas de Cancelaciones del Consejo del Funcionario', () => {
  it('la bandeja y el detalle son solo del rol Funcionario y cargan diferido', async () => {
    const bandeja = ruta('funcionario/cancelaciones-consejo');
    const detalle = ruta('funcionario/cancelaciones-consejo/:uuid');
    for (const r of [bandeja, detalle]) {
      expect(r.canActivate).toEqual([AuthGuard, RoleGuard]);
      expect(r.data?.['roles']).toEqual(['Funcionario']);
      expect(r.component).toBeUndefined();
    }
    expect(await (bandeja.loadComponent as () => Promise<unknown>)()).toBe(FuncionarioCancelacionesConsejoComponent);
    expect(await (detalle.loadComponent as () => Promise<unknown>)()).toBe(FuncionarioCancelacionConsejoDetalleComponent);
  });

  it('el detalle se renderiza en el cliente', () => {
    const indice = serverRoutes.findIndex(r => r.path === 'funcionario/cancelaciones-consejo/:uuid');
    expect(indice).toBeGreaterThanOrEqual(0);
    expect(serverRoutes[indice].renderMode).toBe(RenderMode.Client);
    expect(indice).toBeLessThan(serverRoutes.findIndex(r => r.path === '**'));
  });
});
