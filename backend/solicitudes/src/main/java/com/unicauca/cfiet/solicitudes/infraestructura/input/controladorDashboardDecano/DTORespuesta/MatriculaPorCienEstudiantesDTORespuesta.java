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
public class MatriculaPorCienEstudiantesDTORespuesta {
    private String sigla;
    private String nombrePrograma;
    private long cancelaciones;
    private long estudiantes;
    private BigDecimal tasa;
}
