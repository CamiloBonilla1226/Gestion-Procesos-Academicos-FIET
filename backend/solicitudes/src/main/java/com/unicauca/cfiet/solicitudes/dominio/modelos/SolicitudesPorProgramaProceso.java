package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SolicitudesPorProgramaProceso {
    private String sigla;
    private String nombrePrograma;
    private long matricula;
    private long asignatura;
    private long supletorio;
}
