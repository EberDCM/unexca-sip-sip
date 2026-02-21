import api from './api';

const inscriptionService = {
  // Obtener materias/secciones disponibles para inscribir
  async getSeccionesDisponibles() {
    try {
      const response = await api.get('/inscription/secciones-disponibles');
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Error al obtener secciones disponibles' };
    }
  },

  // Obtener las inscripciones del estudiante (para ver su horario)
  async getMisInscripciones() {
    try {
      const response = await api.get('/inscription/mis-inscripciones');
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Error al obtener inscripciones' };
    }
  },

  // Inscribir secciones
  async inscribirSecciones(seccionesIds) {
    try {
      const response = await api.post('/inscription/inscribir', {
        secciones_ids: seccionesIds
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Error al inscribir secciones' };
    }
  },

  // Retirar una sección
  async retirarSeccion(seccionId) {
    try {
      const response = await api.delete(`/inscription/retirar/${seccionId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Error al retirar sección' };
    }
  }
};

export default inscriptionService;
