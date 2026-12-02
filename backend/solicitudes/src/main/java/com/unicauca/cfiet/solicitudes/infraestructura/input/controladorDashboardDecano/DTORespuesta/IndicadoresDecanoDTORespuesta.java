package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class IndicadoresDecanoDTORespuesta {
    private long pendientesDecision;
    private long enConsejo;
    private long radicadas;
    private long cerradas;
    private long aprobadas;
    private BigDecimal tasaAprobacion;
}
