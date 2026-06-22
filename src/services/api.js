// src/services/api.js

import axios from 'axios';

export const BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const API_URL = `${BASE_URL}/api`;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;

// Variáveis para gerir a renovação de token e evitar Race Conditions
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Interceptor para tratar erros de resposta (como o 401 Unauthorized)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Se o erro for 401 e não for uma tentativa de retry
    if (
  error.response &&
  error.response.status === 401 &&
  !originalRequest._retry &&
  !originalRequest.url.includes('/auth/login') &&
  !originalRequest.url.includes('/auth/refresh') &&
  localStorage.getItem('refreshToken')
) {
      
      if (isRefreshing) {
        // Se já houver um refresh em curso, coloca esta requisição na fila
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          // Tenta renovar o acesso usando o Refresh Token
          const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          const { token, refreshToken: newRefreshToken } = response.data;

          localStorage.setItem('token', token);
          localStorage.setItem('refreshToken', newRefreshToken);

          // Refaz a requisição original com o novo token
          originalRequest.headers.Authorization = `Bearer ${token}`;
          
          processQueue(null, token);
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          // Se falhar a renovação, desloga de vez
          handleAuthFailure();
        } finally {
          isRefreshing = false;
        }
      } else {
        isRefreshing = false;
        handleAuthFailure();
      }
    }
    return Promise.reject(error);
  }
);

const handleAuthFailure = () => {
  const hasToken = localStorage.getItem('token');
  const hasRefreshToken = localStorage.getItem('refreshToken');

  if (hasToken || hasRefreshToken) {
    window.dispatchEvent(new CustomEvent('auth:expired'));
    setTimeout(() => logout(), 3000);
  }
};

export const login = async (username, password) => {
  const response = await api.post('/auth/login', { username, password });
  console.log('Backend Response User Data:', response.data.user);
  if (response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('refreshToken', response.data.refreshToken);
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const logout = async () => {
  const refreshToken = localStorage.getItem('refreshToken');
  if (refreshToken) {
    try {
      // Chama a nova rota de logout para invalidar o token no servidor
      await api.post('/auth/logout', { refreshToken });
    } catch (error) {
      console.error('Erro ao invalidar sessão no servidor:', error);
    }
  }
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  window.location.href = '/'; // Redireciona para a home
};

export const getUsers = async () => {
  const response = await api.get('/admin/users');
  return response.data;
};

export const getProdutos = async (filters = {}) => {
  const params = {};
  if (filters.categoria && filters.categoria !== 'Todos' && filters.categoria !== 'Favoritos') {
    params.categoria = filters.categoria;
  }
  if (filters.nome) {
    params.nome = filters.nome;
  }
  const response = await api.get('/produtos', { params });
  return response.data;
};

export const getCategorias = async () => {
  const response = await api.get('/categorias');
  return response.data;
};

export const addCategory = async (categoria) => {
  const response = await api.post('/categorias', categoria);
  return response.data;
};

export const updateCategory = async (id, categoria) => {
  const response = await api.patch(`/categorias/${id}`, categoria);
  return response.data;
};

export const deleteCategory = async (id) => {
  await api.delete(`/categorias/${id}`);
  return true;
};

export const getFavoritos = async () => {
  const response = await api.get('/favoritos');
  return response.data;
};

export const toggleFavorito = async (id) => {
  const response = await api.post('/favoritos/toggle', { id });
  return response.data;
};

export const getPedidos = async () => {
  const response = await api.get('/pedidos');
  return response.data;
};

export const getPedidosByIds = async (ids) => {
  const response = await api.post('/pedidos/bulk', { ids });
  return response.data;
};

export const clearPedidos = async () => {
  await api.delete('/pedidos');
  return [];
};

export const getPedidoById = async (id) => {
  try {
    const response = await api.get(`/pedidos/${id}`);
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 404) return null;
    throw error;
  }
};

export const createPedido = async (pedido) => {
  const response = await api.post('/pedidos', pedido);
  return response.data;
};

export const updatePedidoStatus = async (id, status) => {
  const response = await api.patch(`/pedidos/${id}`, { status });
  return response.data;
};

export const addProduto = async (produto) => {
  const response = await api.post('/produtos', produto);
  return response.data;
};

export const removeProduto = async (id) => {
  await api.delete(`/produtos/${id}`);
  return getProdutos();
};

export const updateProduto = async (id, values) => {
  const response = await api.patch(`/produtos/${id}`, values);
  return response.data;
};

export const uploadProductImage = async (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);
  const response = await api.post('/upload/product-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
