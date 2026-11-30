package com.unicauca.cfiet.solicitudes.dominio.modelos;

import com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SolicitudAcademica {
    private String uuidSolicitudAcademica;
    private String radicado;
    private Estudiante estudiante;
    private TipoSolicitudAcademica tipoSolicitudAcademica;
    private EtapaSolicitudAcademica etapa;
    private LocalDateTime fechaCreacion;
    private BigDecimal ajusteFormatoXmm;
    private BigDecimal ajusteFormatoYmm;
    private Usuario encargadoConsejo;

    public Usuario responsable() {
        if (decididaPorConsejo())
            return encargadoConsejo;
        FuncionarioAcademico delProceso = funcionarioDelProceso();
        if (delProceso == null)
            return null;
        if (delProceso.getUsuario() != null)
            return delProceso.getUsuario();
        return delProceso.getUuidUsuario() == null ? null : Usuario.builder().uuidUsuario(delProceso.getUuidUsuario()).build();
    }

    public String uuidResponsable() {
        Usuario usuario = responsable();
        return usuario == null ? null : usuario.getUuidUsuario();
    }

    private boolean decididaPorConsejo() {
        return encargadoConsejo != null && etapa != null
                && !EtapaSolicitudAcademicaConstantes.EN_REVISION_CONSEJO.equals(etapa.getCodigo());
    }

    private FuncionarioAcademico funcionarioDelProceso() {
        return tipoSolicitudAcademica == null ? null : tipoSolicitudAcademica.getFuncionarioAcademico();
    }
}
