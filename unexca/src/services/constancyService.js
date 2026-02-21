import api from './api';

/**
 * Servicio para generar constancias de estudio
 * Utiliza el servicio api centralizado para aprovechar los interceptores
 */

export const generateConstancy = async (formData) => {
  try {
    const response = await api.post('/constancy/generate', formData, {
      responseType: 'blob'
    });
    return response.data;
  } catch (error) {
    console.error('Error en generateConstancy:', error);
    throw error.response?.data || new Error('Error al generar la constancia');
  }
};

// Función para generar constancia automática (sin datos personalizados)
export const generateAutoConstancy = async () => {
  try {
    const response = await api.post('/constancy/generate', {}, {
      responseType: 'blob'
    });
    return response.data;
  } catch (error) {
    console.error('Error en generateAutoConstancy:', error);
    throw error.response?.data || new Error('Error al generar la constancia');
  }
};

// Función para generar constancia personalizada (para administrativos)
export const generateCustomConstancy = async (formData) => {
  try {
    const response = await api.post('/constancy/generate-custom', formData, {
      responseType: 'blob'
    });
    return response.data;
  } catch (error) {
    console.error('Error en generateCustomConstancy:', error);
    throw error.response?.data || new Error('Error al generar la constancia');
  }
};
