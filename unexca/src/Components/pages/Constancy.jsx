import { useState, useRef } from 'react';
import { generateAutoConstancy } from '../../services/constancyService';
import { useUserData } from '../../hooks/useUserData';
import {
  DocumentTextIcon,
  UserIcon,
  IdentificationIcon,
  AcademicCapIcon,
  ClockIcon,
  MapPinIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  DocumentArrowDownIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/20/solid';

function Constancy() {
  // Usar React Query hook - datos cacheados
  const { data, isLoading: loadingProfile, error: profileError } = useUserData();
  const userData = data?.profile || null;
  
  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [error, setError] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const iframeRef = useRef(null); 

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log('Generando constancia automática para el usuario autenticado...');

    setLoading(true);
    setError(null);

    try {
      console.log('Enviando solicitud al backend...');
      const pdfBlob = await generateAutoConstancy();
      console.log('PDF recibido:', pdfBlob);

      // Revocar URL anterior si existe para liberar memoria
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }

      const url = URL.createObjectURL(pdfBlob);
      setPdfUrl(url);
      setShowPreview(true);
      console.log('URL del PDF creada:', url);
    } catch (err) {
      console.error('Error completo:', err);
      setError('Error al generar la constancia: ' + (err.message || 'Intente nuevamente'));
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      const fileName = userData?.nombre_completo
        ? `constancia_${userData.nombre_completo.replace(/\s+/g, '_')}.pdf`
        : 'constancia.pdf';
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loadingProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando datos del perfil...</p>
        </div>
      </div>
    );
  }
  
  if (profileError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
        <div className="text-center bg-white rounded-lg p-8 shadow-lg">
          <p className="text-red-600">Error al cargar los datos del perfil</p>
        </div>
      </div>
    );
  }

  // Extract display values from normalized data structure
  // Backend returns persona data directly, not wrapped in a 'persona' key
  const displayData = {
    nombre_completo: userData?.nombre_completo || 'N/A',
    identificacion: userData?.identificacion_completa || userData?.numero_identificacion || 'N/A',
    carrera: userData?.carrera?.nombre || 'N/A',
    periodo: userData?.periodo_actual?.nombre || 'N/A',
    semestre: userData?.semestre_actual || 'N/A',
    indice_academico: userData?.indice_academico || 'N/A'
  };

  const formFields = [
    {
      name: 'nombre_completo',
      label: 'Nombre Completo',
      icon: UserIcon,
      type: 'text',
      disabled: true,
      value: displayData.nombre_completo
    },
    {
      name: 'identificacion',
      label: 'Número de Identificación',
      icon: IdentificationIcon,
      type: 'text',
      disabled: true,
      value: displayData.identificacion
    },
    {
      name: 'carrera',
      label: 'Carrera',
      icon: AcademicCapIcon,
      type: 'text',
      disabled: true,
      value: displayData.carrera
    },
    {
      name: 'periodo',
      label: 'Período Académico',
      icon: ClockIcon,
      type: 'text',
      disabled: true,
      value: displayData.periodo
    },
    {
      name: 'semestre',
      label: 'Semestre Actual',
      icon: DocumentTextIcon,
      type: 'text',
      disabled: true,
      value: displayData.semestre
    },
    {
      name: 'indice_academico',
      label: 'Índice Académico',
      icon: AcademicCapIcon,
      type: 'text',
      disabled: true,
      value: displayData.indice_academico
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-6">
            <DocumentArrowDownIcon className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Generación de Constancias</h1>
              <p className="text-gray-600">Solicita tu constancia de estudios de forma digital</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Formulario */}
          <div className={`${showPreview && pdfUrl ? 'xl:col-span-2' : 'xl:col-span-3'}`}>
            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <UserIcon className="h-6 w-6 text-blue-600 mr-2" />
                  Datos del Estudiante
                </h2>
                <p className="text-gray-600 mt-1">
                  Verifica que tus datos sean correctos antes de generar la constancia
                </p>
              </div>
 
              <form onSubmit={handleSubmit} className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {formFields.map((field) => {
                    const Icon = field.icon;
                    return (
                      <div key={field.name} className="space-y-2">
                        <label
                          htmlFor={field.name}
                          className="block text-sm font-medium text-gray-700 flex items-center"
                        >
                          <Icon className="h-4 w-4 text-gray-500 mr-2" />
                          {field.label}
                        </label>
                        <div className="relative">
                          <input
                            id={field.name}
                            name={field.name}
                            type={field.type}
                            value={field.value}
                            disabled={field.disabled}
                            readOnly
                            className="w-full px-4 py-3 border border-gray-300 bg-gray-50 rounded-lg cursor-not-allowed text-gray-700 font-medium"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Aviso importante */}
                <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <InformationCircleIcon className="h-5 w-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
                    <div>
                      <h3 className="text-sm font-medium text-blue-800">Información Importante</h3>
                      <p className="text-sm text-blue-700 mt-1">
                        Si sus datos son incorrectos, diríjase a <strong>Control de Estudios</strong> para realizar las correcciones necesarias.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Error message */}
                {error && (
                  <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
                      <div>
                        <h3 className="text-sm font-medium text-red-800">Error</h3>
                        <p className="text-sm text-red-700 mt-1">{error}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Success message */}
                {pdfUrl && (
                  <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <CheckCircleIcon className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                      <div>
                        <h3 className="text-sm font-medium text-green-800">¡Constancia generada exitosamente!</h3>
                        <p className="text-sm text-green-700 mt-1">
                          Tu constancia ha sido generada correctamente. Puedes previsualizarla y descargarla.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit button */}
                <div className="flex justify-center mt-8">
                  <button
                    type="submit"
                    disabled={loading}
                    className={`
                      flex items-center px-8 py-3 rounded-lg font-medium text-white transition-all
                      ${loading 
                        ? 'bg-blue-400 cursor-not-allowed' 
                        : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg transform hover:-translate-y-0.5'
                      }
                    `}
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Generando constancia...
                      </>
                    ) : (
                      <>
                        <DocumentTextIcon className="h-5 w-5 mr-2" />
                        Generar Constancia
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Vista previa del PDF */}
          {showPreview && pdfUrl && (
            <div className="xl:col-span-1">
              <div className="bg-white rounded-lg shadow-sm">
                <div className="p-6 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <EyeIcon className="h-5 w-5 text-blue-600 mr-2" />
                    Vista Previa
                  </h3>
                </div>
                
                <div className="p-6">
                  <div className="border border-gray-200 rounded-lg overflow-hidden mb-4">
                    <iframe
                      ref={iframeRef}
                      src={pdfUrl}
                      className="w-full h-96"
                      title="Vista previa de constancia"
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <button
                      onClick={handleDownload}
                      className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
                    >
                      <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
                      Descargar PDF
                    </button>
                    
                    <a 
                      href={pdfUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
                    >
                      <EyeIcon className="h-5 w-5 mr-2" />
                      Abrir en nueva pestaña
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Vista previa expandida para pantallas grandes */}
        {showPreview && pdfUrl && (
          <div className="mt-8 xl:hidden">
            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900 flex items-center">
                  <DocumentTextIcon className="h-6 w-6 text-blue-600 mr-2" />
                  Vista Previa de la Constancia
                </h3>
              </div>
              
              <div className="p-6">
                <div className="border border-gray-200 rounded-lg overflow-hidden mb-6">
                  <iframe
                    src={pdfUrl}
                    className="w-full h-96"
                    title="Vista previa de constancia"
                  />
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button
                    onClick={handleDownload}
                    className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center"
                  >
                    <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
                    Descargar PDF
                  </button>
                  
                  <a 
                    href={pdfUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center"
                  >
                    <EyeIcon className="h-5 w-5 mr-2" />
                    Abrir en nueva pestaña
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Constancy;