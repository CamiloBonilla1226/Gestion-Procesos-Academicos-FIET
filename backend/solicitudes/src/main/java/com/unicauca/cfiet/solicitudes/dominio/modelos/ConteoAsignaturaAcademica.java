package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConteoAsignaturaAcademica {
    private String codigoAsignatura;
    private String nombreAsignatura;
    private String sigla;
    private String codigoEtapa;
    private Boolean aprobadaPorDecano;
    private long cantidad;
}
