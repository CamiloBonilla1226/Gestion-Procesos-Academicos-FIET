import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../enviroments/environment';
import { AnexosViewComponent } from './anexos-view-component';
import { ErrorHandlerService } from '../../../core/services/error-handler-service';

describe('AnexosViewComponent visualizar', () => {
  it('cada anexo tiene Visualizar y lo abre en una pestana nueva sin descargarlo', () => {
    TestBed.configureTestingModule({
      imports: [AnexosViewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ErrorHandlerService, useValue: jasmine.createSpyObj('ErrorHandlerService', ['handleError']) }]
    });
    const http = TestBed.inject(HttpTestingController);
    const ventana = { closed: false, close: jasmine.createSpy('close'), location: { href: '' } };
    spyOn(window, 'open').and.returnValue(ventana as unknown as Window);
    const fixture = TestBed.createComponent(AnexosViewComponent);
    fixture.componentRef.setInput('anexos', [{ uuidAnexo: 'a-1', nombre: 'Formato firmado', urlAnexo: '/api/x/solicitudes/anexos/s/f.pdf' }]);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('.btn-visualizar') as HTMLButtonElement;
    expect(boton.getAttribute('title')).toBe('Visualizar');
    expect(fixture.nativeElement.querySelector('.btn-descargar')).not.toBeNull();
    boton.click();
    const req = http.expectOne(`${environment.domain}api/x/solicitudes/anexos/s/f.pdf`);
    req.flush(new Blob(['%PDF'], { type: 'application/pdf' }));
    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(ventana.location.href).toContain('blob:');
    http.verify();
  });
});
