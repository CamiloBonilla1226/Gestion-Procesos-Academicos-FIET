package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DetalleCancelacionAsignatura {
    private DetalleSolicitudAcademica detalle;
    private String motivoCancelacion;
    @Builder.Default
    private List<AsignaturaSolicitudAcademica> asignaturas = new ArrayList<>();
    private SesionConsejo consejo;
    private DevolucionConsejo devolucionConsejo;
}
