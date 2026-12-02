package com.unicauca.cfiet.solicitudes.dominio.helper.constantes;

import java.util.List;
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
    public static final String DESCRIPCION_ESPEJO = "El estudiante %s solicita al Consejo de Facultad la cancelación de %s.";
    public static final String DESCRIPCION_CODIGO = ", código %s";
    public static final String DESCRIPCION_PROGRAMA = ", del programa %s";
    public static final String UNA_REPITENTE = "una asignatura que cursa en calidad de repitente";
    public static final String TODAS_REPITENTES = "%s asignaturas que cursa en calidad de repitente";
    public static final String ALGUNAS_REPITENTES = "%s asignaturas, %s en calidad de repitente";
    public static final String UNA_DE_ELLAS = "una de ellas cursada";
    public static final String VARIAS_DE_ELLAS = "%s de ellas cursadas";
    public static final List<String> CANTIDADES = List.of("cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete",
            "ocho", "nueve", "diez");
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
