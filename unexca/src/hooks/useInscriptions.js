import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import authService from '../services/authService';

const API_URL = 'http://127.0.0.1:5000/api';

/**
 * Hook para obtener las inscripciones del estudiante
 * Cachea los datos por 2 minutos (pueden cambiar con más frecuencia que el perfil)
 * 
 * @returns {Object} { data, isLoading, error, refetch }
 */
export function useInscriptions() {
  return useQuery({
    queryKey: ['inscriptions'],
    queryFn: async () => {
      const token = authService.getToken();
      const response = await axios.get(`${API_URL}/inscripcion/mis-inscripciones`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      return response.data;
    },
    staleTime: 2 * 60 * 1000, // 2 minutos
    cacheTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!authService.getCurrentUser(),
  });
}
