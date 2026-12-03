package com.unicauca.cfiet.solicitudes.dominio.casosdeuso;

import com.unicauca.cfiet.solicitudes.aplicacion.input.EstadisticasDecanoCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.EstadisticasDecanoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.ExcepcionesFormateadorIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.ProgramaAcademicoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AsignaturaCanceladaDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoAsignaturaAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionMatricula;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSolicitudesAcademicas;
import com.unicauca.cfiet.solicitudes.dominio.modelos.EstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.FiltroEstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.IndicadoresDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.MatriculaPorCienEstudiantes;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ProgramaAcademico;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RegistroSolicitudEstudiante;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResultadoPorPrograma;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SituacionConsejoDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudEstudianteDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudesPorProgramaProceso;
import com.unicauca.cfiet.solicitudes.dominio.modelos.TipoProcesoAcademico;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.MensajesError;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;

import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.APROBADA;
import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.RemisionConsejoConstantes.SITUACIONES_RUTA_CONSEJO;
import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.EN_REVISION_CONSEJO;
import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.EN_REVISION_DECANO;
import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.RECHAZADA;

public class EstadisticasDecanoCUImplAdaptador implements EstadisticasDecanoCUIntPuerto {
    private static final String PROGRAMA_ACADEMICO = "Programa académico";
    private static final String ESTUDIANTE = "Estudiante";
    private static final String SIN_SITUACION = "SIN_SITUACION";
    private static final String NOMBRE_SIN_SITUACION = "Sin situación";
    private static final String OPCIONES_PROCESO = "MATRICULA, ASIGNATURA, SUPLETORIO";
    private static final Map<String, TipoProcesoAcademico> PROCESOS = Map.of(
            "MATRICULA", TipoProcesoAcademico.CANCELACION_MATRICULA,
            "ASIGNATURA", TipoProcesoAcademico.CANCELACION_ASIGNATURA,
            "SUPLETORIO", TipoProcesoAcademico.EXAMEN_SUPLETORIO);
    private static final Set<String> CERRADAS = Set.of(APROBADA, RECHAZADA);
    private static final BigDecimal CIEN = BigDecimal.valueOf(100);
    private static final int MAXIMO_TOP = 5;

    private final EstadisticasDecanoGatewayIntPuerto gateway;
    private final ProgramaAcademicoGatewayIntPuerto programaGateway;
    private final ExcepcionesFormateadorIntPuerto formateadorExcepciones;

    public EstadisticasDecanoCUImplAdaptador(EstadisticasDecanoGatewayIntPuerto gateway,
                                            ProgramaAcademicoGatewayIntPuerto programaGateway,
                                            ExcepcionesFormateadorIntPuerto formateadorExcepciones) {
        this.gateway = gateway;
        this.programaGateway = programaGateway;
        this.formateadorExcepciones = formateadorExcepciones;
    }

    @Override
    public EstadisticasDecano getEstadisticas(LocalDate fechaInicio, LocalDate fechaFin, String uuidProgramaAcademico, String proceso) {
        validarRango(fechaInicio, fechaFin);
        String uuidPrograma = uuidProgramaAcademico == null || uuidProgramaAcademico.isBlank() ? null : uuidProgramaAcademico.trim();
        List<ProgramaAcademico> programas = programasDe(uuidPrograma);
        TipoProcesoAcademico tipo = procesoDe(proceso);
        FiltroEstadisticasDecano filtro = FiltroEstadisticasDecano.builder()
                .inicio(fechaInicio.atStartOfDay())
                .fin(fechaFin.plusDays(1).atStartOfDay())
                .uuidProgramaAcademico(uuidPrograma)
                .nombreTipo(tipo == null ? null : tipo.getNombre())
                .build();
        List<ConteoSolicitudesAcademicas> radicadas = gateway.contarRadicadas(filtro);
        EstadisticasDecano estadisticas = EstadisticasDecano.builder()
                .indicadores(indicadores(radicadas, filtro))
                .porProgramaYProceso(programas.stream().map(programa -> porProceso(programa, radicadas)).toList())
                .matriculaPorCienEstudiantes(matriculaPorCien(programas, radicadas))
                .resultadoPorPrograma(programas.stream().map(programa -> resultado(programa, radicadas)).toList())
                .topAsignaturasCanceladas(List.of())
                .situacionMatriculaCanceladas(List.of())
                .consejoPorSituacion(List.of())
                .build();
        if (tipo != null && tipo != TipoProcesoAcademico.CANCELACION_ASIGNATURA)
            return estadisticas;
        FiltroEstadisticasDecano filtroAsignatura = FiltroEstadisticasDecano.builder()
                .inicio(filtro.getInicio())
                .fin(filtro.getFin())
                .uuidProgramaAcademico(uuidPrograma)
                .nombreTipo(TipoProcesoAcademico.CANCELACION_ASIGNATURA.getNombre())
                .build();
        estadisticas.setTopAsignaturasCanceladas(topCanceladas(gateway.contarAsignaturasSolicitadas(filtroAsignatura)));
        estadisticas.setSituacionMatriculaCanceladas(situaciones(gateway.contarSituacionesAprobadasPorDecano(filtroAsignatura, APROBADA)));
        estadisticas.setConsejoPorSituacion(consejoPorSituacion(gateway.contarSituacionesRemitidasConsejo(filtroAsignatura)));
        return estadisticas;
    }

    @Override
    public List<SolicitudEstudianteDecano> getSolicitudesEstudiante(String uuidEstudiante) {
        if (uuidEstudiante == null || !gateway.existeEstudiante(uuidEstudiante))
            formateadorExcepciones.lanzarEntidadNoExiste(String.format(MensajesError.ENTIDAD_NO_ENCONTRADA, ESTUDIANTE, uuidEstudiante));
        return gateway.getSolicitudesRadicadasEstudiante(uuidEstudiante).stream()
                .sorted(Comparator.comparing(RegistroSolicitudEstudiante::getFechaRadicacion, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(RegistroSolicitudEstudiante::getRadicado, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::solicitudEstudiante)
                .toList();
    }

    private SolicitudEstudianteDecano solicitudEstudiante(RegistroSolicitudEstudiante registro) {
        return SolicitudEstudianteDecano.builder()
                .uuidSolicitudAcademica(registro.getUuidSolicitudAcademica())
                .radicado(registro.getRadicado())
                .proceso(codigoProceso(registro.getNombreTipo()))
                .etiqueta(registro.getEtiquetaFuncionario())
                .etapaCodigo(registro.getCodigoEtapa())
                .fechaRadicacion(registro.getFechaRadicacion())
                .fechaCierre(CERRADAS.contains(registro.getCodigoEtapa()) ? registro.getFechaUltimoMovimiento() : null)
                .visibleParaDecano(registro.isEtiquetaDecano())
                .build();
    }

    private String codigoProceso(String nombreTipo) {
        TipoProcesoAcademico tipo = TipoProcesoAcademico.porNombre(nombreTipo);
        return PROCESOS.entrySet().stream()
                .filter(entrada -> entrada.getValue() == tipo)
                .map(Map.Entry::getKey)
                .findFirst()
                .orElse(null);
    }

    private void validarRango(LocalDate fechaInicio, LocalDate fechaFin) {
        if (fechaInicio == null || fechaFin == null)
            formateadorExcepciones.lanzarReglaNegocioViolada(MensajesError.RANGO_FECHAS_REQUERIDO);
        if (fechaInicio.isAfter(fechaFin))
            formateadorExcepciones.lanzarReglaNegocioViolada(String.format(MensajesError.RANGO_FECHAS_INVERTIDO, fechaInicio, fechaFin));
    }

    private List<ProgramaAcademico> programasDe(String uuidPrograma) {
        if (uuidPrograma == null)
            return programaGateway.getProgramas();
        ProgramaAcademico programa = programaGateway.getPorUuid(uuidPrograma);
        if (programa == null)
            formateadorExcepciones.lanzarEntidadNoExiste(String.format(MensajesError.ENTIDAD_NO_ENCONTRADA, PROGRAMA_ACADEMICO, uuidPrograma));
        return List.of(programa);
    }

    private TipoProcesoAcademico procesoDe(String proceso) {
        if (proceso == null || proceso.isBlank())
            return null;
        TipoProcesoAcademico tipo = PROCESOS.get(proceso.trim().toUpperCase(Locale.ROOT));
        if (tipo == null)
            formateadorExcepciones.lanzarMalFormato(String.format(MensajesError.PROCESO_ESTADISTICAS_NO_PERMITIDO, proceso, OPCIONES_PROCESO));
        return tipo;
    }

    private IndicadoresDecano indicadores(List<ConteoSolicitudesAcademicas> radicadas, FiltroEstadisticasDecano filtro) {
        long cerradas = sumar(radicadas, conteo -> CERRADAS.contains(conteo.getCodigoEtapa()));
        long aprobadas = sumar(radicadas, conteo -> APROBADA.equals(conteo.getCodigoEtapa()));
        return IndicadoresDecano.builder()
                .pendientesDecision(gateway.contarRadicadasEnEtapa(EN_REVISION_DECANO, filtro.getUuidProgramaAcademico(), filtro.getNombreTipo()))
                .enConsejo(gateway.contarRadicadasEnEtapa(EN_REVISION_CONSEJO, filtro.getUuidProgramaAcademico(), filtro.getNombreTipo()))
                .radicadas(sumar(radicadas, conteo -> true))
                .cerradas(cerradas)
                .aprobadas(aprobadas)
                .tasaAprobacion(cerradas == 0 ? null : porcentaje(aprobadas, cerradas, 1))
                .build();
    }

    private SolicitudesPorProgramaProceso porProceso(ProgramaAcademico programa, List<ConteoSolicitudesAcademicas> radicadas) {
        return SolicitudesPorProgramaProceso.builder()
                .sigla(programa.getSigla())
                .nombrePrograma(programa.getNombre())
                .matricula(sumar(radicadas, conteo -> es(conteo, programa, TipoProcesoAcademico.CANCELACION_MATRICULA)))
                .asignatura(sumar(radicadas, conteo -> es(conteo, programa, TipoProcesoAcademico.CANCELACION_ASIGNATURA)))
                .supletorio(sumar(radicadas, conteo -> es(conteo, programa, TipoProcesoAcademico.EXAMEN_SUPLETORIO)))
                .build();
    }

    private List<MatriculaPorCienEstudiantes> matriculaPorCien(List<ProgramaAcademico> programas, List<ConteoSolicitudesAcademicas> radicadas) {
        Map<String, Long> estudiantes = gateway.contarEstudiantesPorPrograma();
        return programas.stream().map(programa -> {
            long cancelaciones = sumar(radicadas, conteo -> es(conteo, programa, TipoProcesoAcademico.CANCELACION_MATRICULA)
                    && APROBADA.equals(conteo.getCodigoEtapa()));
            long total = estudiantes.getOrDefault(programa.getUuidProgramaAcademico(), 0L);
            return MatriculaPorCienEstudiantes.builder()
                    .sigla(programa.getSigla())
                    .nombrePrograma(programa.getNombre())
                    .cancelaciones(cancelaciones)
                    .estudiantes(total)
                    .tasa(total == 0 ? BigDecimal.ZERO.setScale(2) : porcentaje(cancelaciones, total, 2))
                    .build();
        }).toList();
    }

    private ResultadoPorPrograma resultado(ProgramaAcademico programa, List<ConteoSolicitudesAcademicas> radicadas) {
        return ResultadoPorPrograma.builder()
                .sigla(programa.getSigla())
                .nombrePrograma(programa.getNombre())
                .aprobadas(sumar(radicadas, conteo -> delPrograma(conteo, programa) && APROBADA.equals(conteo.getCodigoEtapa())))
                .noAprobadas(sumar(radicadas, conteo -> delPrograma(conteo, programa) && RECHAZADA.equals(conteo.getCodigoEtapa())))
                .build();
    }

    private List<AsignaturaCanceladaDecano> topCanceladas(List<ConteoAsignaturaAcademica> conteos) {
        return conteos.stream()
                .sorted(Comparator.comparingLong(ConteoAsignaturaAcademica::getCantidad).reversed()
                        .thenComparing(ConteoAsignaturaAcademica::getCodigoAsignatura))
                .limit(MAXIMO_TOP)
                .map(conteo -> AsignaturaCanceladaDecano.builder()
                        .codigoAsignatura(conteo.getCodigoAsignatura())
                        .nombreAsignatura(conteo.getNombreAsignatura())
                        .sigla(conteo.getSigla())
                        .cantidad(conteo.getCantidad())
                        .build())
                .toList();
    }

    private List<ConteoSituacionMatricula> situaciones(List<ConteoSituacionMatricula> conteos) {
        Map<String, ConteoSituacionMatricula> porCodigo = new LinkedHashMap<>();
        for (ConteoSituacionMatricula conteo : conteos) {
            String codigo = conteo.getCodigo() == null ? SIN_SITUACION : conteo.getCodigo();
            String nombre = conteo.getCodigo() == null ? NOMBRE_SIN_SITUACION : conteo.getNombre();
            ConteoSituacionMatricula fila = porCodigo.computeIfAbsent(codigo, clave -> new ConteoSituacionMatricula(clave, nombre, 0));
            fila.setCantidad(fila.getCantidad() + conteo.getCantidad());
        }
        return porCodigo.values().stream().sorted(Comparator.comparing(ConteoSituacionMatricula::getCodigo)).toList();
    }

    private List<SituacionConsejoDecano> consejoPorSituacion(List<ConteoSituacionConsejo> conteos) {
        Map<String, SituacionConsejoDecano> porCodigo = new LinkedHashMap<>();
        for (ConteoSituacionConsejo conteo : conteos) {
            if (conteo.getCodigo() == null || !SITUACIONES_RUTA_CONSEJO.contains(conteo.getCodigo()))
                continue;
            SituacionConsejoDecano fila = porCodigo.computeIfAbsent(conteo.getCodigo(), clave -> SituacionConsejoDecano.builder()
                    .codigo(clave)
                    .nombre(conteo.getNombre())
                    .build());
            if (EN_REVISION_CONSEJO.equals(conteo.getCodigoEtapa()))
                fila.setPendientes(fila.getPendientes() + conteo.getCantidad());
            else if (Boolean.TRUE.equals(conteo.getAprobadaPorDecano()))
                fila.setAprobadas(fila.getAprobadas() + conteo.getCantidad());
            else if (Boolean.FALSE.equals(conteo.getAprobadaPorDecano()))
                fila.setNoAprobadas(fila.getNoAprobadas() + conteo.getCantidad());
        }
        return porCodigo.values().stream()
                .filter(fila -> total(fila) > 0)
                .sorted(Comparator.comparing(SituacionConsejoDecano::getCodigo))
                .toList();
    }

    private static long total(SituacionConsejoDecano fila) {
        return fila.getAprobadas() + fila.getNoAprobadas() + fila.getPendientes();
    }

    private boolean es(ConteoSolicitudesAcademicas conteo, ProgramaAcademico programa, TipoProcesoAcademico tipo) {
        return delPrograma(conteo, programa) && TipoProcesoAcademico.porNombre(conteo.getNombreTipo()) == tipo;
    }

    private boolean delPrograma(ConteoSolicitudesAcademicas conteo, ProgramaAcademico programa) {
        return programa.getUuidProgramaAcademico().equals(conteo.getUuidProgramaAcademico());
    }

    private long sumar(List<ConteoSolicitudesAcademicas> conteos, Predicate<ConteoSolicitudesAcademicas> condicion) {
        return conteos.stream().filter(condicion).mapToLong(ConteoSolicitudesAcademicas::getCantidad).sum();
    }

    private BigDecimal porcentaje(long parte, long total, int decimales) {
        return BigDecimal.valueOf(parte).multiply(CIEN).divide(BigDecimal.valueOf(total), decimales, RoundingMode.HALF_UP);
    }
}
