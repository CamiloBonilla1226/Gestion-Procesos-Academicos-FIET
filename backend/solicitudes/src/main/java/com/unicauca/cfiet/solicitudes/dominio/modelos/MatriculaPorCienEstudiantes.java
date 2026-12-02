package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatriculaPorCienEstudiantes {
    private String sigla;
    private String nombrePrograma;
    private long cancelaciones;
    private long estudiantes;
    private BigDecimal tasa;
}
