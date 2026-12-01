package com.unicauca.cfiet.solicitudes.dominio.casosdeuso;

import com.unicauca.cfiet.solicitudes.aplicacion.input.ConsultaSolicitudAcademicaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.RemisionConsejoCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.output.*;
import com.unicauca.cfiet.solicitudes.dominio.modelos.*;
import com.unicauca.cfiet.solicitudes.dominio.servicios.MaquinaEtapas;
import com.unicauca.cfiet.solicitudes.infraestructura.output.formateador.ExcepcionesFormateadorImplAdaptador;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.MensajesError;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorEntidadNoExisteExcepcion;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.excepcionesPropias.ErrorReglaNegocioVioladaExcepcion;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ConsultaCancelacionAsignaturaCUImplAdaptadorTest {

    private static final String TOKEN = "token-jwt";
    private static final String ESTUDIANTE = "est-1";
    private static final String SOLICITUD = "sol-1";

    @Mock
    private SolicitudCancelacionAsignaturaGatewayIntPuerto gateway;

    @Mock
    private EstudianteGatewayIntPuerto estudianteGateway;

    @Mock
    private UsuarioActorGatewayIntPuerto usuarioActorGateway;

    @Mock
    private IJwtServicio jwtServicio;

    @Mock
    private ConsultaSolicitudAcademicaCUIntPuerto consultaCU;

    @Mock
    private RemisionConsejoCUIntPuerto remisionConsejoCU;

    private ConsultaCancelacionAsignaturaCUImplAdaptador casoDeUso;

    private Usuario usuario(String uuid, String rol) {
        return Usuario.builder()
                .uuidUsuario(uuid)
                .roles(new ArrayList<>(List.of(Rol.builder().uuidRol("rol-" + rol).nombre(rol).estado(true).build())))
                .build();
    }

    private AsignaturaMatriculada materia(String uuid, String nombre, String estado) {
        return AsignaturaMatriculada.builder()
                .uuidAsignaturaMatriculada(uuid)
                .asignatura(Asignatura.builder().uuidAsignatura("a-" + uuid).codigoAsignatura("C-" + uuid).nombreAsignatura(nombre).build())
                .grupo("A")
                .estado(estado)
                .build();
    }

    private SituacionAcademicaAsignatura situacion(String uuid) {
        return SituacionAcademicaAsignatura.builder().uuidSituacionAcademica(uuid).codigo(uuid).nombre(uuid).build();
    }

    private AsignaturaSolicitudAcademica evaluada(String uuid, boolean aprobada) {
        return AsignaturaSolicitudAcademica.builder()
                .uuidAsignaturaSolicitud(uuid)
                .asignaturaMatriculada(materia("am-" + uuid, "Materia " + uuid, "activa"))
                .numeroFaltas("2")
                .nota("3.5")
                .situacionMatricula(situacion("sit-r0"))
                .cumpleCondiciones(aprobada)
                .observacionEvaluacion(aprobada ? null : "Supera las faltas")
                .aprobadaPorDecano(aprobada)
                .observacionDecision(aprobada ? null : "No procede")
                .situacionCancelar(aprobada ? situacion("sit-r1") : null)
                .situacionNuevaMatricula(aprobada ? situacion("sit-r2") : null)
                .build();
    }

    private void cancelacionEn(String etapa, RolEtiquetaEtapa rol) {
        cancelacionEn(etapa, etapa, rol);
    }

    private void cancelacionEn(String etapa, String etapaVisible, RolEtiquetaEtapa rol) {
        when(gateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudCancelacionAsignatura.builder()
                .solicitudAcademica(SolicitudAcademica.builder().uuidSolicitudAcademica(SOLICITUD).build())
                .motivoCancelacion("Cruce laboral")
                .asignaturas(new ArrayList<>(List.of(evaluada("as-1", true), evaluada("as-2", false))))
                .build());
        when(consultaCU.getDetalle(SOLICITUD, TOKEN)).thenReturn(DetalleSolicitudAcademica.builder()
                .solicitudAcademica(SolicitudAcademica.builder()
                        .uuidSolicitudAcademica(SOLICITUD)
                        .etapa(EtapaSolicitudAcademica.builder().uuidEtapa("et-" + etapa).codigo(etapa).build())
                        .build())
                .etiqueta("Etiqueta")
                .etapaCodigo(etapaVisible)
                .build());
        when(consultaCU.resolverActor(SOLICITUD, TOKEN)).thenReturn(ActorSolicitud.builder().uuidUsuario("u-1").rol(rol).build());
    }

    @BeforeEach
    void setUp() {
        ExcepcionesFormateadorImplAdaptador formateador = new ExcepcionesFormateadorImplAdaptador();
        casoDeUso = new ConsultaCancelacionAsignaturaCUImplAdaptador(gateway, estudianteGateway, usuarioActorGateway, jwtServicio,
                consultaCU, new MaquinaEtapas(formateador), formateador, remisionConsejoCU);
        lenient().when(jwtServicio.getUsername(TOKEN)).thenReturn("alumno");
        lenient().when(usuarioActorGateway.getUsuarioPorUsername("alumno")).thenReturn(usuario(ESTUDIANTE, "Estudiante"));
        lenient().when(estudianteGateway.getPorUuid(ESTUDIANTE)).thenReturn(Estudiante.builder().uuidUsuario(ESTUDIANTE).build());
    }

    @Test
    void elEstudianteAutenticadoSaleDelToken() {
        assertEquals(ESTUDIANTE, casoDeUso.getEstudianteAutenticado(TOKEN));
    }

    @Test
    void unUsuarioSinRolEstudianteOSinFilaDeEstudianteSeRechaza() {
        when(usuarioActorGateway.getUsuarioPorUsername("alumno")).thenReturn(usuario(ESTUDIANTE, "Decano"));
        assertThrows(ErrorReglaNegocioVioladaExcepcion.class, () -> casoDeUso.getEstudianteAutenticado(TOKEN));

        when(usuarioActorGateway.getUsuarioPorUsername("alumno")).thenReturn(usuario(ESTUDIANTE, "Estudiante"));
        when(estudianteGateway.getPorUuid(ESTUDIANTE)).thenReturn(null);
        assertThrows(ErrorReglaNegocioVioladaExcepcion.class, () -> casoDeUso.getFormulario(TOKEN));
        verify(estudianteGateway, never()).getAsignaturasMatriculadas(any());
    }

    @Test
    void unUsuarioQueNoExisteSeRechaza() {
        when(usuarioActorGateway.getUsuarioPorUsername("alumno")).thenReturn(null);

        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.getEstudianteAutenticado(TOKEN));
    }

    @Test
    void elFormularioTraeSoloLasAsignaturasActivasYElSoporteLibreConFormatoYTamano() {
        when(estudianteGateway.getAsignaturasMatriculadas(ESTUDIANTE)).thenReturn(List.of(
                materia("am-1", "Cálculo I", "activa"), materia("am-2", "Física I", "cancelada"), materia("am-3", "Química I", "activa")));

        FormularioCancelacionAsignatura formulario = casoDeUso.getFormulario(TOKEN);

        assertEquals(List.of("am-1", "am-3"), formulario.getAsignaturas().stream().map(AsignaturaMatriculada::getUuidAsignaturaMatriculada).toList());
        assertEquals(1, formulario.getSoportes().size());
        SoportePermitido soporte = formulario.getSoportes().get(0);
        assertNull(soporte.getUuidTipoAnexoAcademico());
        assertEquals("Soporte libre", soporte.getNombre());
        assertEquals("pdf,jpg,jpeg,png", soporte.getFormatosPermitidos());
        assertEquals(5L * 1024 * 1024, soporte.getTamanioMaximoBytes());
        assertFalse(soporte.getObligatorio());
    }

    @Test
    void elFormularioTraeElCodigoEstudiantilDelEstudianteAutenticado() {
        when(estudianteGateway.getPorUuid(ESTUDIANTE)).thenReturn(Estudiante.builder().uuidUsuario(ESTUDIANTE).codigoEstudiantil("104618021").build());
        when(estudianteGateway.getAsignaturasMatriculadas(ESTUDIANTE)).thenReturn(List.of());

        assertEquals("104618021", casoDeUso.getFormulario(TOKEN).getCodigoEstudiantil());
    }

    @ParameterizedTest
    @EnumSource(value = RolEtiquetaEtapa.class, names = {"FUNCIONARIO", "DECANO"})
    void elFuncionarioYElDecanoVenElBloqueDelConsejo(RolEtiquetaEtapa rol) {
        cancelacionEn("APROBADA_POR_CONSEJO", rol);
        SesionConsejo sesion = SesionConsejo.builder().fecha("20 de noviembre de 2026").numeroActa("045").consecutivo("123")
                .mensaje("Revisar").encargado(EncargadoTipoSolicitud.builder().uuidUsuario("fun-1").build()).build();
        when(remisionConsejoCU.getSesion(SOLICITUD)).thenReturn(sesion);

        assertSame(sesion, casoDeUso.getDetalle(SOLICITUD, TOKEN).getConsejo());
    }

    @ParameterizedTest
    @EnumSource(value = RolEtiquetaEtapa.class, names = {"FUNCIONARIO", "DECANO"})
    void conLaSolicitudDevueltaElDetalleTraeLaUltimaDevolucion(RolEtiquetaEtapa rol) {
        cancelacionEn("RADICADA", rol);
        when(consultaCU.getHistorial(SOLICITUD, TOKEN)).thenReturn(List.of(
                HistorialSolicitudAcademica.builder().accion("REMITIR_CONSEJO").build(),
                HistorialSolicitudAcademica.builder().accion("DEVOLVER_CONSEJO").observaciones("Primera").build(),
                HistorialSolicitudAcademica.builder().accion("REMITIR_CONSEJO").build(),
                HistorialSolicitudAcademica.builder().accion("DEVOLVER_CONSEJO").observaciones("Falta el soporte")
                        .fecha(java.time.LocalDateTime.of(2026, 12, 1, 9, 30))
                        .usuario(Usuario.builder().nombres("Carlos").apellidos("Secretario").build()).build()));

        DevolucionConsejo devolucion = casoDeUso.getDetalle(SOLICITUD, TOKEN).getDevolucionConsejo();

        assertEquals("Falta el soporte", devolucion.getMotivo());
        assertEquals("Carlos", devolucion.getNombres());
        assertEquals(java.time.LocalDateTime.of(2026, 12, 1, 9, 30), devolucion.getFecha());
    }

    @Test
    void sinDevolucionOFueraDeRadicadaNoHayAviso() {
        cancelacionEn("RADICADA", RolEtiquetaEtapa.FUNCIONARIO);
        when(consultaCU.getHistorial(SOLICITUD, TOKEN)).thenReturn(List.of(HistorialSolicitudAcademica.builder().accion("RADICAR").build()));
        assertNull(casoDeUso.getDetalle(SOLICITUD, TOKEN).getDevolucionConsejo());
    }

    @Test
    void enOtraEtapaOParaElEstudianteNoSeConsultaElHistorial() {
        cancelacionEn("EN_REVISION_CONSEJO", RolEtiquetaEtapa.FUNCIONARIO);
        assertNull(casoDeUso.getDetalle(SOLICITUD, TOKEN).getDevolucionConsejo());
        verify(consultaCU, never()).getHistorial(any(), any());
    }

    @Test
    void sinRemisionElBloqueDelConsejoEsNulo() {
        cancelacionEn("APROBADA_POR_DECANO", RolEtiquetaEtapa.FUNCIONARIO);

        assertNull(casoDeUso.getDetalle(SOLICITUD, TOKEN).getConsejo());
    }

    @Test
    void elEstudianteNuncaVeElBloqueDelConsejo() {
        cancelacionEn("APROBADA", RolEtiquetaEtapa.ESTUDIANTE);

        assertNull(casoDeUso.getDetalle(SOLICITUD, TOKEN).getConsejo());
        verifyNoInteractions(remisionConsejoCU);
    }

    @ParameterizedTest
    @EnumSource(value = RolEtiquetaEtapa.class, names = {"FUNCIONARIO", "DECANO"})
    void elFuncionarioYElDecanoVenTodaLaEvaluacionYLaDecision(RolEtiquetaEtapa rol) {
        cancelacionEn("APROBADA_POR_DECANO", rol);

        DetalleCancelacionAsignatura detalle = casoDeUso.getDetalle(SOLICITUD, TOKEN);

        assertEquals("Cruce laboral", detalle.getMotivoCancelacion());
        assertEquals("Etiqueta", detalle.getDetalle().getEtiqueta());
        AsignaturaSolicitudAcademica aprobada = detalle.getAsignaturas().get(0);
        AsignaturaSolicitudAcademica rechazada = detalle.getAsignaturas().get(1);
        assertEquals("2", aprobada.getNumeroFaltas());
        assertEquals("3.5", aprobada.getNota());
        assertEquals("sit-r0", aprobada.getSituacionMatricula().getUuidSituacionAcademica());
        assertTrue(aprobada.getCumpleCondiciones());
        assertTrue(aprobada.getAprobadaPorDecano());
        assertEquals("sit-r1", aprobada.getSituacionCancelar().getUuidSituacionAcademica());
        assertEquals("Supera las faltas", rechazada.getObservacionEvaluacion());
        assertFalse(rechazada.getAprobadaPorDecano());
        assertEquals("No procede", rechazada.getObservacionDecision());
    }

    @ParameterizedTest
    @ValueSource(strings = {"RADICADA", "EN_REVISION_DECANO", "APROBADA_POR_DECANO", "RECHAZADA_POR_DECANO"})
    void antesDeLaEtapaFinalElEstudianteSoloVeLasAsignaturas(String etapa) {
        cancelacionEn(etapa, RolEtiquetaEtapa.ESTUDIANTE);

        List<AsignaturaSolicitudAcademica> asignaturas = casoDeUso.getDetalle(SOLICITUD, TOKEN).getAsignaturas();

        assertEquals(List.of("as-1", "as-2"), asignaturas.stream().map(AsignaturaSolicitudAcademica::getUuidAsignaturaSolicitud).toList());
        for (AsignaturaSolicitudAcademica asignatura : asignaturas) {
            assertNotNull(asignatura.getAsignaturaMatriculada().getAsignatura().getNombreAsignatura());
            assertNull(asignatura.getNumeroFaltas());
            assertNull(asignatura.getNota());
            assertNull(asignatura.getSituacionMatricula());
            assertNull(asignatura.getCumpleCondiciones());
            assertNull(asignatura.getObservacionEvaluacion());
            assertNull(asignatura.getAprobadaPorDecano());
            assertNull(asignatura.getObservacionDecision());
            assertNull(asignatura.getSituacionCancelar());
            assertNull(asignatura.getSituacionNuevaMatricula());
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"APROBADA", "RECHAZADA"})
    void enLaEtapaFinalElEstudianteVeElResultadoYLaObservacionDeLaDecisionPeroNoLaEvaluacion(String etapa) {
        cancelacionEn(etapa, RolEtiquetaEtapa.ESTUDIANTE);

        List<AsignaturaSolicitudAcademica> asignaturas = casoDeUso.getDetalle(SOLICITUD, TOKEN).getAsignaturas();

        assertTrue(asignaturas.get(0).getAprobadaPorDecano());
        assertNull(asignaturas.get(0).getObservacionDecision());
        assertFalse(asignaturas.get(1).getAprobadaPorDecano());
        assertEquals("No procede", asignaturas.get(1).getObservacionDecision());
        assertNull(asignaturas.get(1).getObservacionEvaluacion());
        assertNull(asignaturas.get(1).getCumpleCondiciones());
        assertNull(asignaturas.get(1).decisionCambiadaPorDecano());
        assertNull(asignaturas.get(0).getNota());
        assertEquals("sit-r1", asignaturas.get(0).getSituacionCancelar().getUuidSituacionAcademica());
        assertEquals("sit-r2", asignaturas.get(0).getSituacionNuevaMatricula().getUuidSituacionAcademica());
        assertNull(asignaturas.get(0).getSituacionMatricula());
        assertNull(asignaturas.get(1).getSituacionCancelar());
        assertNull(asignaturas.get(1).getSituacionNuevaMatricula());
    }

    @Test
    void enLaEtapaFinalLaRechazadaNoMuestraSituacionAunqueTengaUna() {
        cancelacionEn("APROBADA", RolEtiquetaEtapa.ESTUDIANTE);
        gateway.getPorSolicitud(SOLICITUD).getAsignaturas().get(1).setSituacionCancelar(situacion("sit-r2"));

        List<AsignaturaSolicitudAcademica> asignaturas = casoDeUso.getDetalle(SOLICITUD, TOKEN).getAsignaturas();

        assertNull(asignaturas.get(1).getSituacionCancelar());
    }

    @ParameterizedTest
    @EnumSource(value = RolEtiquetaEtapa.class, names = {"FUNCIONARIO", "DECANO"})
    void elFuncionarioYElDecanoVenSiElDecanoCambioLaEvaluacion(RolEtiquetaEtapa rol) {
        cancelacionEn("APROBADA_POR_DECANO", rol);
        AsignaturaSolicitudAcademica cambiada = evaluada("as-3", false);
        cambiada.setAprobadaPorDecano(true);
        gateway.getPorSolicitud(SOLICITUD).getAsignaturas().add(cambiada);

        List<AsignaturaSolicitudAcademica> asignaturas = casoDeUso.getDetalle(SOLICITUD, TOKEN).getAsignaturas();

        assertEquals(List.of(false, false, true), asignaturas.stream().map(AsignaturaSolicitudAcademica::decisionCambiadaPorDecano).toList());
    }

    @Test
    void laVistaDelEstudianteNoModificaLasFilasLeidas() {
        cancelacionEn("RADICADA", RolEtiquetaEtapa.ESTUDIANTE);
        SolicitudCancelacionAsignatura leida = gateway.getPorSolicitud(SOLICITUD);

        casoDeUso.getDetalle(SOLICITUD, TOKEN);

        assertEquals("Supera las faltas", leida.getAsignaturas().get(1).getObservacionEvaluacion());
    }

    @Test
    void unaSolicitudQueNoEsCancelacionDeAsignaturaRespondeComoInexistente() {
        when(gateway.getPorSolicitud("otra")).thenReturn(null);

        ErrorEntidadNoExisteExcepcion error = assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.getDetalle("otra", TOKEN));

        assertEquals(String.format(MensajesError.ENTIDAD_NO_ENCONTRADA, "Solicitud académica", "otra"), error.getMessage());
        verify(consultaCU, never()).getDetalle(any(), any());
    }

    @Test
    void unaSolicitudAjenaOFueraDeSuEtapaPropagaLaRespuestaDeSolicitudesAcademicas() {
        when(gateway.getPorSolicitud(SOLICITUD)).thenReturn(SolicitudCancelacionAsignatura.builder().build());
        when(consultaCU.getDetalle(SOLICITUD, TOKEN)).thenThrow(new ErrorEntidadNoExisteExcepcion("no existe"));

        assertThrows(ErrorEntidadNoExisteExcepcion.class, () -> casoDeUso.getDetalle(SOLICITUD, TOKEN));
        verify(consultaCU, never()).resolverActor(any(), any());
    }

    @Test
    void mientrasLaRespuestaEstaRetenidaElEstudianteNoVeElResultadoPorAsignatura() {
        cancelacionEn("APROBADA", "EN_REVISION_DECANO", RolEtiquetaEtapa.ESTUDIANTE);

        List<AsignaturaSolicitudAcademica> asignaturas = casoDeUso.getDetalle(SOLICITUD, TOKEN).getAsignaturas();

        for (AsignaturaSolicitudAcademica asignatura : asignaturas) {
            assertNull(asignatura.getAprobadaPorDecano());
            assertNull(asignatura.getObservacionDecision());
            assertNull(asignatura.getSituacionCancelar());
        }
    }
}
