package com.unicauca.cfiet.solicitudes.aplicacion.output;

import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoAsignaturaAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionMatricula;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSolicitudesAcademicas;
import com.unicauca.cfiet.solicitudes.dominio.modelos.FiltroEstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RegistroSolicitudEstudiante;

import java.util.List;
import java.util.Map;

public interface EstadisticasDecanoGatewayIntPuerto {

    long contarRadicadasEnEtapa(String codigoEtapa, String uuidProgramaAcademico, String nombreTipo);

    List<ConteoSolicitudesAcademicas> contarRadicadas(FiltroEstadisticasDecano filtro);

    Map<String, Long> contarEstudiantesPorPrograma();

    List<ConteoAsignaturaAcademica> contarAsignaturasSolicitadas(FiltroEstadisticasDecano filtro);

    List<ConteoSituacionMatricula> contarSituacionesAprobadasPorDecano(FiltroEstadisticasDecano filtro, String codigoEtapa);

    List<ConteoSituacionConsejo> contarSituacionesRemitidasConsejo(FiltroEstadisticasDecano filtro);

    boolean existeEstudiante(String uuidEstudiante);

    List<RegistroSolicitudEstudiante> getSolicitudesRadicadasEstudiante(String uuidEstudiante);
}
