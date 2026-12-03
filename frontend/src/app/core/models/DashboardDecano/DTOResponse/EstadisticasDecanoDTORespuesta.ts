import { AsignaturaCanceladaDTORespuesta } from './AsignaturaCanceladaDTORespuesta';
import { IndicadoresDecanoDTORespuesta } from './IndicadoresDecanoDTORespuesta';
import { MatriculaPorCienEstudiantesDTORespuesta } from './MatriculaPorCienEstudiantesDTORespuesta';
import { ResultadoPorProgramaDTORespuesta } from './ResultadoPorProgramaDTORespuesta';
import { SituacionConsejoDTORespuesta } from './SituacionConsejoDTORespuesta';
import { SituacionMatriculaCanceladaDTORespuesta } from './SituacionMatriculaCanceladaDTORespuesta';
import { SolicitudesPorProgramaProcesoDTORespuesta } from './SolicitudesPorProgramaProcesoDTORespuesta';

export interface EstadisticasDecanoDTORespuesta {
  indicadores: IndicadoresDecanoDTORespuesta;
  porProgramaYProceso: SolicitudesPorProgramaProcesoDTORespuesta[];
  matriculaPorCienEstudiantes: MatriculaPorCienEstudiantesDTORespuesta[];
  resultadoPorPrograma: ResultadoPorProgramaDTORespuesta[];
  topAsignaturasCanceladas: AsignaturaCanceladaDTORespuesta[];
  situacionMatriculaCanceladas: SituacionMatriculaCanceladaDTORespuesta[];
  consejoPorSituacion: SituacionConsejoDTORespuesta[];
}
