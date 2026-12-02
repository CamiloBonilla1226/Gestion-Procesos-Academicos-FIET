package com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.gateway;

import com.unicauca.cfiet.solicitudes.aplicacion.output.EstadisticasDecanoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoAsignaturaAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionMatricula;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSolicitudesAcademicas;
import com.unicauca.cfiet.solicitudes.dominio.modelos.FiltroEstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RegistroSolicitudEstudiante;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RolEtiquetaEtapa;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.EstadisticasDecanoRepositorio;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class EstadisticasDecanoGatewayImplAdaptador implements EstadisticasDecanoGatewayIntPuerto {
    private final EstadisticasDecanoRepositorio repositorio;

    @Override
    public long contarRadicadasEnEtapa(String codigoEtapa, String uuidProgramaAcademico, String nombreTipo) {
        return repositorio.contarRadicadasEnEtapa(codigoEtapa, uuidProgramaAcademico, nombreTipo);
    }

    @Override
    public List<ConteoSolicitudesAcademicas> contarRadicadas(FiltroEstadisticasDecano filtro) {
        return repositorio.contarRadicadas(filtro.getInicio(), filtro.getFin(), filtro.getUuidProgramaAcademico(), filtro.getNombreTipo())
                .stream()
                .map(fila -> ConteoSolicitudesAcademicas.builder()
                        .uuidProgramaAcademico((String) fila[0])
                        .nombreTipo((String) fila[1])
                        .codigoEtapa((String) fila[2])
                        .cantidad(cantidad(fila[3]))
                        .build())
                .toList();
    }

    @Override
    public Map<String, Long> contarEstudiantesPorPrograma() {
        Map<String, Long> conteos = new HashMap<>();
        for (Object[] fila : repositorio.contarEstudiantesPorPrograma())
            conteos.put((String) fila[0], cantidad(fila[1]));
        return conteos;
    }

    @Override
    public List<ConteoAsignaturaAcademica> contarAsignaturasAprobadasPorDecano(FiltroEstadisticasDecano filtro, String codigoEtapa) {
        return repositorio.contarAsignaturasAprobadasPorDecano(codigoEtapa, filtro.getInicio(), filtro.getFin(),
                        filtro.getUuidProgramaAcademico(), filtro.getNombreTipo())
                .stream()
                .map(fila -> ConteoAsignaturaAcademica.builder()
                        .codigoAsignatura((String) fila[0])
                        .nombreAsignatura((String) fila[1])
                        .sigla((String) fila[2])
                        .codigoEtapa(codigoEtapa)
                        .aprobadaPorDecano(Boolean.TRUE)
                        .cantidad(cantidad(fila[3]))
                        .build())
                .toList();
    }

    @Override
    public List<ConteoSituacionMatricula> contarSituacionesAprobadasPorDecano(FiltroEstadisticasDecano filtro, String codigoEtapa) {
        return repositorio.contarSituacionesAprobadasPorDecano(codigoEtapa, filtro.getInicio(), filtro.getFin(),
                        filtro.getUuidProgramaAcademico(), filtro.getNombreTipo())
                .stream()
                .map(fila -> ConteoSituacionMatricula.builder()
                        .codigo((String) fila[0])
                        .nombre((String) fila[1])
                        .cantidad(cantidad(fila[2]))
                        .build())
                .toList();
    }

    @Override
    public List<ConteoAsignaturaAcademica> contarAsignaturasRemitidasConsejo(FiltroEstadisticasDecano filtro) {
        return repositorio.contarAsignaturasRemitidasConsejo(filtro.getInicio(), filtro.getFin(),
                        filtro.getUuidProgramaAcademico(), filtro.getNombreTipo())
                .stream()
                .map(fila -> ConteoAsignaturaAcademica.builder()
                        .codigoAsignatura((String) fila[0])
                        .nombreAsignatura((String) fila[1])
                        .sigla((String) fila[2])
                        .codigoEtapa((String) fila[3])
                        .aprobadaPorDecano((Boolean) fila[4])
                        .cantidad(cantidad(fila[5]))
                        .build())
                .toList();
    }

    @Override
    public boolean existeEstudiante(String uuidEstudiante) {
        return repositorio.existeEstudiante(uuidEstudiante);
    }

    @Override
    public List<RegistroSolicitudEstudiante> getSolicitudesRadicadasEstudiante(String uuidEstudiante) {
        return repositorio.getSolicitudesRadicadasEstudiante(uuidEstudiante, RolEtiquetaEtapa.FUNCIONARIO, RolEtiquetaEtapa.DECANO)
                .stream()
                .map(fila -> RegistroSolicitudEstudiante.builder()
                        .uuidSolicitudAcademica((String) fila[0])
                        .radicado((String) fila[1])
                        .nombreTipo((String) fila[2])
                        .codigoEtapa((String) fila[3])
                        .etiquetaFuncionario((String) fila[4])
                        .etiquetaDecano(cantidad(fila[5]) > 0)
                        .fechaRadicacion((LocalDateTime) fila[6])
                        .fechaUltimoMovimiento((LocalDateTime) fila[7])
                        .build())
                .toList();
    }

    private long cantidad(Object valor) {
        return valor == null ? 0 : ((Number) valor).longValue();
    }
}
