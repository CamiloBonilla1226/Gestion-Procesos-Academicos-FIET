package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AsignaturaConsejoDecano {
    private String codigoAsignatura;
    private String nombreAsignatura;
    private String sigla;
    private long aprobadas;
    private long noAprobadas;
    private long pendientes;
}
