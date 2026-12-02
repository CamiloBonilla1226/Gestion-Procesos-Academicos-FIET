package com.unicauca.cfiet.solicitudes.dominio.modelos;

import com.unicauca.cfiet.solicitudes.dominio.helper.constantes.ApplicationConstantes;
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

    public boolean pasoPorConsejo() {
        return encargadoConsejo != null;
    }

    public boolean consultadaPor(String uuidUsuario) {
        FuncionarioAcademico delProceso = funcionarioDelProceso();
        return pasoPorConsejo() && uuidUsuario != null && delProceso != null && uuidUsuario.equals(delProceso.getUuidUsuario());
    }

    public boolean atendidaPorSecretaria() {
        return encargadoConsejo != null && etapa != null
                && EtapaSolicitudAcademicaConstantes.ETAPAS_SECRETARIA.contains(etapa.getCodigo());
    }

    public boolean laAtiende(Usuario usuario) {
        if (usuario == null || usuario.getUuidUsuario() == null)
            return false;
        if (atendidaPorSecretaria())
            return tieneRol(usuario, ApplicationConstantes.SECRETARIA_DECANATURA_ROL);
        return usuario.getUuidUsuario().equals(uuidResponsable())
                && (tieneRol(usuario, ApplicationConstantes.FUNCIONARIO_ACADEMICO_ROL) || tieneRol(usuario, ApplicationConstantes.FUNCIONARIO_ROL));
    }

    private boolean tieneRol(Usuario usuario, String rol) {
        return usuario.getRoles() != null && usuario.getRoles().stream().anyMatch(actual -> rol.equals(actual.getNombre()));
    }

    private boolean decididaPorConsejo() {
        return encargadoConsejo != null && etapa != null
                && !EtapaSolicitudAcademicaConstantes.EN_REVISION_CONSEJO.equals(etapa.getCodigo());
    }

    private FuncionarioAcademico funcionarioDelProceso() {
        return tipoSolicitudAcademica == null ? null : tipoSolicitudAcademica.getFuncionarioAcademico();
    }
}
