package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class SituacionConsejoDTORespuesta {
    private String codigo;
    private String nombre;
    private long aprobadas;
    private long noAprobadas;
    private long pendientes;
}
