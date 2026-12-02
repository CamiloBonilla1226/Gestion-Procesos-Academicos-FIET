package com.unicauca.cfiet.solicitudes.dominio.casosdeuso;

import com.unicauca.cfiet.solicitudes.aplicacion.input.ConsultaCancelacionAsignaturaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.ConsultaSolicitudAcademicaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.RemisionConsejoCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.SituacionAcademicaAsignaturaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.*;
import com.unicauca.cfiet.solicitudes.infraestructura.output.formateador.ExcepcionesFormateadorImplAdaptador;
import com.unicauca.cfiet.solicitudes.infraestructura.output.pdf.GeneradorResolucionPdfImplAdaptador;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResolucionCancelacionAsignaturaConsejoTest {
    private static final String SOLICITUD = "sol-1";
    private static final String TOKEN = "token";

    @Mock
    private ConsultaCancelacionAsignaturaCUIntPuerto consultaAsignaturaCU;
    @Mock
    private ConsultaSolicitudAcademicaCUIntPuerto consultaCU;
    @Mock
    private SituacionAcademicaAsignaturaGatewayIntPuerto situacionGateway;
    @Mock
    private RemisionConsejoCUIntPuerto remisionConsejoCU;

    private ResolucionCancelacionAsignaturaCUImplAdaptador casoDeUso;

    @BeforeEach
    void setUp() {
        casoDeUso = new ResolucionCancelacionAsignaturaCUImplAdaptador(consultaAsignaturaCU, consultaCU, situacionGateway,
                new GeneradorResolucionPdfImplAdaptador(), new ExcepcionesFormateadorImplAdaptador(),
                Clock.fixed(Instant.parse("2026-10-30T15:00:00Z"), ZoneId.of("America/Bogota")), "8.4.2-4.10/", "ALEJANDRO TOLEDO TOVAR",
                "Alejandro Toledo Tovar", remisionConsejoCU, "8.4.3-4.4/");
        when(consultaCU.resolverActor(SOLICITUD, TOKEN)).thenReturn(ActorSolicitud.builder().uuidUsuario("enc").rol(RolEtiquetaEtapa.FUNCIONARIO).build());
        lenient().when(situacionGateway.getTodas()).thenReturn(List.of());
        lenient().when(consultaCU.getHistorial(any(), any())).thenReturn(List.of());
    }

    private void conDecision(String etapa, Boolean aprobada) {
        Usuario usuario = Usuario.builder().nombres("JULIANA").apellidos("ERAZO PRADO").numeroDocumento("1002966688").correoElectronico("j@u.co").build();
        SolicitudAcademica solicitud = SolicitudAcademica.builder()
                .uuidSolicitudAcademica(SOLICITUD)
                .radicado("2026-CA-0042")
                .fechaCreacion(LocalDateTime.of(2026, 10, 29, 9, 0))
                .estudiante(Estudiante.builder().usuario(usuario).codigoEstudiantil("104622020697")
                        .programaAcademico(ProgramaAcademico.builder().nombre("Ingeniería de Sistemas").build()).build())
                .etapa(EtapaSolicitudAcademica.builder().codigo(etapa).build())
                .build();
        AsignaturaSolicitudAcademica fila = AsignaturaSolicitudAcademica.builder()
                .uuidAsignaturaSolicitud("as-1")
                .asignaturaMatriculada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura("PIS-021").nombreAsignatura("Electromagnetismo").build()).build())
                .numeroFaltas("4")
                .situacionMatricula(SituacionAcademicaAsignatura.builder().codigo("R2").nombre("(R2) Cursada por segunda vez").build())
                .situacionCancelar(SituacionAcademicaAsignatura.builder().codigo("C1").nombre("No cursada").build())
                .aprobadaPorDecano(aprobada)
                .build();
        when(consultaAsignaturaCU.getDetalle(SOLICITUD, TOKEN)).thenReturn(DetalleCancelacionAsignatura.builder()
                .detalle(DetalleSolicitudAcademica.builder().solicitudAcademica(solicitud).build())
                .motivoCancelacion("Una condición de salud y una situación laboral.")
                .asignaturas(List.of(fila))
                .build());
        lenient().when(remisionConsejoCU.getSesion(SOLICITUD)).thenReturn(SesionConsejo.builder().fecha("30 de octubre de 2026").numeroActa("045")
                .consecutivo("562").mensaje("no se acredita una condición de salud debidamente sustentada.").build());
    }

    @Test
    void conElConsejoAprobandoElBorradorSigueLaPlantillaDeAceptacionDelConsejo() {
        conDecision("APROBADA_POR_CONSEJO", true);

        BorradorResolucion borrador = casoDeUso.getBorradores(SOLICITUD, List.of(), TOKEN).get(0);

        assertTrue(borrador.getConsejo());
        assertEquals("8.4.3-4.4/", borrador.getPrefijo());
        assertEquals("562", borrador.getNumero());
        assertEquals("Por la cual se acepta la cancelación de una asignatura.", borrador.getAsunto());
        assertTrue(borrador.getPreambulo().startsWith("El Consejo de la Facultad de Ingeniería Electrónica y Telecomunicaciones"));
        assertTrue(borrador.getConsiderandos().contains("4. El estudiante del Programa de Ingeniería de Sistemas, **JULIANA ERAZO PRADO**"));
        assertTrue(borrador.getConsiderandos().contains("en calidad de repetición por segunda vez (R2)"));
        assertTrue(borrador.getConsiderandos().contains("5. De conformidad con los artículos antes mencionados"));
        assertFalse(borrador.getConsiderandos().contains("4. El reglamento estudiantil en el capítulo VI artículo 43"));
        assertTrue(borrador.getArticuloPrimero().startsWith("**ARTÍCULO PRIMERO:** Aceptar al estudiante del Programa de Ingeniería de Sistemas"));
        assertEquals("PIS-021", borrador.getFilas().get(0).getCodigo());
        assertTrue(borrador.getArticulosSiguientes().contains("**ARTÍCULO SEGUNDO:** Notificar"));
        assertTrue(borrador.getArticulosSiguientes().contains("**ARTÍCULO TERCERO:** Enviar la presente resolución"));
        assertEquals("Presidente Consejo de Facultad", borrador.getCargoFirmante());
        assertTrue(borrador.getDiligencia().contains("segundo día siguiente"));
    }

    @Test
    void conElConsejoNoAprobandoElBorradorSigueLaPlantillaDeNoAprobacionConLaSesionYLasRazones() {
        conDecision("NO_APROBADA_POR_CONSEJO", false);

        BorradorResolucion borrador = casoDeUso.getBorradores(SOLICITUD, List.of(), TOKEN).get(0);

        assertEquals("Por la cual no se aprueba la cancelación de una asignatura.", borrador.getAsunto());
        assertTrue(borrador.getConsiderandos().contains("5. Una asignatura se considera aprobada"));
        assertTrue(borrador.getConsiderandos().contains("solicita al Consejo de Facultad la cancelación de la asignatura **ELECTROMAGNETISMO**"));
        assertTrue(borrador.getConsiderandos().contains("7. El Consejo de Facultad, reunido en sesión ordinaria el día 30 de octubre de 2026, según consta en el Acta N° 045,"));
        assertTrue(borrador.getConsiderandos().endsWith("no se acredita una condición de salud debidamente sustentada."));
        assertTrue(borrador.getArticuloPrimero().startsWith("**ARTÍCULO PRIMERO:** NO APROBAR la cancelación de la asignatura **ELECTROMAGNETISMO**"));
        assertTrue(borrador.getFilas().isEmpty());
        assertTrue(borrador.getArticulosSiguientes().contains("**ARTÍCULO TERCERO:** Enviar copia de esta resolución"));
    }

    @Test
    void elPdfDelConsejoLlevaElNumeroElCierreYLaTablaConElCodigo() throws Exception {
        conDecision("APROBADA_POR_CONSEJO", true);
        BorradorResolucion borrador = casoDeUso.getBorradores(SOLICITUD, List.of(), TOKEN).get(0);
        borrador.setPrefijo(null);
        borrador.setConsejo(null);

        ArchivoAdjunto pdf = casoDeUso.generarPdf(SOLICITUD, borrador, TOKEN);

        String texto;
        try (PDDocument documento = Loader.loadPDF(pdf.getContenido())) {
            texto = new PDFTextStripper().getText(documento).replaceAll("\\s+", " ");
        }
        assertTrue(texto.contains("RESOLUCIÓN NÚMERO 8.4.3-4.4/562 DE 2026"));
        assertTrue(texto.contains("Para constancia se firma en Popayán"));
        assertTrue(texto.contains("PIS-021"));
        assertTrue(texto.contains("Presidente Consejo de Facultad"));
        assertTrue(texto.contains("Revisó y Aprobó"));
        assertEquals("Resolucion-2026-CA-0042-562.pdf", pdf.getNombreOriginal());
    }

    @Test
    void conElDecanoSigueLaPlantillaDeSiempre() {
        conDecision("APROBADA_POR_DECANO", true);

        BorradorResolucion borrador = casoDeUso.getBorradores(SOLICITUD, List.of(), TOKEN).get(0);

        assertNull(borrador.getConsejo());
        assertEquals("8.4.2-4.10/", borrador.getPrefijo());
        assertEquals("Decano", borrador.getCargoFirmante());
        assertEquals("Por la cual se acepta la cancelación de una asignatura (s).", borrador.getAsunto());
    }
}
