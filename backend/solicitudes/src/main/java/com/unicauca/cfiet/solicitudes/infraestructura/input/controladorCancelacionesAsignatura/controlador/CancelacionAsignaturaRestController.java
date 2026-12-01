package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.controlador;

import com.unicauca.cfiet.solicitudes.aplicacion.input.AccesoRecursoConsejoCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.CancelacionAsignaturaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.ConsultaCancelacionAsignaturaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.NotificacionResolucionCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.RemisionConsejoCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.ResolucionCancelacionAsignaturaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.aplicacion.input.TramiteCancelacionAsignaturaCUIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.helper.constantes.ApplicationConstantes;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ArchivoAdjunto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.NotificacionResolucion;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudCancelacionAsignatura;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.AprobacionCancelacionAsignaturaDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.BorradorResolucionDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.BorradoresResolucionDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.ProgramacionResolucionDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.RemisionCancelacionAsignaturaDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.RespuestaCancelacionAsignaturaDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta.BorradorResolucionDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta.CancelacionAsignaturaDetalleDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta.FormularioCancelacionAsignaturaDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta.NotificacionResolucionDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta.PlantillaNotificacionResolucionDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta.RadicacionCancelacionAsignaturaDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.mapeador.MapperCancelacionAsignaturaInfraestructuraDominio;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.mapeador.MapperRemisionConsejoInfraestructuraDominio;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.DecisionConsejoDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.DevolucionConsejoDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion.EncargadoConsejoDTOPeticion;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTORespuesta.RemisionConsejoDTORespuesta;
import com.unicauca.cfiet.solicitudes.dominio.modelos.DetalleRemisionConsejo;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesMatricula.DTOPeticion.ObservacionDTOPeticion;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

@RestController
@RequestMapping("${url.application}cancelaciones-asignatura")
@CrossOrigin(origins = "${url.frontend}")
@RequiredArgsConstructor
@Tag(name = "Cancelaciones de asignatura", description = "Radicación, detalle y trámite de las solicitudes de Cancelación de Asignatura.")
public class CancelacionAsignaturaRestController {
    private static final String UUID_SOLICITUD = "/{uuidSolicitud:[0-9a-fA-F\\-]{36}}";
    private static final String NOTIFICACION = "/funcionario/notificacion";
    private static final String RESOLUCIONES = "/funcionario/resoluciones";

    private final CancelacionAsignaturaCUIntPuerto radicacionCU;
    private final ConsultaCancelacionAsignaturaCUIntPuerto consultaCU;
    private final TramiteCancelacionAsignaturaCUIntPuerto tramiteCU;
    private final NotificacionResolucionCUIntPuerto notificacionCU;
    private final ResolucionCancelacionAsignaturaCUIntPuerto resolucionCU;
    private final RemisionConsejoCUIntPuerto remisionConsejoCU;
    private final AccesoRecursoConsejoCUIntPuerto accesoConsejoCU;
    private final MapperCancelacionAsignaturaInfraestructuraDominio mapper;
    private final MapperRemisionConsejoInfraestructuraDominio remisionMapper;

    @PreAuthorize(ApplicationConstantes.ESTUDIANTE_ACCESO)
    @Transactional(readOnly = true)
    @GetMapping("/formulario")
    public ResponseEntity<FormularioCancelacionAsignaturaDTORespuesta> getFormulario(@RequestHeader("Authorization") String token) {
        return new ResponseEntity<>(mapper.mapearFormularioARespuesta(consultaCU.getFormulario(token.substring(7))), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.ESTUDIANTE_ACCESO)
    @Transactional
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> radicar(@RequestParam(value = "motivo", required = false) String motivo,
                                     @RequestParam(value = "asignaturas", required = false) List<String> asignaturas,
                                     MultipartHttpServletRequest peticion,
                                     @RequestHeader("Authorization") String token) {
        SolicitudCancelacionAsignatura cancelacion;
        try {
            String uuidEstudiante = consultaCU.getEstudianteAutenticado(token.substring(7));
            cancelacion = radicacionCU.radicarCancelacionAsignatura(uuidEstudiante, motivo, asignaturas,
                    mapper.mapearAnexos(peticion.getMultiFileMap()), token.substring(7));
        } catch (DataAccessException ex) {
            return errorBaseDeDatos(ex);
        }
        return new ResponseEntity<RadicacionCancelacionAsignaturaDTORespuesta>(mapper.mapearRadicacionARespuesta(cancelacion), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.ESTUDIANTE_FUNCIONARIO_ACADEMICO_DECANO_ACCESO)
    @Transactional(readOnly = true)
    @GetMapping(UUID_SOLICITUD)
    public ResponseEntity<CancelacionAsignaturaDetalleDTORespuesta> getDetalle(@PathVariable String uuidSolicitud,
                                                                              @RequestHeader("Authorization") String token) {
        return new ResponseEntity<>(mapper.mapearDetalleARespuesta(consultaCU.getDetalle(uuidSolicitud, token.substring(7))), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional
    @PostMapping(UUID_SOLICITUD + "/funcionario/rechazar")
    public ResponseEntity<?> rechazarPorFuncionario(@PathVariable String uuidSolicitud,
                                                    @RequestBody ObservacionDTOPeticion peticion,
                                                    @RequestHeader("Authorization") String token) {
        return accion(uuidSolicitud, token, () -> tramiteCU.rechazarPorFuncionario(uuidSolicitud, peticion.getObservacion(), token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional
    @PostMapping(UUID_SOLICITUD + "/funcionario/remitir")
    public ResponseEntity<?> remitirADecano(@PathVariable String uuidSolicitud,
                                            @Valid @RequestBody RemisionCancelacionAsignaturaDTOPeticion peticion,
                                            @RequestHeader("Authorization") String token) {
        return accion(uuidSolicitud, token, () -> tramiteCU.remitirADecano(uuidSolicitud,
                mapper.mapearEvaluaciones(peticion.getEvaluaciones()), peticion.getObservacion(), token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional
    @PostMapping(UUID_SOLICITUD + "/funcionario/remitir-consejo")
    public ResponseEntity<?> remitirAConsejo(@PathVariable String uuidSolicitud,
                                             @Valid @RequestBody RemisionCancelacionAsignaturaDTOPeticion peticion,
                                             @RequestHeader("Authorization") String token) {
        return accion(uuidSolicitud, token, () -> remisionConsejoCU.remitir(uuidSolicitud,
                mapper.mapearEvaluaciones(peticion.getEvaluaciones()), peticion.getObservacion(), token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional
    @PostMapping(UUID_SOLICITUD + "/funcionario/responder")
    public ResponseEntity<?> enviarRespuesta(@PathVariable String uuidSolicitud,
                                             @RequestBody(required = false) RespuestaCancelacionAsignaturaDTOPeticion peticion,
                                             @RequestHeader("Authorization") String token) {
        return accion(uuidSolicitud, token, () -> {
            SolicitudCancelacionAsignatura respondida = tramiteCU.enviarRespuesta(uuidSolicitud,
                    peticion == null ? null : peticion.getObservacion(),
                    peticion == null ? null : mapper.mapearAjustes(peticion.getAjustes()), mapper.mapearComunicacion(peticion), token.substring(7));
            remisionConsejoCU.cerrar(uuidSolicitud, token.substring(7));
            return respondida;
        });
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_O_ENCARGADO_ACCESO)
    @Transactional
    @PostMapping(value = UUID_SOLICITUD + "/funcionario/remitir-secretaria", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> remitirASecretaria(@PathVariable String uuidSolicitud,
                                                @RequestParam(value = "archivo", required = false) MultipartFile archivo,
                                                @RequestParam(value = "observacion", required = false) String observacion,
                                                @RequestHeader("Authorization") String token) {
        SolicitudCancelacionAsignatura cancelacion;
        try {
            cancelacion = tramiteCU.remitirASecretaria(uuidSolicitud,
                    archivo == null || archivo.isEmpty() ? null : mapper.mapearArchivo(archivo), observacion, token.substring(7));
        } catch (DataAccessException ex) {
            return errorBaseDeDatos(ex);
        }
        return new ResponseEntity<>(remisionMapper.mapearRemisionSecretaria(cancelacion), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.SECRETARIO_DECANO_FUNCIONARIO_ACCESO)
    @Transactional(readOnly = true)
    @GetMapping("/consejo" + UUID_SOLICITUD)
    public ResponseEntity<RemisionConsejoDTORespuesta> getRemisionConsejo(@PathVariable String uuidSolicitud,
                                                                          @RequestHeader("Authorization") String token) {
        if (!accesoConsejoCU.puedeVerRemisionConsejo(uuidSolicitud, token.substring(7)))
            return new ResponseEntity<>(HttpStatus.NO_CONTENT);
        DetalleRemisionConsejo detalle = remisionConsejoCU.getDetalle(uuidSolicitud);
        if (detalle == null)
            return new ResponseEntity<>(HttpStatus.NO_CONTENT);
        return new ResponseEntity<>(remisionMapper.mapear(detalle), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.SECRETARIO_DECANO_ACCESO)
    @Transactional
    @PostMapping("/consejo" + UUID_SOLICITUD + "/decision")
    public ResponseEntity<?> registrarDecisionConsejo(@PathVariable String uuidSolicitud,
                                                      @Valid @RequestBody DecisionConsejoDTOPeticion peticion,
                                                      @RequestHeader("Authorization") String token) {
        DetalleRemisionConsejo detalle;
        try {
            detalle = remisionConsejoCU.registrarDecision(uuidSolicitud, mapper.mapearDecisiones(peticion.getDecisiones()),
                    peticion.getTipoRespuesta(), peticion.getConsecutivoFiet(), peticion.getIndicaciones(), peticion.getEncargadoUuid(),
                    token.substring(7));
        } catch (DataAccessException ex) {
            return errorBaseDeDatos(ex);
        }
        return new ResponseEntity<RemisionConsejoDTORespuesta>(remisionMapper.mapear(detalle), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.SECRETARIO_GENERAL_ACCESO)
    @Transactional
    @PostMapping("/consejo" + UUID_SOLICITUD + "/devolver")
    public ResponseEntity<?> devolverConsejo(@PathVariable String uuidSolicitud,
                                             @RequestBody(required = false) DevolucionConsejoDTOPeticion peticion,
                                             @RequestHeader("Authorization") String token) {
        SolicitudCancelacionAsignatura cancelacion;
        try {
            cancelacion = remisionConsejoCU.devolver(uuidSolicitud, peticion == null ? null : peticion.getMotivo(), token.substring(7));
        } catch (DataAccessException ex) {
            return errorBaseDeDatos(ex);
        }
        return new ResponseEntity<>(remisionMapper.mapearDevolucion(cancelacion), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.SECRETARIO_DECANO_ACCESO)
    @Transactional
    @PutMapping("/consejo" + UUID_SOLICITUD + "/encargado")
    public ResponseEntity<?> reasignarEncargadoConsejo(@PathVariable String uuidSolicitud,
                                                       @Valid @RequestBody EncargadoConsejoDTOPeticion peticion,
                                                       @RequestHeader("Authorization") String token) {
        DetalleRemisionConsejo detalle;
        try {
            detalle = remisionConsejoCU.reasignarEncargado(uuidSolicitud, peticion.getEncargadoUuid(), token.substring(7));
        } catch (DataAccessException ex) {
            return errorBaseDeDatos(ex);
        }
        return new ResponseEntity<RemisionConsejoDTORespuesta>(remisionMapper.mapear(detalle), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional(readOnly = true)
    @GetMapping(UUID_SOLICITUD + NOTIFICACION + "/plantilla")
    public ResponseEntity<PlantillaNotificacionResolucionDTORespuesta> getPlantillaNotificacion(@PathVariable String uuidSolicitud,
                                                                                             @RequestHeader("Authorization") String token) {
        return new ResponseEntity<>(mapper.mapearPlantillaARespuesta(notificacionCU.getPlantilla(uuidSolicitud, token.substring(7))), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional(readOnly = true)
    @GetMapping(UUID_SOLICITUD + NOTIFICACION)
    public ResponseEntity<NotificacionResolucionDTORespuesta> getNotificacion(@PathVariable String uuidSolicitud,
                                                                             @RequestHeader("Authorization") String token) {
        NotificacionResolucion notificacion = notificacionCU.getNotificacion(uuidSolicitud, token.substring(7));
        if (notificacion == null)
            return ResponseEntity.noContent().build();
        return new ResponseEntity<>(mapper.mapearNotificacionARespuesta(notificacion), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional
    @PutMapping(UUID_SOLICITUD + NOTIFICACION)
    public ResponseEntity<?> reprogramarNotificacion(@PathVariable String uuidSolicitud,
                                                     @RequestBody ProgramacionResolucionDTOPeticion peticion,
                                                     @RequestHeader("Authorization") String token) {
        return notificacion(() -> notificacionCU.reprogramar(uuidSolicitud, mapper.mapearProgramacion(peticion), token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional
    @PostMapping(value = UUID_SOLICITUD + NOTIFICACION + "/firma", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> registrarFirma(@PathVariable String uuidSolicitud,
                                            @RequestParam("archivo") MultipartFile archivo,
                                            @RequestParam(value = "textoDarca", required = false) String textoDarca,
                                            @RequestHeader("Authorization") String token) {
        return notificacion(() -> notificacionCU.registrarFirma(uuidSolicitud, mapper.mapearArchivo(archivo), textoDarca, token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional
    @PostMapping(UUID_SOLICITUD + NOTIFICACION + "/reintentar")
    public ResponseEntity<?> reintentarNotificacion(@PathVariable String uuidSolicitud,
                                                    @RequestHeader("Authorization") String token) {
        return notificacion(() -> notificacionCU.reintentar(uuidSolicitud, token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.DECANO_ACCESO)
    @Transactional
    @PostMapping(UUID_SOLICITUD + "/decano/aprobar")
    public ResponseEntity<?> aprobarPorDecano(@PathVariable String uuidSolicitud,
                                              @Valid @RequestBody AprobacionCancelacionAsignaturaDTOPeticion peticion,
                                              @RequestHeader("Authorization") String token) {
        return accion(uuidSolicitud, token, () -> tramiteCU.aprobarPorDecano(uuidSolicitud, peticion.getAceptarEvaluacion(),
                mapper.mapearDecisiones(peticion.getDecisiones()), peticion.getObservacion(), token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.DECANO_ACCESO)
    @Transactional
    @PostMapping(UUID_SOLICITUD + "/decano/rechazar")
    public ResponseEntity<?> rechazarPorDecano(@PathVariable String uuidSolicitud,
                                               @RequestBody(required = false) ObservacionDTOPeticion peticion,
                                               @RequestHeader("Authorization") String token) {
        return accion(uuidSolicitud, token, () -> tramiteCU.rechazarPorDecano(uuidSolicitud,
                peticion == null ? null : peticion.getObservacion(), token.substring(7)));
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional(readOnly = true)
    @PostMapping(UUID_SOLICITUD + RESOLUCIONES + "/borradores")
    public ResponseEntity<List<BorradorResolucionDTORespuesta>> getBorradoresResolucion(@PathVariable String uuidSolicitud,
                                                                                       @RequestBody(required = false) BorradoresResolucionDTOPeticion peticion,
                                                                                       @RequestHeader("Authorization") String token) {
        return new ResponseEntity<>(mapper.mapearBorradoresARespuesta(resolucionCU.getBorradores(uuidSolicitud,
                peticion == null ? null : mapper.mapearAjustes(peticion.getAjustes()), token.substring(7))), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.FUNCIONARIO_ACADEMICO_ACCESO)
    @Transactional(readOnly = true)
    @PostMapping(UUID_SOLICITUD + RESOLUCIONES + "/pdf")
    public ResponseEntity<ByteArrayResource> generarResolucion(@PathVariable String uuidSolicitud,
                                                               @RequestBody BorradorResolucionDTOPeticion peticion,
                                                               @RequestHeader("Authorization") String token) {
        ArchivoAdjunto archivo = resolucionCU.generarPdf(uuidSolicitud, mapper.mapearBorrador(peticion), token.substring(7));
        ByteArrayResource recurso = new ByteArrayResource(archivo.getContenido());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(archivo.getNombreOriginal(), StandardCharsets.UTF_8).build().toString())
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(recurso.contentLength())
                .body(recurso);
    }

    private ResponseEntity<?> accion(String uuidSolicitud, String token, Supplier<SolicitudCancelacionAsignatura> accion) {
        try {
            accion.get();
        } catch (DataAccessException ex) {
            return errorBaseDeDatos(ex);
        }
        return new ResponseEntity<CancelacionAsignaturaDetalleDTORespuesta>(
                mapper.mapearDetalleARespuesta(consultaCU.getDetalle(uuidSolicitud, token.substring(7))), HttpStatus.OK);
    }

    private ResponseEntity<?> notificacion(Supplier<NotificacionResolucion> accion) {
        NotificacionResolucion notificacion;
        try {
            notificacion = accion.get();
        } catch (DataAccessException ex) {
            return errorBaseDeDatos(ex);
        }
        return new ResponseEntity<NotificacionResolucionDTORespuesta>(mapper.mapearNotificacionARespuesta(notificacion), HttpStatus.OK);
    }

    private ResponseEntity<Map<String, Object>> errorBaseDeDatos(DataAccessException ex) {
        Map<String, Object> response = new HashMap<>();
        response.put("mensaje", "Error insertando en la base de datos....");
        response.put("error", ex.getMessage() + " " + ex.getMostSpecificCause().getMessage());
        return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
