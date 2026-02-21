import { useQuery } from '@tanstack/react-query';
import authService from '../services/authService';

/**
 * Hook personalizado para obtener datos del usuario.
 * IMPORTANTE: la queryKey debe depender del usuario, para evitar cache cruzado.
 */
export function useUserData() {
  const user = authService.getCurrentUser();

  const userKey =
    user?.persona?.id ||
    user?.persona?.numero_identificacion ||
    user?.numero_identificacion ||
    'anon';

  return useQuery({
    queryKey: ['userData', userKey], // 👈 clave por usuario
    queryFn: async () => {
      return await authService.getCompleteProfile();
    },
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!user?.access_token,
  });
}

