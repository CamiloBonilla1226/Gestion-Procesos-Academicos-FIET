package com.unicauca.cfiet.solicitudes.dominio.casosdeuso;

import com.unicauca.cfiet.solicitudes.aplicacion.output.EstadisticasDecanoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.ProgramaAcademicoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AsignaturaCanceladaDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoAsignaturaAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionMatricula;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSolicitudesAcademicas;
import com.unicauca.cfiet.solicitudes.dominio.modelos.EstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.FiltroEstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.MatriculaPorCienEstudiantes;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ProgramaAcademico;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RegistroSolicitudEstudiante;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResultadoPorPrograma;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SituacionConsejoDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudEstudianteDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudesPorProgramaProceso;
import com.unicauca.cfiet.solicitudes.infraestructura.output.formateador.ExcepcionesFormateadorImplAdaptador;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.MensajesError;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorEntidadNoExisteExcepcion;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorMalFormatoExcepcion;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorReglaNegocioVioladaExcepcion;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EstadisticasDecanoCUImplAdaptadorTest {

    private static final LocalDate INICIO = LocalDate.of(2026, 1, 1);
    private static final LocalDate FIN = LocalDate.of(2026, 12, 1);
    private static final String MATRICULA = "Cancelación de Matrícula";
    private static final String ASIGNATURA = "Cancelación de Asignatura";
    private static final String SUPLETORIO = "Examen Supletorio";
    private static final ProgramaAcademico PIS = programa("p-pis", "PIS", "Ingeniería de Sistemas");
    private static final ProgramaAcademico PIET = programa("p-piet", "PIET", "Ingeniería Electrónica y Telecomunicaciones");
    private static final ProgramaAcademico TTM = programa("p-ttm", "TTM", "Tecnología en Telemática");

    @Mock
    private EstadisticasDecanoGatewayIntPuerto gateway;

    @Mock
    private ProgramaAcademicoGatewayIntPuerto programaGateway;

    private EstadisticasDecanoCUImplAdaptador casoDeUso;

    @BeforeEach
    void setUp() {
        casoDeUso = new EstadisticasDecanoCUImplAdaptador(gateway, programaGateway, new ExcepcionesFormateadorImplAdaptador());
        lenient().when(programaGateway.getProgramas()).thenReturn(List.of(PIET, PIS, TTM));
        lenient().when(programaGateway.getPorUuid("p-pis")).thenReturn(PIS);
        lenient().when(gateway.contarRadicadas(any())).thenReturn(List.of());
        lenient().when(gateway.contarEstudiantesPorPrograma()).thenReturn(Map.of());
        lenient().when(gateway.contarAsignaturasSolicitadas(any())).thenReturn(List.of());
        lenient().when(gateway.contarSituacionesAprobadasPorDecano(any(), any())).thenReturn(List.of());
        lenient().when(gateway.contarSituacionesRemitidasConsejo(any())).thenReturn(List.of());
    }

    private static ProgramaAcademico programa(String uuid, String sigla, String nombre) {
        return ProgramaAcademico.builder().uuidProgramaAcademico(uuid).sigla(sigla).nombre(nombre).build();
    }

    private static ConteoSolicitudesAcademicas radicadas(ProgramaAcademico programa, String tipo, String etapa, long cantidad) {
        return ConteoSolicitudesAcademicas.builder()
                .uuidProgramaAcademico(programa.getUuidProgramaAcademico())
                .nombreTipo(tipo)
                .codigoEtapa(etapa)
                .cantidad(cantidad)
                .build();
    }

    private static ConteoAsignaturaAcademica asignatura(String codigo, String etapa, Boolean aprobada, long cantidad) {
        return ConteoAsignaturaAcademica.builder()
                .codigoAsignatura(codigo)
                .nombreAsignatura("Materia " + codigo)
                .sigla("PIS")
                .codigoEtapa(etapa)
                .aprobadaPorDecano(aprobada)
                .cantidad(cantidad)
                .build();
    }

    private static ConteoSituacionConsejo consejo(String codigo, String etapa, Boolean aprobada, long cantidad) {
        return ConteoSituacionConsejo.builder()
                .codigo(codigo)
                .nombre(codigo == null ? null : "Situacion " + codigo)
                .codigoEtapa(etapa)
                .aprobadaPorDecano(aprobada)
                .cantidad(cantidad)
                .build();
    }

    private EstadisticasDecano consultar() {
        return casoDeUso.getEstadisticas(INICIO, FIN, null, null);
    }

    private FiltroEstadisticasDecano filtroRadicadas() {
        ArgumentCaptor<FiltroEstadisticasDecano> captor = ArgumentCaptor.forClass(FiltroEstadisticasDecano.class);
        verify(gateway).contarRadicadas(captor.capture());
        return captor.getValue();
    }

    @Test
    void sinFechaInicioNoConsulta() {
        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.getEstadisticas(null, FIN, null, null));
        assertEquals(MensajesError.RANGO_FECHAS_REQUERIDO, error.getMessage());
        verifyNoInteractions(gateway, programaGateway);
    }

    @Test
    void sinFechaFinNoConsulta() {
        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.getEstadisticas(INICIO, null, null, null));
        assertEquals(MensajesError.RANGO_FECHAS_REQUERIDO, error.getMessage());
        verifyNoInteractions(gateway, programaGateway);
    }

    @Test
    void fechaInicioPosteriorAFechaFinNoConsulta() {
        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.getEstadisticas(FIN, INICIO, null, null));
        assertEquals(String.format(MensajesError.RANGO_FECHAS_INVERTIDO, FIN, INICIO), error.getMessage());
        verifyNoInteractions(gateway, programaGateway);
    }

    @Test
    void elRangoIncluyeLosDosExtremosHastaElFinDelDiaFinal() {
        casoDeUso.getEstadisticas(FIN, FIN, null, null);
        FiltroEstadisticasDecano filtro = filtroRadicadas();
        assertEquals(LocalDateTime.of(2026, 12, 1, 0, 0), filtro.getInicio());
        assertEquals(LocalDateTime.of(2026, 12, 2, 0, 0), filtro.getFin());
        assertNull(filtro.getUuidProgramaAcademico());
        assertNull(filtro.getNombreTipo());
    }

    @Test
    void programaInexistenteResponde404SinConsultar() {
        ErrorEntidadNoExisteExcepcion error = assertThrows(ErrorEntidadNoExisteExcepcion.class,
                () -> casoDeUso.getEstadisticas(INICIO, FIN, "no-existe", null));
        assertEquals(String.format(MensajesError.ENTIDAD_NO_ENCONTRADA, "Programa académico", "no-existe"), error.getMessage());
        verifyNoInteractions(gateway);
    }

    @Test
    void procesoFueraDeLaListaEsMalFormato() {
        ErrorMalFormatoExcepcion error = assertThrows(ErrorMalFormatoExcepcion.class,
                () -> casoDeUso.getEstadisticas(INICIO, FIN, null, "CONSEJO"));
        assertEquals(String.format(MensajesError.PROCESO_ESTADISTICAS_NO_PERMITIDO, "CONSEJO", "MATRICULA, ASIGNATURA, SUPLETORIO"),
                error.getMessage());
        verifyNoInteractions(gateway);
    }

    @Test
    void elProcesoSeAceptaSinDistinguirMayusculasYFiltraPorElNombreDelTipo() {
        casoDeUso.getEstadisticas(INICIO, FIN, " ", " supletorio ");
        assertEquals(SUPLETORIO, filtroRadicadas().getNombreTipo());
        verify(gateway).contarRadicadasEnEtapa("EN_REVISION_DECANO", null, SUPLETORIO);
        verify(gateway).contarRadicadasEnEtapa("EN_REVISION_CONSEJO", null, SUPLETORIO);
    }

    @Test
    void indicadoresConLaTasaDeAprobacionConUnDecimal() {
        when(gateway.contarRadicadasEnEtapa("EN_REVISION_DECANO", null, null)).thenReturn(4L);
        when(gateway.contarRadicadasEnEtapa("EN_REVISION_CONSEJO", null, null)).thenReturn(2L);
        when(gateway.contarRadicadas(any())).thenReturn(List.of(
                radicadas(PIS, MATRICULA, "APROBADA", 2),
                radicadas(PIET, ASIGNATURA, "RECHAZADA", 1),
                radicadas(PIS, SUPLETORIO, "RADICADA", 3),
                radicadas(TTM, ASIGNATURA, "EN_REVISION_DECANO", 1)));

        EstadisticasDecano estadisticas = consultar();

        assertEquals(4, estadisticas.getIndicadores().getPendientesDecision());
        assertEquals(2, estadisticas.getIndicadores().getEnConsejo());
        assertEquals(7, estadisticas.getIndicadores().getRadicadas());
        assertEquals(3, estadisticas.getIndicadores().getCerradas());
        assertEquals(2, estadisticas.getIndicadores().getAprobadas());
        assertEquals(new BigDecimal("66.7"), estadisticas.getIndicadores().getTasaAprobacion());
    }

    @Test
    void sinCerradasLaTasaVaNula() {
        when(gateway.contarRadicadas(any())).thenReturn(List.of(radicadas(PIS, MATRICULA, "RADICADA", 5)));
        EstadisticasDecano estadisticas = consultar();
        assertEquals(5, estadisticas.getIndicadores().getRadicadas());
        assertEquals(0, estadisticas.getIndicadores().getCerradas());
        assertNull(estadisticas.getIndicadores().getTasaAprobacion());
    }

    @Test
    void porProgramaYProcesoSacaTodosLosProgramasConCero() {
        when(gateway.contarRadicadas(any())).thenReturn(List.of(
                radicadas(PIS, MATRICULA, "APROBADA", 2),
                radicadas(PIS, MATRICULA, "RADICADA", 1),
                radicadas(PIS, ASIGNATURA, "APROBADA", 4),
                radicadas(PIET, SUPLETORIO, "RECHAZADA", 3)));

        List<SolicitudesPorProgramaProceso> filas = consultar().getPorProgramaYProceso();

        assertEquals(List.of("PIET", "PIS", "TTM"), filas.stream().map(SolicitudesPorProgramaProceso::getSigla).toList());
        assertEquals(List.of(0L, 0L, 3L), List.of(filas.get(0).getMatricula(), filas.get(0).getAsignatura(), filas.get(0).getSupletorio()));
        assertEquals(List.of(3L, 4L, 0L), List.of(filas.get(1).getMatricula(), filas.get(1).getAsignatura(), filas.get(1).getSupletorio()));
        assertEquals(List.of(0L, 0L, 0L), List.of(filas.get(2).getMatricula(), filas.get(2).getAsignatura(), filas.get(2).getSupletorio()));
        assertEquals("Ingeniería de Sistemas", filas.get(1).getNombrePrograma());
    }

    @Test
    void matriculaPorCienCuentaSoloLasAprobadasDeMatriculaConDosDecimales() {
        when(gateway.contarRadicadas(any())).thenReturn(List.of(
                radicadas(PIS, MATRICULA, "APROBADA", 2),
                radicadas(PIS, MATRICULA, "RECHAZADA", 5),
                radicadas(PIS, ASIGNATURA, "APROBADA", 7),
                radicadas(TTM, MATRICULA, "APROBADA", 1)));
        when(gateway.contarEstudiantesPorPrograma()).thenReturn(Map.of("p-pis", 300L, "p-piet", 40L));

        List<MatriculaPorCienEstudiantes> filas = consultar().getMatriculaPorCienEstudiantes();

        assertEquals(0, filas.get(0).getCancelaciones());
        assertEquals(40, filas.get(0).getEstudiantes());
        assertEquals(new BigDecimal("0.00"), filas.get(0).getTasa());
        assertEquals(2, filas.get(1).getCancelaciones());
        assertEquals(300, filas.get(1).getEstudiantes());
        assertEquals(new BigDecimal("0.67"), filas.get(1).getTasa());
        assertEquals(1, filas.get(2).getCancelaciones());
        assertEquals(0, filas.get(2).getEstudiantes());
        assertEquals(new BigDecimal("0.00"), filas.get(2).getTasa());
    }

    @Test
    void resultadoPorProgramaCuentaAprobadasYNoAprobadas() {
        when(gateway.contarRadicadas(any())).thenReturn(List.of(
                radicadas(PIS, MATRICULA, "APROBADA", 2),
                radicadas(PIS, ASIGNATURA, "APROBADA", 1),
                radicadas(PIS, SUPLETORIO, "RECHAZADA", 4),
                radicadas(PIS, SUPLETORIO, "PENDIENTE_PAGO", 9),
                radicadas(PIET, ASIGNATURA, "RECHAZADA", 1)));

        List<ResultadoPorPrograma> filas = consultar().getResultadoPorPrograma();

        assertEquals(0, filas.get(0).getAprobadas());
        assertEquals(1, filas.get(0).getNoAprobadas());
        assertEquals(3, filas.get(1).getAprobadas());
        assertEquals(4, filas.get(1).getNoAprobadas());
        assertEquals(0, filas.get(2).getAprobadas() + filas.get(2).getNoAprobadas());
    }

    @Test
    void lasConsultasDeAsignaturasUsanCancelacionDeAsignatura() {
        consultar();
        ArgumentCaptor<FiltroEstadisticasDecano> captor = ArgumentCaptor.forClass(FiltroEstadisticasDecano.class);
        verify(gateway).contarAsignaturasSolicitadas(captor.capture());
        verify(gateway).contarSituacionesAprobadasPorDecano(any(), eq("APROBADA"));
        verify(gateway).contarSituacionesRemitidasConsejo(any());
        assertEquals(ASIGNATURA, captor.getValue().getNombreTipo());
        assertEquals(LocalDateTime.of(2026, 1, 1, 0, 0), captor.getValue().getInicio());
        assertEquals(LocalDateTime.of(2026, 12, 2, 0, 0), captor.getValue().getFin());
    }

    @Test
    void topDeSolicitadasOrdenaPorCantidadYEnEmpatePorCodigoHastaCinco() {
        List<ConteoAsignaturaAcademica> conteos = new ArrayList<>();
        for (int i = 1; i <= 12; i++)
            conteos.add(asignatura(String.format("PIS-%03d", i), null, null, i % 3 + 1));
        when(gateway.contarAsignaturasSolicitadas(any())).thenReturn(conteos);

        List<AsignaturaCanceladaDecano> top = consultar().getTopAsignaturasCanceladas();

        assertEquals(5, top.size());
        assertEquals(List.of("PIS-002", "PIS-005", "PIS-008", "PIS-011", "PIS-001"),
                top.stream().map(AsignaturaCanceladaDecano::getCodigoAsignatura).toList());
        assertEquals(3, top.get(0).getCantidad());
        assertEquals("Materia PIS-002", top.get(0).getNombreAsignatura());
        assertEquals("PIS", top.get(0).getSigla());
    }

    @Test
    void situacionesOrdenadasPorCodigoConSinSituacion() {
        when(gateway.contarSituacionesAprobadasPorDecano(any(), any())).thenReturn(List.of(
                new ConteoSituacionMatricula("R2", "(R2) Cursada por segunda vez", 2),
                new ConteoSituacionMatricula(null, null, 3),
                new ConteoSituacionMatricula("R1R", "Cursada por primera vez (R1)", 1),
                new ConteoSituacionMatricula("R1", "Cursada por primera vez", 5)));

        List<ConteoSituacionMatricula> situaciones = consultar().getSituacionMatriculaCanceladas();

        assertEquals(List.of("R1", "R1R", "R2", "SIN_SITUACION"), situaciones.stream().map(ConteoSituacionMatricula::getCodigo).toList());
        assertEquals(List.of(5L, 1L, 2L, 3L), situaciones.stream().map(ConteoSituacionMatricula::getCantidad).toList());
        assertEquals("Sin situación", situaciones.get(3).getNombre());
    }

    @Test
    void consejoPorSituacionSeparaPendientesAprobadasYNoAprobadas() {
        when(gateway.contarSituacionesRemitidasConsejo(any())).thenReturn(List.of(
                consejo("R2", "EN_REVISION_CONSEJO", null, 2),
                consejo("R2", "APROBADA", true, 3),
                consejo("R2", "RECHAZADA", false, 1),
                consejo("R2", "APROBADA", false, 1),
                consejo("R3", "EN_REVISION_CONSEJO", true, 1),
                consejo("R1R", "APROBADA_POR_CONSEJO", true, 2)));

        List<SituacionConsejoDecano> filas = consultar().getConsejoPorSituacion();

        assertEquals(List.of("R1R", "R2", "R3"), filas.stream().map(SituacionConsejoDecano::getCodigo).toList());
        assertEquals("Situacion R2", filas.get(1).getNombre());
        assertEquals(List.of(2L, 0L, 0L), List.of(filas.get(0).getAprobadas(), filas.get(0).getNoAprobadas(), filas.get(0).getPendientes()));
        assertEquals(List.of(3L, 2L, 2L), List.of(filas.get(1).getAprobadas(), filas.get(1).getNoAprobadas(), filas.get(1).getPendientes()));
        assertEquals(List.of(0L, 0L, 1L), List.of(filas.get(2).getAprobadas(), filas.get(2).getNoAprobadas(), filas.get(2).getPendientes()));
    }

    @Test
    void consejoPorSituacionCuentaSoloLasRepitentesYOmiteLasVacias() {
        when(gateway.contarSituacionesRemitidasConsejo(any())).thenReturn(List.of(
                consejo(null, "APROBADA", true, 1),
                consejo("R1", "APROBADA", true, 5),
                consejo("R4", "APROBADA", true, 2),
                consejo("R2", "APROBADA", false, 1),
                consejo("R3", "APROBADA", null, 4)));

        List<SituacionConsejoDecano> filas = consultar().getConsejoPorSituacion();

        assertEquals(List.of("R2"), filas.stream().map(SituacionConsejoDecano::getCodigo).toList());
        assertEquals(1, filas.get(0).getNoAprobadas());
    }

    @Test
    void conProcesoMatriculaLasListasDeAsignaturasVanVaciasSinConsultar() {
        EstadisticasDecano estadisticas = casoDeUso.getEstadisticas(INICIO, FIN, null, "MATRICULA");
        assertEquals(MATRICULA, filtroRadicadas().getNombreTipo());
        assertTrue(estadisticas.getTopAsignaturasCanceladas().isEmpty());
        assertTrue(estadisticas.getSituacionMatriculaCanceladas().isEmpty());
        assertTrue(estadisticas.getConsejoPorSituacion().isEmpty());
        verify(gateway, never()).contarAsignaturasSolicitadas(any());
        verify(gateway, never()).contarSituacionesAprobadasPorDecano(any(), any());
        verify(gateway, never()).contarSituacionesRemitidasConsejo(any());
    }

    @Test
    void conProcesoSupletorioLaListaDelConsejoVaVacia() {
        assertTrue(casoDeUso.getEstadisticas(INICIO, FIN, null, "SUPLETORIO").getConsejoPorSituacion().isEmpty());
        verify(gateway, never()).contarSituacionesRemitidasConsejo(any());
    }

    @Test
    void conProcesoAsignaturaSeConsultanLasAsignaturas() {
        casoDeUso.getEstadisticas(INICIO, FIN, null, "ASIGNATURA");
        assertEquals(ASIGNATURA, filtroRadicadas().getNombreTipo());
        verify(gateway).contarSituacionesRemitidasConsejo(any());
    }

    @Test
    void conProgramaFiltraPorElYSoloLoDevuelveAEl() {
        when(gateway.contarRadicadas(any())).thenReturn(List.of(radicadas(PIS, ASIGNATURA, "APROBADA", 2)));

        EstadisticasDecano estadisticas = casoDeUso.getEstadisticas(INICIO, FIN, " p-pis ", null);

        assertEquals("p-pis", filtroRadicadas().getUuidProgramaAcademico());
        verify(gateway).contarRadicadasEnEtapa("EN_REVISION_DECANO", "p-pis", null);
        ArgumentCaptor<FiltroEstadisticasDecano> captor = ArgumentCaptor.forClass(FiltroEstadisticasDecano.class);
        verify(gateway).contarSituacionesRemitidasConsejo(captor.capture());
        assertEquals("p-pis", captor.getValue().getUuidProgramaAcademico());
        assertEquals(List.of("PIS"), estadisticas.getPorProgramaYProceso().stream().map(SolicitudesPorProgramaProceso::getSigla).toList());
        assertEquals(1, estadisticas.getMatriculaPorCienEstudiantes().size());
        assertEquals(1, estadisticas.getResultadoPorPrograma().size());
        verify(programaGateway, never()).getProgramas();
    }

    @Test
    void solicitudesEstudianteOrdenadasConCierreSoloEnCerradas() {
        LocalDateTime radicacionVieja = LocalDateTime.of(2026, 3, 1, 9, 0);
        LocalDateTime radicacionNueva = LocalDateTime.of(2026, 9, 1, 9, 0);
        LocalDateTime ultimoMovimiento = LocalDateTime.of(2026, 4, 2, 10, 0);
        when(gateway.existeEstudiante("e-1")).thenReturn(true);
        when(gateway.getSolicitudesRadicadasEstudiante("e-1")).thenReturn(List.of(
                RegistroSolicitudEstudiante.builder().uuidSolicitudAcademica("s-1").radicado("CM-1").nombreTipo(MATRICULA)
                        .codigoEtapa("APROBADA").etiquetaFuncionario("Aprobada").etiquetaDecano(true)
                        .fechaRadicacion(radicacionVieja).fechaUltimoMovimiento(ultimoMovimiento).build(),
                RegistroSolicitudEstudiante.builder().uuidSolicitudAcademica("s-2").radicado("CA-2").nombreTipo(ASIGNATURA)
                        .codigoEtapa("RADICADA").etiquetaFuncionario("Radicada").etiquetaDecano(false)
                        .fechaRadicacion(radicacionNueva).fechaUltimoMovimiento(radicacionNueva).build()));

        List<SolicitudEstudianteDecano> solicitudes = casoDeUso.getSolicitudesEstudiante("e-1");

        assertEquals(List.of("s-2", "s-1"), solicitudes.stream().map(SolicitudEstudianteDecano::getUuidSolicitudAcademica).toList());
        SolicitudEstudianteDecano abierta = solicitudes.get(0);
        assertEquals("ASIGNATURA", abierta.getProceso());
        assertEquals("Radicada", abierta.getEtiqueta());
        assertEquals("RADICADA", abierta.getEtapaCodigo());
        assertEquals(radicacionNueva, abierta.getFechaRadicacion());
        assertNull(abierta.getFechaCierre());
        assertFalse(abierta.isVisibleParaDecano());
        SolicitudEstudianteDecano cerrada = solicitudes.get(1);
        assertEquals("MATRICULA", cerrada.getProceso());
        assertEquals("APROBADA", cerrada.getEtapaCodigo());
        assertEquals(ultimoMovimiento, cerrada.getFechaCierre());
        assertTrue(cerrada.isVisibleParaDecano());
    }

    @Test
    void estudianteSinSolicitudesDevuelveListaVacia() {
        when(gateway.existeEstudiante("e-2")).thenReturn(true);
        when(gateway.getSolicitudesRadicadasEstudiante("e-2")).thenReturn(List.of());

        assertTrue(casoDeUso.getSolicitudesEstudiante("e-2").isEmpty());
    }

    @Test
    void estudianteInexistenteLanzaEntidadNoExiste() {
        when(gateway.existeEstudiante("e-x")).thenReturn(false);

        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.getSolicitudesEstudiante("e-x"));
        verify(gateway, never()).getSolicitudesRadicadasEstudiante(any());
    }
}
