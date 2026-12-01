import { RenderMode } from '@angular/ssr';
import { routes } from '../../../../app.routes';
import { serverRoutes } from '../../../../app.routes.server';
import { AuthGuard } from '../../../auth/guards/auth-guard';
import { RoleGuard } from '../../../auth/guards/role-guard';
import { SecretariaFietCancelacionesConsejoComponent } from './secretaria-fiet-cancelaciones-consejo-component';
import { SecretariaFietCancelacionConsejoDetalleComponent } from '../secretaria-fiet-cancelacion-consejo-detalle-component/secretaria-fiet-cancelacion-consejo-detalle-component';

function ruta(path: string) {
  return routes.find(r => r.path === path)!;
}

describe('Rutas de Cancelaciones del Consejo de la Secretaria del Decano', () => {
  it('la bandeja y el detalle son solo de la Secretaria Decanatura FIET y cargan diferido', async () => {
    const bandeja = ruta('sec-fiet/cancelaciones-consejo');
    const detalle = ruta('sec-fiet/cancelaciones-consejo/:uuid');
    for (const r of [bandeja, detalle]) {
      expect(r.canActivate).toEqual([AuthGuard, RoleGuard]);
      expect(r.data?.['roles']).toEqual(['Secretaria Decanatura FIET']);
      expect(r.component).toBeUndefined();
    }
    expect(await (bandeja.loadComponent as () => Promise<unknown>)()).toBe(SecretariaFietCancelacionesConsejoComponent);
    expect(await (detalle.loadComponent as () => Promise<unknown>)()).toBe(SecretariaFietCancelacionConsejoDetalleComponent);
  });

  it('el detalle se renderiza en el cliente', () => {
    const indice = serverRoutes.findIndex(r => r.path === 'sec-fiet/cancelaciones-consejo/:uuid');
    expect(indice).toBeGreaterThanOrEqual(0);
    expect(serverRoutes[indice].renderMode).toBe(RenderMode.Client);
    expect(indice).toBeLessThan(serverRoutes.findIndex(r => r.path === '**'));
  });
});
