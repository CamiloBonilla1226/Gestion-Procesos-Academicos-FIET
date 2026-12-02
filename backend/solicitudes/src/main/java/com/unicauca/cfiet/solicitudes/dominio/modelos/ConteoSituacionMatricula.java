package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConteoSituacionMatricula {
    private String codigo;
    private String nombre;
    private long cantidad;
}
