import React, { createContext, useContext, useState, useEffect } from 'react';
import { login as apiLogin, logout as apiLogout } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Escuta o evento global de expiração de token definido no api.js
    const handleAuthExpired = () => setUser(null);
    window.addEventListener('auth:expired', handleAuthExpired);
    
    setLoading(false);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

 const login = async (username, password) => {
  try {
    const data = await apiLogin(username, password);

    console.log('LOGIN RESPONSE:', data);

    if (!data?.user) {
      throw new Error('Resposta inválida do servidor');
    }

    setUser(data.user);

    return data;

  } catch (error) {
    console.error('LOGIN ERROR:', error);
    throw error;
  }
};

  const logout = () => {
    apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      loading, 
      isAdmin: user?.role?.toLowerCase().trim() === 'admin' 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);