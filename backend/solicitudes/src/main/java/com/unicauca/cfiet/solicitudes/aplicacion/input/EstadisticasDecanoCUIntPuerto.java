package com.unicauca.cfiet.solicitudes.aplicacion.input;

import com.unicauca.cfiet.solicitudes.dominio.modelos.EstadisticasDecano;
import com.unicauca.cfiet.solicitudes.dominio.modelos.SolicitudEstudianteDecano;

import java.time.LocalDate;
import java.util.List;

public interface EstadisticasDecanoCUIntPuerto {

    EstadisticasDecano getEstadisticas(LocalDate fechaInicio, LocalDate fechaFin, String uuidProgramaAcademico, String proceso);

    List<SolicitudEstudianteDecano> getSolicitudesEstudiante(String uuidEstudiante);
}
