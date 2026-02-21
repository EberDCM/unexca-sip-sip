import React, { useState } from 'react';
import { useUserData } from '../../hooks/useUserData';
import {
  UserCircleIcon,
  AcademicCapIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  PencilSquareIcon,
  CheckIcon,
  XMarkIcon,
  ChartBarIcon,
  BookOpenIcon,
  ClockIcon,
  BuildingLibraryIcon,
  IdentificationIcon,
  CalendarDaysIcon
} from '@heroicons/react/20/solid';

const Profile = () => {
  const { data, isLoading, error } = useUserData();
  const studentData = data?.profile || null;
  
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState({});

  const handleEditToggle = () => {
    if (isEditing) {
      setEditedData({});
    } else {
      setEditedData(studentData);
    }
    setIsEditing(!isEditing);
  };

  const handleSave = () => {
    // Aquí implementarías la lógica para guardar los cambios
    console.log('Guardar cambios:', editedData);
    setIsEditing(false);
  };

  const handleInputChange = (field, value) => {
    setEditedData(prev => ({
      ...prev,
      [field]: value
    }));
  };
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }
  
  if (error || !studentData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center p-8 bg-white rounded-2xl shadow-lg border border-red-50 max-w-md">
          <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <XMarkIcon className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Error al cargar perfil</h2>
          <p className="text-gray-500 mb-4">No se pudo obtener la información del estudiante.</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // Helper function to get initials from full name
  const getInitials = (fullName) => {
    if (!fullName) return '??';
    const names = fullName.trim().split(' ');
    if (names.length >= 2) {
      return names[0].charAt(0) + names[names.length - 1].charAt(0);
    }
    return names[0].charAt(0);
  };

  const InfoGroup = ({ title, icon: Icon, children, action }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden h-full">
      <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-indigo-500" />
          <h3 className="font-bold text-gray-900">{title}</h3>
        </div>
        {action}
      </div>
      <div className="p-6">
        {children}
      </div>
    </div>
  );

  const InfoItem = ({ label, value, icon: Icon }) => (
    <div className="flex items-start gap-3 mb-4 last:mb-0">
      <div className="mt-1 p-2 bg-indigo-50 rounded-lg text-indigo-600">
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <p className="text-base font-semibold text-gray-900 break-words">{value || 'N/A'}</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header Profile */}
      <div className="relative bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700"></div>
        <div className="px-8 pb-8">
          <div className="relative flex flex-col md:flex-row items-end -mt-12 mb-6 gap-6">
            <div className="relative">
              <div className="w-32 h-32 rounded-full border-4 border-white bg-white shadow-md flex items-center justify-center text-4xl font-bold text-indigo-600 bg-gradient-to-br from-indigo-50 to-blue-50">
                {getInitials(studentData.nombre_completo)}
              </div>
              <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 border-4 border-white rounded-full" title="Activo"></div>
            </div>
            
            <div className="flex-1 mb-2">
              <h1 className="text-3xl font-bold text-gray-900">{studentData.nombre_completo}</h1>
              <p className="text-gray-500 font-medium flex items-center gap-2">
                <AcademicCapIcon className="w-5 h-5 text-gray-400" />
                {studentData.carrera?.nombre || 'Estudiante'} • {studentData.numero_identificacion}
              </p>
            </div>

            <button
              onClick={handleEditToggle}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all shadow-sm ${
                isEditing 
                  ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-200'
              }`}
            >
              {isEditing ? (
                <>
                  <XMarkIcon className="w-5 h-5" />
                  Cancelar Edición
                </>
              ) : (
                <>
                  <PencilSquareIcon className="w-5 h-5" />
                  Editar Perfil
                </>
              )}
            </button>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-gray-100">
            {[
              { label: 'Índice Acad.', value: studentData.indice_academico, icon: ChartBarIcon, color: 'text-purple-600', bg: 'bg-purple-50' },
              { label: 'Mat. Aprobadas', value: studentData.materias_cursadas, icon: BookOpenIcon, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Créditos', value: studentData.creditos_aprobados, icon: AcademicCapIcon, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Semestre', value: studentData.semestre_actual, icon: ClockIcon, color: 'text-orange-600', bg: 'bg-orange-50' },
            ].map((stat, idx) => (
              <div key={idx} className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
                <div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{stat.label}</p>
                  <p className="text-xl font-bold text-gray-900">{stat.value || '-'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Personal Info */}
        <div className="lg:col-span-1 space-y-6">
          <InfoGroup title="Información Personal" icon={UserCircleIcon} 
            action={isEditing && (
              <button 
                onClick={handleSave} 
                className="text-xs bg-green-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 hover:bg-green-600 transition-colors"
              >
                <CheckIcon className="w-3 h-3" /> Guardar
              </button>
            )}
          >
            <div className="space-y-4">
              {isEditing ? (
                 <div className="space-y-4">
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                     <input 
                       type="text" 
                       defaultValue={studentData.nombre_completo} 
                       onChange={(e) => handleInputChange('nombre_completo', e.target.value)}
                       className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                     />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Nacimiento</label>
                     <input 
                       type="date" 
                       defaultValue={studentData.fecha_nacimiento} 
                       onChange={(e) => handleInputChange('fecha_nacimiento', e.target.value)}
                       className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" 
                     />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Género</label>
                     <select 
                       className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                       onChange={(e) => handleInputChange('genero', e.target.value)}
                       defaultValue={studentData.genero === 'M' ? 'Masculino' : studentData.genero === 'F' ? 'Femenino' : ''}
                     >
                       <option value="M">Masculino</option>
                       <option value="F">Femenino</option>
                     </select>
                   </div>
                 </div>
              ) : (
                <>
                  <InfoItem label="Identificación" value={studentData.identificacion_completa || studentData.numero_identificacion} icon={IdentificationIcon} />
                  <InfoItem label="Fecha de Nacimiento" value={studentData.fecha_nacimiento} icon={CalendarDaysIcon} />
                  <InfoItem label="Género" value={studentData.genero === 'M' ? 'Masculino' : 'Femenino'} icon={UserCircleIcon} />
                </>
              )}
            </div>
          </InfoGroup>

          <InfoGroup title="Información Académica" icon={BuildingLibraryIcon}>
             <InfoItem label="Carrera" value={studentData.carrera?.nombre} icon={AcademicCapIcon} />
             <InfoItem label="Código Carrera" value={studentData.carrera?.codigo} icon={IdentificationIcon} />
             <InfoItem label="Fecha de Ingreso" value={studentData.fecha_ingreso} icon={CalendarDaysIcon} />
             <InfoItem label="Estado" value={studentData.activo ? 'Activo' : 'Inactivo'} icon={CheckIcon} />
          </InfoGroup>
        </div>

        {/* Right Column - Contact Info */}
        <div className="lg:col-span-2 space-y-6">
          <InfoGroup title="Información de Contacto" icon={EnvelopeIcon}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                  <EnvelopeIcon className="w-4 h-4 text-gray-400" /> Correos
                </h4>
                <div className="space-y-3">
                  {studentData.correos?.length > 0 ? studentData.correos.map((c, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <span className="font-medium text-gray-700">{c.correo}</span>
                      <span className="text-xs px-2 py-1 bg-white border border-gray-200 rounded text-gray-500 capitalize">{c.tipo}</span>
                    </div>
                  )) : <p className="text-gray-400 italic text-sm">No hay correos registrados</p>}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                  <PhoneIcon className="w-4 h-4 text-gray-400" /> Teléfonos
                </h4>
                <div className="space-y-3">
                   {studentData.telefonos?.length > 0 ? studentData.telefonos.map((t, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <span className="font-medium text-gray-700">{t.numero}</span>
                      <span className="text-xs px-2 py-1 bg-white border border-gray-200 rounded text-gray-500 capitalize">{t.tipo}</span>
                    </div>
                  )) : <p className="text-gray-400 italic text-sm">No hay teléfonos registrados</p>}
                </div>
              </div>

              <div className="md:col-span-2">
                <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                  <MapPinIcon className="w-4 h-4 text-gray-400" /> Direcciones
                </h4>
                 <div className="space-y-3">
                   {studentData.direcciones?.length > 0 ? studentData.direcciones.map((d, i) => (
                    <div key={i} className="p-4 bg-gray-50 rounded-xl relative group hover:bg-indigo-50/30 transition-colors">
                      <div className="absolute top-4 right-4 text-xs px-2 py-1 bg-white border border-gray-200 rounded text-gray-500 capitalize">{d.tipo}</div>
                      <p className="font-medium text-gray-800 pr-12">{d.direccion_completa}</p>
                      <p className="text-sm text-gray-500 mt-1">{[d.ciudad, d.estado].filter(Boolean).join(', ')}</p>
                    </div>
                  )) : <p className="text-gray-400 italic text-sm">No hay direcciones registradas</p>}
                </div>
              </div>
            </div>
          </InfoGroup>
        </div>
      </div>
    </div>
  );
};

export default Profile;