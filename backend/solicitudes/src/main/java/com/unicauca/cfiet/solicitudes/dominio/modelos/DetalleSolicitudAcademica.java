package com.unicauca.cfiet.solicitudes.dominio.modelos;

import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DetalleSolicitudAcademica {
    private SolicitudAcademica solicitudAcademica;
    private String etiqueta;
    private String etapaCodigo;
    private String numeroDocumento;
    @Builder.Default
    private List<AnexoAcademico> anexos = new ArrayList<>();
    private boolean tieneResolucion;
    private boolean puedeDescargarResolucion;
    private String formatoFirmadoEstudianteUuid;
    private String formatoFirmadoDecanoUuid;
    private BigDecimal ajusteFormatoXmm;
    private BigDecimal ajusteFormatoYmm;
    private boolean soloConsulta;
    @Builder.Default
    private List<AccionEtapa> accionesDisponibles = new ArrayList<>();
}
