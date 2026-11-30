package com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.mapeador.ownMapper;

import com.unicauca.cfiet.solicitudes.dominio.modelos.FuncionarioAcademico;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RemisionConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Usuario;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.FuncionarioAcademicoEntidad;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.RemisionConsejoEntidad;
import org.springframework.stereotype.Service;

@Service
public class RemisionConsejoOwnMapper implements OwnMapper<RemisionConsejo, RemisionConsejoEntidad> {

    @Override
    public RemisionConsejo toDominio(RemisionConsejoEntidad source) {
        if (source == null) return null;
        return RemisionConsejo.builder()
                .solicitudAcademica(SolicitudAcademica.builder().uuidSolicitudAcademica(source.getUuidSolicitudAcademica()).build())
                .uuidSolicitud(source.getSolicitud() == null ? null : source.getSolicitud().getUuidSolicitud())
                .fechaRemision(source.getFechaRemision())
                .encargadoAcademico(encargado(source.getEncargadoAcademico()))
                .build();
    }

    @Override
    public RemisionConsejoEntidad toEntidad(RemisionConsejo source) {
        if (source == null) return null;
        return RemisionConsejoEntidad.builder()
                .uuidSolicitudAcademica(source.getSolicitudAcademica() == null ? null : source.getSolicitudAcademica().getUuidSolicitudAcademica())
                .fechaRemision(source.getFechaRemision())
                .build();
    }

    private FuncionarioAcademico encargado(FuncionarioAcademicoEntidad source) {
        if (source == null) return null;
        return FuncionarioAcademico.builder()
                .uuidUsuario(source.getUuidUsuario())
                .usuario(source.getUsuario() == null ? null : Usuario.builder()
                        .uuidUsuario(source.getUsuario().getUuidUsuario())
                        .nombres(source.getUsuario().getNombres())
                        .apellidos(source.getUsuario().getApellidos())
                        .build())
                .build();
    }
}
