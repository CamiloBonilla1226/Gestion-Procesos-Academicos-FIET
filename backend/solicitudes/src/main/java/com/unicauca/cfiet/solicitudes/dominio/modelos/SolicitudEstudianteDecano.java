package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SolicitudEstudianteDecano {
    private String uuidSolicitudAcademica;
    private String radicado;
    private String proceso;
    private String etiqueta;
    private String etapaCodigo;
    private LocalDateTime fechaRadicacion;
    private LocalDateTime fechaCierre;
    private boolean visibleParaDecano;
}
