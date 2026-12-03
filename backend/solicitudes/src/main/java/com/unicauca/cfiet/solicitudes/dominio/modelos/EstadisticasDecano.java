package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EstadisticasDecano {
    private IndicadoresDecano indicadores;
    private List<SolicitudesPorProgramaProceso> porProgramaYProceso;
    private List<MatriculaPorCienEstudiantes> matriculaPorCienEstudiantes;
    private List<ResultadoPorPrograma> resultadoPorPrograma;
    private List<AsignaturaCanceladaDecano> topAsignaturasCanceladas;
    private List<ConteoSituacionMatricula> situacionMatriculaCanceladas;
    private List<SituacionConsejoDecano> consejoPorSituacion;
}
