import axios from "axios";

const API_URL = "http://127.0.0.1:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ✅ Interceptor: siempre toma el token del localStorage
api.interceptors.request.use(
  (config) => {
    // Compat: algunos módulos guardaban token dentro de "user".
    // Priorizamos "token" y si no existe lo tomamos de user.access_token.
    const token = localStorage.getItem("token") || (() => {
      try {
        const user = JSON.parse(localStorage.getItem("user"));
        return user?.access_token || null;
      } catch {
        return null;
      }
    })();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Interceptor de respuesta: maneja errores comunes
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response) {
      const { status } = error.response;

      if (status === 401) {
        // Token inválido/expirado
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login"; // si no tienes /login, cámbialo por "/"
      }

      // Mensajes default si no vienen
      if (!error.response.data || !error.response.data.error) {
        switch (status) {
          case 400:
            error.response.data = { error: "Solicitud incorrecta. Verifique los datos ingresados." };
            break;
          case 403:
            error.response.data = { error: "No tiene permisos para realizar esta acción." };
            break;
          case 404:
            error.response.data = { error: "Recurso no encontrado." };
            break;
          case 500:
            error.response.data = { error: "Error del servidor. Intente más tarde." };
            break;
          default:
            error.response.data = { error: "Ocurrió un error inesperado." };
        }
      }
    } else if (error?.request) {
      error.response = { data: { error: "No se pudo conectar con el servidor. Verifique su conexión." } };
    } else {
      error.response = { data: { error: "Error al procesar la solicitud." } };
    }

    return Promise.reject(error);
  }
);

export default api;
