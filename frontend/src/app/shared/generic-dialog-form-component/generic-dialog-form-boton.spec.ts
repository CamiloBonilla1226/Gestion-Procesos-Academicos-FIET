import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { GenericDialogFormComponent } from './generic-dialog-form-component';

describe('GenericDialogFormComponent boton oculto y deshabilitado', () => {
  function crear(entradas: Record<string, unknown>) {
    TestBed.configureTestingModule({ imports: [GenericDialogFormComponent], providers: [provideNoopAnimations()] });
    const fixture = TestBed.createComponent(GenericDialogFormComponent);
    fixture.componentRef.setInput('visible', true);
    for (const [nombre, valor] of Object.entries(entradas)) fixture.componentRef.setInput(nombre, valor);
    fixture.detectChanges();
    let guardados = 0;
    fixture.componentInstance.save.subscribe(() => guardados++);
    return { fixture, guardados: () => guardados };
  }

  function boton(): HTMLButtonElement | null {
    return document.querySelector('[data-boton-dialogo] button');
  }

  it('sin las entradas nuevas el boton se ve habilitado como antes', () => {
    const { guardados } = crear({});
    expect(boton()?.disabled).toBeFalse();
    boton()!.click();
    expect(guardados()).toBe(1);
  });

  it('con botonDeshabilitado el boton no guarda', () => {
    const { guardados } = crear({ botonDeshabilitado: true });
    expect(boton()?.disabled).toBeTrue();
    boton()!.click();
    expect(guardados()).toBe(0);
  });

  it('con mostrarBoton en falso no pinta el boton', () => {
    crear({ mostrarBoton: false, textoCancelar: 'Cerrar' });
    expect(boton()).toBeNull();
    expect(document.querySelector('[data-boton-cancelar]')).not.toBeNull();
  });
});
