package com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios;

import com.unicauca.cfiet.solicitudes.dominio.modelos.RolEtiquetaEtapa;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.SolicitudAcademicaEntidad;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface EstadisticasDecanoRepositorio extends JpaRepository<SolicitudAcademicaEntidad, String> {
    String RADICADA = "exists (select h.uuidHistorial from HistorialSolicitudAcademicaEntidad h "
            + "where h.solicitudAcademica = s and h.accion = 'RADICAR') ";
    String RADICADA_EN_RANGO = "exists (select h.uuidHistorial from HistorialSolicitudAcademicaEntidad h "
            + "where h.solicitudAcademica = s and h.accion = 'RADICAR' and h.fecha >= :inicio and h.fecha < :fin) ";
    String FILTROS = "and (:programa is null or e.programaAcademico.uuidProgramaAcademico = :programa) "
            + "and (:tipo is null or s.tipoSolicitudAcademica.nombre = :tipo) ";
    String ASIGNATURAS = "from AsignaturaSolicitudAcademicaEntidad a join a.solicitudAcademica s join s.estudiante e "
            + "join a.asignaturaMatriculada m join m.asignatura asig ";

    @Query("select count(s) from SolicitudAcademicaEntidad s join s.estudiante e where s.etapa.codigo = :etapa and "
            + RADICADA + FILTROS)
    long contarRadicadasEnEtapa(@Param("etapa") String codigoEtapa,
                                @Param("programa") String uuidPrograma,
                                @Param("tipo") String nombreTipo);

    @Query("select e.programaAcademico.uuidProgramaAcademico, s.tipoSolicitudAcademica.nombre, s.etapa.codigo, count(s) "
            + "from SolicitudAcademicaEntidad s join s.estudiante e where " + RADICADA_EN_RANGO + FILTROS
            + "group by e.programaAcademico.uuidProgramaAcademico, s.tipoSolicitudAcademica.nombre, s.etapa.codigo")
    List<Object[]> contarRadicadas(@Param("inicio") LocalDateTime inicio,
                                   @Param("fin") LocalDateTime fin,
                                   @Param("programa") String uuidPrograma,
                                   @Param("tipo") String nombreTipo);

    @Query("select e.programaAcademico.uuidProgramaAcademico, count(e) from EstudianteEntidad e "
            + "group by e.programaAcademico.uuidProgramaAcademico")
    List<Object[]> contarEstudiantesPorPrograma();

    @Query("select asig.codigoAsignatura, asig.nombreAsignatura, asig.programaAcademico.sigla, count(a) " + ASIGNATURAS
            + "where s.etapa.codigo = :etapa and a.aprobadaPorDecano = true and " + RADICADA_EN_RANGO + FILTROS
            + "group by asig.codigoAsignatura, asig.nombreAsignatura, asig.programaAcademico.sigla")
    List<Object[]> contarAsignaturasAprobadasPorDecano(@Param("etapa") String codigoEtapa,
                                                       @Param("inicio") LocalDateTime inicio,
                                                       @Param("fin") LocalDateTime fin,
                                                       @Param("programa") String uuidPrograma,
                                                       @Param("tipo") String nombreTipo);

    @Query("select sm.codigo, sm.nombre, count(a) from AsignaturaSolicitudAcademicaEntidad a join a.solicitudAcademica s "
            + "join s.estudiante e left join a.situacionMatricula sm "
            + "where s.etapa.codigo = :etapa and a.aprobadaPorDecano = true and " + RADICADA_EN_RANGO + FILTROS
            + "group by sm.codigo, sm.nombre")
    List<Object[]> contarSituacionesAprobadasPorDecano(@Param("etapa") String codigoEtapa,
                                                       @Param("inicio") LocalDateTime inicio,
                                                       @Param("fin") LocalDateTime fin,
                                                       @Param("programa") String uuidPrograma,
                                                       @Param("tipo") String nombreTipo);

    @Query("select asig.codigoAsignatura, asig.nombreAsignatura, asig.programaAcademico.sigla, s.etapa.codigo, a.aprobadaPorDecano, count(a) "
            + ASIGNATURAS + "where exists (select r.uuidSolicitudAcademica from RemisionConsejoEntidad r where r.solicitudAcademica = s) and "
            + RADICADA_EN_RANGO + FILTROS
            + "group by asig.codigoAsignatura, asig.nombreAsignatura, asig.programaAcademico.sigla, s.etapa.codigo, a.aprobadaPorDecano")
    List<Object[]> contarAsignaturasRemitidasConsejo(@Param("inicio") LocalDateTime inicio,
                                                     @Param("fin") LocalDateTime fin,
                                                     @Param("programa") String uuidPrograma,
                                                     @Param("tipo") String nombreTipo);

    @Query("select count(e) > 0 from EstudianteEntidad e where e.uuidUsuario = :estudiante")
    boolean existeEstudiante(@Param("estudiante") String uuidEstudiante);

    @Query("select s.uuidSolicitudAcademica, s.radicado, s.tipoSolicitudAcademica.nombre, s.etapa.codigo, "
            + "(select max(ef.etiqueta) from EtapaEtiquetaRolEntidad ef where ef.etapa = s.etapa and ef.id.rol = :rolFuncionario), "
            + "(select count(ed) from EtapaEtiquetaRolEntidad ed where ed.etapa = s.etapa and ed.id.rol = :rolDecano), "
            + "(select min(hr.fecha) from HistorialSolicitudAcademicaEntidad hr where hr.solicitudAcademica = s and hr.accion = 'RADICAR'), "
            + "(select max(hu.fecha) from HistorialSolicitudAcademicaEntidad hu where hu.solicitudAcademica = s) "
            + "from SolicitudAcademicaEntidad s where s.estudiante.uuidUsuario = :estudiante and " + RADICADA)
    List<Object[]> getSolicitudesRadicadasEstudiante(@Param("estudiante") String uuidEstudiante,
                                                    @Param("rolFuncionario") RolEtiquetaEtapa rolFuncionario,
                                                    @Param("rolDecano") RolEtiquetaEtapa rolDecano);
}
