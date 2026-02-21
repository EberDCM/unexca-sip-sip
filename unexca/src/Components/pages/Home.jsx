import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserData } from '../../hooks/useUserData';
import {
  AcademicCapIcon,
  DocumentTextIcon,
  IdentificationIcon,
  ClockIcon,
  UserPlusIcon,
  CalendarDaysIcon,
  BookOpenIcon,
  ChartBarIcon,
  ExclamationCircleIcon,
  ArrowLongRightIcon
} from '@heroicons/react/20/solid';

function Home() {
  const navigate = useNavigate();
  const { data, isLoading, error } = useUserData();
  const userData = data?.profile || null;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-500 font-medium animate-pulse">Cargando...</p>
        </div>
      </div>
    );
  }
  
  if (error || !userData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full bg-white rounded-2xl p-8 shadow-xl border border-red-50">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <ExclamationCircleIcon className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Error de conexión</h3>
          <p className="text-gray-500 mb-6">No pudimos cargar tu información académica. Por favor intenta nuevamente.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="w-full py-2.5 px-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors shadow-lg shadow-red-200"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const quickActions = [
    {
      title: 'Inscripción',
      description: 'Gestionar asignaturas',
      icon: UserPlusIcon,
      color: 'bg-emerald-500 text-white shadow-emerald-200',
      href: '/inscripcion'
    },
    {
      title: 'Constancias',
      description: 'Solicitar documentos',
      icon: DocumentTextIcon,
      color: 'bg-blue-500 text-white shadow-blue-200',
      href: '/constancia'
    },
    {
      title: 'Carnet Digital',
      description: 'Identificación virtual',
      icon: IdentificationIcon,
      color: 'bg-purple-500 text-white shadow-purple-200',
      href: '/carnet'
    },
    {
      title: 'Horario',
      description: 'Cronograma de clases',
      icon: ClockIcon,
      color: 'bg-orange-500 text-white shadow-orange-200',
      href: '/horario'
    }
  ];

  const stats = [
    { label: 'Materias Inscritas', value: '6', icon: BookOpenIcon, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Créditos', value: userData.creditos_aprobados || '0', icon: AcademicCapIcon, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Índice Acad.', value: userData.indice_academico || '0.0', icon: ChartBarIcon, color: 'text-purple-600', bg: 'bg-purple-50' }
  ];

  const announcements = [
    { title: 'Inicio del Periodo Académico', date: '25 Ene 2026', type: 'info' },
    { title: 'Mantenimiento de Plataforma', date: '28 Ene 2026', type: 'warning' }
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* Welcome Hero */}
      <div className="relative overflow-hidden bg-white rounded-3xl shadow-sm border border-gray-100 p-8 sm:p-10">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-40 h-40 bg-gradient-to-tr from-purple-50 to-pink-100 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-wide mb-3">
              <span className="w-2 h-2 rounded-full bg-blue-600 mr-2 animate-pulse"></span>
              Periodo 2025-I
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
              Hola, <span className="bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">{userData.primer_nombre || userData.nombre_completo?.split(' ')[0] || 'Estudiante'}</span>
            </h1>
            <p className="text-gray-500 max-w-lg text-lg">
              Bienvenido a tu panel estudiantil. Aquí tienes un resumen de tu actividad académica actual.
            </p>
          </div>
          
          <div className="flex gap-3">
            <div className="flex flex-col items-center p-4 bg-gray-50 rounded-2xl border border-gray-100 min-w-[100px]">
              <span className="text-3xl font-bold text-gray-900">{stats[1].value}</span>
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-1">Créditos</span>
            </div>
            <div className="flex flex-col items-center p-4 bg-indigo-50 rounded-2xl border border-indigo-100 min-w-[100px]">
              <span className="text-3xl font-bold text-indigo-700">{stats[2].value}</span>
              <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mt-1">Índice</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Quick Actions */}
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-900">Accesos Directos</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => navigate(action.href)}
                  className="group relative flex items-center p-5 bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg hover:border-blue-100 transition-all duration-300 text-left overflow-hidden"
                >
                  <div className={`absolute right-0 top-0 w-24 h-24 -mr-6 -mt-6 rounded-full opacity-10 transition-transform group-hover:scale-150 ${action.color.split(' ')[0]}`}></div>
                  
                  <div className={`flex-shrink-0 p-3 rounded-xl ${action.color} shadow-lg mr-5 transition-transform group-hover:scale-110 group-hover:rotate-3`}>
                    <action.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 group-hover:text-blue-700 transition-colors">{action.title}</h3>
                    <p className="text-sm text-gray-500 mt-0.5">{action.description}</p>
                  </div>
                  <ArrowLongRightIcon className="w-5 h-5 text-gray-300 ml-auto opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                </button>
              ))}
            </div>
          </section>

          {/* Recent Activity / Schedule Preview (Placeholder) */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900">Próximas Clases</h2>
              <button 
                onClick={() => navigate('/horario')}
                className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
              >
                Ver todo
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Empty state placeholder for now */}
              <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <CalendarDaysIcon className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No hay clases programadas para hoy</p>
                <p className="text-sm text-gray-400">Revisa tu horario completo para más detalles</p>
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-6">
          {/* User Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold shadow-md shadow-indigo-200">
                {userData.persona?.nombre ? userData.persona.nombre.charAt(0) : 'E'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{userData.carrera?.nombre || 'Carrera no asignada'}</p>
                <p className="text-xs text-gray-500 truncate">{userData.numero_identificacion}</p>
                <div className="mt-1 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5"></span>
                  Activo
                </div>
              </div>
            </div>
            
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Semestre</span>
                <span className="font-semibold text-gray-900">{userData.semestre_actual || '1'}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Total Materias</span>
                <span className="font-semibold text-gray-900">{userData.materias_cursadas || '0'}</span>
              </div>
            </div>
          </div>

          {/* Announcements */}
          <div className="bg-indigo-900 rounded-2xl shadow-lg shadow-indigo-200 p-6 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl"></div>
            
            <h3 className="text-lg font-bold mb-4 relative z-10 flex items-center">
              <ExclamationCircleIcon className="w-5 h-5 mr-2 text-indigo-300" />
              Avisos Importantes
            </h3>
            
            <div className="space-y-4 relative z-10">
              {announcements.map((item, idx) => (
                <div key={idx} className="bg-indigo-800/50 p-3 rounded-xl border border-indigo-700/50 backdrop-blur-sm">
                  <p className="font-medium text-sm">{item.title}</p>
                  <p className="text-xs text-indigo-300 mt-1">{item.date}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;