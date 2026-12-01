package com.unicauca.cfiet.solicitudes.aplicacion.output;

import java.math.BigDecimal;

import com.unicauca.cfiet.solicitudes.dominio.modelos.HistorialSolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResultadoAsignaturaSolicitud;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudAcademica;

import java.util.List;
import java.util.Map;
import java.util.Set;

public interface SolicitudAcademicaGatewayIntPuerto {

    SolicitudAcademica getPorUuid(String uuidSolicitudAcademica);

    String getUltimoRadicado(String prefijo);

    String getRadicadoEnCurso(String uuidEstudiante, String uuidTipoSolicitudAcademica, List<String> etapasFinales);

    List<SolicitudAcademica> getPorEstudiante(String uuidEstudiante);

    List<SolicitudAcademica> getPorFuncionarioAcademico(String uuidFuncionarioAcademico);

    List<SolicitudAcademica> getTodas();

    List<SolicitudAcademica> getAtendidasPorSecretaria();

    SolicitudAcademica crear(SolicitudAcademica solicitud, HistorialSolicitudAcademica historial);

    SolicitudAcademica actualizarEtapa(SolicitudAcademica solicitud, HistorialSolicitudAcademica historial);

    void guardarAjusteFormato(String uuidSolicitudAcademica, BigDecimal ajusteXmm, BigDecimal ajusteYmm);

    Map<String, String> getUltimaAccion(List<String> uuidsSolicitud, List<String> acciones);

    Set<String> getConAsignaturaNoAprobadaPorDecano(List<String> uuidsSolicitud);

    Map<String, List<ResultadoAsignaturaSolicitud>> getResultadosAsignaturas(List<String> uuidsSolicitud);
}
