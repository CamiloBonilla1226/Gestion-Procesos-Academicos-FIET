import { AsignaturaCanceladaDTORespuesta } from './AsignaturaCanceladaDTORespuesta';
import { AsignaturaConsejoDTORespuesta } from './AsignaturaConsejoDTORespuesta';
import { IndicadoresDecanoDTORespuesta } from './IndicadoresDecanoDTORespuesta';
import { MatriculaPorCienEstudiantesDTORespuesta } from './MatriculaPorCienEstudiantesDTORespuesta';
import { ResultadoPorProgramaDTORespuesta } from './ResultadoPorProgramaDTORespuesta';
import { SituacionMatriculaCanceladaDTORespuesta } from './SituacionMatriculaCanceladaDTORespuesta';
import { SolicitudesPorProgramaProcesoDTORespuesta } from './SolicitudesPorProgramaProcesoDTORespuesta';

export interface EstadisticasDecanoDTORespuesta {
  indicadores: IndicadoresDecanoDTORespuesta;
  porProgramaYProceso: SolicitudesPorProgramaProcesoDTORespuesta[];
  matriculaPorCienEstudiantes: MatriculaPorCienEstudiantesDTORespuesta[];
  resultadoPorPrograma: ResultadoPorProgramaDTORespuesta[];
  topAsignaturasCanceladas: AsignaturaCanceladaDTORespuesta[];
  situacionMatriculaCanceladas: SituacionMatriculaCanceladaDTORespuesta[];
  asignaturasConsejo: AsignaturaConsejoDTORespuesta[];
}
