package com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.mapeador.ownMapper;

import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Usuario;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.FuncionarioAcademicoEntidad;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.RemisionConsejoEntidad;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.SolicitudAcademicaEntidad;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.SolicitudEntidad;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.UsuarioEntidad;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class SolicitudAcademicaOwnMapper implements OwnMapper<SolicitudAcademica, SolicitudAcademicaEntidad> {
    private final EstudianteOwnMapper estudianteMapper;
    private final TipoSolicitudAcademicaOwnMapper tipoSolicitudMapper;
    private final EtapaSolicitudAcademicaOwnMapper etapaMapper;

    @Override
    public SolicitudAcademica toDominio(SolicitudAcademicaEntidad source) {
        if (source == null) return null;
        return SolicitudAcademica.builder()
                .uuidSolicitudAcademica(source.getUuidSolicitudAcademica())
                .radicado(source.getRadicado())
                .estudiante(source.getEstudiante() == null ? null : estudianteMapper.toDominio(source.getEstudiante()))
                .tipoSolicitudAcademica(tipoSolicitudMapper.toDominio(source.getTipoSolicitudAcademica()))
                .etapa(etapaMapper.toDominio(source.getEtapa()))
                .fechaCreacion(source.getFechaCreacion())
                .ajusteFormatoXmm(source.getAjusteFormatoXmm())
                .ajusteFormatoYmm(source.getAjusteFormatoYmm())
                .encargadoConsejo(encargadoConsejo(source.getRemisionConsejo()))
                .build();
    }

    private Usuario encargadoConsejo(RemisionConsejoEntidad remision) {
        if (remision == null) return null;
        SolicitudEntidad espejo = remision.getSolicitud();
        if (espejo != null && espejo.getObjFuncionario() != null)
            return usuario(espejo.getObjFuncionario());
        FuncionarioAcademicoEntidad academico = remision.getEncargadoAcademico();
        if (academico == null) return null;
        return academico.getUsuario() == null ? Usuario.builder().uuidUsuario(academico.getUuidUsuario()).build() : usuario(academico.getUsuario());
    }

    private Usuario usuario(UsuarioEntidad source) {
        return Usuario.builder()
                .uuidUsuario(source.getUuidUsuario())
                .nombres(source.getNombres())
                .apellidos(source.getApellidos())
                .correoElectronico(source.getCorreoElectronico())
                .build();
    }

    @Override
    public SolicitudAcademicaEntidad toEntidad(SolicitudAcademica source) {
        if (source == null) return null;
        return SolicitudAcademicaEntidad.builder()
                .uuidSolicitudAcademica(source.getUuidSolicitudAcademica())
                .radicado(source.getRadicado())
                .fechaCreacion(source.getFechaCreacion())
                .build();
    }
}
