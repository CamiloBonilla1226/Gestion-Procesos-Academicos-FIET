package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AsignaturaConsejoDTORespuesta {
    private String codigoAsignatura;
    private String nombreAsignatura;
    private String sigla;
    private long aprobadas;
    private long noAprobadas;
    private long pendientes;
}
