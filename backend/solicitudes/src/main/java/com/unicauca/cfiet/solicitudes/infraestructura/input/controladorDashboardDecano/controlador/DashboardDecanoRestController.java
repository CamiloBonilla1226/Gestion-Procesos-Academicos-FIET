package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.controlador;

import com.unicauca.cfiet.solicitudes.aplicacion.input.EstadisticasDecanoCUIntPuerto;
import com.unicauca.cfiet.solicitudes.dominio.helper.constantes.ApplicationConstantes;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.EstadisticasDecanoDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.DTORespuesta.SolicitudEstudianteDecanoDTORespuesta;
import com.unicauca.cfiet.solicitudes.infraestructura.input.controladorDashboardDecano.mapeador.MapperEstadisticasDecanoInfraestructuraDominio;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("${url.application}dashboard-decano")
@CrossOrigin(origins = "${url.frontend}")
@RequiredArgsConstructor
@Tag(name = "Dashboard del Decano", description = "Estadísticas de las solicitudes académicas que llegaron al Funcionario Académico.")
public class DashboardDecanoRestController {
    private static final String FECHA_INICIO = "fechaInicio";
    private static final String FECHA_FIN = "fechaFin";

    private final EstadisticasDecanoCUIntPuerto estadisticasCU;
    private final MapperEstadisticasDecanoInfraestructuraDominio mapper;

    @PreAuthorize(ApplicationConstantes.DECANO_ACCESO)
    @Transactional(readOnly = true)
    @GetMapping("/estadisticas")
    public ResponseEntity<EstadisticasDecanoDTORespuesta> getEstadisticas(@RequestParam(value = "fechaInicio", required = false) String fechaInicio,
                                                                          @RequestParam(value = "fechaFin", required = false) String fechaFin,
                                                                          @RequestParam(value = "uuidProgramaAcademico", required = false) String uuidProgramaAcademico,
                                                                          @RequestParam(value = "proceso", required = false) String proceso) {
        return new ResponseEntity<>(mapper.mapearARespuesta(estadisticasCU.getEstadisticas(
                mapper.mapearFecha(fechaInicio, FECHA_INICIO),
                mapper.mapearFecha(fechaFin, FECHA_FIN),
                uuidProgramaAcademico,
                proceso)), HttpStatus.OK);
    }

    @PreAuthorize(ApplicationConstantes.DECANO_ACCESO)
    @Transactional(readOnly = true)
    @GetMapping("/estudiantes/{uuidEstudiante:[0-9a-fA-F\\-]{36}}/solicitudes")
    public ResponseEntity<List<SolicitudEstudianteDecanoDTORespuesta>> getSolicitudesEstudiante(@PathVariable String uuidEstudiante) {
        return new ResponseEntity<>(mapper.mapearSolicitudesEstudiante(estadisticasCU.getSolicitudesEstudiante(uuidEstudiante)), HttpStatus.OK);
    }
}
