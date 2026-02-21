import React, { createContext, useState, useEffect, useContext } from 'react';
import AuthService from '../services/authService';
import { useQueryClient } from '@tanstack/react-query';

export const AuthContext = createContext();

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuthContext must be used within an AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();

  const [currentUser, setCurrentUser] = useState(null);
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const user = AuthService.getCurrentUser();

        if (user) {
          setCurrentUser(user);

          // Limpia cache por si vienes de otro usuario
          queryClient.removeQueries({ queryKey: ['userData'] });

          // Solo cargar perfil extendido si el usuario es estudiante
          if (user.tipo === 'estudiante') {
            try {
              const profile = await AuthService.getStudentProfile();
              setStudentData(profile);
            } catch (err) {
              console.error('Error al cargar perfil del estudiante:', err);
            }
          } else {
            setStudentData(null);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (cedula, password) => {
    try {
      setError(null);
      setLoading(true);

      // IMPORTANT: limpia cache antes y después de login
      queryClient.removeQueries({ queryKey: ['userData'] });

      const userData = await AuthService.login(cedula, password);
      setCurrentUser(userData);

      if (userData?.tipo === 'estudiante') {
        const profile = await AuthService.getStudentProfile();
        setStudentData(profile);
      } else {
        setStudentData(null);
      }

      // Limpia cache nuevamente para forzar refetch con el nuevo usuario
      queryClient.removeQueries({ queryKey: ['userData'] });

      return { success: true };
    } catch (err) {
      setError(err?.message || 'Error al iniciar sesión');
      return { success: false, error: err?.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    AuthService.logout();
    setCurrentUser(null);
    setStudentData(null);

    // borra cache para que no quede data vieja
    queryClient.removeQueries({ queryKey: ['userData'] });
    queryClient.clear();
  };

  const value = {
    currentUser,
    studentData,
    loading,
    error,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
