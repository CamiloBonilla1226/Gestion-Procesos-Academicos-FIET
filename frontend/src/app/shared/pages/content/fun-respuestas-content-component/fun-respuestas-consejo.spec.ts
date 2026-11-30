import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../../../enviroments/environment';
import { AuthService } from '../../../../core/services/auth-service';
import { FunRespuestasContentComponent } from './fun-respuestas-content-component';

describe('FunRespuestasContentComponent respuestas del Consejo', () => {
  let fixture: ComponentFixture<FunRespuestasContentComponent>;
  let componente: FunRespuestasContentComponent;
  let http: HttpTestingController;
  const api = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FunRespuestasContentComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideRouter([]),
        { provide: AuthService, useValue: { usuario$: of({ uuidUsuario: 'fun-1' }) } }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FunRespuestasContentComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    fixture.detectChanges();
    const pagina = {
      content: [
        { uuidRespuesta: 'r-1', solicitud: { uuidSolicitud: 'esp-1', nombre: 'Cancelación de asignatura', estado: 'AGREGADO EN EL ORDEN DEL DÍA' } },
        { uuidRespuesta: 'r-2', solicitud: { uuidSolicitud: 'sol-j', nombre: 'Solicitud de Julián', estado: 'AGREGADO EN EL ORDEN DEL DÍA' } }
      ],
      totalElements: 2
    };
    http.match(req => req.url.startsWith(`${api}/respuestas/paginado/funcionario`)).forEach(req => req.flush(pagina));
    http.match(`${api}/cancelaciones-asignatura/consejo/esp-1`).forEach(req => req.flush({ uuidSolicitud: 'esp-1', uuidSolicitudAcademica: 'sol-1' }));
    http.match(`${api}/cancelaciones-asignatura/consejo/sol-j`).forEach(req => req.flush(null, { status: 204, statusText: 'No Content' }));
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('en la respuesta de una espejo cambia cargar archivo por Ir al trámite', () => {
    expect(componente.paginatedData[0].uuidSolicitudAcademica).toBe('sol-1');
    expect(componente.paginatedData[1].uuidSolicitudAcademica).toBeUndefined();
    const botones = fixture.nativeElement.querySelectorAll('[data-accion="ir-al-tramite"]');
    expect(botones.length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('app-button-component[imgUrl="buttons/edit.svg"]').length).toBe(1);
  });

  it('Ir al trámite lleva a la solicitud académica', () => {
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
    componente.irAlTramiteConsejo(componente.paginatedData[0]);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/funcionario/cancelaciones-consejo/sol-1');
  });
});
