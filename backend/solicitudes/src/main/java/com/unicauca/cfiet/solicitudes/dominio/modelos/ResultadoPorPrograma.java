package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResultadoPorPrograma {
    private String sigla;
    private String nombrePrograma;
    private long aprobadas;
    private long noAprobadas;
}
