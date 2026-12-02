package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class SolicitudEstudianteDecanoDTORespuesta {
    private String uuidSolicitudAcademica;
    private String radicado;
    private String proceso;
    private String etiqueta;
    private LocalDateTime fechaRadicacion;
    private LocalDateTime fechaCierre;
    private boolean visibleParaDecano;
}
