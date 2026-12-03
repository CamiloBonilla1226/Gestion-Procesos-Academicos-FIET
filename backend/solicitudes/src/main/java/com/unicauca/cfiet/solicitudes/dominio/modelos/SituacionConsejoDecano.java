package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SituacionConsejoDecano {
    private String codigo;
    private String nombre;
    private long aprobadas;
    private long noAprobadas;
    private long pendientes;
}
