import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
 import { BASE_URL } from '../services/api';
import api from '../services/api';
import { useToast } from '../components/ToastProvider';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    const newSocket = io(api.defaults.baseURL, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log('✅ Socket conectado');
    });

    newSocket.on('disconnect', (reason) => {
      setIsConnected(false);
      if (reason === 'io server disconnect' || reason === 'transport close') {
        addToast('Conexão com o servidor perdida. Tentando reconectar...', 'warning');
      }
    });

    newSocket.on('reconnect', (attemptNumber) => {
      addToast('Conexão restabelecida!', 'success');
      setIsConnected(true);
    });

    newSocket.on('connect_error', () => {
      setIsConnected(false);
    });

    setSocket(newSocket);

    return () => newSocket.close();
  }, [addToast]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket deve ser usado dentro de um SocketProvider');
  return context;
};