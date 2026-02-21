import axios from 'axios';

const API_URL = 'http://127.0.0.1:5000/api/auth';

class AuthService {
  async login(numeroIdentificacion, password) {
    const response = await axios.post(`${API_URL}/login`, {
      numero_identificacion: numeroIdentificacion,
      password,
    });

    if (response.data.access_token) {
      // Guardado unificado para que TODA la app pueda leer el token
      // (api.js usa "token"; otros componentes usan "user")
      localStorage.setItem('user', JSON.stringify(response.data));
      localStorage.setItem('token', response.data.access_token);
    }

    return response.data;
  }

  getToken() {
    const user = this.getCurrentUser();
    return user ? user.access_token : null;
  }

  logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }

  getCurrentUser() {
    return JSON.parse(localStorage.getItem('user'));
  }

  isAuthenticated() {
    return !!this.getCurrentUser();
  }

  async getStudentProfile() {
    const user = this.getCurrentUser();
    if (!user) throw new Error('No hay usuario autenticado');

    const response = await axios.get(`${API_URL}/perfil`, {
      headers: { Authorization: `Bearer ${user.access_token}` },
    });

    return response.data;
  }

  async getCompleteProfile() {
    const user = this.getCurrentUser();
    if (!user) throw new Error('No hay usuario autenticado');

    const response = await axios.get(`${API_URL}/complete-profile`, {
      headers: { Authorization: `Bearer ${user.access_token}` },
    });

    return response.data;
  }
}

export default new AuthService();
