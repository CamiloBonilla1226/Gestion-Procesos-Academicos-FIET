package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IndicadoresDecano {
    private long pendientesDecision;
    private long enConsejo;
    private long radicadas;
    private long cerradas;
    private long aprobadas;
    private BigDecimal tasaAprobacion;
}
