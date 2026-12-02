package com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.gateway;

import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoAsignaturaAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSituacionMatricula;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ConteoSolicitudesAcademicas;
import com.unicauca.cfiet.solicitudes.dominio.modelos.FiltroEstadisticasDecano;
import com.unicauca.cfiet.solicitudes.infraestructura.output.persistencia.repositorios.EstadisticasDecanoRepositorio;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EstadisticasDecanoGatewayImplAdaptadorTest {

    private static final LocalDateTime INICIO = LocalDateTime.of(2026, 1, 1, 0, 0);
    private static final LocalDateTime FIN = LocalDateTime.of(2026, 12, 2, 0, 0);

    @Mock
    private EstadisticasDecanoRepositorio repositorio;

    private EstadisticasDecanoGatewayImplAdaptador gateway;

    private final FiltroEstadisticasDecano filtro = FiltroEstadisticasDecano.builder()
            .inicio(INICIO)
            .fin(FIN)
            .uuidProgramaAcademico("p-pis")
            .nombreTipo("Cancelación de Asignatura")
            .build();

    @BeforeEach
    void setUp() {
        gateway = new EstadisticasDecanoGatewayImplAdaptador(repositorio);
    }

    @Test
    void contarRadicadasEnEtapaPasaLosFiltros() {
        when(repositorio.contarRadicadasEnEtapa("EN_REVISION_DECANO", "p-pis", null)).thenReturn(3L);
        assertEquals(3, gateway.contarRadicadasEnEtapa("EN_REVISION_DECANO", "p-pis", null));
    }

    @Test
    void contarRadicadasMapeaCadaGrupo() {
        when(repositorio.contarRadicadas(INICIO, FIN, "p-pis", "Cancelación de Asignatura"))
                .thenReturn(List.<Object[]>of(new Object[]{"p-pis", "Cancelación de Asignatura", "APROBADA", 4L}));

        List<ConteoSolicitudesAcademicas> conteos = gateway.contarRadicadas(filtro);

        assertEquals(1, conteos.size());
        assertEquals("p-pis", conteos.get(0).getUuidProgramaAcademico());
        assertEquals("Cancelación de Asignatura", conteos.get(0).getNombreTipo());
        assertEquals("APROBADA", conteos.get(0).getCodigoEtapa());
        assertEquals(4, conteos.get(0).getCantidad());
    }

    @Test
    void contarEstudiantesPorProgramaArmaElMapa() {
        when(repositorio.contarEstudiantesPorPrograma())
                .thenReturn(List.of(new Object[]{"p-pis", 120L}, new Object[]{"p-ttm", 8}));
        assertEquals(Map.of("p-pis", 120L, "p-ttm", 8L), gateway.contarEstudiantesPorPrograma());
    }

    @Test
    void contarAsignaturasAprobadasMarcaLaEtapaYLaDecision() {
        when(repositorio.contarAsignaturasAprobadasPorDecano("APROBADA", INICIO, FIN, "p-pis", "Cancelación de Asignatura"))
                .thenReturn(List.<Object[]>of(new Object[]{"PIS-001", "Cálculo I", "PIS", 2L}));

        ConteoAsignaturaAcademica conteo = gateway.contarAsignaturasAprobadasPorDecano(filtro, "APROBADA").get(0);

        assertEquals("PIS-001", conteo.getCodigoAsignatura());
        assertEquals("Cálculo I", conteo.getNombreAsignatura());
        assertEquals("PIS", conteo.getSigla());
        assertEquals("APROBADA", conteo.getCodigoEtapa());
        assertTrue(conteo.getAprobadaPorDecano());
        assertEquals(2, conteo.getCantidad());
    }

    @Test
    void contarSituacionesConservaLaSituacionNula() {
        when(repositorio.contarSituacionesAprobadasPorDecano("APROBADA", INICIO, FIN, "p-pis", "Cancelación de Asignatura"))
                .thenReturn(List.of(new Object[]{"R2", "(R2) Cursada por segunda vez", 1L}, new Object[]{null, null, 3L}));

        List<ConteoSituacionMatricula> conteos = gateway.contarSituacionesAprobadasPorDecano(filtro, "APROBADA");

        assertEquals("R2", conteos.get(0).getCodigo());
        assertEquals(1, conteos.get(0).getCantidad());
        assertNull(conteos.get(1).getCodigo());
        assertEquals(3, conteos.get(1).getCantidad());
    }

    @Test
    void contarAsignaturasDelConsejoConservaEtapaYDecision() {
        when(repositorio.contarAsignaturasRemitidasConsejo(INICIO, FIN, "p-pis", "Cancelación de Asignatura"))
                .thenReturn(List.of(new Object[]{"PIS-001", "Cálculo I", "PIS", "EN_REVISION_CONSEJO", null, 1L},
                        new Object[]{"PIS-001", "Cálculo I", "PIS", "RECHAZADA", false, 2L}));

        List<ConteoAsignaturaAcademica> conteos = gateway.contarAsignaturasRemitidasConsejo(filtro);

        assertEquals("EN_REVISION_CONSEJO", conteos.get(0).getCodigoEtapa());
        assertNull(conteos.get(0).getAprobadaPorDecano());
        assertEquals("RECHAZADA", conteos.get(1).getCodigoEtapa());
        assertFalse(conteos.get(1).getAprobadaPorDecano());
        assertEquals(2, conteos.get(1).getCantidad());
    }
}
