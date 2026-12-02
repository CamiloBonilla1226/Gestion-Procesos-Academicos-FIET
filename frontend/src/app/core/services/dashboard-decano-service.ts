import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../enviroments/environment';
import { EstadisticasDecanoDTORespuesta } from '../models/DashboardDecano/DTOResponse/EstadisticasDecanoDTORespuesta';
import { SolicitudEstudianteDecanoDTORespuesta } from '../models/DashboardDecano/DTOResponse/SolicitudEstudianteDecanoDTORespuesta';
import { armarParametros } from '../utils/parametros-http';

export interface FiltrosEstadisticasDecano {
  fechaInicio: string;
  fechaFin: string;
  uuidProgramaAcademico?: string | null;
  proceso?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardDecanoService {
  private url = `${environment.apiUrl}/dashboard-decano`;

  constructor(private http: HttpClient) {}

  getEstadisticas(filtros: FiltrosEstadisticasDecano): Observable<EstadisticasDecanoDTORespuesta> {
    const params = armarParametros({
      fechaInicio: filtros.fechaInicio,
      fechaFin: filtros.fechaFin,
      uuidProgramaAcademico: filtros.uuidProgramaAcademico,
      proceso: filtros.proceso
    });
    return this.http.get<EstadisticasDecanoDTORespuesta>(`${this.url}/estadisticas`, { params });
  }

  getSolicitudesEstudiante(uuidEstudiante: string): Observable<SolicitudEstudianteDecanoDTORespuesta[]> {
    return this.http.get<SolicitudEstudianteDecanoDTORespuesta[]>(`${this.url}/estudiantes/${uuidEstudiante}/solicitudes`);
  }
}
