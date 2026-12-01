package com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios;

import com.unicauca.cfiet.solicitudes.dominio.modelos.EstadoNotificacionResolucion;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.SolicitudAcademicaEntidad;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SolicitudAcademicaRepositorio extends JpaRepository<SolicitudAcademicaEntidad, String> {

    Optional<SolicitudAcademicaEntidad> findTopByRadicadoStartingWithOrderByRadicadoDesc(String prefijo);

    @Query("select s from SolicitudAcademicaEntidad s join fetch s.estudiante e join fetch e.usuario join fetch e.programaAcademico " +
            "left join fetch e.asignaturasMatriculadas m left join fetch m.asignatura a left join fetch a.programaAcademico " +
            "join fetch s.etapa join fetch s.tipoSolicitudAcademica where s.uuidSolicitudAcademica = :uuid")
    Optional<SolicitudAcademicaEntidad> buscarPorUuidConRelaciones(@Param("uuid") String uuidSolicitudAcademica);

    Optional<SolicitudAcademicaEntidad> findFirstByEstudiante_UuidUsuarioAndTipoSolicitudAcademica_UuidTipoSolicitudAcademicaAndEtapa_CodigoNotInOrderByFechaCreacionDesc(
            String uuidEstudiante, String uuidTipoSolicitudAcademica, Collection<String> etapasFinales);

    @EntityGraph(type = EntityGraph.EntityGraphType.LOAD, attributePaths = {"estudiante", "estudiante.usuario", "estudiante.programaAcademico",
            "etapa", "tipoSolicitudAcademica", "tipoSolicitudAcademica.funcionarioAcademico", "tipoSolicitudAcademica.funcionarioAcademico.usuario"})
    List<SolicitudAcademicaEntidad> findByEstudiante_UuidUsuarioOrderByFechaCreacionDescRadicadoDesc(String uuidEstudiante);

    @EntityGraph(type = EntityGraph.EntityGraphType.LOAD, attributePaths = {"estudiante", "estudiante.usuario", "estudiante.programaAcademico",
            "etapa", "tipoSolicitudAcademica", "tipoSolicitudAcademica.funcionarioAcademico", "tipoSolicitudAcademica.funcionarioAcademico.usuario"})
    List<SolicitudAcademicaEntidad> findByTipoSolicitudAcademica_FuncionarioAcademico_UuidUsuarioOrderByFechaCreacionDescRadicadoDesc(
            String uuidFuncionarioAcademico);

    @EntityGraph(type = EntityGraph.EntityGraphType.LOAD, attributePaths = {"estudiante", "estudiante.usuario", "estudiante.programaAcademico",
            "etapa", "tipoSolicitudAcademica", "tipoSolicitudAcademica.funcionarioAcademico", "tipoSolicitudAcademica.funcionarioAcademico.usuario"})
    List<SolicitudAcademicaEntidad> findAllByOrderByFechaCreacionDescRadicadoDesc();

    @EntityGraph(type = EntityGraph.EntityGraphType.LOAD, attributePaths = {"estudiante", "estudiante.usuario", "estudiante.programaAcademico",
            "etapa", "tipoSolicitudAcademica", "tipoSolicitudAcademica.funcionarioAcademico", "tipoSolicitudAcademica.funcionarioAcademico.usuario"})
    List<SolicitudAcademicaEntidad> findByRemisionConsejo_Solicitud_ObjFuncionario_UuidUsuario(String uuidFuncionario);

    @EntityGraph(type = EntityGraph.EntityGraphType.LOAD, attributePaths = {"estudiante", "estudiante.usuario", "estudiante.programaAcademico",
            "etapa", "tipoSolicitudAcademica", "tipoSolicitudAcademica.funcionarioAcademico", "tipoSolicitudAcademica.funcionarioAcademico.usuario"})
    List<SolicitudAcademicaEntidad> findByRemisionConsejo_EncargadoAcademico_UuidUsuario(String uuidFuncionarioAcademico);

    @EntityGraph(type = EntityGraph.EntityGraphType.LOAD, attributePaths = {"estudiante", "estudiante.usuario", "estudiante.programaAcademico",
            "etapa", "tipoSolicitudAcademica", "tipoSolicitudAcademica.funcionarioAcademico", "tipoSolicitudAcademica.funcionarioAcademico.usuario"})
    @Query("select s from SolicitudAcademicaEntidad s join s.remisionConsejo r where s.etapa.codigo in :codigos " +
            "order by s.fechaCreacion desc, s.radicado desc")
    List<SolicitudAcademicaEntidad> findConRemisionConsejoEnEtapas(@Param("codigos") Collection<String> codigos);

    @Query("select distinct a.solicitudAcademica.uuidSolicitudAcademica from AsignaturaSolicitudAcademicaEntidad a " +
            "where a.solicitudAcademica.uuidSolicitudAcademica in :uuids and a.aprobadaPorDecano = false")
    List<String> findConAsignaturaNoAprobadaPorDecano(@Param("uuids") Collection<String> uuids);

    @Query("select a.solicitudAcademica.uuidSolicitudAcademica, a.uuidAsignaturaSolicitud, a.aprobadaPorDecano " +
            "from AsignaturaSolicitudAcademicaEntidad a where a.solicitudAcademica.uuidSolicitudAcademica in :uuids " +
            "order by a.asignaturaMatriculada.asignatura.codigoAsignatura, a.uuidAsignaturaSolicitud")
    List<Object[]> findResultadosAsignaturas(@Param("uuids") Collection<String> uuids);

    @Query("select s.uuidSolicitudAcademica from HistorialSolicitudAcademicaEntidad h join h.solicitudAcademica s "
            + "join s.tipoSolicitudAcademica t left join t.funcionarioAcademico ft "
            + "left join s.remisionConsejo r left join r.solicitud e left join e.objFuncionario fj left join r.encargadoAcademico ea "
            + "where ((ea is not null and fj is null and ea.uuidUsuario = :funcionario) "
            + "or ((ea is null or fj is not null) and ft.uuidUsuario = :funcionario)) and s.etapa.codigo in :finales "
            + "and not exists (select n.uuidSolicitudAcademica from NotificacionResolucionEntidad n "
            + "where n.uuidSolicitudAcademica = s.uuidSolicitudAcademica and n.estado in :bloqueantes) "
            + "group by s.uuidSolicitudAcademica "
            + "having max(h.fecha) >= :desde and max(h.fecha) < :hasta")
    List<String> findRespuestasEliminables(@Param("funcionario") String uuidFuncionario,
                                           @Param("finales") Collection<String> finales,
                                           @Param("bloqueantes") Collection<EstadoNotificacionResolucion> bloqueantes,
                                           @Param("desde") LocalDateTime desde,
                                           @Param("hasta") LocalDateTime hasta);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from SolicitudAcademicaEntidad x where x.uuidSolicitudAcademica in :uuids")
    int eliminarPorSolicitudes(@Param("uuids") Collection<String> uuids);
}
