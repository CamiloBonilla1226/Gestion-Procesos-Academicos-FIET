package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConteoSolicitudesAcademicas {
    private String uuidProgramaAcademico;
    private String nombreTipo;
    private String codigoEtapa;
    private long cantidad;
}
