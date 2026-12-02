package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AsignaturaCanceladaDTORespuesta {
    private String codigoAsignatura;
    private String nombreAsignatura;
    private String sigla;
    private long cantidad;
}
