package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class EstadisticasDecanoDTORespuesta {
    private IndicadoresDecanoDTORespuesta indicadores;
    private List<SolicitudesPorProgramaProcesoDTORespuesta> porProgramaYProceso;
    private List<MatriculaPorCienEstudiantesDTORespuesta> matriculaPorCienEstudiantes;
    private List<ResultadoPorProgramaDTORespuesta> resultadoPorPrograma;
    private List<AsignaturaCanceladaDTORespuesta> topAsignaturasCanceladas;
    private List<SituacionMatriculaCanceladaDTORespuesta> situacionMatriculaCanceladas;
    private List<AsignaturaConsejoDTORespuesta> asignaturasConsejo;
}
