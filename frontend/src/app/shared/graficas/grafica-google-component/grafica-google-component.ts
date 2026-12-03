import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, ViewChild } from '@angular/core';
import { GoogleChartsService } from '../google-charts-service';

export type TipoGraficaGoogle = 'ColumnChart' | 'BarChart' | 'PieChart' | 'Table' | 'Timeline';

type EstadoGrafica = 'cargando' | 'lista' | 'sin-datos' | 'error';

@Component({
  selector: 'app-grafica-google-component',
  templateUrl: './grafica-google-component.html',
  styleUrl: './grafica-google-component.css'
})
export class GraficaGoogleComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) tipo!: TipoGraficaGoogle;

  @Input() datos: any[][] = [];

  @Input() opciones: Record<string, any> = {};

  @Input() alto = 320;

  @Input() tituloSinDatos = 'Sin información para mostrar';

  @Input() textoSinDatos = 'No se registra información para los filtros aplicados.';

  @Output() seleccion = new EventEmitter<number>();

  @ViewChild('lienzo') lienzo?: ElementRef<HTMLDivElement>;

  estado: EstadoGrafica = 'cargando';

  private google: any = null;

  private espera: ReturnType<typeof setTimeout> | null = null;

  constructor(private googleCharts: GoogleChartsService) {}

  ngAfterViewInit(): void {
    if (!this.googleCharts.esNavegador()) return;
    this.googleCharts.cargar()
      .then(google => {
        this.google = google;
        this.dibujar();
      })
      .catch(() => (this.estado = 'error'));
  }

  ngOnChanges(): void {
    if (this.google) this.dibujar();
  }

  ngOnDestroy(): void {
    if (this.espera) clearTimeout(this.espera);
  }

  @HostListener('window:resize')
  alCambiarTamanio(): void {
    if (!this.google) return;
    if (this.espera) clearTimeout(this.espera);
    this.espera = setTimeout(() => this.dibujar(), 200);
  }

  private dibujar(): void {
    const contenedor = this.lienzo?.nativeElement;
    if (!contenedor) return;
    if (!this.datos || this.datos.length < 2) {
      contenedor.innerHTML = '';
      this.estado = 'sin-datos';
      return;
    }
    this.estado = 'lista';
    try {
      const tabla = this.google.visualization.arrayToDataTable(this.datos);
      const grafica = new this.google.visualization[this.tipo](contenedor);
      this.google.visualization.events.addListener(grafica, 'select', () => this.alSeleccionar(grafica));
      grafica.draw(tabla, { height: this.alto, ...this.opciones });
    } catch {
      contenedor.innerHTML = '';
      this.estado = 'error';
    }
  }

  private alSeleccionar(grafica: any): void {
    const fila = grafica.getSelection()?.[0]?.row;
    if (typeof fila === 'number') this.seleccion.emit(fila);
  }
}
