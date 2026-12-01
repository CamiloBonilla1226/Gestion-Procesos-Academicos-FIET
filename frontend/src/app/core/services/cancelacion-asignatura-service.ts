import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { parsearErrorBlob } from '../utils/descargas';
import { environment } from '../../../enviroments/environment';
import { ObservacionDTOPeticion } from '../models/CancelacionMatricula/DTORequest/ObservacionDTOPeticion';
import { AprobacionCancelacionAsignaturaDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/AprobacionCancelacionAsignaturaDTOPeticion';
import { RadicacionCancelacionAsignaturaDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/RadicacionCancelacionAsignaturaDTOPeticion';
import { RemisionCancelacionAsignaturaDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/RemisionCancelacionAsignaturaDTOPeticion';
import { RespuestaCancelacionAsignaturaDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/RespuestaCancelacionAsignaturaDTOPeticion';
import { ProgramacionResolucionDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/ProgramacionResolucionDTOPeticion';
import { NotificacionResolucionDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/NotificacionResolucionDTORespuesta';
import { PlantillaNotificacionResolucionDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/PlantillaNotificacionResolucionDTORespuesta';
import { CancelacionAsignaturaDetalleDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/CancelacionAsignaturaDetalleDTORespuesta';
import { FormularioCancelacionAsignaturaDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/FormularioCancelacionAsignaturaDTORespuesta';
import { RadicacionCancelacionAsignaturaDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/RadicacionCancelacionAsignaturaDTORespuesta';
import { BorradorResolucionDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/BorradorResolucionDTORespuesta';
import { RemisionConsejoDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/RemisionConsejoDTORespuesta';
import { EncargadoConsejoDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/EncargadoConsejoDTOPeticion';
import { DecisionConsejoDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/DecisionConsejoDTOPeticion';
import { DevolucionConsejoDTOPeticion } from '../models/CancelacionAsignatura/DTORequest/DevolucionConsejoDTOPeticion';
import { DevolucionConsejoDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/DevolucionConsejoDTORespuesta';
import { RemisionSecretariaDTORespuesta } from '../models/CancelacionAsignatura/DTOResponse/RemisionSecretariaDTORespuesta';
import {
  BorradorResolucionDTOPeticion,
  BorradoresResolucionDTOPeticion
} from '../models/CancelacionAsignatura/DTORequest/BorradorResolucionDTOPeticion';

@Injectable({
  providedIn: 'root'
})
export class CancelacionAsignaturaService {
  private url = `${environment.apiUrl}/cancelaciones-asignatura`;

  constructor(private http: HttpClient) {}

  getFormulario(): Observable<FormularioCancelacionAsignaturaDTORespuesta> {
    return this.http.get<FormularioCancelacionAsignaturaDTORespuesta>(`${this.url}/formulario`);
  }

  radicar(peticion: RadicacionCancelacionAsignaturaDTOPeticion): Observable<RadicacionCancelacionAsignaturaDTORespuesta> {
    return this.http.post<RadicacionCancelacionAsignaturaDTORespuesta>(`${this.url}`, this.armarFormDataRadicacion(peticion));
  }

  getDetalle(uuidSolicitud: string): Observable<CancelacionAsignaturaDetalleDTORespuesta> {
    return this.http.get<CancelacionAsignaturaDetalleDTORespuesta>(`${this.url}/${uuidSolicitud}`);
  }

  rechazarPorFuncionario(
    uuidSolicitud: string,
    peticion: ObservacionDTOPeticion
  ): Observable<CancelacionAsignaturaDetalleDTORespuesta> {
    return this.http.post<CancelacionAsignaturaDetalleDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/rechazar`, peticion);
  }

  remitirADecano(
    uuidSolicitud: string,
    peticion: RemisionCancelacionAsignaturaDTOPeticion
  ): Observable<CancelacionAsignaturaDetalleDTORespuesta> {
    return this.http.post<CancelacionAsignaturaDetalleDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/remitir`, peticion);
  }

  remitirAConsejo(
    uuidSolicitud: string,
    peticion: RemisionCancelacionAsignaturaDTOPeticion
  ): Observable<CancelacionAsignaturaDetalleDTORespuesta> {
    return this.http.post<CancelacionAsignaturaDetalleDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/remitir-consejo`, peticion);
  }

  remitirASecretaria(uuidSolicitud: string, archivo: File, observacion: string | null): Observable<RemisionSecretariaDTORespuesta> {
    const formData = new FormData();
    formData.append('archivo', archivo, archivo.name);
    if (observacion) formData.append('observacion', observacion);
    return this.http.post<RemisionSecretariaDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/remitir-secretaria`, formData);
  }

  enviarRespuesta(
    uuidSolicitud: string,
    peticion?: RespuestaCancelacionAsignaturaDTOPeticion
  ): Observable<CancelacionAsignaturaDetalleDTORespuesta> {
    return this.http.post<CancelacionAsignaturaDetalleDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/responder`, peticion ?? null);
  }

  aprobarPorDecano(
    uuidSolicitud: string,
    peticion: AprobacionCancelacionAsignaturaDTOPeticion
  ): Observable<CancelacionAsignaturaDetalleDTORespuesta> {
    return this.http.post<CancelacionAsignaturaDetalleDTORespuesta>(`${this.url}/${uuidSolicitud}/decano/aprobar`, peticion);
  }

  rechazarPorDecano(
    uuidSolicitud: string,
    peticion: ObservacionDTOPeticion
  ): Observable<CancelacionAsignaturaDetalleDTORespuesta> {
    return this.http.post<CancelacionAsignaturaDetalleDTORespuesta>(`${this.url}/${uuidSolicitud}/decano/rechazar`, peticion);
  }

  getPlantillaNotificacion(uuidSolicitud: string): Observable<PlantillaNotificacionResolucionDTORespuesta> {
    return this.http.get<PlantillaNotificacionResolucionDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/notificacion/plantilla`);
  }

  getNotificacion(uuidSolicitud: string): Observable<NotificacionResolucionDTORespuesta | null> {
    return this.http.get<NotificacionResolucionDTORespuesta | null>(`${this.url}/${uuidSolicitud}/funcionario/notificacion`);
  }

  reprogramarNotificacion(
    uuidSolicitud: string,
    peticion: ProgramacionResolucionDTOPeticion
  ): Observable<NotificacionResolucionDTORespuesta> {
    return this.http.put<NotificacionResolucionDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/notificacion`, peticion);
  }

  registrarFirma(uuidSolicitud: string, archivo: File, textoDarca: string | null = null): Observable<NotificacionResolucionDTORespuesta> {
    const formData = new FormData();
    formData.append('archivo', archivo, archivo.name);
    if (textoDarca !== null) formData.append('textoDarca', textoDarca);
    return this.http.post<NotificacionResolucionDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/notificacion/firma`, formData);
  }

  reintentarNotificacion(uuidSolicitud: string): Observable<NotificacionResolucionDTORespuesta> {
    return this.http.post<NotificacionResolucionDTORespuesta>(`${this.url}/${uuidSolicitud}/funcionario/notificacion/reintentar`, null);
  }

  getBorradoresResolucion(uuidSolicitud: string, peticion: BorradoresResolucionDTOPeticion): Observable<BorradorResolucionDTORespuesta[]> {
    return this.http.post<BorradorResolucionDTORespuesta[]>(`${this.url}/${uuidSolicitud}/funcionario/resoluciones/borradores`, peticion);
  }

  generarResolucion(uuidSolicitud: string, borrador: BorradorResolucionDTOPeticion): Observable<Blob> {
    return this.http
      .post(`${this.url}/${uuidSolicitud}/funcionario/resoluciones/pdf`, borrador, { responseType: 'blob' })
      .pipe(parsearErrorBlob());
  }

  getRemisionConsejo(uuidSolicitud: string): Observable<RemisionConsejoDTORespuesta | null> {
    return this.http.get<RemisionConsejoDTORespuesta | null>(`${this.url}/consejo/${uuidSolicitud}`);
  }

  reasignarEncargadoConsejo(uuidSolicitud: string, peticion: EncargadoConsejoDTOPeticion): Observable<RemisionConsejoDTORespuesta> {
    return this.http.put<RemisionConsejoDTORespuesta>(`${this.url}/consejo/${uuidSolicitud}/encargado`, peticion);
  }

  registrarDecisionConsejo(uuidSolicitud: string, peticion: DecisionConsejoDTOPeticion): Observable<RemisionConsejoDTORespuesta> {
    return this.http.post<RemisionConsejoDTORespuesta>(`${this.url}/consejo/${uuidSolicitud}/decision`, peticion);
  }

  devolverConsejo(uuidSolicitud: string, peticion: DevolucionConsejoDTOPeticion): Observable<DevolucionConsejoDTORespuesta> {
    return this.http.post<DevolucionConsejoDTORespuesta>(`${this.url}/consejo/${uuidSolicitud}/devolver`, peticion);
  }

  private armarFormDataRadicacion(peticion: RadicacionCancelacionAsignaturaDTOPeticion): FormData {
    const formData = new FormData();
    formData.append('motivo', peticion.motivo);
    for (const uuidAsignaturaMatriculada of peticion.asignaturas) {
      formData.append('asignaturas', uuidAsignaturaMatriculada);
    }
    for (const soporte of peticion.soportes) {
      formData.append('soporte', soporte, soporte.name);
    }
    return formData;
  }
}
