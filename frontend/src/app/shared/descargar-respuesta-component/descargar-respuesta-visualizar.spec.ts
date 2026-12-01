import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/environment';
import { DescargarRespuestaComponent } from './descargar-respuesta-component';
import { ErrorHandlerService } from '../../core/services/error-handler-service';

describe('DescargarRespuestaComponent visualizar', () => {
  it('la respuesta tiene Visualizar y si la consulta falla cierra la pestana y avisa', () => {
    const errores = jasmine.createSpyObj('ErrorHandlerService', ['handleError']);
    TestBed.configureTestingModule({
      imports: [DescargarRespuestaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ErrorHandlerService, useValue: errores }]
    });
    const http = TestBed.inject(HttpTestingController);
    const ventana = { closed: false, close: jasmine.createSpy('close'), location: { href: '' } };
    spyOn(window, 'open').and.returnValue(ventana as unknown as Window);
    const fixture = TestBed.createComponent(DescargarRespuestaComponent);
    fixture.componentRef.setInput('urlRespuesta', '/api/x/respuestas/r-1/resolucion.pdf');
    fixture.componentRef.setInput('nombreArchivo', 'resolucion.pdf');
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.btn-visualizar') as HTMLButtonElement).click();
    http.expectOne(`${environment.domain}api/x/respuestas/r-1/resolucion.pdf`).flush(new Blob(['x']), { status: 500, statusText: 'Error' });
    expect(ventana.close).toHaveBeenCalled();
    expect(errores.handleError).toHaveBeenCalled();
    http.verify();
  });
});
