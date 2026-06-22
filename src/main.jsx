import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import Layout from './components/Layout.jsx'; // Importe o Layout

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/components/ToastProvider';
import { SocketProvider } from '@/context/SocketContext'; // Importe o SocketProvider

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider> {/* Envolva o App com o SocketProvider */}
            {/* O Layout agora é gerenciado dentro do App.jsx para rotas específicas */}
            {/* O App.jsx agora define quais rotas usam o Layout */}
            <App /> 
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>,
);