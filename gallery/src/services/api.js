import api from '../config/api';

// Auth API
export const authAPI = {
  register: async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
  verify: async (data) => {
    try {
      const response = await api.post('/auth/verify', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
  login: async (username, password) => {
    const response = await api.post('/auth/login', { username, password });
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  updateProfile: async (userData) => {
    const response = await api.put('/auth/update', userData);
    return response.data;
  },
};

// Artwork API
export const artworkAPI = {
  getAll: async (params = {}) => {
    const response = await api.get('/artwork', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/artwork/${id}`);
    return response.data;
  },

  create: async (artworkData) => {
    const response = await api.post('/artwork', artworkData);
    return response.data;
  },

  update: async (id, artworkData) => {
    const response = await api.put(`/artwork/${id}`, artworkData);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/artwork/${id}`);
    return response.data;
  },

  like: async (id) => {
    const response = await api.post(`/artwork/${id}/like`);
    return response.data;
  },

  addComment: async (id, comment) => {
    const response = await api.post(`/artwork/${id}/comment`, { comment });
    return response.data;
  },

  getPopular: async () => {
    const response = await api.get('/artwork/popular/all');
    return response.data;
  },

  generateDescription: async (imageBase64) => {
    const response = await api.post('/artwork/generate-description', { image: imageBase64 });
    return response.data;
  },
};

// Favorites API
export const favoritesAPI = {
  getAll: async () => {
    const response = await api.get('/favorites');
    return response.data;
  },

  add: async (artworkId) => {
    const response = await api.post(`/favorites/${artworkId}`);
    return response.data;
  },

  remove: async (artworkId) => {
    const response = await api.delete(`/favorites/${artworkId}`);
    return response.data;
  },

  check: async (artworkId) => {
    const response = await api.get(`/favorites/check/${artworkId}`);
    return response.data;
  },
};

// Orders API
export const ordersAPI = {
  getAll: async () => {
    const response = await api.get('/orders');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  create: async (orderData) => {
    const response = await api.post('/orders', orderData);
    return response.data;
  },

  getSales: async () => {
    const response = await api.get('/orders/sales');
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.put(`/orders/${id}/status`, { status });
    return response.data;
  },
};

// Statistics API
export const statisticsAPI = {
  getGeneral: async () => {
    const response = await api.get('/statistics');
    return response.data;
  },

  getUserStats: async () => {
    const response = await api.get('/statistics/user');
    return response.data;
  },
};

// Wallet API
export const walletAPI = {
  getBalance: async () => {
    const response = await api.get('/wallet/balance');
    return response.data;
  },

  topUp: async (formData) => {
    // If formData is an object (not FormData), we assume legacy or simple JSON call, 
    // but now endpoint expects multipart. So frontend must pass FormData.
    const response = await api.post('/wallet/topup', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  purchase: async (artworkId) => {
    const response = await api.post(`/wallet/purchase/${artworkId}`);
    return response.data;
  }
};



