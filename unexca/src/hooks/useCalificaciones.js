import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import authService from '../services/authService';

const API_URL = 'http://127.0.0.1:5000/api';

/**
 * Hook para obtener las calificaciones del estudiante
 * Cachea por 1 minuto ya que pueden cambiar con frecuencia
 * 
 * @returns {Object} { data, isLoading, error, refetch }
 */
export function useCalificaciones() {
  return useQuery({
    queryKey: ['calificaciones'],
    queryFn: async () => {
      const token = authService.getToken();
      const response = await axios.get(`${API_URL}/calificaciones/estudiante`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      return response.data;
    },
    staleTime: 1 * 60 * 1000, // 1 minuto
    cacheTime: 3 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!authService.getCurrentUser(),
  });
}
