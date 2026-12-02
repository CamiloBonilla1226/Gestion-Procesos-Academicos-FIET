package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FiltroEstadisticasDecano {
    private LocalDateTime inicio;
    private LocalDateTime fin;
    private String uuidProgramaAcademico;
    private String nombreTipo;
}
