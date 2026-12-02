package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class SolicitudesPorProgramaProcesoDTORespuesta {
    private String sigla;
    private String nombrePrograma;
    private long matricula;
    private long asignatura;
    private long supletorio;
}
