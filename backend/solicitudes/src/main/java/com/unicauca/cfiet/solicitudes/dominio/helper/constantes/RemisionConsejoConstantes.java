package com.unicauca.cfiet.solicitudes.dominio.helper.constantes;

import java.util.Set;

public final class RemisionConsejoConstantes {
    public static final String SITUACION_RUTA_DECANO = "R1";
    public static final Set<String> SITUACIONES_RUTA_CONSEJO = Set.of("R1R", "R2", "R3", "R4");
    public static final String ESTADO_PENDIENTE_ORDEN_DEL_DIA = "PENDIENTE AL ORDEN DEL DÍA";
    public static final String ENCARGADO_FUNCIONARIO = "FUNCIONARIO";
    public static final String ENCARGADO_FUNCIONARIO_ACADEMICO = "FUNCIONARIO_ACADEMICO";
    public static final String ANEXO_FORMATO = "Formato de la solicitud firmado por el estudiante";
    public static final String ANEXO_SOPORTE = "Soporte del motivo %d";
    public static final String NOMBRE_ESPEJO = "Cancelación de asignatura - Radicado %s - %s";
    public static final String DESCRIPCION_ESPEJO = "Asignaturas: %s. Motivo: %s";
    public static final String ESTADO_RESPONDIDA = "RESPONDIDA";
    public static final String CONSEJO = "El Consejo de Facultad";
    public static final String SESION = " en la sesión del %s";
    public static final String ACTA = ", acta N° %s,";
    public static final String APRUEBA = "aprueba la cancelación de la(s) asignatura(s) %s";
    public static final String NIEGA = "niega la cancelación de la(s) asignatura(s) %s";
    public static final String TEXTO_RESPUESTA = "%s%s %s en la solicitud %s de %s.";
    public static final String NOMBRE_RESOLUCION = "resolucion.pdf";
    public static final int MAXIMO_NOMBRE = 1000;
    public static final int MAXIMO_RESPUESTA = 5000;
    public static final int MAXIMO_CONSECUTIVO = 1000;
    public static final int MAXIMO_INDICACIONES = 5000;
    public static final int MAXIMO_DESCRIPCION = 1500;

    private RemisionConsejoConstantes() {
    }
}
