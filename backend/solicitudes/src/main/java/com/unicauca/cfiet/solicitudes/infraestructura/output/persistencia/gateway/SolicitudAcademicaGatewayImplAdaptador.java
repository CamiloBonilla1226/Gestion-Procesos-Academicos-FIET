package com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.gateway;

import com.unicauca.cfiet.solicitudes.aplicacion.output.ExcepcionesFormateadorIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.SolicitudAcademicaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes;
import com.unicauca.cfiet.solicitudes.dominio.modelos.HistorialSolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResultadoAsignaturaSolicitud;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudAcademica;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.MensajesError;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.HistorialSolicitudAcademicaEntidad;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.entidades.SolicitudAcademicaEntidad;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.mapeador.ownMapper.HistorialSolicitudAcademicaOwnMapper;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.mapeador.ownMapper.SolicitudAcademicaOwnMapper;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.EstudianteRepositorio;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.EtapaSolicitudAcademicaRepositorio;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.HistorialSolicitudAcademicaRepositorio;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.SolicitudAcademicaRepositorio;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.TipoSolicitudAcademicaRepositorio;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.UsuarioRepositorio;
import lombok.RequiredArgsConstructor;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class SolicitudAcademicaGatewayImplAdaptador implements SolicitudAcademicaGatewayIntPuerto {
    private static final String RESTRICCION_RADICADO = "uk_solacad_radicado";

    private final SolicitudAcademicaRepositorio repositorio;
    private final HistorialSolicitudAcademicaRepositorio historialRepositorio;
    private final EstudianteRepositorio estudianteRepositorio;
    private final TipoSolicitudAcademicaRepositorio tipoSolicitudRepositorio;
    private final EtapaSolicitudAcademicaRepositorio etapaRepositorio;
    private final UsuarioRepositorio usuarioRepositorio;
    private final SolicitudAcademicaOwnMapper mapper;
    private final HistorialSolicitudAcademicaOwnMapper historialMapper;
    private final ExcepcionesFormateadorIntPuerto formateadorExcepciones;

    @Override
    @Transactional(readOnly = true)
    public SolicitudAcademica getPorUuid(String uuidSolicitudAcademica) {
        return repositorio.buscarPorUuidConRelaciones(uuidSolicitudAcademica)
                .map(mapper::toDominio)
                .orElse(null);
    }

    @Override
    public String getUltimoRadicado(String prefijo) {
        return repositorio.findTopByRadicadoStartingWithOrderByRadicadoDesc(prefijo)
                .map(SolicitudAcademicaEntidad::getRadicado)
                .orElse(null);
    }

    @Override
    @Transactional(readOnly = true)
    public String getRadicadoEnCurso(String uuidEstudiante, String uuidTipoSolicitudAcademica, List<String> etapasFinales) {
        return repositorio.findFirstByEstudiante_UuidUsuarioAndTipoSolicitudAcademica_UuidTipoSolicitudAcademicaAndEtapa_CodigoNotInOrderByFechaCreacionDesc(
                        uuidEstudiante, uuidTipoSolicitudAcademica, etapasFinales)
                .map(SolicitudAcademicaEntidad::getRadicado)
                .orElse(null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SolicitudAcademica> getPorEstudiante(String uuidEstudiante) {
        return repositorio.findByEstudiante_UuidUsuarioOrderByFechaCreacionDescRadicadoDesc(uuidEstudiante).stream()
                .map(mapper::toDominio)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SolicitudAcademica> getPorFuncionarioAcademico(String uuidFuncionarioAcademico) {
        Map<String, SolicitudAcademicaEntidad> unidas = new LinkedHashMap<>();
        Stream.of(repositorio.findByTipoSolicitudAcademica_FuncionarioAcademico_UuidUsuarioOrderByFechaCreacionDescRadicadoDesc(uuidFuncionarioAcademico),
                        repositorio.findByRemisionConsejo_Solicitud_ObjFuncionario_UuidUsuario(uuidFuncionarioAcademico),
                        repositorio.findByRemisionConsejo_EncargadoAcademico_UuidUsuario(uuidFuncionarioAcademico))
                .flatMap(List::stream)
                .forEach(entidad -> unidas.putIfAbsent(entidad.getUuidSolicitudAcademica(), entidad));
        return unidas.values().stream()
                .sorted(Comparator.comparing(SolicitudAcademicaEntidad::getFechaCreacion, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(SolicitudAcademicaEntidad::getRadicado, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(mapper::toDominio)
                .filter(solicitud -> (uuidFuncionarioAcademico != null && uuidFuncionarioAcademico.equals(solicitud.uuidResponsable())
                        && !solicitud.atendidaPorSecretaria()) || solicitud.consultadaPor(uuidFuncionarioAcademico))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SolicitudAcademica> getAtendidasPorSecretaria() {
        return repositorio.findConRemisionConsejoEnEtapas(EtapaSolicitudAcademicaConstantes.ETAPAS_SECRETARIA).stream()
                .map(mapper::toDominio)
                .filter(SolicitudAcademica::atendidaPorSecretaria)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SolicitudAcademica> getTodas() {
        return repositorio.findAllByOrderByFechaCreacionDescRadicadoDesc().stream()
                .map(mapper::toDominio)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, String> getUltimaAccion(List<String> uuidsSolicitud, List<String> acciones) {
        Map<String, String> ultimas = new HashMap<>();
        if (uuidsSolicitud == null || uuidsSolicitud.isEmpty() || acciones == null || acciones.isEmpty())
            return ultimas;
        for (Object[] fila : historialRepositorio.findAccionesPorSolicitudes(uuidsSolicitud, acciones))
            ultimas.put((String) fila[0], (String) fila[1]);
        return ultimas;
    }

    @Override
    @Transactional(readOnly = true)
    public Set<String> getConAsignaturaNoAprobadaPorDecano(List<String> uuidsSolicitud) {
        if (uuidsSolicitud == null || uuidsSolicitud.isEmpty())
            return Set.of();
        return Set.copyOf(repositorio.findConAsignaturaNoAprobadaPorDecano(uuidsSolicitud));
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, List<ResultadoAsignaturaSolicitud>> getResultadosAsignaturas(List<String> uuidsSolicitud) {
        Map<String, List<ResultadoAsignaturaSolicitud>> resultados = new HashMap<>();
        if (uuidsSolicitud == null || uuidsSolicitud.isEmpty())
            return resultados;
        for (Object[] fila : repositorio.findResultadosAsignaturas(uuidsSolicitud))
            resultados.computeIfAbsent((String) fila[0], uuid -> new ArrayList<>())
                    .add(new ResultadoAsignaturaSolicitud((String) fila[1], Boolean.TRUE.equals(fila[2])));
        return resultados;
    }

    @Override
    @Transactional
    public SolicitudAcademica crear(SolicitudAcademica solicitud, HistorialSolicitudAcademica historial) {
        SolicitudAcademicaEntidad entidad = mapper.toEntidad(solicitud);
        entidad.setEstudiante(estudianteRepositorio.getReferenceById(solicitud.getEstudiante().getUuidUsuario()));
        entidad.setTipoSolicitudAcademica(tipoSolicitudRepositorio.getReferenceById(
                solicitud.getTipoSolicitudAcademica().getUuidTipoSolicitudAcademica()));
        entidad.setEtapa(etapaRepositorio.getReferenceById(solicitud.getEtapa().getUuidEtapa()));
        SolicitudAcademicaEntidad guardada = null;
        try {
            guardada = repositorio.saveAndFlush(entidad);
        } catch (DataIntegrityViolationException error) {
            if (!esRadicadoDuplicado(error))
                throw error;
            formateadorExcepciones.lanzarReglaNegocioViolada(MensajesError.RADICADO_NO_GENERADO);
        }
        guardarHistorial(guardada, historial);
        return mapper.toDominio(guardada);
    }

    private boolean esRadicadoDuplicado(Throwable error) {
        for (Throwable causa = error; causa != null; causa = causa.getCause()) {
            if (causa instanceof ConstraintViolationException violacion && mencionaRadicado(violacion.getConstraintName()))
                return true;
            if (mencionaRadicado(causa.getMessage()))
                return true;
        }
        return false;
    }

    private boolean mencionaRadicado(String texto) {
        return texto != null && texto.contains(RESTRICCION_RADICADO);
    }

    @Override
    @Transactional
    public SolicitudAcademica actualizarEtapa(SolicitudAcademica solicitud, HistorialSolicitudAcademica historial) {
        SolicitudAcademicaEntidad entidad = repositorio.findById(solicitud.getUuidSolicitudAcademica()).orElseThrow();
        entidad.setEtapa(etapaRepositorio.getReferenceById(solicitud.getEtapa().getUuidEtapa()));
        SolicitudAcademicaEntidad guardada = repositorio.saveAndFlush(entidad);
        guardarHistorial(guardada, historial);
        return mapper.toDominio(guardada);
    }

    @Override
    @Transactional
    public void guardarAjusteFormato(String uuidSolicitudAcademica, BigDecimal ajusteXmm, BigDecimal ajusteYmm) {
        SolicitudAcademicaEntidad entidad = repositorio.findById(uuidSolicitudAcademica).orElseThrow();
        entidad.setAjusteFormatoXmm(ajusteXmm);
        entidad.setAjusteFormatoYmm(ajusteYmm);
        repositorio.saveAndFlush(entidad);
    }

    private void guardarHistorial(SolicitudAcademicaEntidad solicitud, HistorialSolicitudAcademica historial) {
        HistorialSolicitudAcademicaEntidad entidad = historialMapper.toEntidad(historial);
        entidad.setSolicitudAcademica(solicitud);
        entidad.setUsuario(usuarioRepositorio.getReferenceById(historial.getUsuario().getUuidUsuario()));
        historialRepositorio.saveAndFlush(entidad);
    }
}
