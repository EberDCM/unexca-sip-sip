import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useUserData } from '../../hooks/useUserData';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  IdentificationIcon,
  PhotoIcon,
  CloudArrowUpIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowLeftIcon,
  CameraIcon,
  TrashIcon,
  InformationCircleIcon,
  DocumentIcon,
  EyeIcon
} from '@heroicons/react/20/solid';

function CarnetGenerator() {
  // Usar React Query hook - datos cacheados
  const { data, isLoading: loadingUser, error: userError } = useUserData();
  const studentData = data?.profile || null;
  const numeroIdentificacion = studentData?.numero_identificacion || '';
  
  const [foto, setFoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const dragRef = useRef(null);

  // Manejar drag and drop
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  // Validar y procesar archivo
  const handleFile = (file) => {
    // Verificar tipo de archivo
    if (!file.type.match('image.*')) {
      setError('El archivo debe ser una imagen (JPG, PNG, GIF)');
      toast.error('Formato de archivo no válido');
      return;
    }
    
    // Verificar tamaño
    if (file.size > 5 * 1024 * 1024) {
      setError('La imagen no debe exceder 5MB');
      toast.error('Archivo demasiado grande');
      return;
    }

    // Verificar dimensiones mínimas
    const img = new Image();
    img.onload = () => {
      if (img.width < 300 || img.height < 400) {
        setError('La imagen debe tener al menos 300x400 píxeles');
        toast.error('Resolución muy baja');
        return;
      }
      
      setFoto(file);
      const fileReader = new FileReader();
      fileReader.onload = () => {
        setPreviewUrl(fileReader.result);
      };
      fileReader.readAsDataURL(file);
      setError('');
      toast.success('Imagen cargada correctamente');
    };
    
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;
  };

  // Manejar cambio de archivo
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFile(file);
    }
  };

  // Limpiar imagen
  const handleClearImage = () => {
    setFoto(null);
    setPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    toast.info('Imagen removida');
  };

  // Manejar envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!numeroIdentificacion) {
      setError('No se ha detectado el número de identificación del estudiante');
      toast.error('Información del estudiante incompleta');
      return;
    }

    if (!foto) {
      setError('Debe seleccionar una fotografía');
      toast.error('Fotografía requerida');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('numero_identificacion', numeroIdentificacion);
    formData.append('foto', foto);

    const loadingToast = toast.loading('Generando carnet...');

    try {
      // Simular progreso de carga
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      const response = await api.post('/carnet/generar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(progress);
        }
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      console.log(response.data);
      setSuccess('¡Carnet generado exitosamente!');

      toast.dismiss(loadingToast);
      toast.success('¡Carnet generado con éxito!', {
        autoClose: 3000
      });

      // Redirigir después de mostrar el éxito
      setTimeout(() => {
        navigate(`/carnet/ver/${numeroIdentificacion}`);
      }, 2000);

    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Error al generar el carnet';
      setError(errorMsg);

      toast.dismiss(loadingToast);
      toast.error(errorMsg);
      setUploadProgress(0);
    } finally {
      setLoading(false);
    }
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Cargando información</h3>
            <p className="text-gray-600">Obteniendo datos del perfil del estudiante...</p>
          </div>
        </div>
      </div>
    );
  }
  
  if (userError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <ExclamationTriangleIcon className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-red-900 mb-2">Error al cargar datos</h3>
            <p className="text-red-600">No se pudo obtener la información del perfil</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-8">
          <button
            onClick={() => navigate('/carnet')}
            className="mr-4 p-2 text-gray-600 hover:text-gray-900 hover:bg-white rounded-lg transition-colors"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <IdentificationIcon className="h-8 w-8 text-indigo-600 mr-3" />
          <h1 className="text-3xl font-bold text-gray-900">Generar Carnet Estudiantil</h1>
        </div>

        {/* Student Info Card */}
        {studentData && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-100">
            <div className="flex items-center mb-4">
              <div className="bg-indigo-100 rounded-full p-2 mr-3">
                <IdentificationIcon className="h-5 w-5 text-indigo-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Información del Estudiante</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Nombre:</span>
                <span className="ml-2 font-medium">{studentData.nombre_completo}</span>
              </div>
              <div>
                <span className="text-gray-500">Identificación:</span>
                <span className="ml-2 font-medium">
                  {studentData.identificacion_completa || studentData.numero_identificacion}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Carrera:</span>
                <span className="ml-2 font-medium">{studentData.carrera?.nombre || 'No asignada'}</span>
              </div>
              <div>
                <span className="text-gray-500">Semestre:</span>
                <span className="ml-2 font-medium">{studentData.semestre_actual || 'Sin especificar'}</span>
              </div>
            </div>
          </div>
        )}

        {/* Main Form */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center">
              <PhotoIcon className="h-6 w-6 text-indigo-600 mr-3" />
              <h2 className="text-xl font-semibold text-gray-900">Cargar Fotografía</h2>
            </div>
            <p className="text-gray-600 mt-1 text-sm">Sube una foto tipo carnet con fondo claro</p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Número de Identificación Field (Read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número de Identificación del Estudiante
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={numeroIdentificacion}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-700 focus:outline-none"
                  disabled
                />
                <IdentificationIcon className="absolute right-3 top-3 h-5 w-5 text-gray-400" />
              </div>
              <p className="text-xs text-gray-500 mt-1 flex items-center">
                <InformationCircleIcon className="h-4 w-4 mr-1" />
                El número de identificación se obtiene automáticamente de tu perfil
              </p>
            </div>

            {/* Photo Upload Area */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fotografía del Estudiante *
              </label>
              
              <div
                ref={dragRef}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer
                  ${dragActive 
                    ? 'border-indigo-500 bg-indigo-50' 
                    : 'border-gray-300 hover:border-indigo-400 hover:bg-gray-50'
                  }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="foto-input"
                />
                
                {previewUrl ? (
                  <div className="relative">
                    <img 
                      src={previewUrl} 
                      alt="Vista previa" 
                      className="w-48 h-60 object-cover mx-auto rounded-lg shadow-sm border border-gray-200"
                    />
                    <div className="mt-4 flex justify-center space-x-3">
                      <label
                        htmlFor="foto-input"
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg cursor-pointer transition-colors flex items-center"
                      >
                        <CameraIcon className="h-4 w-4 mr-2" />
                        Cambiar foto
                      </label>
                      <button
                        type="button"
                        onClick={handleClearImage}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors flex items-center"
                      >
                        <TrashIcon className="h-4 w-4 mr-2" />
                        Remover
                      </button>
                    </div>
                  </div>
                ) : (
                  <label htmlFor="foto-input" className="cursor-pointer block">
                    <CloudArrowUpIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <div className="text-gray-600">
                      <p className="text-lg font-medium mb-2">
                        {dragActive ? 'Suelta la imagen aquí' : 'Haz clic para subir o arrastra una imagen'}
                      </p>
                      <p className="text-sm text-gray-500">
                        JPG, PNG o GIF hasta 5MB
                      </p>
                    </div>
                  </label>
                )}
              </div>

              {/* Photo Requirements */}
              <div className="mt-4 bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h4 className="text-sm font-medium text-blue-900 mb-2 flex items-center">
                  <InformationCircleIcon className="h-4 w-4 mr-1" />
                  Requisitos de la fotografía:
                </h4>
                <ul className="text-xs text-blue-800 space-y-1">
                  <li>• Fondo claro (preferiblemente blanco)</li>
                  <li>• Foto tipo carnet (rostro centrado)</li>
                  <li>• Resolución mínima: 300x400 píxeles</li>
                  <li>• Formato: JPG, PNG o GIF</li>
                  <li>• Tamaño máximo: 5 MB</li>
                </ul>
              </div>
            </div>
            
            {/* Progress Bar */}
            {loading && uploadProgress > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Generando carnet...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}
            
            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-medium text-red-800">Error</h4>
                  <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            )}
            
            {/* Success Message */}
            {success && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start">
                <CheckCircleIcon className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-medium text-green-800">¡Éxito!</h4>
                  <p className="text-sm text-green-700 mt-1">{success}</p>
                  <p className="text-xs text-green-600 mt-1">Redirigiendo a la vista del carnet...</p>
                </div>
              </div>
            )}
            
            {/* Submit Button */}
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={loading || !foto}
                className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all transform
                  ${loading || !foto
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-md hover:shadow-lg hover:scale-105'
                  }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Generando carnet...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <DocumentIcon className="h-5 w-5 mr-2" />
                    Generar Carnet
                  </div>
                )}
              </button>
              
              {previewUrl && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    const newWindow = window.open();
                    newWindow.document.write(`<img src="${previewUrl}" style="max-width:100%;height:auto;">`);
                  }}
                  className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors flex items-center"
                >
                  <EyeIcon className="h-5 w-5 mr-2" />
                  Vista previa
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Help Section */}
        <div className="mt-6 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 text-white text-center">
          <h3 className="text-lg font-semibold mb-2">¿Necesitas ayuda?</h3>
          <p className="mb-4 opacity-90">
            Si tienes problemas con la generación del carnet o dudas sobre los requisitos
          </p>
          <a
            href="mailto:soporte@unexca.edu"
            className="inline-block px-6 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg font-medium transition-colors"
          >
            Contactar Soporte Técnico
          </a>
        </div>
      </div>
    </div>
  );
}

export default CarnetGenerator;