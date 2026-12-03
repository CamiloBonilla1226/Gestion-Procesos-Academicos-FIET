package com.unicauca.cfiet.solicitudes.dominio.casosdeuso;

import com.unicauca.cfiet.solicitudes.aplicacion.input.FormatoOficialCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.LogCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.RespuestaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.TramiteCancelacionAsignaturaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.AlmacenamientoAnexosIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.AnexoAcademicoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.FuncionarioAcademicoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.UsuarioGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.RemisionConsejoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.ResolucionAcademicaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.RespuestaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.SolicitudCancelacionAsignaturaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.SolicitudGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.TipoSolicitudAcademicaGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.TipoSolicitudConsejoGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.TipoSolicitudGatewayIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.helper.constantes.AnexoAcademicoConstantes;
import com.unicauca.cfiet.solicitudes.dominio.helper.constantes.RemisionConsejoConstantes;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Anexo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AnexoAcademico;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ArchivoAdjunto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Asignatura;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AsignaturaMatriculada;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AsignaturaSolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.DecisionAsignatura;
import com.unicauca.cfiet.solicitudes.dominio.modelos.DetalleRemisionConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Estudiante;
import com.unicauca.cfiet.solicitudes.dominio.modelos.EncargadoTipoSolicitud;
import com.unicauca.cfiet.solicitudes.dominio.modelos.EtapaSolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.EvaluacionAsignatura;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Funcionario;
import com.unicauca.cfiet.solicitudes.dominio.modelos.FuncionarioAcademico;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ProgramaAcademico;
import com.unicauca.cfiet.solicitudes.dominio.modelos.OrdenDelDia;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RemisionConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResolucionAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Respuesta;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SesionConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Solicitud;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudCancelacionAsignatura;
import com.unicauca.cfiet.solicitudes.dominio.modelos.TipoAnexoAcademico;
import com.unicauca.cfiet.solicitudes.dominio.modelos.TipoSolicitud;
import com.unicauca.cfiet.solicitudes.dominio.modelos.TipoSolicitudAcademica;
import com.unicauca.cfiet.solicitudes.dominio.modelos.TipoSolicitudConsejo;
import com.unicauca.cfiet.solicitudes.dominio.modelos.Usuario;
import com.unicauca.cfiet.solicitudes.infraestructura.output.formateador.ExcepcionesFormateadorImplAdaptador;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.MensajesError;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorGenericoExcepcion;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorReglaNegocioVioladaExcepcion;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorEntidadNoExisteExcepcion;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RemisionConsejoCUImplAdaptadorTest {

    private static final String TOKEN = "token";
    private static final String SOLICITUD = "11111111-1111-1111-1111-111111111111";
    private static final String PROCESO = "proceso-asignatura";
    private static final String TIPO = "tipo-julian";
    private static final String URL_APLICACION = "/api/unicauca/fiet/consejo/";
    private static final ZoneId BOGOTA = ZoneId.of("America/Bogota");
    private static final ZonedDateTime AHORA = ZonedDateTime.of(2026, 11, 27, 10, 0, 0, 0, BOGOTA);

    @Mock
    private TramiteCancelacionAsignaturaCUIntPuerto tramiteCU;

    @Mock
    private TipoSolicitudConsejoGatewayIntPuerto tipoConsejoGateway;

    @Mock
    private TipoSolicitudAcademicaGatewayIntPuerto tipoAcademicoGateway;

    @Mock
    private TipoSolicitudGatewayIntPuerto tipoSolicitudGateway;

    @Mock
    private SolicitudGatewayIntPuerto solicitudGateway;

    @Mock
    private RemisionConsejoGatewayIntPuerto remisionGateway;

    @Mock
    private AnexoAcademicoGatewayIntPuerto anexoGateway;

    @Mock
    private AlmacenamientoAnexosIntPuerto almacenamiento;

    @Mock
    private SolicitudCancelacionAsignaturaGatewayIntPuerto cancelacionGateway;

    @Mock
    private RespuestaCUIntPuerto respuestaCU;

    @Mock
    private RespuestaGatewayIntPuerto respuestaGateway;

    @Mock
    private ResolucionAcademicaGatewayIntPuerto resolucionGateway;

    @Mock
    private LogCUIntPuerto log;

    @Mock
    private UsuarioGatewayIntPuerto usuarioGateway;

    @Mock
    private FuncionarioAcademicoGatewayIntPuerto funcionarioAcademicoGateway;

    @Mock
    private FormatoOficialCUIntPuerto formatoCU;

    private RemisionConsejoCUImplAdaptador casoDeUso;
    private final List<EvaluacionAsignatura> evaluaciones = List.of(EvaluacionAsignatura.builder().uuidAsignaturaSolicitud("fila").build());

    @BeforeEach
    void setUp() {
        casoDeUso = new RemisionConsejoCUImplAdaptador(tramiteCU, tipoConsejoGateway, tipoAcademicoGateway, tipoSolicitudGateway,
                solicitudGateway, remisionGateway, anexoGateway, almacenamiento, cancelacionGateway, respuestaCU, respuestaGateway,
                resolucionGateway, usuarioGateway, funcionarioAcademicoGateway, formatoCU, new ExcepcionesFormateadorImplAdaptador(), log,
                Clock.fixed(AHORA.toInstant(), BOGOTA), URL_APLICACION);
        lenient().when(tipoAcademicoGateway.getTodos()).thenReturn(List.of(
                TipoSolicitudAcademica.builder().uuidTipoSolicitudAcademica("otro").nombre("Examen Supletorio").build(),
                TipoSolicitudAcademica.builder().uuidTipoSolicitudAcademica(PROCESO).nombre("Cancelación de Asignatura").build()));
    }

    private TipoSolicitud tipoJulian() {
        return TipoSolicitud.builder()
                .uuidTipoSolicitud(TIPO)
                .nombre("Cancelación de asignatura al Consejo")
                .seccion("asuntos pregrado")
                .objFuncionarioEncargado(Funcionario.builder().uuidUsuario("funcionario").build())
                .build();
    }

    private void conTipoEnlazado() {
        when(tipoConsejoGateway.getPorTipoAcademico(PROCESO)).thenReturn(TipoSolicitudConsejo.builder().uuidTipoSolicitud(TIPO).build());
        when(tipoSolicitudGateway.getTipoSolicitud(TIPO)).thenReturn(tipoJulian());
    }

    private SolicitudCancelacionAsignatura cancelacion() {
        Usuario usuario = Usuario.builder().uuidUsuario("estudiante").nombres("Laura").apellidos("Gómez")
                .tipoDocumento("Cédula de ciudadanía").numeroDocumento("1061").telefono("300").correoElectronico("laura@unicauca.edu.co").build();
        SolicitudAcademica solicitud = SolicitudAcademica.builder()
                .uuidSolicitudAcademica(SOLICITUD)
                .radicado("2026-CA-0007")
                .estudiante(Estudiante.builder().uuidUsuario("estudiante").usuario(usuario).codigoEstudiantil("104600")
                        .programaAcademico(ProgramaAcademico.builder().nombre("Ingeniería de Sistemas").build()).build())
                .build();
        AsignaturaSolicitudAcademica fila = AsignaturaSolicitudAcademica.builder()
                .uuidAsignaturaSolicitud("fila")
                .asignaturaMatriculada(AsignaturaMatriculada.builder()
                        .asignatura(Asignatura.builder().codigoAsignatura("PIS-014").nombreAsignatura("Cálculo I").build())
                        .build())
                .build();
        return SolicitudCancelacionAsignatura.builder()
                .solicitudAcademica(solicitud)
                .motivoCancelacion("Calamidad doméstica")
                .asignaturas(List.of(fila))
                .build();
    }

    private AnexoAcademico anexo(String nombreTipo, String url, LocalDateTime fecha) {
        return AnexoAcademico.builder()
                .tipoAnexoAcademico(nombreTipo == null ? null : TipoAnexoAcademico.builder().nombre(nombreTipo).build())
                .urlArchivo(url)
                .fechaSubida(fecha)
                .build();
    }

    @Test
    void sinTipoEnlazadoNoSeRemiteNiSeEscribeNada() {
        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.remitir(SOLICITUD, evaluaciones, null, TOKEN));

        assertEquals(MensajesError.SIN_TIPO_CONSEJO, error.getMessage());
        verifyNoInteractions(tramiteCU, solicitudGateway, remisionGateway, almacenamiento);
    }

    @Test
    void unEnlaceCuyoTipoYaNoExisteTambienSeRechaza() {
        when(tipoConsejoGateway.getPorTipoAcademico(PROCESO)).thenReturn(TipoSolicitudConsejo.builder().uuidTipoSolicitud(TIPO).build());

        assertThrows(ErrorReglaNegocioVioladaExcepcion.class, () -> casoDeUso.remitir(SOLICITUD, evaluaciones, null, TOKEN));
        verifyNoInteractions(tramiteCU);
    }

    @Test
    void remiteYCreaLaEspejoPendienteConElEstudianteElFormatoActualizadoYLosSoportes() {
        conTipoEnlazado();
        SolicitudCancelacionAsignatura cancelacion = cancelacion();
        when(tramiteCU.remitirAConsejo(SOLICITUD, evaluaciones, "obs", TOKEN)).thenReturn(cancelacion);
        String formato = AnexoAcademicoConstantes.FORMATO_FIRMADO_ESTUDIANTE;
        LocalDateTime dia = LocalDateTime.of(2026, 11, 20, 8, 0);
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(
                anexo(formato, "/api/anexos/" + SOLICITUD + "/viejo.pdf", dia),
                anexo(null, "/api/anexos/" + SOLICITUD + "/soporte.jpg", dia.plusHours(2)),
                anexo(formato, "/api/anexos/" + SOLICITUD + "/vigente.pdf", dia.plusHours(1)),
                anexo("Formato firmado por el Decano", "/api/anexos/" + SOLICITUD + "/decano.pdf", dia.plusHours(3))));
        when(almacenamiento.leer(anyString())).thenAnswer(invocacion -> ((String) invocacion.getArgument(0)).getBytes());
        when(almacenamiento.guardar(anyString(), anyString(), any())).thenAnswer(invocacion ->
                "/api/anexos/" + invocacion.getArgument(0) + "/" + invocacion.getArgument(1));
        when(solicitudGateway.guardarSolicitud(any())).thenAnswer(invocacion -> invocacion.getArgument(0));
        byte[] compuesto = new byte[]{7, 8, 9};
        when(formatoCU.componer(SOLICITUD, List.of(), null, TOKEN)).thenReturn(ArchivoAdjunto.builder().contenido(compuesto).build());

        SolicitudCancelacionAsignatura resultado = casoDeUso.remitir(SOLICITUD, evaluaciones, "obs", TOKEN);

        assertSame(cancelacion, resultado);
        ArgumentCaptor<Solicitud> espejo = ArgumentCaptor.forClass(Solicitud.class);
        verify(solicitudGateway).guardarSolicitud(espejo.capture());
        Solicitud guardada = espejo.getValue();
        assertEquals("PENDIENTE AL ORDEN DEL DÍA", guardada.getEstado());
        assertEquals(TIPO, guardada.getObjTipoSolicitud().getUuidTipoSolicitud());
        assertEquals("funcionario", guardada.getObjFuncionario().getUuidUsuario());
        assertEquals("2026-CA-0007", guardada.getConsecutivo());
        assertEquals("Cancelación de asignatura - Radicado 2026-CA-0007 - Laura Gómez", guardada.getNombre());
        assertEquals("El estudiante Laura Gómez, código 104600, del programa Ingeniería de Sistemas, solicita al Consejo de Facultad la "
                + "cancelación de una asignatura que cursa en calidad de repitente.", guardada.getDescripcion());
        assertFalse(guardada.getDescripcion().contains("Calamidad"));
        assertFalse(guardada.getDescripcion().contains("Cálculo"));
        assertEquals("1061", guardada.getInformacionSolicitante().getNumeroDocumento());
        assertEquals("laura@unicauca.edu.co", guardada.getInformacionSolicitante().getCorreoElectronico());
        assertSame(guardada, guardada.getInformacionSolicitante().getSolicitud());

        assertEquals(List.of("Formato de la solicitud firmado por el estudiante", "Soporte del motivo 1"),
                guardada.getAnexos().stream().map(Anexo::getNombre).toList());
        verify(almacenamiento, never()).leer("/api/anexos/" + SOLICITUD + "/vigente.pdf");
        verify(almacenamiento).leer("/api/anexos/" + SOLICITUD + "/soporte.jpg");
        verify(almacenamiento, never()).leer("/api/anexos/" + SOLICITUD + "/viejo.pdf");
        InOrder orden = inOrder(tramiteCU, formatoCU);
        orden.verify(tramiteCU).remitirAConsejo(SOLICITUD, evaluaciones, "obs", TOKEN);
        orden.verify(formatoCU).componer(SOLICITUD, List.of(), null, TOKEN);
        verify(almacenamiento, never()).leer("/api/anexos/" + SOLICITUD + "/decano.pdf");
        for (Anexo copia : guardada.getAnexos()) {
            assertTrue(copia.getUrlAnexo().startsWith(URL_APLICACION + "solicitudes/anexos/" + guardada.getUuidSolicitud() + "/"));
            assertSame(guardada, copia.getObjSolicitud());
        }
        assertTrue(guardada.getAnexos().get(0).getUrlAnexo().endsWith(".pdf"));
        assertTrue(guardada.getAnexos().get(1).getUrlAnexo().endsWith(".jpg"));
        verify(almacenamiento).guardar(eq(guardada.getUuidSolicitud()), endsWith(".pdf"), same(compuesto));
        verify(almacenamiento, times(2)).guardar(eq(guardada.getUuidSolicitud()), anyString(), any());

        ArgumentCaptor<RemisionConsejo> remision = ArgumentCaptor.forClass(RemisionConsejo.class);
        verify(remisionGateway).guardar(remision.capture());
        assertEquals(guardada.getUuidSolicitud(), remision.getValue().getUuidSolicitud());
        assertEquals(SOLICITUD, remision.getValue().getSolicitudAcademica().getUuidSolicitudAcademica());
        assertEquals(AHORA.toLocalDateTime(), remision.getValue().getFechaRemision());
        verify(log).crearLog(eq("Remitir cancelación de asignatura al Consejo"), contains("2026-CA-0007"), eq(TOKEN));
    }

    private void remitirConEnlace(Funcionario deJulian, FuncionarioAcademico academico) {
        TipoSolicitud tipo = tipoJulian();
        tipo.setObjFuncionarioEncargado(deJulian);
        when(tipoConsejoGateway.getPorTipoAcademico(PROCESO)).thenReturn(TipoSolicitudConsejo.builder()
                .uuidTipoSolicitud(TIPO).encargadoAcademico(academico).build());
        when(tipoSolicitudGateway.getTipoSolicitud(TIPO)).thenReturn(tipo);
        when(tramiteCU.remitirAConsejo(SOLICITUD, evaluaciones, null, TOKEN)).thenReturn(cancelacion());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of());
        when(solicitudGateway.guardarSolicitud(any())).thenAnswer(invocacion -> invocacion.getArgument(0));

        casoDeUso.remitir(SOLICITUD, evaluaciones, null, TOKEN);
    }

    @Test
    void conEncargadoDeJulianLaEspejoLoLlevaYLaRemisionNoTieneAcademico() {
        remitirConEnlace(Funcionario.builder().uuidUsuario("funcionario").build(), null);

        ArgumentCaptor<Solicitud> espejo = ArgumentCaptor.forClass(Solicitud.class);
        verify(solicitudGateway).guardarSolicitud(espejo.capture());
        assertEquals("funcionario", espejo.getValue().getObjFuncionario().getUuidUsuario());
        ArgumentCaptor<RemisionConsejo> remision = ArgumentCaptor.forClass(RemisionConsejo.class);
        verify(remisionGateway).guardar(remision.capture());
        assertNull(remision.getValue().getEncargadoAcademico());
    }

    @Test
    void conEncargadoAcademicoSeGuardaEnLaRemisionYLaEspejoQuedaSinFuncionario() {
        remitirConEnlace(null, FuncionarioAcademico.builder().uuidUsuario("academico").build());

        ArgumentCaptor<Solicitud> espejo = ArgumentCaptor.forClass(Solicitud.class);
        verify(solicitudGateway).guardarSolicitud(espejo.capture());
        assertNull(espejo.getValue().getObjFuncionario());
        ArgumentCaptor<RemisionConsejo> remision = ArgumentCaptor.forClass(RemisionConsejo.class);
        verify(remisionGateway).guardar(remision.capture());
        assertEquals("academico", remision.getValue().getEncargadoAcademico().getUuidUsuario());
    }

    @Test
    void sinEncargadoNoSeRemiteNiSeEscribeNada() {
        TipoSolicitud tipo = tipoJulian();
        tipo.setObjFuncionarioEncargado(null);
        when(tipoConsejoGateway.getPorTipoAcademico(PROCESO)).thenReturn(TipoSolicitudConsejo.builder().uuidTipoSolicitud(TIPO).build());
        when(tipoSolicitudGateway.getTipoSolicitud(TIPO)).thenReturn(tipo);

        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.remitir(SOLICITUD, evaluaciones, null, TOKEN));

        assertEquals(MensajesError.SIN_ENCARGADO_CONSEJO, error.getMessage());
        verifyNoInteractions(tramiteCU, solicitudGateway, remisionGateway, almacenamiento, anexoGateway, log);
    }

    @Test
    void sinRemisionNoHayEncargado() {
        assertNull(casoDeUso.getEncargado(SOLICITUD));
        assertNull(casoDeUso.getEncargado(null));
        verifyNoInteractions(solicitudGateway);
    }

    @Test
    void elEncargadoDeJulianEnLaEspejoTienePrecedencia() {
        RemisionConsejo remision = remision();
        remision.setEncargadoAcademico(FuncionarioAcademico.builder().uuidUsuario("academico").build());
        when(remisionGateway.getPorSolicitudAcademica(SOLICITUD)).thenReturn(remision);
        Solicitud espejo = espejo(null);
        espejo.setObjFuncionario(Funcionario.builder().uuidUsuario("funcionario").nombres("Ana").apellidos("Ruiz").build());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo);

        EncargadoTipoSolicitud encargado = casoDeUso.getEncargado(SOLICITUD);

        assertEquals("funcionario", encargado.getUuidUsuario());
        assertEquals("Ana", encargado.getNombres());
        assertEquals("Ruiz", encargado.getApellidos());
        assertEquals(RemisionConsejoConstantes.ENCARGADO_FUNCIONARIO, encargado.getTipo());
    }

    @Test
    void sinFuncionarioEnLaEspejoElEncargadoEsElAcademico() {
        RemisionConsejo remision = remision();
        remision.setEncargadoAcademico(FuncionarioAcademico.builder().uuidUsuario("academico")
                .usuario(Usuario.builder().uuidUsuario("academico").nombres("Luis").apellidos("Paz").build()).build());
        when(remisionGateway.getPorSolicitudAcademica(SOLICITUD)).thenReturn(remision);
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(null));

        EncargadoTipoSolicitud encargado = casoDeUso.getEncargado(SOLICITUD);

        assertEquals("academico", encargado.getUuidUsuario());
        assertEquals("Luis", encargado.getNombres());
        assertEquals(RemisionConsejoConstantes.ENCARGADO_FUNCIONARIO_ACADEMICO, encargado.getTipo());
    }

    @Test
    void laRespuestaDeUnaEspejoNoSeEditaDesdeJulian() {
        when(respuestaGateway.getRespuesta("respuesta")).thenReturn(Respuesta.builder().uuidRespuesta("respuesta")
                .solicitud(Solicitud.builder().uuidSolicitud(ESPEJO).build()).build());
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());

        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.verificarRespuestaEditable("respuesta"));

        assertEquals(MensajesError.RESPUESTA_ESPEJO_AUTOMATICA, error.getMessage());
    }

    @Test
    void laRespuestaDeUnaSolicitudDeJulianSiSeEdita() {
        when(respuestaGateway.getRespuesta("respuesta")).thenReturn(Respuesta.builder().uuidRespuesta("respuesta")
                .solicitud(Solicitud.builder().uuidSolicitud("otra").build()).build());

        assertDoesNotThrow(() -> casoDeUso.verificarRespuestaEditable("respuesta"));
    }

    @Test
    void unaRespuestaInexistenteLaManejaJulian() {
        assertDoesNotThrow(() -> casoDeUso.verificarRespuestaEditable("nada"));
        assertDoesNotThrow(() -> casoDeUso.verificarRespuestaEditable(null));
        verifyNoInteractions(remisionGateway);
    }

    @Test
    void sinNingunEncargadoGuardadoDevuelveNulo() {
        when(remisionGateway.getPorSolicitudAcademica(SOLICITUD)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(null));

        assertNull(casoDeUso.getEncargado(SOLICITUD));
    }

    private static final String ESPEJO = "22222222-2222-2222-2222-222222222222";

    private RemisionConsejo remision() {
        return RemisionConsejo.builder()
                .solicitudAcademica(SolicitudAcademica.builder().uuidSolicitudAcademica(SOLICITUD).build())
                .uuidSolicitud(ESPEJO)
                .build();
    }

    private Solicitud espejo(OrdenDelDia orden) {
        return Solicitud.builder().uuidSolicitud(ESPEJO).nombre("Cancelación de asignatura - Radicado 2026-CA-0007").estado("AGREGADO EN EL ORDEN DEL DÍA")
                .objOrdenDelDia(orden).build();
    }

    private OrdenDelDia orden() {
        return OrdenDelDia.builder().uuidOrdenDelDia("orden").fecha("2026-11-20").numeroActa("045").build();
    }

    private SolicitudCancelacionAsignatura decidida(boolean... aprobadas) {
        SolicitudCancelacionAsignatura cancelacion = cancelacion();
        List<AsignaturaSolicitudAcademica> filas = new java.util.ArrayList<>();
        for (int i = 0; i < aprobadas.length; i++)
            filas.add(AsignaturaSolicitudAcademica.builder()
                    .uuidAsignaturaSolicitud("fila" + i)
                    .aprobadaPorDecano(aprobadas[i])
                    .asignaturaMatriculada(AsignaturaMatriculada.builder()
                            .asignatura(Asignatura.builder().codigoAsignatura("PIS-01" + i).nombreAsignatura("Materia " + i).build())
                            .build())
                    .build());
        cancelacion.setAsignaturas(filas);
        return cancelacion;
    }

    @Test
    void unaSolicitudQueNoVinoDelConsejoNoTieneDetalle() {
        assertNull(casoDeUso.getDetalle(ESPEJO));
        verifyNoInteractions(solicitudGateway, cancelacionGateway);
    }

    @Test
    void elDetalleTraeLaCancelacionLaOrdenYLaRespuesta() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));
        when(cancelacionGateway.getPorSolicitud(SOLICITUD)).thenReturn(cancelacion());
        when(respuestaGateway.getRespuestaPorSolicitud(ESPEJO)).thenReturn(Respuesta.builder().uuidRespuesta("respuesta").build());

        DetalleRemisionConsejo detalle = casoDeUso.getDetalle(ESPEJO);

        assertEquals("2026-CA-0007", detalle.getCancelacion().getSolicitudAcademica().getRadicado());
        assertEquals("045", detalle.getOrdenDelDia().getNumeroActa());
        assertEquals("respuesta", detalle.getRespuesta().getUuidRespuesta());
    }

    private SolicitudCancelacionAsignatura enEtapa(String etapa) {
        SolicitudCancelacionAsignatura cancelacion = cancelacion();
        cancelacion.getSolicitudAcademica().setEtapa(EtapaSolicitudAcademica.builder().codigo(etapa).build());
        return cancelacion;
    }

    private void espejoDecidida(String etapa, Solicitud espejo) {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo);
        lenient().when(cancelacionGateway.getPorSolicitud(SOLICITUD)).thenReturn(enEtapa(etapa));
    }

    @Test
    void reasignaDeUnFuncionarioDeJulianAUnFuncionarioAcademico() {
        Solicitud espejo = espejo(orden());
        espejo.setObjFuncionario(Funcionario.builder().uuidUsuario("funcionario").build());
        espejoDecidida("APROBADA_POR_CONSEJO", espejo);
        Usuario usuario = Usuario.builder().uuidUsuario("academico").nombres("Luis").apellidos("Paz").estado(true).build();
        when(usuarioGateway.getUsuario("academico")).thenReturn(usuario);
        when(funcionarioAcademicoGateway.getPorUuid("academico")).thenReturn(FuncionarioAcademico.builder().uuidUsuario("academico").usuario(usuario).build());

        DetalleRemisionConsejo detalle = casoDeUso.reasignarEncargado(ESPEJO, " academico ", TOKEN);

        ArgumentCaptor<Solicitud> guardada = ArgumentCaptor.forClass(Solicitud.class);
        verify(solicitudGateway).guardarSolicitud(guardada.capture());
        assertNull(guardada.getValue().getObjFuncionario());
        ArgumentCaptor<RemisionConsejo> remision = ArgumentCaptor.forClass(RemisionConsejo.class);
        verify(remisionGateway).guardar(remision.capture());
        assertEquals("academico", remision.getValue().getEncargadoAcademico().getUuidUsuario());
        assertEquals("academico", detalle.getEncargado().getUuidUsuario());
        assertEquals(RemisionConsejoConstantes.ENCARGADO_FUNCIONARIO_ACADEMICO, detalle.getEncargado().getTipo());
        verify(log).crearLog(eq("Reasignar encargado de solicitud del Consejo"), contains("academico"), eq(TOKEN));
    }

    @Test
    void reasignaDeUnFuncionarioAcademicoAUnFuncionarioDeJulian() {
        espejoDecidida("NO_APROBADA_POR_CONSEJO", espejo(orden()));
        Funcionario funcionario = Funcionario.builder().uuidUsuario("funcionario").nombres("Ana").apellidos("Ruiz").build();
        when(usuarioGateway.getUsuario("funcionario")).thenReturn(funcionario);

        DetalleRemisionConsejo detalle = casoDeUso.reasignarEncargado(ESPEJO, "funcionario", TOKEN);

        ArgumentCaptor<Solicitud> guardada = ArgumentCaptor.forClass(Solicitud.class);
        verify(solicitudGateway).guardarSolicitud(guardada.capture());
        assertSame(funcionario, guardada.getValue().getObjFuncionario());
        ArgumentCaptor<RemisionConsejo> remision = ArgumentCaptor.forClass(RemisionConsejo.class);
        verify(remisionGateway).guardar(remision.capture());
        assertNull(remision.getValue().getEncargadoAcademico());
        assertEquals("Ana", detalle.getEncargado().getNombres());
        assertEquals(RemisionConsejoConstantes.ENCARGADO_FUNCIONARIO, detalle.getEncargado().getTipo());
        verifyNoInteractions(funcionarioAcademicoGateway);
    }

    @ParameterizedTest
    @ValueSource(strings = {"APROBADA", "RECHAZADA"})
    void unaSolicitudTerminadaNoCambiaDeEncargado(String etapa) {
        espejoDecidida(etapa, espejo(orden()));

        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.reasignarEncargado(ESPEJO, "funcionario", TOKEN));

        assertEquals(String.format(MensajesError.ENCARGADO_SOLICITUD_FINALIZADA, "2026-CA-0007"), error.getMessage());
        verify(solicitudGateway, never()).guardarSolicitud(any());
        verify(remisionGateway, never()).guardar(any());
    }

    @Test
    void unUsuarioQueNoEsNiFuncionarioNiAcademicoNoSeAsigna() {
        espejoDecidida("EN_REVISION_CONSEJO", espejo(orden()));
        when(usuarioGateway.getUsuario("estudiante")).thenReturn(Usuario.builder().uuidUsuario("estudiante").build());

        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.reasignarEncargado(ESPEJO, "estudiante", TOKEN));
        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.reasignarEncargado(ESPEJO, "nadie", TOKEN));
        verify(solicitudGateway, never()).guardarSolicitud(any());
        verify(remisionGateway, never()).guardar(any());
    }

    @Test
    void unFuncionarioAcademicoInactivoNoSeAsigna() {
        espejoDecidida("EN_REVISION_CONSEJO", espejo(orden()));
        Usuario usuario = Usuario.builder().uuidUsuario("academico").estado(false).build();
        when(usuarioGateway.getUsuario("academico")).thenReturn(usuario);
        when(funcionarioAcademicoGateway.getPorUuid("academico")).thenReturn(FuncionarioAcademico.builder().uuidUsuario("academico").usuario(usuario).build());

        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.reasignarEncargado(ESPEJO, "academico", TOKEN));
        verify(remisionGateway, never()).guardar(any());
    }

    @Test
    void unaSolicitudQueNoEsEspejoNoTieneEncargado() {
        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.reasignarEncargado(ESPEJO, "funcionario", TOKEN));
        verifyNoInteractions(usuarioGateway, funcionarioAcademicoGateway, log);
    }

    @Test
    void laDecisionConEncargadoLoAsignaAntesDeDecidir() {
        List<DecisionAsignatura> decisiones = List.of(DecisionAsignatura.builder().uuidAsignaturaSolicitud("fila0").aprobada(true).build());
        espejoDecidida("EN_REVISION_CONSEJO", espejo(orden()));
        Funcionario funcionario = Funcionario.builder().uuidUsuario("funcionario").build();
        when(usuarioGateway.getUsuario("funcionario")).thenReturn(funcionario);
        when(solicitudGateway.guardarSolicitud(any())).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(tramiteCU.decidirPorConsejo(SOLICITUD, decisiones, TOKEN)).thenReturn(decidida(true));
        when(respuestaCU.registrarRespuesta(eq(ESPEJO), any(), eq(TOKEN))).thenAnswer(invocacion -> invocacion.getArgument(1));

        DetalleRemisionConsejo detalle = casoDeUso.registrarDecision(ESPEJO, decisiones, null, "T-1", null, "funcionario", TOKEN);

        org.mockito.InOrder orden = inOrder(solicitudGateway, tramiteCU);
        orden.verify(solicitudGateway).guardarSolicitud(any());
        orden.verify(tramiteCU).decidirPorConsejo(SOLICITUD, decisiones, TOKEN);
        assertEquals("funcionario", detalle.getEncargado().getUuidUsuario());
    }

    @Test
    void laDecisionSinEncargadoNoTocaElEncargado() {
        espejoDecidida("EN_REVISION_CONSEJO", espejo(orden()));
        when(tramiteCU.decidirPorConsejo(eq(SOLICITUD), any(), eq(TOKEN))).thenReturn(decidida(true));
        when(respuestaCU.registrarRespuesta(eq(ESPEJO), any(), eq(TOKEN))).thenAnswer(invocacion -> invocacion.getArgument(1));

        casoDeUso.registrarDecision(ESPEJO, List.of(), null, "T-1", null, " ", TOKEN);

        verify(solicitudGateway, never()).guardarSolicitud(any());
        verifyNoInteractions(usuarioGateway, funcionarioAcademicoGateway);
    }

    @Test
    void laSesionTraeElMensajeDelConsejoYElEncargado() {
        RemisionConsejo remision = remision();
        remision.setEncargadoAcademico(FuncionarioAcademico.builder().uuidUsuario("academico").build());
        when(remisionGateway.getPorSolicitudAcademica(SOLICITUD)).thenReturn(remision);
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));
        when(respuestaGateway.getRespuestaPorSolicitud(ESPEJO)).thenReturn(Respuesta.builder().indicaciones(" Revisar soportes ").build());

        SesionConsejo sesion = casoDeUso.getSesion(SOLICITUD);

        assertEquals("Revisar soportes", sesion.getMensaje());
        assertEquals("academico", sesion.getEncargado().getUuidUsuario());
    }

    @Test
    void sinOrdenDelDiaNoSeRegistraLaDecision() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(null));

        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.registrarDecision(ESPEJO, List.of(), null, null, null, null, TOKEN));

        assertEquals(String.format(MensajesError.ESPEJO_SIN_ORDEN_DEL_DIA, "Cancelación de asignatura - Radicado 2026-CA-0007"), error.getMessage());
        verifyNoInteractions(tramiteCU, respuestaCU);
    }

    @Test
    void unaSolicitudAjenaAlConsejoNoAdmiteDecision() {
        assertThrows(com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorEntidadNoExisteExcepcion.class,
                () -> casoDeUso.registrarDecision(ESPEJO, List.of(), null, null, null, null, TOKEN));
        verifyNoInteractions(tramiteCU, respuestaCU);
    }

    @Test
    void laDecisionParcialEscribeLaRespuestaDeJulianConLaSesionYElActa() {
        List<DecisionAsignatura> decisiones = List.of(DecisionAsignatura.builder().uuidAsignaturaSolicitud("fila0").aprobada(true).build());
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));
        when(tramiteCU.decidirPorConsejo(SOLICITUD, decisiones, TOKEN)).thenReturn(decidida(true, false));
        when(respuestaCU.registrarRespuesta(eq(ESPEJO), any(), eq(TOKEN))).thenAnswer(invocacion -> {
            Respuesta respuesta = invocacion.getArgument(1);
            respuesta.setUuidRespuesta("respuesta");
            return respuesta;
        });

        DetalleRemisionConsejo detalle = casoDeUso.registrarDecision(ESPEJO, decisiones, " ", " 123 ", "Revisar", null, TOKEN);

        ArgumentCaptor<Respuesta> respuesta = ArgumentCaptor.forClass(Respuesta.class);
        verify(respuestaCU).registrarRespuesta(eq(ESPEJO), respuesta.capture(), eq(TOKEN));
        assertEquals("Resolución", respuesta.getValue().getTipoRespuesta());
        assertEquals("123", respuesta.getValue().getConsecutivoFiet());
        assertEquals("Revisar", respuesta.getValue().getIndicaciones());
        assertEquals("El Consejo de Facultad en la sesión del 20 de noviembre de 2026, acta N° 045, aprueba la cancelación de la(s) asignatura(s) "
                + "PIS-010 Materia 0 y niega la cancelación de la(s) asignatura(s) PIS-011 Materia 1 en la solicitud 2026-CA-0007 de Laura Gómez.",
                respuesta.getValue().getRespuestaConsejo());
        assertEquals("respuesta", detalle.getRespuesta().getUuidRespuesta());
        verify(log).crearLog(eq("Registrar decisión del Consejo en la orden del día"), contains(ESPEJO), eq(TOKEN));
    }

    @Test
    void sinAprobadasLaRespuestaSoloNiega() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(OrdenDelDia.builder().uuidOrdenDelDia("orden").fecha("martes 3").build()));
        when(tramiteCU.decidirPorConsejo(eq(SOLICITUD), any(), eq(TOKEN))).thenReturn(decidida(false));
        when(respuestaCU.registrarRespuesta(eq(ESPEJO), any(), eq(TOKEN))).thenAnswer(invocacion -> invocacion.getArgument(1));

        casoDeUso.registrarDecision(ESPEJO, List.of(), "Oficio", "T-1", null, null, TOKEN);

        ArgumentCaptor<Respuesta> respuesta = ArgumentCaptor.forClass(Respuesta.class);
        verify(respuestaCU).registrarRespuesta(eq(ESPEJO), respuesta.capture(), eq(TOKEN));
        assertEquals("Oficio", respuesta.getValue().getTipoRespuesta());
        assertEquals("El Consejo de Facultad en la sesión del martes 3, niega la cancelación de la(s) asignatura(s) PIS-010 Materia 0 "
                + "en la solicitud 2026-CA-0007 de Laura Gómez.", respuesta.getValue().getRespuestaConsejo());
    }

    @Test
    void sinConsecutivoNoSeRegistraLaDecisionNiSeTocaElEncargado() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));

        for (String consecutivo : java.util.Arrays.asList(null, "  ")) {
            ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                    () -> casoDeUso.registrarDecision(ESPEJO, List.of(), null, consecutivo, null, "funcionario", TOKEN));
            assertEquals(MensajesError.CONSECUTIVO_CONSEJO_REQUERIDO, error.getMessage());
        }
        verifyNoInteractions(tramiteCU, respuestaCU, usuarioGateway);
        verify(solicitudGateway, never()).guardarSolicitud(any());
    }

    @Test
    void unConsecutivoMuyLargoSeRechazaAntesDeDecidir() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));

        assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.registrarDecision(ESPEJO, List.of(), null, "1".repeat(1001), null, null, TOKEN));
        verifyNoInteractions(tramiteCU);
    }

    @Test
    void laSesionTraeFechaActaYConsecutivo() {
        when(remisionGateway.getPorSolicitudAcademica(SOLICITUD)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));
        when(respuestaGateway.getRespuestaPorSolicitud(ESPEJO)).thenReturn(Respuesta.builder().consecutivoFiet(" 8.4.2-4.10/123 ").build());

        SesionConsejo sesion = casoDeUso.getSesion(SOLICITUD);

        assertEquals("20 de noviembre de 2026", sesion.getFecha());
        assertEquals("045", sesion.getNumeroActa());
        assertEquals("8.4.2-4.10/123", sesion.getConsecutivo());
        assertNull(casoDeUso.getSesion("otra"));
    }

    @Test
    void cerrarAdjuntaLaResolucionALaRespuestaYDejaLaEspejoRespondida() {
        Respuesta respuesta = Respuesta.builder().uuidRespuesta("33333333-3333-3333-3333-333333333333").urlRespuesta("/api/x/respuestas/r/anterior.pdf").build();
        Solicitud espejo = espejo(orden());
        when(remisionGateway.getPorSolicitudAcademica(SOLICITUD)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo);
        when(respuestaGateway.getRespuestaPorSolicitud(ESPEJO)).thenReturn(respuesta);
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(ResolucionAcademica.builder().urlArchivo("/api/anexos/" + SOLICITUD + "/res.pdf").build());
        when(almacenamiento.leer("/api/anexos/" + SOLICITUD + "/res.pdf")).thenReturn(new byte[]{1, 2});
        when(almacenamiento.guardarRespuesta(respuesta.getUuidRespuesta(), "resolucion.pdf", new byte[]{1, 2})).thenReturn("nuevo.pdf");

        casoDeUso.cerrar(SOLICITUD, TOKEN);

        assertEquals(URL_APLICACION + "respuestas/" + respuesta.getUuidRespuesta() + "/nuevo.pdf", respuesta.getUrlRespuesta());
        verify(respuestaGateway).guardarRespuesta(respuesta);
        verify(almacenamiento).eliminarRespuestaTrasConfirmar(respuesta.getUuidRespuesta(), "anterior.pdf");
        assertEquals("RESPONDIDA", espejo.getEstado());
        verify(solicitudGateway).guardarSolicitud(espejo);
    }

    @Test
    void cerrarUnaSolicitudQueNoFueAlConsejoNoHaceNada() {
        casoDeUso.cerrar(SOLICITUD, TOKEN);

        verifyNoInteractions(solicitudGateway, respuestaGateway, almacenamiento, log);
    }

    @Test
    void siNoSePuedeCopiarLaResolucionNoSeCierra() {
        when(remisionGateway.getPorSolicitudAcademica(SOLICITUD)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));
        when(respuestaGateway.getRespuestaPorSolicitud(ESPEJO)).thenReturn(Respuesta.builder().uuidRespuesta("r").build());
        when(resolucionGateway.getPorSolicitud(SOLICITUD)).thenReturn(ResolucionAcademica.builder().urlArchivo("/api/anexos/x/res.pdf").build());

        assertThrows(ErrorGenericoExcepcion.class, () -> casoDeUso.cerrar(SOLICITUD, TOKEN));
        verify(solicitudGateway, never()).guardarSolicitud(any());
    }

    @Test
    void siFallaLaCopiaDeUnAnexoNoSeGuardaLaEspejo() {
        conTipoEnlazado();
        when(tramiteCU.remitirAConsejo(SOLICITUD, evaluaciones, null, TOKEN)).thenReturn(cancelacion());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(anexo(null, "/api/anexos/" + SOLICITUD + "/soporte.pdf", null)));
        when(almacenamiento.leer(anyString())).thenThrow(new IllegalStateException("sin archivo"));

        ErrorGenericoExcepcion error = assertThrows(ErrorGenericoExcepcion.class, () -> casoDeUso.remitir(SOLICITUD, evaluaciones, null, TOKEN));

        assertEquals(MensajesError.ERROR_GUARDANDO_ARCHIVO, error.getMessage());
        verifyNoInteractions(solicitudGateway, remisionGateway);
    }

    @Test
    void sinFormatoDelEstudianteNoSeComponeNada() {
        conTipoEnlazado();
        when(tramiteCU.remitirAConsejo(SOLICITUD, evaluaciones, null, TOKEN)).thenReturn(cancelacion());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of());
        when(solicitudGateway.guardarSolicitud(any())).thenAnswer(invocacion -> invocacion.getArgument(0));

        casoDeUso.remitir(SOLICITUD, evaluaciones, null, TOKEN);

        verifyNoInteractions(formatoCU);
        ArgumentCaptor<Solicitud> espejo = ArgumentCaptor.forClass(Solicitud.class);
        verify(solicitudGateway).guardarSolicitud(espejo.capture());
        assertTrue(espejo.getValue().getAnexos().isEmpty());
    }

    @Test
    void siNoSeGeneraElFormatoActualizadoNoSeGuardaLaEspejo() {
        conTipoEnlazado();
        when(tramiteCU.remitirAConsejo(SOLICITUD, evaluaciones, null, TOKEN)).thenReturn(cancelacion());
        when(anexoGateway.getPorSolicitud(SOLICITUD)).thenReturn(List.of(
                anexo(AnexoAcademicoConstantes.FORMATO_FIRMADO_ESTUDIANTE, "/api/anexos/" + SOLICITUD + "/vigente.pdf", null)));
        when(formatoCU.componer(SOLICITUD, List.of(), null, TOKEN)).thenReturn(ArchivoAdjunto.builder().contenido(new byte[0]).build());

        ErrorGenericoExcepcion error = assertThrows(ErrorGenericoExcepcion.class, () -> casoDeUso.remitir(SOLICITUD, evaluaciones, null, TOKEN));

        assertEquals(MensajesError.ERROR_GUARDANDO_ARCHIVO, error.getMessage());
        verifyNoInteractions(solicitudGateway, remisionGateway);
    }

    private Solicitud espejoPendiente() {
        return Solicitud.builder().uuidSolicitud(ESPEJO).nombre("Cancelación de asignatura - Radicado 2026-CA-0007")
                .estado(RemisionConsejoConstantes.ESTADO_PENDIENTE_ORDEN_DEL_DIA)
                .anexos(List.of(Anexo.builder().urlAnexo(URL_APLICACION + "solicitudes/anexos/" + ESPEJO + "/formato_1.pdf").build(),
                        Anexo.builder().urlAnexo(URL_APLICACION + "solicitudes/anexos/" + ESPEJO + "/soporte_1.png").build()))
                .build();
    }

    @Test
    void devolverRetiraLaEspejoLaRemisionYLasCopiasYDevuelveLaSolicitud() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejoPendiente());
        when(tramiteCU.devolverPorConsejo(SOLICITUD, "Falta el soporte", TOKEN)).thenReturn(enEtapa("RADICADA"));

        SolicitudCancelacionAsignatura resultado = casoDeUso.devolver(ESPEJO, "Falta el soporte", TOKEN);

        assertEquals("RADICADA", resultado.getSolicitudAcademica().getEtapa().getCodigo());
        verify(remisionGateway).eliminarConEspejo(SOLICITUD);
        verify(almacenamiento).eliminarTrasConfirmar("/api/anexos/" + ESPEJO + "/formato_1.pdf");
        verify(almacenamiento).eliminarTrasConfirmar("/api/anexos/" + ESPEJO + "/soporte_1.png");
        verify(log).crearLog(eq("Devolver solicitud del Consejo al Funcionario Académico"), contains("2026-CA-0007"), eq(TOKEN));
        verify(solicitudGateway, never()).guardarSolicitud(any());
    }

    @Test
    void unaEspejoEnOrdenDelDiaNoSeDevuelve() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejo(orden()));

        ErrorReglaNegocioVioladaExcepcion error = assertThrows(ErrorReglaNegocioVioladaExcepcion.class,
                () -> casoDeUso.devolver(ESPEJO, "Falta el soporte", TOKEN));

        assertEquals(String.format(MensajesError.ESPEJO_NO_PENDIENTE, "Cancelación de asignatura - Radicado 2026-CA-0007"), error.getMessage());
        verifyNoInteractions(tramiteCU, almacenamiento);
        verify(remisionGateway, never()).eliminarConEspejo(any());
    }

    @Test
    void unaEspejoConRespuestaNoSeDevuelve() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejoPendiente());
        when(respuestaGateway.getRespuestaPorSolicitud(ESPEJO)).thenReturn(Respuesta.builder().uuidRespuesta("respuesta").build());

        assertThrows(ErrorReglaNegocioVioladaExcepcion.class, () -> casoDeUso.devolver(ESPEJO, "Falta el soporte", TOKEN));

        verifyNoInteractions(tramiteCU, almacenamiento);
        verify(remisionGateway, never()).eliminarConEspejo(any());
    }

    @Test
    void unaSolicitudQueNoEsEspejoNoSeDevuelve() {
        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.devolver(ESPEJO, "Falta el soporte", TOKEN));
        verifyNoInteractions(tramiteCU, solicitudGateway, almacenamiento);
    }

    @Test
    void siElTramiteRechazaLaDevolucionNoSeBorraNada() {
        when(remisionGateway.getPorSolicitud(ESPEJO)).thenReturn(remision());
        when(solicitudGateway.getSolicitud(ESPEJO)).thenReturn(espejoPendiente());
        when(tramiteCU.devolverPorConsejo(SOLICITUD, " ", TOKEN))
                .thenThrow(new ErrorReglaNegocioVioladaExcepcion(MensajesError.MOTIVO_DEVOLUCION_REQUERIDO));

        assertThrows(ErrorReglaNegocioVioladaExcepcion.class, () -> casoDeUso.devolver(ESPEJO, " ", TOKEN));

        verify(remisionGateway, never()).eliminarConEspejo(any());
        verifyNoInteractions(almacenamiento, log);
    }
}
