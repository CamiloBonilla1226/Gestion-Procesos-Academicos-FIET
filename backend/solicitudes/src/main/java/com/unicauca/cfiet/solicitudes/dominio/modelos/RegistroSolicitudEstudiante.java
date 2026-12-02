package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegistroSolicitudEstudiante {
    private String uuidSolicitudAcademica;
    private String radicado;
    private String nombreTipo;
    private String codigoEtapa;
    private String etiquetaFuncionario;
    private boolean etiquetaDecano;
    private LocalDateTime fechaRadicacion;
    private LocalDateTime fechaUltimoMovimiento;
}
