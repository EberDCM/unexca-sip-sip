import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  ChartBarIcon,
  AcademicCapIcon,
  TrophyIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  BookOpenIcon
} from '@heroicons/react/20/solid';

function Calificaciones() {
  const [calificaciones, setCalificaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [promedio, setPromedio] = useState(0);

  useEffect(() => {
    fetchCalificaciones();
  }, []);

  const fetchCalificaciones = async () => {
    try {
      setLoading(true);
      const response = await api.get('/calificaciones');
      setCalificaciones(response.data.calificaciones || []);
      setPromedio(response.data.promedio || 0);
    } catch (err) {
      console.error('Error al cargar calificaciones:', err);
      setError('Error al cargar las calificaciones');
    } finally {
      setLoading(false);
    }
  };

  const getColorByNota = (nota) => {
    if (nota >= 18) return 'text-green-700 bg-green-100 ring-green-600/20'; // Escala 1-20
    if (nota >= 15) return 'text-blue-700 bg-blue-100 ring-blue-600/20';
    if (nota >= 10) return 'text-yellow-700 bg-yellow-100 ring-yellow-600/20';
    return 'text-red-700 bg-red-100 ring-red-600/20';
  };

  const getEstadoMateria = (nota) => {
    // Asumiendo escala 1-20, aprobado >= 10
    if (nota >= 10) {
      return { texto: 'Aprobada', icon: CheckCircleIcon, color: 'text-green-600' };
    } else if (nota >= 8) {
      return { texto: 'En riesgo', icon: ExclamationCircleIcon, color: 'text-yellow-600' };
    } else {
      return { texto: 'Reprobada', icon: ExclamationCircleIcon, color: 'text-red-600' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Calculando promedio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
                <AcademicCapIcon className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Rendimiento Académico</h1>
                <p className="text-gray-500 text-sm">Resumen de Calificaciones</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Promedio General */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center justify-between relative overflow-hidden group">
             <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-50 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
             <div className="relative z-10">
               <p className="text-sm font-medium text-gray-500 mb-1">Promedio General</p>
               <h3 className="text-4xl font-bold text-gray-900">{promedio.toFixed(2)}</h3>
               <p className="text-xs text-indigo-600 mt-2 font-medium bg-indigo-50 px-2 py-1 rounded-lg inline-block">
                 Escala 1 - 20
               </p>
             </div>
             <div className="relative z-10 p-3 bg-indigo-100 text-indigo-600 rounded-xl">
               <TrophyIcon className="w-8 h-8" />
             </div>
          </div>

          {/* Materias Aprobadas */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center justify-between relative overflow-hidden">
             <div className="absolute right-0 top-0 w-32 h-32 bg-green-50 rounded-full -mr-10 -mt-10"></div>
             <div className="relative z-10">
               <p className="text-sm font-medium text-gray-500 mb-1">Materias Cursadas</p>
               <h3 className="text-4xl font-bold text-gray-900">{calificaciones.length}</h3>
               <p className="text-xs text-green-600 mt-2 font-medium bg-green-50 px-2 py-1 rounded-lg inline-block">
                 Semestre Actual
               </p>
             </div>
             <div className="relative z-10 p-3 bg-green-100 text-green-600 rounded-xl">
               <BookOpenIcon className="w-8 h-8" />
             </div>
          </div>

          {/* Estado Académico */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center justify-between relative overflow-hidden">
             <div className="absolute right-0 top-0 w-32 h-32 bg-blue-50 rounded-full -mr-10 -mt-10"></div>
             <div className="relative z-10">
               <p className="text-sm font-medium text-gray-500 mb-1">Estatus</p>
               <h3 className="text-2xl font-bold text-gray-900">{promedio >= 10 ? 'Regular' : 'En Observación'}</h3>
               <p className="text-xs text-blue-600 mt-2 font-medium bg-blue-50 px-2 py-1 rounded-lg inline-block">
                 Índice Académico
               </p>
             </div>
             <div className="relative z-10 p-3 bg-blue-100 text-blue-600 rounded-xl">
               <ChartBarIcon className="w-8 h-8" />
             </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-4 rounded-xl mb-6 flex items-center gap-3">
            <ExclamationCircleIcon className="w-6 h-6 flex-shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* Grades List */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-6">Detalle de Materias</h2>
          
          {calificaciones.length > 0 ? (
            <div className="grid grid-cols-1 gap-6">
              {calificaciones.map((materia, index) => {
                const nota = materia.nota_final || 0;
                const estado = getEstadoMateria(nota);
                const IconoEstado = estado.icon;
                
                return (
                  <div key={index} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow overflow-hidden">
                    <div className="p-6">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        
                        {/* Subject Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                             <span className="px-2 py-0.5 rounded text-xs font-bold bg-gray-100 text-gray-600 uppercase">
                               {materia.codigo || 'S/C'}
                             </span>
                             {materia.seccion && (
                               <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-50 text-gray-500">
                                 Sec. {materia.seccion}
                               </span>
                             )}
                          </div>
                          <h3 className="text-xl font-bold text-gray-900 mb-1">{materia.nombre}</h3>
                          {materia.profesor && (
                            <p className="text-sm text-gray-500 flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-gray-300"></span>
                              Prof. {materia.profesor}
                            </p>
                          )}
                        </div>

                        {/* Grade and Status */}
                        <div className="flex items-center gap-6">
                          {/* Progress Bar (Visual) */}
                          <div className="hidden md:block w-32">
                             <div className="flex justify-between text-xs mb-1">
                               <span className="font-medium text-gray-500">Progreso</span>
                               <span className="font-bold text-gray-900">{nota}/20</span>
                             </div>
                             <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                               <div 
                                 className={`h-full rounded-full ${
                                   nota >= 18 ? 'bg-green-500' :
                                   nota >= 15 ? 'bg-blue-500' :
                                   nota >= 10 ? 'bg-yellow-500' : 'bg-red-500'
                                 }`} 
                                 style={{ width: `${(nota / 20) * 100}%` }}
                               ></div>
                             </div>
                          </div>

                          <div className={`flex flex-col items-end px-4 py-2 rounded-xl ring-1 ring-inset ${getColorByNota(nota)}`}>
                             <span className="text-3xl font-bold tracking-tight">{nota}</span>
                             <span className="text-xs font-bold uppercase tracking-wider opacity-80">Nota Final</span>
                          </div>
                        </div>

                      </div>

                      {/* Divider */}
                      <div className="h-px bg-gray-100 my-4"></div>

                      {/* Footer Info */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <IconoEstado className={`w-5 h-5 ${estado.color}`} />
                          <span className={`font-medium text-sm ${estado.color}`}>
                            {estado.texto}
                          </span>
                        </div>

                        {/* Trend Indicator */}
                        {materia.tendencia && (
                          <div className="flex items-center gap-1.5 text-sm bg-gray-50 px-3 py-1.5 rounded-lg">
                            {materia.tendencia === 'up' ? (
                              <ArrowTrendingUpIcon className="w-4 h-4 text-green-600" />
                            ) : materia.tendencia === 'down' ? (
                              <ArrowTrendingDownIcon className="w-4 h-4 text-red-600" />
                            ) : (
                              <ClockIcon className="w-4 h-4 text-gray-400" />
                            )}
                            <span className="text-gray-700 font-medium">
                              {materia.tendencia === 'up' ? 'Rendimiento en ascenso' : 
                               materia.tendencia === 'down' ? 'Rendimiento en descenso' : 'Rendimiento estable'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Partial Grades Expansion (Optional) */}
                    {materia.notas_parciales && materia.notas_parciales.length > 0 && (
                      <div className="bg-gray-50/50 px-6 py-4 border-t border-gray-100">
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Evaluaciones Parciales</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {materia.notas_parciales.map((parcial, idx) => (
                            <div key={idx} className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
                              <p className="text-xs text-gray-500 truncate" title={parcial.nombre || `Evaluación ${idx+1}`}>
                                {parcial.nombre || `Eval ${idx + 1}`}
                              </p>
                              <div className="flex items-baseline mt-1">
                                <span className="font-bold text-gray-900">{parcial.nota}</span>
                                <span className="text-xs text-gray-400 ml-1">/{parcial.valor}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-dashed border-gray-300 p-12 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                <BookOpenIcon className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">No tienes calificaciones registradas</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                Las calificaciones aparecerán aquí una vez que tus profesores las carguen en el sistema.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Calificaciones;
