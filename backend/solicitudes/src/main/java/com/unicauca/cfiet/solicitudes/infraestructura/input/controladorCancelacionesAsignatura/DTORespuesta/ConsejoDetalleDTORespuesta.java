package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ConsejoDetalleDTORespuesta {
    private String fechaSesion;
    private String numeroActa;
    private String consecutivo;
    private String mensaje;
    private EncargadoConsejoDTORespuesta encargado;
}
