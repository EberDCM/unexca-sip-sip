import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  ArrowLeftIcon,
  IdentificationIcon,
  CalendarDaysIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/20/solid';

function CarnetViewer() {
  const { cedula } = useParams();
  const [carnets, setCarnets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const navigate = useNavigate();
  
  useEffect(() => {
    const fetchCarnets = async () => {
      try {
        const response = await api.get(`/carnet/listar?cedula=${cedula}`);
        
        if (response.data && response.data.carnets) {
          setCarnets(response.data.carnets);
        } else {
          setCarnets([]);
        }
      } catch (err) {
        const errorMsg = err.response?.data?.error || 'Error al cargar los carnets';
        setError(errorMsg);
        toast.error(errorMsg);
      } finally {
        setLoading(false);
      }
    };
    
    fetchCarnets();
  }, [cedula]);
  
  const downloadCarnet = async (carnetId) => {
    if (downloading) return;
    
    // Si no hay ID, usar el del primer carnet si existe
    const targetId = carnetId || (carnets.length > 0 ? carnets[0].id : null);
    
    if (!targetId) {
      toast.error('No se pudo identificar el carnet a descargar');
      return;
    }
    
    setDownloading(true);
    try {
      const endpoint = `/carnet/imagen/${targetId}`;
      
      const response = await api.get(endpoint, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `carnet_${cedula}_${targetId}.png`;
      document.body.appendChild(a);
      a.click();
      
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('Imagen del carnet descargada exitosamente');
    } catch (err) {
      console.error(err);
      const errorMsg = 'Error al descargar la imagen del carnet';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setDownloading(false);
    }
  };

  const handleBack = () => {
    navigate('/carnet');
  };

  const getCarnetStatus = (fechaVencimiento) => {
    const today = new Date();
    const vencimiento = new Date(fechaVencimiento);
    const diffTime = vencimiento - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return { status: 'expired', text: 'Vencido', color: 'text-red-600 bg-red-100', icon: XCircleIcon };
    } else if (diffDays <= 30) {
      return { status: 'expiring', text: 'Por vencer', color: 'text-yellow-600 bg-yellow-100', icon: ExclamationTriangleIcon };
    } else {
      return { status: 'active', text: 'Vigente', color: 'text-green-600 bg-green-100', icon: CheckCircleIcon };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow-sm p-8">
            <div className="flex justify-center items-center h-60">
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                <p className="text-gray-600 text-lg">Cargando información del carnet...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <button
              onClick={handleBack}
              className="inline-flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 font-medium transition-colors"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Volver
            </button>
            
            <div className="flex items-center bg-indigo-50 px-4 py-2 rounded-lg">
              <IdentificationIcon className="h-5 w-5 text-indigo-600 mr-2" />
              <span className="text-gray-600 font-medium">
                Cédula: <span className="text-indigo-600 font-semibold">{cedula}</span>
              </span>
            </div>
          </div>
        </div>
      
        {error ? (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-start space-x-3">
              <ExclamationTriangleIcon className="h-6 w-6 text-red-500 mt-1 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-lg font-medium text-red-900 mb-2">Error al cargar el carnet</h3>
                <p className="text-red-700 mb-4">{error}</p>
                <button
                  onClick={handleBack}
                  className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  Volver al inicio
                </button>
              </div>
            </div>
          </div>
        ) : carnets.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-center py-8">
              <IdentificationIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No se encontraron carnets</h3>
              <p className="text-gray-600 mb-6">No hay carnets registrados para esta cédula.</p>
              <button
                onClick={() => navigate('/carnet/generar')}
                className="inline-flex items-center px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
              >
                <IdentificationIcon className="h-5 w-5 mr-2" />
                Generar un nuevo carnet
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Carnet Principal */}
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Carnet Estudiantil</h2>
                  {(() => {
                    const statusInfo = getCarnetStatus(carnets[0].fecha_vencimiento);
                    const StatusIcon = statusInfo.icon;
                    return (
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}>
                        <StatusIcon className="h-4 w-4 mr-1" />
                        {statusInfo.text}
                      </div>
                    );
                  })()}
                </div>

                {/* Vista del Carnet */}
                <div className="flex justify-center mb-6">
                  <div className="relative group">
                    <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg p-4 shadow-lg">
                      {imageLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                        </div>
                      )}
                      <img 
                        src={`${api.defaults.baseURL}/carnet/imagen/${carnets[0].id}`} 
                        alt="Carnet Estudiantil" 
                        className={`max-w-full h-auto rounded-md shadow-md transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                        onLoad={() => setImageLoading(false)}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/placeholder-card.png';
                          setImageLoading(false);
                          toast.error('Error al cargar la imagen del carnet');
                        }}
                      />
                      
                      {/* Overlay de acciones */}
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100 rounded-lg">
                        <button
                          onClick={() => window.open(`${api.defaults.baseURL}/carnet/imagen/${carnets[0].id}`, '_blank')}
                          className="inline-flex items-center px-4 py-2 bg-white text-gray-900 rounded-lg shadow hover:bg-gray-50 transition-colors mx-2"
                        >
                          <EyeIcon className="h-4 w-4 mr-2" />
                          Ver completo
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Información del Carnet */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 p-4 rounded-lg border">
                    <div className="flex items-center mb-2">
                      <CalendarDaysIcon className="h-5 w-5 text-gray-500 mr-2" />
                      <p className="text-sm font-medium text-gray-500">Fecha de emisión</p>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">
                      {new Date(carnets[0].fecha_emision).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded-lg border">
                    <div className="flex items-center mb-2">
                      <ClockIcon className="h-5 w-5 text-gray-500 mr-2" />
                      <p className="text-sm font-medium text-gray-500">Fecha de vencimiento</p>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">
                      {new Date(carnets[0].fecha_vencimiento).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
                
                {/* Botón de descarga */}
                <button
                  onClick={() => downloadCarnet(carnets[0].id)}
                  disabled={downloading}
                  className={`w-full flex items-center justify-center py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow transition-colors ${downloading ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {downloading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                      Descargando...
                    </>
                  ) : (
                    <>
                      <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
                      Descargar Carnet
                    </>
                  )}
                </button>
              </div>
            </div>
            
            {/* Histórico de Carnets */}
            {carnets.length > 1 && (
              <div className="bg-white rounded-lg shadow-sm">
                <div className="p-6 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">Histórico de Carnets</h3>
                  <p className="text-sm text-gray-600 mt-1">Carnets anteriores emitidos</p>
                </div>
                
                <div className="p-6">
                  <div className="space-y-4">
                    {carnets.slice(1).map((carnet, index) => {
                      const statusInfo = getCarnetStatus(carnet.fecha_vencimiento);
                      const StatusIcon = statusInfo.icon;
                      
                      return (
                        <div key={carnet.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <span className="text-sm font-medium text-gray-500">#{index + 2}</span>
                                <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
                                  <StatusIcon className="h-3 w-3 mr-1" />
                                  {statusInfo.text}
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                                <p><span className="text-gray-500">Emitido:</span> <span className="font-medium">{new Date(carnet.fecha_emision).toLocaleDateString('es-ES')}</span></p>
                                <p><span className="text-gray-500">Vence:</span> <span className="font-medium">{new Date(carnet.fecha_vencimiento).toLocaleDateString('es-ES')}</span></p>
                              </div>
                            </div>
                            
                            <div className="flex space-x-2">
                              <button
                                onClick={() => window.open(`${api.defaults.baseURL}/carnet/imagen/${carnet.id}`, '_blank')}
                                className="inline-flex items-center px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm text-gray-700 transition-colors"
                              >
                                <EyeIcon className="h-4 w-4 mr-1" />
                                Ver
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default CarnetViewer;