import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';

export const URL_GOOGLE_CHARTS = 'https://www.gstatic.com/charts/loader.js';

export const PAQUETES_GOOGLE_CHARTS = ['corechart', 'table', 'timeline'];

@Injectable({
  providedIn: 'root'
})
export class GoogleChartsService {
  private carga: Promise<any> | null = null;

  constructor(@Inject(PLATFORM_ID) private plataforma: object, @Inject(DOCUMENT) private documento: Document) {}

  esNavegador(): boolean {
    return isPlatformBrowser(this.plataforma);
  }

  cargar(): Promise<any> {
    if (!this.esNavegador()) return Promise.reject(new Error('Google Charts solo se carga en el navegador'));
    if (!this.carga) {
      this.carga = this.cargarScript()
        .then(google => this.cargarPaquetes(google))
        .catch(error => {
          this.carga = null;
          throw error;
        });
    }
    return this.carga;
  }

  private cargarScript(): Promise<any> {
    const ventana = this.documento.defaultView as any;
    if (ventana?.google?.charts) return Promise.resolve(ventana.google);
    return new Promise((resolve, reject) => {
      const script = this.documento.createElement('script');
      script.src = URL_GOOGLE_CHARTS;
      script.async = true;
      script.onload = () => ventana?.google?.charts ? resolve(ventana.google) : reject(new Error('Google Charts no disponible'));
      script.onerror = () => {
        script.remove();
        reject(new Error('No se pudo cargar Google Charts'));
      };
      this.documento.head.appendChild(script);
    });
  }

  private cargarPaquetes(google: any): Promise<any> {
    return new Promise((resolve, reject) => {
      try {
        google.charts.load('current', { packages: PAQUETES_GOOGLE_CHARTS, language: 'es' });
        google.charts.setOnLoadCallback(() => resolve(google));
      } catch (error) {
        reject(error);
      }
    });
  }
}
