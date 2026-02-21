import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  AcademicCapIcon,
  CalendarDaysIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  InformationCircleIcon,
  UserPlusIcon,
  ArrowLeftIcon,
  FunnelIcon,
  ClockIcon,
  UserIcon
} from '@heroicons/react/20/solid';

function Inscription() {
  const [loading, setLoading] = useState(true);
  const [studentInfo, setStudentInfo] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [myInscriptions, setMyInscriptions] = useState([]);
  const [availableSections, setAvailableSections] = useState([]);
  // Period-related state removed - inscriptions are always open now
  const [selectedSections, setSelectedSections] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Cargar secciones disponibles al montar el componente
  useEffect(() => {
    fetchAvailableSections();
    fetchMyInscriptions();
  }, []);

  // Fetch de secciones disponibles usando axios
  const fetchAvailableSections = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get('/inscription/secciones-disponibles');

      setStudentInfo(response.data.estudiante);
      setAvailableSections(response.data.secciones_disponibles || []);
      // Note: Inscriptions are always open since periodo table was removed

    } catch (err) {
      console.error('Error al cargar secciones:', err);
      setError(err.response?.data?.error || 'Error al cargar las secciones disponibles');
    } finally {
      setLoading(false);
    }
  };

  // Fetch de mis inscripciones actuales usando axios
  const fetchMyInscriptions = async () => {
    try {
      const response = await api.get('/inscription/mis-inscripciones');
      setMyInscriptions(response.data.inscripciones || []);
    } catch (err) {
      console.error('Error al cargar inscripciones:', err);
      // No mostramos error aquí para no interrumpir la UX
    }
  };

  // Extraer categorías únicas de las secciones (por asignatura)
  const categories = React.useMemo(() => {
    const uniqueCategories = [...new Set(
      availableSections
        .filter(s => s.asignatura)
        .map(s => s.asignatura.nombre)
    )];
    return [
      { id: 'all', name: 'Todas las materias' },
      ...uniqueCategories.map(cat => ({
        id: cat,
        name: cat
      }))
    ];
  }, [availableSections]);

  // Filtrar secciones
  const filteredSections = availableSections.filter(section => {
    const asignatura = section.asignatura || {};
    const profesor = section.profesor || {};

    const matchesSearch =
      (asignatura.nombre && asignatura.nombre.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (asignatura.codigo && asignatura.codigo.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (section.codigo_seccion && section.codigo_seccion.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (profesor.nombre_completo && profesor.nombre_completo.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = selectedCategory === 'all' || asignatura.nombre === selectedCategory;

    // Filtrar secciones de la misma asignatura si ya hay una seleccionada
    const selectedAsignaturaCodigos = selectedSections.map(id => {
      const selectedSection = availableSections.find(s => s.id === id);
      return selectedSection?.asignatura?.codigo;
    }).filter(Boolean);

    const alreadySelectedSameAsignatura = selectedAsignaturaCodigos.includes(asignatura.codigo);

    return matchesSearch && matchesCategory && !alreadySelectedSameAsignatura;
  });

  // Manejar selección de secciones
  const handleSectionSelection = (sectionId) => {
    if (selectedSections.includes(sectionId)) {
      setSelectedSections(selectedSections.filter(id => id !== sectionId));
    } else {
      if (selectedSections.length < 7) {
        setSelectedSections([...selectedSections, sectionId]);
      } else {
        setError('No puedes inscribir más de 7 materias');
        setTimeout(() => setError(null), 3000);
      }
    }
  };

  const handleConfirmInscription = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.post('/inscription/inscribir', {
        secciones_ids: selectedSections
      });

      const data = response.data;
      setSuccessMessage(`¡Inscripción exitosa! ${data.total_inscritas} secciones inscritas`);

      if (data.secciones_rechazadas && data.secciones_rechazadas.length > 0) {
        const rechazadas = data.secciones_rechazadas.map(s => `${s.seccion}: ${s.razon}`).join('\n');
        setError(`Algunas secciones no pudieron inscribirse:\n${rechazadas}`);
      }

      setSelectedSections([]);
      setShowConfirmModal(false);

      await fetchAvailableSections();
      await fetchMyInscriptions();

      setTimeout(() => {
        setSuccessMessage('');
        setError(null);
      }, 5000);

    } catch (err) {
      console.error('Error:', err);
      setError(err.response?.data?.error || 'Error al inscribir secciones');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawSection = async (sectionId) => {
    if (!window.confirm('¿Estás seguro de que deseas retirar esta sección?')) {
      return;
    }

    try {
      setLoading(true);
      await api.delete(`/inscription/retirar/${sectionId}`);
      setSuccessMessage('Sección retirada exitosamente');

      await fetchAvailableSections();
      await fetchMyInscriptions();

      setTimeout(() => setSuccessMessage(''), 3000);

    } catch (err) {
      console.error('Error:', err);
      setError(err.response?.data?.error || 'Error al retirar sección');
    } finally {
      setLoading(false);
    }
  };

  if (loading && availableSections.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Cargando datos de inscripción...</p>
        </div>
      </div>
    );
  }



  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Messages */}
      {successMessage && (
        <div className="fixed top-24 right-6 z-50 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-fade-in-down">
          <CheckCircleIcon className="w-6 h-6" />
          <p className="font-medium">{successMessage}</p>
        </div>
      )}

      {error && (
        <div className="fixed top-24 right-6 z-50 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl shadow-lg flex items-start gap-3 max-w-md animate-fade-in-down">
          <ExclamationTriangleIcon className="w-6 h-6 flex-shrink-0 mt-0.5" />
          <div className="whitespace-pre-line font-medium">{error}</div>
        </div>
      )}

      {/* Hero Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
                <UserPlusIcon className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Inscripción de Materias</h1>
                  {studentInfo?.nombre_completo}
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden md:flex flex-col items-end mr-4">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Tu Matrícula</span>
                <span className="font-bold text-gray-900">{myInscriptions.length} Materias inscritas</span>
              </div>
              <div className="bg-green-100 text-green-700 px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse my-auto"></span>
                Inscripciones Abiertas
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Main Content (List of Sections) */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* My Inscriptions Card */}
            {myInscriptions.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-indigo-50/50 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
                    <CheckCircleIcon className="w-5 h-5" />
                    Materias Inscritas
                  </h2>
                </div>
                <div className="p-6 grid gap-4 grid-cols-1 md:grid-cols-2">
                  {myInscriptions.map(inscription => (
                    <div key={inscription.id} className="bg-white border border-green-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative group">
                      <div className="absolute top-0 left-0 w-1 h-full bg-green-500 rounded-l-xl"></div>
                      <div className="flex justify-between items-start pl-3">
                        <div>
                          <h3 className="font-bold text-gray-900">{inscription.seccion?.asignatura?.nombre}</h3>
                          <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                            <span className="bg-gray-100 px-2 py-0.5 rounded text-xs font-medium text-gray-700">Sec. {inscription.seccion?.codigo_seccion}</span>
                            <span>•</span>
                            <span>{inscription.seccion?.asignatura?.codigo}</span>
                          </div>
                          <div className="mt-3 text-sm text-gray-600 flex items-center gap-1">
                             <ClockIcon className="w-4 h-4 text-gray-400" />
                             <span className="text-xs">
                                {inscription.seccion?.horarios?.map(h => `${h.dia.substring(0,3)} ${h.hora_inicio}-${h.hora_fin}`).join(', ') || 'Sin horario'}
                             </span>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleWithdrawSection(inscription.seccion?.id)}
                          className="p-2 text-red-100 hover:text-red-600 bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all font-medium text-xs"
                          title="Retirar materia"
                        >
                          Retirar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar materia, código o profesor..."
                  className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-sm outline-none transition-all"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="md:w-64">
                <select
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm cursor-pointer appearance-none"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Available Sections Grid */}
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <AcademicCapIcon className="w-5 h-5 text-gray-400" />
              Secciones Disponibles
            </h2>
            
            <div className="space-y-4">
              {filteredSections.map(section => {
                const isSelected = selectedSections.includes(section.id);
                const cupos = section.cupos_disponibles || 0;
                const isFull = !section.tiene_cupo;
                const isLow = cupos <= 5 && !isFull;

                return (
                  <div 
                    key={section.id}
                    onClick={() => !isFull && handleSectionSelection(section.id)}
                    className={`bg-white border rounded-xl p-5 transition-all duration-200 group relative overflow-hidden ${
                      isFull ? 'border-gray-100 opacity-60 cursor-not-allowed bg-gray-50' : 
                      isSelected ? 'border-indigo-500 ring-1 ring-indigo-500 shadow-md bg-indigo-50/10 cursor-pointer' : 
                      'border-gray-200 hover:border-gray-300 hover:shadow-md cursor-pointer'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute top-0 right-0 p-2 bg-indigo-500 rounded-bl-xl">
                        <CheckCircleIcon className="w-5 h-5 text-white" />
                      </div>
                    )}
                    
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-xs font-bold uppercase tracking-wide">
                            Sec. {section.codigo_seccion}
                          </span>
                          <span className="text-xs text-gray-400 font-medium">{section.asignatura?.codigo}</span>
                        </div>
                        <h3 className={`text-lg font-bold ${isSelected ? 'text-indigo-900' : 'text-gray-900'}`}>
                          {section.asignatura?.nombre}
                        </h3>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-8 mt-4">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                             <UserIcon className="w-4 h-4 text-gray-400" />
                             {section.profesor?.nombre_completo || 'Profesor por asignar'}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                             <AcademicCapIcon className="w-4 h-4 text-gray-400" />
                             {section.asignatura?.creditos} U.C.
                          </div>
                          <div className="col-span-1 sm:col-span-2 flex items-start gap-2 text-sm text-gray-600 mt-1">
                             <ClockIcon className="w-4 h-4 text-gray-400 mt-0.5" />
                             <div>
                               {section.horarios?.length > 0 ? (
                                 section.horarios.map((h, i) => (
                                   <div key={i}>{h.dia}: {h.hora_inicio}-{h.hora_fin} • Aula {h.aula?.numero}</div>
                                 ))
                               ) : <span>Horario por definir</span>}
                             </div>
                          </div>
                        </div>
                      </div>

                      <div className="md:text-right flex flex-row md:flex-col items-center md:items-end justify-between border-t md:border-0 border-gray-100 pt-3 md:pt-0 mt-3 md:mt-0">
                         <div className={`text-sm font-bold flex items-center gap-1.5 ${
                           isFull ? 'text-red-500' : isLow ? 'text-orange-500' : 'text-green-600'
                         }`}>
                           <span className={`w-2 h-2 rounded-full ${
                             isFull ? 'bg-red-500' : isLow ? 'bg-orange-500' : 'bg-green-500'
                           }`}></span>
                           {isFull ? 'Agotado' : `${cupos} cupos`}
                         </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {filteredSections.length === 0 && (
                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300">
                  <MagnifyingGlassIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">No se encontraron secciones disponibles</p>
                  <p className="text-sm text-gray-400">Intenta ajustar tu búsqueda o filtros</p>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Summary */}
          <div className="lg:col-span-1">
             <div className="bg-white rounded-2xl shadow-lg border border-indigo-100 p-6 sticky top-24">
               <h3 className="text-lg font-bold text-gray-900 mb-4">Resumen</h3>
               
               <div className="space-y-4 mb-6">
                 <div className="flex justify-between items-center text-sm">
                   <span className="text-gray-600">Seleccionadas:</span>
                   <span className="font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg">{selectedSections.length}</span>
                 </div>
                 <div className="flex justify-between items-center text-sm">
                   <span className="text-gray-600">Inscritas:</span>
                   <span className="font-bold text-green-600 bg-green-50 px-2.5 py-0.5 rounded-lg">{myInscriptions.length}</span>
                 </div>
                 <div className="h-px bg-gray-100 my-2"></div>
                 <div className="flex justify-between items-center text-sm">
                   <span className="text-gray-900 font-medium">Total Materias:</span>
                   <span className="font-bold text-gray-900">{selectedSections.length + myInscriptions.length}</span>
                 </div>
               </div>

               <button
                 onClick={() => setShowConfirmModal(true)}
                 disabled={selectedSections.length === 0 || loading}
                 className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white rounded-xl font-bold transition-all shadow-md hover:shadow-indigo-200 disabled:shadow-none mb-3"
               >
                 Inscribir Seleccionadas
               </button>
               
               <div className="bg-blue-50 rounded-xl p-4 text-xs text-blue-700 leading-relaxed border border-blue-100">
                 <InformationCircleIcon className="w-4 h-4 mb-1 inline mr-1" />
                 Recuerda verificar que no existan choques de horario antes de confirmar tu inscripción.
               </div>
             </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all scale-100">
            <div className="bg-indigo-600 px-6 py-4 flex justify-between items-center">
              <h3 className="text-white font-bold text-lg">Confirmar Inscripción</h3>
              <button 
                onClick={() => setShowConfirmModal(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              <p className="text-gray-600 mb-4 text-sm">
                Estás a punto de inscribir las siguientes <strong>{selectedSections.length}</strong> secciones:
              </p>
              
              <div className="bg-gray-50 rounded-xl max-h-60 overflow-y-auto border border-gray-100 mb-6">
                {selectedSections.map((id, index) => {
                  const section = availableSections.find(s => s.id === id);
                  return (
                    <div key={id} className={`p-3 text-sm flex justify-between items-center ${index !== selectedSections.length - 1 ? 'border-b border-gray-200' : ''}`}>
                      <span className="font-medium text-gray-900">{section?.asignatura?.nombre}</span>
                      <span className="text-xs text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded">Sec. {section?.codigo_seccion}</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmInscription}
                  className="flex-1 px-4 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md hover:shadow-indigo-200"
                  disabled={loading}
                >
                  {loading ? 'Procesando...' : 'Confirmar Todo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inscription;
