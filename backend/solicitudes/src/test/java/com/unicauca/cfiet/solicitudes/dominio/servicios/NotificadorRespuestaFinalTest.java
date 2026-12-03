package com.unicauca.cfiet.solicitudes.dominio.servicios;

import com.unicauca.cfiet.solicitudes.aplicacion.output.AnexoAcademicoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.CorreoIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.GeneradorPdfRespuestaIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.ResolucionAcademicaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.SolicitudCancelacionAsignaturaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.SolicitudCancelacionMatriculaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.SolicitudExamenSupletorioGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.UsuarioGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.*;
import com.unicauca.cfiet.solicitudes.infraestructura.output.correo.PreparacionCorreoImplAdaptador;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.APROBADA;
import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.APROBADA_POR_DECANO;
import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.RECHAZADA;
import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.RECHAZADA_POR_DECANO;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class NotificadorRespuestaFinalTest {

    private static final String SOLICITUD = "sol-1";
    private static final String DARCA = "darca@unicauca.edu.co";
    private static final LocalDate FECHA = LocalDate.of(2026, 10, 15);
    private static final byte[] PDF = {37, 80, 68, 70};
    private static final String SALTO = System.lineSeparator();

    private final SolicitudCancelacionAsignaturaGatewayIntPuerto cancelacionGateway = mock(SolicitudCancelacionAsignaturaGatewayIntPuerto.class);
    private final SolicitudCancelacionMatriculaGatewayIntPuerto matriculaGateway = mock(SolicitudCancelacionMatriculaGatewayIntPuerto.class);
    private final SolicitudExamenSupletorioGatewayIntPuerto supletorioGateway = mock(SolicitudExamenSupletorioGatewayIntPuerto.class);
    private final ResolucionAcademicaGatewayIntPuerto resolucionGateway = mock(ResolucionAcademicaGatewayIntPuerto.class);
    private final AnexoAcademicoGatewayIntPuerto anexoGateway = mock(AnexoAcademicoGatewayIntPuerto.class);
    private final UsuarioGatewayIntPuerto usuarioGateway = mock(UsuarioGatewayIntPuerto.class);
    private final CorreoIntPuerto correo = mock(CorreoIntPuerto.class);
    private final List<ResumenRespuesta> generados = new ArrayList<>();
    private final GeneradorPdfRespuestaIntPuerto generador = new GeneradorPdfRespuestaIntPuerto() {
        @Override
        public byte[] generar(ResumenRespuesta resumen) {
            generados.add(resumen);
            return PDF;
        }

        @Override
        public byte[] generarConstancia(ConstanciaComunicacion constancia) {
            return PDF;
        }
    };

    private NotificadorRespuestaFinal notificador;

    @BeforeEach
    void setUp() {
        notificador = new NotificadorRespuestaFinal(cancelacionGateway, matriculaGateway, supletorioGateway, resolucionGateway, anexoGateway, usuarioGateway,
                generador, new PreparacionCorreoImplAdaptador(), correo, DARCA);
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of());
    }

    private SolicitudAcademica solicitud(String radicado, String etapa) {
        return SolicitudAcademica.builder()
                .uuidSolicitudAcademica(SOLICITUD)
                .radicado(radicado)
                .estudiante(Estudiante.builder()
                        .uuidUsuario("est-1")
                        .codigoEstudiantil("104618021")
                        .programaAcademico(ProgramaAcademico.builder().nombre("Ingeniería de Sistemas").sigla("ISI").build())
                        .usuario(Usuario.builder().uuidUsuario("est-1").nombres("Ana María").apellidos("Muñoz Peña")
                                .correoElectronico("est@unicauca.edu.co").build())
                        .build())
                .etapa(EtapaSolicitudAcademica.builder().codigo(etapa).build())
                .build();
    }

    private AsignaturaSolicitudAcademica asignatura(String codigo, String nombre, Boolean aprobadaPorDecano, String situacion) {
        return AsignaturaSolicitudAcademica.builder()
                .uuidAsignaturaSolicitud("as-" + codigo)
                .asignaturaMatriculada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura(codigo).nombreAsignatura(nombre).build()).build())
                .aprobadaPorDecano(aprobadaPorDecano)
                .situacionCancelar(situacion == null ? null : SituacionAcademicaAsignatura.builder().nombre(situacion).build())
                .situacionNuevaMatricula(Boolean.TRUE.equals(aprobadaPorDecano)
                        ? SituacionAcademicaAsignatura.builder().nombre("Cursada por primera vez (R1)").build() : null)
                .build();
    }

    private void cancelacionCon(AsignaturaSolicitudAcademica... asignaturas) {
        when(cancelacionGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudCancelacionAsignatura.builder()
                .asignaturas(new ArrayList<>(List.of(asignaturas))).build());
    }

    private void supletorioCon(Docente docente) {
        when(supletorioGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudExamenSupletorio.builder()
                .asignaturaMatriculada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura("ISI-004").nombreAsignatura("Señales y Sistemas").build()).build())
                .tipoCausa(CausaSupletorio.OTRA)
                .docente(docente)
                .build());
    }

    private Docente docente() {
        return Docente.builder().uuidUsuario("doc-1").nombres("Luis").apellidos("Ordóñez").build();
    }

    private void conResolucionYAdicional() {
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(ResolucionAcademica.builder().urlArchivo("/api/anexos/sol-1/res.pdf").build());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(
                AnexoAcademico.builder().nombreArchivo("acta.pdf").tipoArchivo("application/pdf").urlArchivo("/api/anexos/sol-1/acta.pdf")
                        .tipoAnexoAcademico(TipoAnexoAcademico.builder().nombre("Documento adicional de la respuesta").build()).build(),
                AnexoAcademico.builder().nombreArchivo("carta.pdf").urlArchivo("/api/anexos/sol-1/carta.pdf")
                        .tipoAnexoAcademico(TipoAnexoAcademico.builder().nombre("Carta de solicitud").build()).build()));
    }

    private AnexoAcademico anexoDe(String tipo, String nombreArchivo) {
        return AnexoAcademico.builder().nombreArchivo(nombreArchivo).tipoArchivo("application/pdf").urlArchivo("/api/anexos/sol-1/" + nombreArchivo)
                .tipoAnexoAcademico(TipoAnexoAcademico.builder().nombre(tipo).build()).build();
    }

    private void supletorioPagadoConTodo() {
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(
                anexoDe("Formato firmado", "for23.pdf"),
                anexoDe("Soporte de la justificación de la no presentación", "incapacidad.pdf"),
                anexoDe("Recibo de pago", "recibo.pdf"),
                anexoDe("Comprobante de pago", "comprobante-viejo.pdf"),
                anexoDe("Comprobante de pago", "comprobante.pdf"),
                anexoDe("Documento adicional de la respuesta", "acta.pdf"),
                anexoDe("Formato firmado por el Decano", "formato-decano.pdf")));
    }

    @SuppressWarnings("unchecked")
    private ArgumentCaptor<List<AdjuntoCorreo>> capturaAdjuntos() {
        return ArgumentCaptor.forClass(List.class);
    }

    @Test
    void darcaRecibeLaCancelacionDeUnaAsignaturaAprobadaConPdfYResolucionSinDocumentoAdicional() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, "Bajo rendimiento"));
        conResolucionYAdicional();

        notificador.avisarDarca(solicitud("2026-CA-0003", APROBADA), TipoProcesoAcademico.CANCELACION_ASIGNATURA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo, times(1)).enviar(eq(DARCA), eq("DARCA - Notificación de Cancelación de asignatura - Radicado 2026-CA-0003"),
                texto.capture(), adjuntos.capture());
        assertEquals("Popayán, Cauca, 15 de octubre de 2026" + SALTO + SALTO
                + "El estudiante Ana María Muñoz Peña, con código 104618021, cancela la asignatura Cálculo I (aprobada)." + SALTO + SALTO
                + "La información de la respuesta está en el PDF adjunto.", texto.getValue());
        assertEquals(List.of("Radicado-2026-CA-0003.pdf", "Resolucion-2026-CA-0003.pdf"),
                adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertArrayEquals(PDF, adjuntos.getValue().get(0).getContenido());
        assertEquals("application/pdf", adjuntos.getValue().get(0).getTipoContenido());
        assertEquals("/api/anexos/sol-1/res.pdf", adjuntos.getValue().get(1).getUrlArchivo());

        ResumenRespuesta resumen = generados.get(0);
        assertEquals("2026-CA-0003", resumen.getRadicado());
        assertEquals("Cancelación de Asignatura", resumen.getTipoSolicitud());
        assertEquals(FECHA, resumen.getFechaRespuesta());
        assertEquals("Ana María Muñoz Peña", resumen.getEstudiante());
        assertEquals("104618021", resumen.getCodigoEstudiantil());
        assertEquals("Ingeniería de Sistemas", resumen.getPrograma());
        assertEquals("Aprobada", resumen.getEstadoFinal());
        assertEquals("Bajo rendimiento", resumen.getAsignaturas().get(0).getSituacionAlCancelar());
    }

    @Test
    void conVariasAsignaturasLaFraseCuentaAprobadasYRechazadasYElPdfDetallaCadaUna() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, "Bajo rendimiento"),
                asignatura("ISI-002", "Física I", false, null),
                asignatura("ISI-003", "Álgebra", true, "Calamidad"));

        notificador.avisarDarca(solicitud("2026-CA-0004", APROBADA), TipoProcesoAcademico.CANCELACION_ASIGNATURA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        verify(correo).enviar(eq(DARCA), any(), texto.capture(), any());
        assertTrue(texto.getValue().contains("con código 104618021, solicita cancelar 3 asignaturas: 2 aprobadas y 1 no aprobada."));
        List<AsignaturaResumenRespuesta> asignaturas = generados.get(0).getAsignaturas();
        assertEquals(List.of("ISI-001", "ISI-002", "ISI-003"), asignaturas.stream().map(AsignaturaResumenRespuesta::getCodigo).toList());
        assertEquals(List.of("Aprobada", "No aprobada", "Aprobada"), asignaturas.stream().map(AsignaturaResumenRespuesta::getDecision).toList());
        assertEquals(List.of("Bajo rendimiento", "No aplica", "Calamidad"),
                asignaturas.stream().map(AsignaturaResumenRespuesta::getSituacionAlCancelar).toList());
        assertEquals(List.of("Cursada por primera vez (R1)", "No aplica", "Cursada por primera vez (R1)"),
                asignaturas.stream().map(AsignaturaResumenRespuesta::getSituacionNuevaMatricula).toList());
    }

    @Test
    void elRechazoDelFuncionarioEnAsignaturaMarcaTodasRechazadas() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", null, "Bajo rendimiento"));

        notificador.avisarDarca(solicitud("2026-CA-0005", RECHAZADA), TipoProcesoAcademico.CANCELACION_ASIGNATURA,
                AccionEtapa.RECHAZAR_FUNCIONARIO, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        verify(correo).enviar(eq(DARCA), any(), texto.capture(), any());
        assertTrue(texto.getValue().contains("solicita cancelar la asignatura Cálculo I (no aprobada)."));
        assertEquals("No aprobada", generados.get(0).getEstadoFinal());
        assertEquals("No aplica", generados.get(0).getAsignaturas().get(0).getSituacionAlCancelar());
    }

    @Test
    void darcaRecibeLaMatriculaRechazadaSoloConLaResolucionYElMotivo() {
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(ResolucionAcademica.builder().urlArchivo("/api/anexos/sol-1/res.pdf").build());
        when(matriculaGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudCancelacionMatricula.builder().motivoCancelacion("Viaje al exterior").build());

        notificador.avisarDarca(solicitud("2026-CM-0002", RECHAZADA), TipoProcesoAcademico.CANCELACION_MATRICULA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), eq("DARCA - Notificación de Cancelación de matrícula - Radicado 2026-CM-0002"), texto.capture(),
                adjuntos.capture());
        assertTrue(texto.getValue().contains("El estudiante Ana María Muñoz Peña, con código 104618021, solicita cancelar su matrícula (no aprobada)."));
        assertTrue(texto.getValue().contains("Motivo: Viaje al exterior"));
        assertEquals(List.of("Resolucion-2026-CM-0002.pdf"), adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertTrue(generados.isEmpty());
        verifyNoInteractions(cancelacionGateway, supletorioGateway);
    }

    @Test
    void laRespuestaDeLaMatriculaLlegaADarcaConResolucionFormatoYSoportesSinNadaMas() {
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(ResolucionAcademica.builder().urlArchivo("/api/anexos/sol-1/res.pdf").build());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(
                anexoDe("Paz y salvos (un solo PDF con todos los paz y salvos)", "paz.pdf"),
                anexoDe("Formato firmado por el estudiante", "for83.pdf"),
                soporteLibre("certificado-medico.pdf"),
                anexoDe("Documento adicional de la respuesta", "acta.pdf"),
                anexoDe("Formato firmado por el Decano", "formato-decano.pdf")));

        notificador.avisarDarca(solicitud("2026-CM-0012", APROBADA), TipoProcesoAcademico.CANCELACION_MATRICULA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), texto.capture(), adjuntos.capture());
        assertEquals(List.of("Resolucion-2026-CM-0012.pdf", "Formato-2026-CM-0012.pdf", "certificado-medico.pdf"),
                adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertTrue(texto.getValue().contains("Se adjuntan la Resolución, el formato de la solicitud firmado por el Decano"));
        assertTrue(generados.isEmpty());
    }

    @Test
    void enElRechazoDirectoDarcaRecibeElPdfSinResolucionNiDocumentoAdicional() {
        conResolucionYAdicional();

        notificador.avisarDarca(solicitud("2026-CM-0009", RECHAZADA), TipoProcesoAcademico.CANCELACION_MATRICULA, AccionEtapa.RECHAZAR_FUNCIONARIO, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), eq("DARCA - Notificación de Cancelación de matrícula - Radicado 2026-CM-0009"), texto.capture(), adjuntos.capture());
        assertEquals(List.of("Radicado-2026-CM-0009.pdf"), adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertTrue(texto.getValue().contains("solicita cancelar su matrícula (no aprobada)."));
        verify(resolucionGateway, never()).getPorSolicitud(any());
    }

    @Test
    void elRechazoDirectoEnAsignaturaNoAdjuntaResolucionNiDocumentoAdicional() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", null, null));
        conResolucionYAdicional();

        notificador.avisarDarca(solicitud("2026-CA-0009", RECHAZADA), TipoProcesoAcademico.CANCELACION_ASIGNATURA, AccionEtapa.RECHAZAR_FUNCIONARIO, FECHA);

        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), any(), adjuntos.capture());
        assertEquals(List.of("Radicado-2026-CA-0009.pdf"), adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
    }

    @Test
    void sinResolucionNiFormatoLaRespuestaDeLaMatriculaSaleSinAdjuntos() {
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(null);

        notificador.avisarDarca(solicitud("2026-CM-0010", APROBADA), TipoProcesoAcademico.CANCELACION_MATRICULA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), any(), adjuntos.capture());
        assertTrue(adjuntos.getValue().isEmpty());
    }

    @Test
    void laMatriculaAprobadaDiceQueCancelaSuMatricula() {
        notificador.avisarDarca(solicitud("2026-CM-0003", APROBADA), TipoProcesoAcademico.CANCELACION_MATRICULA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        verify(correo).enviar(eq(DARCA), any(), texto.capture(), any());
        assertTrue(texto.getValue().contains("cancela su matrícula (aprobada)."));
    }

    @Test
    void darcaRecibeElSupletorioAprobadoSoloConFormatoComprobanteYMotivo() {
        supletorioCon(docente());
        conResolucionYAdicional();
        supletorioPagadoConTodo();

        notificador.avisarDarca(solicitud("2026-ES-0001", APROBADA), TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.APROBAR_COMPROBANTE, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), eq("DARCA - Notificación de examen supletorio - Radicado 2026-ES-0001"), texto.capture(), adjuntos.capture());
        assertTrue(texto.getValue().contains("solicita examen supletorio de la asignatura ISI-004 - Señales y Sistemas (aprobada)."));
        assertTrue(texto.getValue().contains("Motivo: Otra causa, con soporte de la justificación."));
        assertTrue(texto.getValue().contains("Se adjuntan el formato de la solicitud firmado por el Decano, el comprobante de pago"));
        assertEquals(List.of("Formato-2026-ES-0001.pdf", "comprobante.pdf", "incapacidad.pdf"),
                adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertTrue(generados.isEmpty());
        verify(resolucionGateway, never()).getPorSolicitud(any());
    }

    @Test
    void conCausaCruceDarcaRecibeElMotivoEnElTextoSinSoporte() {
        when(supletorioGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudExamenSupletorio.builder()
                .asignaturaMatriculada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura("ISI-004").nombreAsignatura("Señales y Sistemas").build()).build())
                .tipoCausa(CausaSupletorio.CRUCE)
                .cruce(CruceSupletorio.builder().asignaturaMatriculadaCruzada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura("ISI-007").nombreAsignatura("Física II").build()).build()).build())
                .build());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(
                anexoDe("Comprobante de pago", "comprobante.pdf"), anexoDe("Formato firmado por el Decano", "formato-decano.pdf")));

        notificador.avisarDarca(solicitud("2026-ES-0004", APROBADA), TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.APROBAR_COMPROBANTE, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), texto.capture(), adjuntos.capture());
        assertTrue(texto.getValue().contains("Motivo: Cruce de exámenes con la asignatura ISI-007 - Física II."));
        assertEquals(List.of("Formato-2026-ES-0004.pdf", "comprobante.pdf"), adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
    }

    @Test
    void elSupletorioRechazadoPorElComprobanteSigueConElPdfDelRadicado() {
        supletorioCon(null);
        supletorioPagadoConTodo();

        notificador.avisarDarca(solicitud("2026-ES-0005", RECHAZADA), TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.RECHAZAR_COMPROBANTE, FECHA);

        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), any(), adjuntos.capture());
        assertEquals("Radicado-2026-ES-0005.pdf", adjuntos.getValue().get(0).getNombre());
    }

    @Test
    void elSupletorioRechazadoAntesDelPagoNoTieneProfesorNiComprobante() {
        supletorioCon(null);

        notificador.avisarDarca(solicitud("2026-ES-0002", RECHAZADA), TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.RECHAZAR_FUNCIONARIO, FECHA);

        List<String> valores = generados.get(0).getDetalles().stream().map(DatoResumenRespuesta::getValor).toList();
        assertEquals("No aplica, la solicitud se cerró antes del pago", valores.get(1));
        assertEquals("Sin asignar", valores.get(2));
    }

    @Test
    void elComprobanteRechazadoQuedaEnElResumen() {
        supletorioCon(null);

        notificador.avisarDarca(solicitud("2026-ES-0003", RECHAZADA), TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.RECHAZAR_COMPROBANTE, FECHA);

        assertEquals("No aprobado", generados.get(0).getDetalles().get(1).getValor());
    }

    @Test
    void elProfesorRecibeSuCorreoSoloConElFormatoFirmado() {
        supletorioCon(docente());
        supletorioPagadoConTodo();
        when(usuarioGateway.getUsuario("doc-1")).thenReturn(Usuario.builder().uuidUsuario("doc-1").correoElectronico("lordonez@unicauca.edu.co").build());

        notificador.avisarProfesor(solicitud("2026-ES-0001", APROBADA), AccionEtapa.APROBAR_COMPROBANTE, docente(), FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo, times(1)).enviar(eq("lordonez@unicauca.edu.co"), eq("Notificación de examen supletorio - Radicado 2026-ES-0001"),
                texto.capture(), adjuntos.capture());
        assertEquals("Popayán, Cauca, 15 de octubre de 2026" + SALTO + SALTO + "Sr(a) Luis Ordóñez" + SALTO + SALTO
                + "Tiene una solicitud de examen supletorio aprobada del estudiante Ana María Muñoz Peña, con código 104618021, "
                + "de la asignatura ISI-004 - Señales y Sistemas, radicado 2026-ES-0001." + SALTO + SALTO
                + "Ingrese a la aplicación para consultarla. Se adjunta el formato de la solicitud firmado por el Decano.", texto.getValue());
        assertEquals(List.of("Formato-2026-ES-0001.pdf"), adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertEquals("/api/anexos/sol-1/formato-decano.pdf", adjuntos.getValue().get(0).getUrlArchivo());
        assertTrue(generados.isEmpty());
        verify(correo, never()).enviar(eq(DARCA), any(), any(), any());
    }

    @Test
    void sinProfesorNoSeEnviaNadaNiFalla() {
        assertDoesNotThrow(() -> notificador.avisarProfesor(solicitud("2026-ES-0001", RECHAZADA), AccionEtapa.RECHAZAR_COMPROBANTE, null, FECHA));

        verifyNoInteractions(correo, usuarioGateway, supletorioGateway);
    }

    @Test
    void unProfesorSinCorreoSeEntregaSinDestinatarioParaQueSeOmitaYSeRegistre() {
        supletorioCon(docente());
        when(usuarioGateway.getUsuario("doc-1")).thenReturn(Usuario.builder().uuidUsuario("doc-1").build());

        notificador.avisarProfesor(solicitud("2026-ES-0001", APROBADA), AccionEtapa.APROBAR_COMPROBANTE, docente(), FECHA);

        verify(correo).enviar(eq(null), eq("Notificación de examen supletorio - Radicado 2026-ES-0001"), any(), any());
    }

    @Test
    void siFallaElCorreoDeDarcaElDelProfesorSaleIgual() {
        AnexoAcademicoGatewayIntPuerto anexosConFalla = mock(AnexoAcademicoGatewayIntPuerto.class);
        when(anexosConFalla.getPorSolicitud(SOLICITUD)).thenThrow(new IllegalStateException("anexos caidos")).thenReturn(List.of());
        NotificadorRespuestaFinal conFalla = new NotificadorRespuestaFinal(cancelacionGateway, matriculaGateway, supletorioGateway, resolucionGateway, anexosConFalla,
                usuarioGateway, generador, new PreparacionCorreoImplAdaptador(), correo, DARCA);
        supletorioCon(docente());
        when(usuarioGateway.getUsuario("doc-1")).thenReturn(Usuario.builder().correoElectronico("lordonez@unicauca.edu.co").build());
        SolicitudAcademica solicitud = solicitud("2026-ES-0001", APROBADA);

        assertDoesNotThrow(() -> conFalla.avisarDarca(solicitud, TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.APROBAR_COMPROBANTE, FECHA));
        assertDoesNotThrow(() -> conFalla.avisarProfesor(solicitud, AccionEtapa.APROBAR_COMPROBANTE, docente(), FECHA));

        verify(correo, never()).enviar(eq(DARCA), any(), any(), any());
        verify(correo, times(1)).enviar(eq("lordonez@unicauca.edu.co"), any(), any(), any());
    }

    @Test
    void siFallaLaLecturaDelProfesorDarcaRecibeElSuyo() {
        supletorioCon(docente());
        when(usuarioGateway.getUsuario("doc-1")).thenThrow(new IllegalStateException("base caida"));
        SolicitudAcademica solicitud = solicitud("2026-ES-0001", APROBADA);

        assertDoesNotThrow(() -> notificador.avisarProfesor(solicitud, AccionEtapa.APROBAR_COMPROBANTE, docente(), FECHA));
        notificador.avisarDarca(solicitud, TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.APROBAR_COMPROBANTE, FECHA);

        verify(correo, times(1)).enviar(any(), any(), any(), any());
        verify(correo).enviar(eq(DARCA), any(), any(), any());
    }

    @Test
    void elResumenNoIncluyeObservaciones() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, "Bajo rendimiento"));
        SolicitudAcademica solicitud = solicitud("2026-CA-0006", APROBADA);

        ResumenRespuesta resumen = notificador.resumen(solicitud, TipoProcesoAcademico.CANCELACION_ASIGNATURA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        assertTrue(resumen.getDetalles().stream().noneMatch(dato -> dato.getEtiqueta().toLowerCase().contains("observaci")));
    }

    private AdjuntoCorreo constancia() {
        return AdjuntoCorreo.builder().nombre("Comunicacion-Estudiante-2026-CA-0003.pdf").tipoContenido("application/pdf").contenido(PDF).build();
    }

    @Test
    void sinFirmaDarcaRecibeElPdfLaResolucionYLaConstanciaSinDocumentoAdicional() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, null), asignatura("ISI-002", "Física I", false, null));
        conResolucionYAdicional();

        CorreoPreparado correoDarca = notificador.correoDarcaResolucion(solicitud("2026-CA-0003", APROBADA), FECHA, false, List.of(constancia()));

        assertEquals(DARCA, correoDarca.getDestinatario());
        assertEquals("DARCA - Notificación de Cancelación de asignatura - Radicado 2026-CA-0003", correoDarca.getAsunto());
        assertEquals(List.of("Radicado-2026-CA-0003.pdf", "Resolucion-2026-CA-0003.pdf", "Comunicacion-Estudiante-2026-CA-0003.pdf"),
                correoDarca.getAdjuntos().stream().map(AdjuntoCorreo::getNombre).toList());
        assertTrue(correoDarca.getTexto().startsWith("Popayán, Cauca, 15 de octubre de 2026"));
        assertTrue(correoDarca.getTexto().contains("solicita cancelar 2 asignaturas: 1 aprobada y 1 no aprobada."));
        assertTrue(correoDarca.getTexto().contains("se adjunta la constancia de la comunicación"));
        verify(correo, never()).enviar(any(), any(), any(), any());
    }

    @Test
    void conFirmaDarcaRecibeSoloElPdfYLaResolucionFirmada() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, null));
        conResolucionYAdicional();

        CorreoPreparado correoDarca = notificador.correoDarcaResolucion(solicitud("2026-CA-0003", APROBADA), FECHA, true, List.of(constancia()));

        assertEquals(List.of("Radicado-2026-CA-0003.pdf", "Resolucion-2026-CA-0003.pdf"),
                correoDarca.getAdjuntos().stream().map(AdjuntoCorreo::getNombre).toList());
        assertTrue(correoDarca.getTexto().contains("El estudiante firmó la Resolución"));
        assertFalse(correoDarca.getTexto().contains("Observ"));
    }

    @Test
    void laPlantillaDeDarcaUsaLaDecisionFinalYDejaLaMarcaDeLaFecha() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, null), asignatura("ISI-002", "Física I", false, null));

        String aprobada = notificador.plantillaDarcaResolucion(solicitud("2026-CA-0003", APROBADA_POR_DECANO), true, false);
        String rechazada = notificador.plantillaDarcaResolucion(solicitud("2026-CA-0003", RECHAZADA_POR_DECANO), false, true);

        assertEquals("Popayán, Cauca, {fecha}\n\nEl estudiante Ana María Muñoz Peña, con código 104618021, solicita cancelar 2 asignaturas: "
                + "1 aprobada y 1 no aprobada. La Resolución se comunicó al estudiante por correo electrónico; se adjunta la constancia de la "
                + "comunicación.\n\nLa información de la respuesta está en el PDF adjunto.", aprobada);
        assertTrue(rechazada.contains("0 aprobadas y 2 no aprobadas. El estudiante firmó la Resolución en la Decanatura"));
        assertEquals(rechazada.replace("2 no aprobadas", "x"), notificador.plantillaDarcaFirmada(rechazada.replace("2 no aprobadas", "x")));
        assertTrue(notificador.plantillaDarcaFirmada(aprobada).contains("El estudiante firmó la Resolución en la Decanatura; se adjunta la Resolución firmada."));
        assertNull(notificador.plantillaDarcaFirmada(" "));
    }

    @Test
    void conTextoGuardadoDarcaRecibeEseTextoConLaFechaDeEnvio() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, null));

        CorreoPreparado correoDarca = notificador.correoDarcaResolucion(solicitud("2026-CA-0003", APROBADA), FECHA, true, List.of(),
                "Popayán, {fecha}\n\nTexto del funcionario. {fecha}");

        assertEquals("Popayán, 15 de octubre de 2026\n\nTexto del funcionario. 15 de octubre de 2026", correoDarca.getTexto());
        assertEquals(List.of("Radicado-2026-CA-0003.pdf"), correoDarca.getAdjuntos().stream().map(AdjuntoCorreo::getNombre).toList());
    }

    @Test
    void sinDocumentoAdicionalDarcaRecibeTresPdfSinFirmaYDosConFirma() {
        cancelacionCon(asignatura("ISI-001", "Cálculo I", true, null));
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(ResolucionAcademica.builder().urlArchivo("/api/anexos/sol-1/res.pdf").build());

        assertEquals(3, notificador.correoDarcaResolucion(solicitud("2026-CA-0003", APROBADA), FECHA, false, List.of(constancia())).getAdjuntos().size());
        assertEquals(2, notificador.correoDarcaResolucion(solicitud("2026-CA-0003", APROBADA), FECHA, true, List.of(constancia())).getAdjuntos().size());
    }

    private AnexoAcademico soporteLibre(String nombre) {
        return AnexoAcademico.builder().nombreArchivo(nombre).tipoArchivo("application/pdf").urlArchivo("/api/anexos/sol-1/" + nombre).build();
    }

    @Test
    void elPdfDeLaCancelacionDeAsignaturaLlevaElMotivoYDarcaRecibeLosSoportesDelEstudiante() {
        when(cancelacionGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudCancelacionAsignatura.builder()
                .motivoCancelacion("Problemas de salud").asignaturas(new ArrayList<>(List.of(asignatura("ISI-001", "Cálculo I", null, null)))).build());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(soporteLibre("incapacidad.pdf"),
                AnexoAcademico.builder().nombreArchivo("acta.pdf").tipoAnexoAcademico(TipoAnexoAcademico.builder().nombre("Documento adicional de la respuesta").build()).build()));

        notificador.avisarDarca(solicitud("2026-CA-0010", RECHAZADA), TipoProcesoAcademico.CANCELACION_ASIGNATURA, AccionEtapa.RECHAZAR_FUNCIONARIO, FECHA);

        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), any(), adjuntos.capture());
        assertEquals(List.of("Radicado-2026-CA-0010.pdf", "incapacidad.pdf"), adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertEquals("/api/anexos/sol-1/incapacidad.pdf", adjuntos.getValue().get(1).getUrlArchivo());
        assertEquals("Problemas de salud", generados.get(0).getMotivo());
    }

    @Test
    void sinSoportesElMotivoDeLaMatriculaVaEnElTexto() {
        when(matriculaGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudCancelacionMatricula.builder().motivoCancelacion("Viaje al exterior").build());

        notificador.avisarDarca(solicitud("2026-CM-0011", APROBADA), TipoProcesoAcademico.CANCELACION_MATRICULA, AccionEtapa.ENVIAR_RESPUESTA, FECHA);

        ArgumentCaptor<String> texto = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), texto.capture(), adjuntos.capture());
        assertTrue(adjuntos.getValue().isEmpty());
        assertTrue(texto.getValue().contains("Motivo: Viaje al exterior"));
    }

    @Test
    void enElSupletorioElMotivoEsLaCausaYDarcaRecibeElSoporteDeLaJustificacion() {
        when(supletorioGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudExamenSupletorio.builder().tipoCausa(CausaSupletorio.OTRA)
                .asignaturaMatriculada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura("ISI-004").nombreAsignatura("Señales y Sistemas").build()).build())
                .build());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(soporteLibre("libre.pdf"),
                AnexoAcademico.builder().nombreArchivo("justificacion.pdf").urlArchivo("/api/anexos/sol-1/justificacion.pdf")
                        .tipoAnexoAcademico(TipoAnexoAcademico.builder().nombre("Soporte de la justificación de la no presentación").build()).build()));

        notificador.avisarDarca(solicitud("2026-ES-0012", RECHAZADA), TipoProcesoAcademico.EXAMEN_SUPLETORIO, AccionEtapa.RECHAZAR_FUNCIONARIO, FECHA);

        ArgumentCaptor<List<AdjuntoCorreo>> adjuntos = capturaAdjuntos();
        verify(correo).enviar(eq(DARCA), any(), any(), adjuntos.capture());
        assertEquals(List.of("Radicado-2026-ES-0012.pdf", "justificacion.pdf"), adjuntos.getValue().stream().map(AdjuntoCorreo::getNombre).toList());
        assertEquals("Otra causa, con soporte de la justificación", generados.get(0).getMotivo());
    }

    @Test
    void enElSupletorioPorCruceElMotivoNombraLaAsignaturaCruzada() {
        when(supletorioGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudExamenSupletorio.builder().tipoCausa(CausaSupletorio.CRUCE)
                .cruce(CruceSupletorio.builder().asignaturaMatriculadaCruzada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura("PIS-010").nombreAsignatura("Redes").build()).build()).build())
                .build());

        ResumenRespuesta resumen = notificador.resumen(solicitud("2026-ES-0013", APROBADA), TipoProcesoAcademico.EXAMEN_SUPLETORIO,
                AccionEtapa.APROBAR_COMPROBANTE, FECHA);

        assertEquals("Cruce de exámenes con la asignatura PIS-010 - Redes", resumen.getMotivo());
    }

    @Test
    void laComunicacionProgramadaADarcaAdjuntaLosSoportesAntesDeLaConstancia() {
        when(cancelacionGateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudCancelacionAsignatura.builder()
                .motivoCancelacion("Calamidad").asignaturas(new ArrayList<>(List.of(asignatura("ISI-001", "Cálculo I", true, null)))).build());
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(ResolucionAcademica.builder().urlArchivo("/api/anexos/sol-1/res.pdf").build());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(soporteLibre("evidencia.pdf")));

        CorreoPreparado sinFirma = notificador.correoDarcaResolucion(solicitud("2026-CA-0003", APROBADA), FECHA, false, List.of(constancia()));
        CorreoPreparado conFirma = notificador.correoDarcaResolucion(solicitud("2026-CA-0003", APROBADA), FECHA, true, List.of(constancia()));

        assertEquals(List.of("Radicado-2026-CA-0003.pdf", "Resolucion-2026-CA-0003.pdf", "evidencia.pdf", "Comunicacion-Estudiante-2026-CA-0003.pdf"),
                sinFirma.getAdjuntos().stream().map(AdjuntoCorreo::getNombre).toList());
        assertEquals(List.of("Radicado-2026-CA-0003.pdf", "Resolucion-2026-CA-0003.pdf", "evidencia.pdf"),
                conFirma.getAdjuntos().stream().map(AdjuntoCorreo::getNombre).toList());
        assertEquals("Calamidad", generados.get(0).getMotivo());
    }
}
