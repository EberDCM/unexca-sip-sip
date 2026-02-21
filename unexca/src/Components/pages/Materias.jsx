import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  BookOpenIcon,
  AcademicCapIcon,
  ClockIcon,
  UserIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  FunnelIcon
} from '@heroicons/react/20/solid';

function Materias() {
  const [materias, setMaterias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState('all'); // all, approved, pending
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMaterias();
  }, []);

  const fetchMaterias = async () => {
    try {
      setLoading(true);
      const response = await api.get('/materias');
      setMaterias(response.data.materias || []);
    } catch (err) {
      console.error('Error al cargar materias:', err);
      setError('Error al cargar las materias');
    } finally {
      setLoading(false);
    }
  };

  const filteredMaterias = materias.filter(materia => {
    const matchesSearch = 
      materia.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      materia.codigo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      materia.profesor?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;

    if (filterState === 'approved') return materia.aprobada === true;
    if (filterState === 'pending') return materia.aprobada === false;
    
    return true;
  });

  const stats = {
    total: materias.length,
    approved: materias.filter(m => m.aprobada).length,
    credits: materias.reduce((acc, curr) => acc + (curr.creditos || 0), 0)
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Cargando materias...</p>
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
                <BookOpenIcon className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Pensum Académico</h1>
                <p className="text-gray-500 text-sm">Gestiona y consulta tu avance</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
               <AcademicCapIcon className="w-4 h-4 text-indigo-500" />
               <span className="font-bold text-indigo-700">{stats.credits}</span>
               <span>Créditos Acumulados</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar materia, código..."
              className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-sm outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0">
             <button 
               onClick={() => setFilterState('all')}
               className={`px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-colors ${
                 filterState === 'all' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
               }`}
             >
               Todas
             </button>
             <button 
               onClick={() => setFilterState('approved')}
               className={`px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-colors flex items-center gap-2 ${
                 filterState === 'approved' ? 'bg-green-600 text-white shadow-md shadow-green-200' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
               }`}
             >
               <CheckCircleIcon className="w-4 h-4" />
               Aprobadas
             </button>
             <button 
               onClick={() => setFilterState('pending')}
               className={`px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-colors flex items-center gap-2 ${
                 filterState === 'pending' ? 'bg-orange-500 text-white shadow-md shadow-orange-200' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
               }`}
             >
               <ClockIcon className="w-4 h-4" />
               En Curso / Pendientes
             </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6">
            {error}
          </div>
        )}

        {/* Materias Grid */}
        {filteredMaterias.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMaterias.map((materia, index) => {
               const isApproved = materia.aprobada;
               return (
                <div key={index} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 group relative overflow-hidden">
                  {/* Status Strip */}
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${isApproved ? 'bg-green-500' : 'bg-orange-400'}`}></div>
                  
                  <div className="p-6 pl-8">
                    <div className="flex justify-between items-start mb-3">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-gray-100 text-gray-600 tracking-wide">
                        {materia.codigo || 'S/C'}
                      </span>
                      {isApproved ? (
                        <div className="bg-green-50 text-green-700 p-1.5 rounded-full">
                           <CheckCircleIcon className="w-5 h-5" />
                        </div>
                      ) : (
                        <div className="bg-orange-50 text-orange-600 p-1.5 rounded-full">
                           <ClockIcon className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    
                    <h3 className="text-lg font-bold text-gray-900 mb-2 leading-tight group-hover:text-indigo-600 transition-colors">
                      {materia.nombre || 'Nombre de la Asignatura'}
                    </h3>
                    
                    <div className="space-y-3 mt-4">
                      <div className="flex items-center text-sm text-gray-500">
                        <UserIcon className="w-4 h-4 mr-2 text-gray-400" />
                        <span className="truncate">{materia.profesor || 'Profesor por asignar'}</span>
                      </div>
                      
                      <div className="flex items-center text-sm text-gray-500">
                        <AcademicCapIcon className="w-4 h-4 mr-2 text-gray-400" />
                        <span>{materia.creditos} Unidades de Crédito</span>
                      </div>

                      {materia.horario && (
                        <div className="flex items-start text-sm text-gray-500">
                          <ClockIcon className="w-4 h-4 mr-2 text-gray-400 mt-0.5" />
                          <span>{materia.horario}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-5 pt-4 border-t border-gray-100 flex justify-between items-center">
                       <span className={`text-xs font-bold uppercase tracking-wider ${isApproved ? 'text-green-600' : 'text-orange-500'}`}>
                         {isApproved ? 'Aprobada' : 'En Curso'}
                       </span>
                       {materia.nota_final && (
                         <span className="text-lg font-bold text-gray-900 bg-gray-50 px-2 rounded-md">
                           {materia.nota_final}
                         </span>
                       )}
                    </div>
                  </div>
                </div>
               );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-dashed border-gray-300 p-12 text-center">
            <FunnelIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900 mb-2">No se encontraron materias</h3>
            <p className="text-gray-500">
              {searchTerm || filterState !== 'all' ? 'Intenta ajustar tus filtros de búsqueda' : 'No tienes materias registradas'}
            </p>
            {(searchTerm || filterState !== 'all') && (
              <button 
                onClick={() => {setSearchTerm(''); setFilterState('all');}}
                className="mt-4 px-4 py-2 text-indigo-600 font-medium hover:bg-indigo-50 rounded-lg transition-colors"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Materias;
