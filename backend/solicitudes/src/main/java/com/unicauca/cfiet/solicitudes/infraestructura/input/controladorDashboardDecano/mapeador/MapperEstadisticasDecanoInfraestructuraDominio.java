package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.mapeador;

import com.unicauca.cfiet.solicitudes.aplicacion.output.ExcepcionesFormateadorIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AsignaturaCanceladaDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AsignaturaConsejoDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionMatricula;
import com.unicauca.cfiet.solicitudes.dominio.modelos.EstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.IndicadoresDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.MatriculaPorCienEstudiantes;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResultadoPorPrograma;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudEstudianteDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudesPorProgramaProceso;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.AsignaturaCanceladaDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.AsignaturaConsejoDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.EstadisticasDecanoDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.IndicadoresDecanoDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.MatriculaPorCienEstudiantesDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.ResultadoPorProgramaDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.SituacionMatriculaCanceladaDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.SolicitudEstudianteDecanoDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.SolicitudesPorProgramaProcesoDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.MensajesError;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.function.Function;

@Component
@RequiredArgsConstructor
public class MapperEstadisticasDecanoInfraestructuraDominio {
    private final ExcepcionesFormateadorIntPuerto formateadorExcepciones;

    public LocalDate mapearFecha(String valor, String dato) {
        if (valor == null || valor.isBlank()) return null;
        try {
            return LocalDate.parse(valor.trim());
        } catch (DateTimeParseException error) {
            formateadorExcepciones.lanzarMalFormato(String.format(MensajesError.FECHA_MAL_FORMADA, valor, dato));
            return null;
        }
    }

    public EstadisticasDecanoDTORespuesta mapearARespuesta(EstadisticasDecano estadisticas) {
        return EstadisticasDecanoDTORespuesta.builder()
                .indicadores(indicadores(estadisticas.getIndicadores()))
                .porProgramaYProceso(lista(estadisticas.getPorProgramaYProceso(), this::porProceso))
                .matriculaPorCienEstudiantes(lista(estadisticas.getMatriculaPorCienEstudiantes(), this::matriculaPorCien))
                .resultadoPorPrograma(lista(estadisticas.getResultadoPorPrograma(), this::resultado))
                .topAsignaturasCanceladas(lista(estadisticas.getTopAsignaturasCanceladas(), this::cancelada))
                .situacionMatriculaCanceladas(lista(estadisticas.getSituacionMatriculaCanceladas(), this::situacion))
                .asignaturasConsejo(lista(estadisticas.getAsignaturasConsejo(), this::consejo))
                .build();
    }

    public List<SolicitudEstudianteDecanoDTORespuesta> mapearSolicitudesEstudiante(List<SolicitudEstudianteDecano> solicitudes) {
        return lista(solicitudes, solicitud -> SolicitudEstudianteDecanoDTORespuesta.builder()
                .uuidSolicitudAcademica(solicitud.getUuidSolicitudAcademica())
                .radicado(solicitud.getRadicado())
                .proceso(solicitud.getProceso())
                .etiqueta(solicitud.getEtiqueta())
                .fechaRadicacion(solicitud.getFechaRadicacion())
                .fechaCierre(solicitud.getFechaCierre())
                .visibleParaDecano(solicitud.isVisibleParaDecano())
                .build());
    }

    private IndicadoresDecanoDTORespuesta indicadores(IndicadoresDecano indicadores) {
        return IndicadoresDecanoDTORespuesta.builder()
                .pendientesDecision(indicadores.getPendientesDecision())
                .enConsejo(indicadores.getEnConsejo())
                .radicadas(indicadores.getRadicadas())
                .cerradas(indicadores.getCerradas())
                .aprobadas(indicadores.getAprobadas())
                .tasaAprobacion(indicadores.getTasaAprobacion())
                .build();
    }

    private SolicitudesPorProgramaProcesoDTORespuesta porProceso(SolicitudesPorProgramaProceso fila) {
        return SolicitudesPorProgramaProcesoDTORespuesta.builder()
                .sigla(fila.getSigla())
                .nombrePrograma(fila.getNombrePrograma())
                .matricula(fila.getMatricula())
                .asignatura(fila.getAsignatura())
                .supletorio(fila.getSupletorio())
                .build();
    }

    private MatriculaPorCienEstudiantesDTORespuesta matriculaPorCien(MatriculaPorCienEstudiantes fila) {
        return MatriculaPorCienEstudiantesDTORespuesta.builder()
                .sigla(fila.getSigla())
                .nombrePrograma(fila.getNombrePrograma())
                .cancelaciones(fila.getCancelaciones())
                .estudiantes(fila.getEstudiantes())
                .tasa(fila.getTasa())
                .build();
    }

    private ResultadoPorProgramaDTORespuesta resultado(ResultadoPorPrograma fila) {
        return ResultadoPorProgramaDTORespuesta.builder()
                .sigla(fila.getSigla())
                .nombrePrograma(fila.getNombrePrograma())
                .aprobadas(fila.getAprobadas())
                .noAprobadas(fila.getNoAprobadas())
                .build();
    }

    private AsignaturaCanceladaDTORespuesta cancelada(AsignaturaCanceladaDecano fila) {
        return AsignaturaCanceladaDTORespuesta.builder()
                .codigoAsignatura(fila.getCodigoAsignatura())
                .nombreAsignatura(fila.getNombreAsignatura())
                .sigla(fila.getSigla())
                .cantidad(fila.getCantidad())
                .build();
    }

    private SituacionMatriculaCanceladaDTORespuesta situacion(ConteoSituacionMatricula fila) {
        return SituacionMatriculaCanceladaDTORespuesta.builder()
                .codigo(fila.getCodigo())
                .nombre(fila.getNombre())
                .cantidad(fila.getCantidad())
                .build();
    }

    private AsignaturaConsejoDTORespuesta consejo(AsignaturaConsejoDecano fila) {
        return AsignaturaConsejoDTORespuesta.builder()
                .codigoAsignatura(fila.getCodigoAsignatura())
                .nombreAsignatura(fila.getNombreAsignatura())
                .sigla(fila.getSigla())
                .aprobadas(fila.getAprobadas())
                .noAprobadas(fila.getNoAprobadas())
                .pendientes(fila.getPendientes())
                .build();
    }

    private <D, R> List<R> lista(List<D> filas, Function<D, R> mapeo) {
        return filas == null ? List.of() : filas.stream().map(mapeo).toList();
    }
}
