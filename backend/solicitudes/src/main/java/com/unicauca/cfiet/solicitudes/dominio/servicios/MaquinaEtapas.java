package com.unicauca.cfiet.solicitudes.dominio.servicios;

import com.unicauca.cfiet.solicitudes.aplicacion.output.ExcepcionesFormateadorIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.modelos.AccionEtapa;
import com.unicauca.cfiet.solicitudes.dominio.modelos.EntregaTransicion;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResponsableEtapa;
import com.unicauca.cfiet.solicitudes.dominio.modelos.ResultadoTransicion;
import com.unicauca.cfiet.solicitudes.dominio.modelos.RolEtiquetaEtapa;
import com.unicauca.cfiet.solicitudes.dominio.modelos.TipoProcesoAcademico;
import com.unicauca.cfiet.solicitudes.infraestructura.output.manejadorExcepciones.MensajesError;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import static com.unicauca.cfiet.solicitudes.dominio.helper.constantes.EtapaSolicitudAcademicaConstantes.*;

public class MaquinaEtapas {
    private static final String ETAPA_NUEVA = "(nueva)";
    private static final String OBSERVACION = "una observación";
    private static final String RESOLUCION = "el escaneo de la Resolución";
    private static final String RECIBO = "el recibo de pago";
    private static final String COMPROBANTE = "el comprobante de pago";

    private static final Set<TipoProcesoAcademico> CANCELACIONES =
            EnumSet.of(TipoProcesoAcademico.CANCELACION_MATRICULA, TipoProcesoAcademico.CANCELACION_ASIGNATURA);
    private static final Set<TipoProcesoAcademico> SUPLETORIO = EnumSet.of(TipoProcesoAcademico.EXAMEN_SUPLETORIO);
    private static final Set<TipoProcesoAcademico> TODOS = EnumSet.allOf(TipoProcesoAcademico.class);
    private static final Set<TipoProcesoAcademico> ASIGNATURA = EnumSet.of(TipoProcesoAcademico.CANCELACION_ASIGNATURA);

    private static final Map<String, ResponsableEtapa> RESPONSABLES = Map.ofEntries(
            Map.entry(PENDIENTE_FIRMA_ESTUDIANTE, ResponsableEtapa.ESTUDIANTE),
            Map.entry(RADICADA, ResponsableEtapa.FUNCIONARIO),
            Map.entry(EN_REVISION_DECANO, ResponsableEtapa.DECANO),
            Map.entry(APROBADA_POR_DECANO, ResponsableEtapa.FUNCIONARIO),
            Map.entry(RECHAZADA_POR_DECANO, ResponsableEtapa.FUNCIONARIO),
            Map.entry(PENDIENTE_PAGO, ResponsableEtapa.ESTUDIANTE),
            Map.entry(EN_VERIFICACION_PAGO, ResponsableEtapa.FUNCIONARIO),
            Map.entry(EN_REVISION_CONSEJO, ResponsableEtapa.CONSEJO),
            Map.entry(APROBADA_POR_CONSEJO, ResponsableEtapa.FUNCIONARIO),
            Map.entry(NO_APROBADA_POR_CONSEJO, ResponsableEtapa.FUNCIONARIO),
            Map.entry(RESOLUCION_PROYECTADA_APROBADA, ResponsableEtapa.SECRETARIA),
            Map.entry(RESOLUCION_PROYECTADA_NO_APROBADA, ResponsableEtapa.SECRETARIA),
            Map.entry(APROBADA, ResponsableEtapa.NINGUNO),
            Map.entry(RECHAZADA, ResponsableEtapa.NINGUNO));

    private static final List<Transicion> TRANSICIONES = List.of(
            new Transicion(TODOS, null, AccionEtapa.RADICAR, RADICADA, RolEtiquetaEtapa.ESTUDIANTE, false, false, false, false, false, false, true),
            new Transicion(TODOS, null, AccionEtapa.GENERAR_FORMATO, PENDIENTE_FIRMA_ESTUDIANTE, RolEtiquetaEtapa.ESTUDIANTE, false, false, false, false),
            new Transicion(TODOS, PENDIENTE_FIRMA_ESTUDIANTE, AccionEtapa.RADICAR, RADICADA, RolEtiquetaEtapa.ESTUDIANTE, false, false, false, false, true, false, false),
            new Transicion(TODOS, PENDIENTE_FIRMA_ESTUDIANTE, AccionEtapa.DESCARTAR, null, RolEtiquetaEtapa.ESTUDIANTE, false, false, false, false),
            new Transicion(TODOS, RADICADA, AccionEtapa.RECHAZAR_FUNCIONARIO, RECHAZADA, RolEtiquetaEtapa.FUNCIONARIO, true, false, false, false),
            new Transicion(TODOS, RADICADA, AccionEtapa.REMITIR_DECANO, EN_REVISION_DECANO, RolEtiquetaEtapa.FUNCIONARIO, false, false, false, false),
            new Transicion(TODOS, EN_REVISION_DECANO, AccionEtapa.APROBAR_DECANO, APROBADA_POR_DECANO, RolEtiquetaEtapa.DECANO, false, false, false, false),
            new Transicion(TODOS, EN_REVISION_DECANO, AccionEtapa.RECHAZAR_DECANO, RECHAZADA_POR_DECANO, RolEtiquetaEtapa.DECANO, false, false, false, false),
            new Transicion(ASIGNATURA, RADICADA, AccionEtapa.REMITIR_CONSEJO, EN_REVISION_CONSEJO, RolEtiquetaEtapa.FUNCIONARIO, false, false, false, false),
            new Transicion(ASIGNATURA, EN_REVISION_CONSEJO, AccionEtapa.APROBAR_CONSEJO, APROBADA_POR_CONSEJO, RolEtiquetaEtapa.CONSEJO, false, false, false, false),
            new Transicion(ASIGNATURA, EN_REVISION_CONSEJO, AccionEtapa.NO_APROBAR_CONSEJO, NO_APROBADA_POR_CONSEJO, RolEtiquetaEtapa.CONSEJO, false, false, false, false),
            new Transicion(ASIGNATURA, EN_REVISION_CONSEJO, AccionEtapa.DEVOLVER_CONSEJO, RADICADA, RolEtiquetaEtapa.CONSEJO, true, false, false, false),
            new Transicion(ASIGNATURA, APROBADA_POR_CONSEJO, AccionEtapa.REMITIR_SECRETARIA, RESOLUCION_PROYECTADA_APROBADA, RolEtiquetaEtapa.FUNCIONARIO, false, true, false, false, false, true, false),
            new Transicion(ASIGNATURA, NO_APROBADA_POR_CONSEJO, AccionEtapa.REMITIR_SECRETARIA, RESOLUCION_PROYECTADA_NO_APROBADA, RolEtiquetaEtapa.FUNCIONARIO, false, true, false, false, false, true, false),
            new Transicion(ASIGNATURA, RESOLUCION_PROYECTADA_APROBADA, AccionEtapa.ENVIAR_RESPUESTA, APROBADA, RolEtiquetaEtapa.FUNCIONARIO, false, true, false, false, false, true, false),
            new Transicion(ASIGNATURA, RESOLUCION_PROYECTADA_NO_APROBADA, AccionEtapa.ENVIAR_RESPUESTA, RECHAZADA, RolEtiquetaEtapa.FUNCIONARIO, false, true, false, false, false, true, false),
            new Transicion(CANCELACIONES, APROBADA_POR_DECANO, AccionEtapa.ENVIAR_RESPUESTA, APROBADA, RolEtiquetaEtapa.FUNCIONARIO, false, true, false, false, false, true, false),
            new Transicion(CANCELACIONES, RECHAZADA_POR_DECANO, AccionEtapa.ENVIAR_RESPUESTA, RECHAZADA, RolEtiquetaEtapa.FUNCIONARIO, false, true, false, false, false, true, false),
            new Transicion(SUPLETORIO, RECHAZADA_POR_DECANO, AccionEtapa.ENVIAR_RESPUESTA, RECHAZADA, RolEtiquetaEtapa.FUNCIONARIO, false, false, false, false, false, true, false),
            new Transicion(SUPLETORIO, APROBADA_POR_DECANO, AccionEtapa.ENVIAR_RECIBO, PENDIENTE_PAGO, RolEtiquetaEtapa.FUNCIONARIO, false, false, true, false),
            new Transicion(SUPLETORIO, PENDIENTE_PAGO, AccionEtapa.SUBIR_COMPROBANTE, EN_VERIFICACION_PAGO, RolEtiquetaEtapa.ESTUDIANTE, false, false, false, true),
            new Transicion(SUPLETORIO, EN_VERIFICACION_PAGO, AccionEtapa.APROBAR_COMPROBANTE, APROBADA, RolEtiquetaEtapa.FUNCIONARIO, false, false, false, false, false, true, false),
            new Transicion(SUPLETORIO, EN_VERIFICACION_PAGO, AccionEtapa.RECHAZAR_COMPROBANTE, RECHAZADA, RolEtiquetaEtapa.FUNCIONARIO, true, false, false, false));

    private final ExcepcionesFormateadorIntPuerto formateadorExcepciones;

    public MaquinaEtapas(ExcepcionesFormateadorIntPuerto formateadorExcepciones) {
        this.formateadorExcepciones = formateadorExcepciones;
    }

    public ResultadoTransicion siguienteEtapa(TipoProcesoAcademico tipo, String etapaActual, AccionEtapa accion, RolEtiquetaEtapa rol) {
        if (tipo == null || accion == null || rol == null)
            formateadorExcepciones.lanzarReglaNegocioViolada(MensajesError.DATOS_TRANSICION_INCOMPLETOS);

        String origen = etapaActual == null || etapaActual.isBlank() ? null : etapaActual.trim();
        if (origen != null && esFinal(origen))
            formateadorExcepciones.lanzarReglaNegocioViolada(String.format(MensajesError.ETAPA_FINAL_SIN_ACCIONES, origen));

        Transicion transicion = TRANSICIONES.stream()
                .filter(t -> !t.historica() && t.procesos().contains(tipo) && Objects.equals(t.origen(), origen) && t.accion() == accion)
                .findFirst()
                .orElse(null);
        if (transicion == null)
            formateadorExcepciones.lanzarReglaNegocioViolada(String.format(
                    MensajesError.TRANSICION_NO_PERMITIDA, accion, nombreEtapa(origen), tipo.getNombre()));
        if (transicion.rol() != rol)
            formateadorExcepciones.lanzarReglaNegocioViolada(String.format(
                    MensajesError.ROL_TRANSICION_NO_PERMITIDO, rol, accion, nombreEtapa(origen), transicion.rol()));

        return ResultadoTransicion.builder()
                .etapaSiguiente(transicion.destino())
                .observacionObligatoria(transicion.observacion())
                .resolucionObligatoria(transicion.resolucion())
                .reciboObligatorio(transicion.recibo())
                .comprobanteObligatorio(transicion.comprobante())
                .formatoEstudianteObligatorio(transicion.formatoEstudiante())
                .formatoDecanoObligatorio(transicion.formatoDecano())
                .build();
    }

    public ResultadoTransicion transicionar(TipoProcesoAcademico tipo, String etapaActual, AccionEtapa accion,
                                           RolEtiquetaEtapa rol, EntregaTransicion entrega) {
        ResultadoTransicion resultado = siguienteEtapa(tipo, etapaActual, accion, rol);
        EntregaTransicion recibida = entrega == null ? new EntregaTransicion() : entrega;
        List<String> faltantes = new ArrayList<>();
        if (resultado.isObservacionObligatoria() && (recibida.getObservacion() == null || recibida.getObservacion().isBlank()))
            faltantes.add(OBSERVACION);
        if (resultado.isResolucionObligatoria() && !recibida.isResolucion())
            faltantes.add(RESOLUCION);
        if (resultado.isReciboObligatorio() && !recibida.isRecibo())
            faltantes.add(RECIBO);
        if (resultado.isComprobanteObligatorio() && !recibida.isComprobante())
            faltantes.add(COMPROBANTE);
        if (!faltantes.isEmpty())
            formateadorExcepciones.lanzarReglaNegocioViolada(String.format(
                    MensajesError.REQUISITO_TRANSICION_FALTANTE, accion, String.join(" y ", faltantes)));
        if (resultado.isFormatoDecanoObligatorio() && !recibida.isFormatoDecano())
            formateadorExcepciones.lanzarReglaNegocioViolada(MensajesError.FORMATO_DECANO_FALTANTE);
        if (resultado.isFormatoEstudianteObligatorio() && !recibida.isFormatoEstudiante())
            formateadorExcepciones.lanzarReglaNegocioViolada(MensajesError.FORMATO_ESTUDIANTE_FALTANTE);
        return resultado;
    }

    public List<AccionEtapa> accionesDisponibles(TipoProcesoAcademico tipo, String etapaActual, RolEtiquetaEtapa rol) {
        if (tipo == null || rol == null)
            formateadorExcepciones.lanzarReglaNegocioViolada(MensajesError.DATOS_TRANSICION_INCOMPLETOS);
        String origen = etapaActual == null || etapaActual.isBlank() ? null : etapaActual.trim();
        if (origen != null && esFinal(origen))
            return List.of();
        return TRANSICIONES.stream()
                .filter(t -> !t.historica() && t.procesos().contains(tipo) && Objects.equals(t.origen(), origen) && t.rol() == rol)
                .map(Transicion::accion)
                .distinct()
                .toList();
    }

    public String etapaDestino(TipoProcesoAcademico tipo, String etapaActual, AccionEtapa accion) {
        String origen = etapaActual == null || etapaActual.isBlank() ? null : etapaActual.trim();
        return TRANSICIONES.stream()
                .filter(t -> t.procesos().contains(tipo) && Objects.equals(t.origen(), origen) && t.accion() == accion)
                .map(Transicion::destino)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
    }

    public ResponsableEtapa responsableActual(String codigoEtapa) {
        ResponsableEtapa responsable = codigoEtapa == null ? null : RESPONSABLES.get(codigoEtapa.trim());
        if (responsable == null)
            formateadorExcepciones.lanzarReglaNegocioViolada(String.format(MensajesError.ETAPA_NO_VALIDA, codigoEtapa));
        return responsable;
    }

    public boolean esFinal(String codigoEtapa) {
        return responsableActual(codigoEtapa) == ResponsableEtapa.NINGUNO;
    }

    private String nombreEtapa(String etapa) {
        return etapa == null ? ETAPA_NUEVA : etapa;
    }

    private record Transicion(Set<TipoProcesoAcademico> procesos, String origen, AccionEtapa accion, String destino,
                              RolEtiquetaEtapa rol, boolean observacion, boolean resolucion, boolean recibo, boolean comprobante,
                              boolean formatoEstudiante, boolean formatoDecano, boolean historica) {
        private Transicion(Set<TipoProcesoAcademico> procesos, String origen, AccionEtapa accion, String destino,
                           RolEtiquetaEtapa rol, boolean observacion, boolean resolucion, boolean recibo, boolean comprobante) {
            this(procesos, origen, accion, destino, rol, observacion, resolucion, recibo, comprobante, false, false, false);
        }
    }
}
