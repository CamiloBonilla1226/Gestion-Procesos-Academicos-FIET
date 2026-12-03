package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConteoSituacionConsejo {
    private String codigo;
    private String nombre;
    private String codigoEtapa;
    private Boolean aprobadaPorDecano;
    private long cantidad;
}
