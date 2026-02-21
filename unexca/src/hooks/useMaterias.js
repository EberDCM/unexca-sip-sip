import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import authService from '../services/authService';

const API_URL = 'http://127.0.0.1:5000/api';

/**
 * Hook para obtener las materias disponibles
 * Cachea por 5 minutos ya que el catálogo de materias no cambia frecuentemente
 * 
 * @returns {Object} { data, isLoading, error, refetch }
 */
export function useMaterias() {
  return useQuery({
    queryKey: ['materias'],
    queryFn: async () => {
      const token = authService.getToken();
      const response = await axios.get(`${API_URL}/materias/catalogo`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    cacheTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!authService.getCurrentUser(),
  });
}
