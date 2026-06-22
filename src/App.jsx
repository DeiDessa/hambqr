import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';
import Layout from '@/components/Layout';
import { useToast } from '@/components/ToastProvider';

// Lazy Loading para melhor performance (PWA)
const Home = lazy(() => import('@/pages/Home.jsx'));
const Menu = lazy(() => import('@/pages/Menu.jsx'));
const Admin = lazy(() => import('@/pages/Admin.jsx'));
const Status = lazy(() => import('@/pages/Status.jsx'));
const ProductManagement = lazy(() => import('@/pages/ProductManagement.jsx'));
const CategoryManagement = lazy(() => import('@/pages/CategoryManagement.jsx'));
const Login = lazy(() => import('@/pages/Login.jsx'));
const MyOrders = lazy(() => import('@/pages/MyOrders.jsx'));
const UserManagement = lazy(() => import('@/pages/UserManagement.jsx'));
const QRGenerator = lazy(() => import('@/pages/QRGenerator.jsx'));
const NotFound = lazy(() => import('@/pages/NotFound.jsx'));

function App() {
  const { addToast } = useToast();

  useEffect(() => {
    const handleAuthExpired = () => {
      addToast('Sua sessão expirou. Você será redirecionado para o login.', 'warning');
    };

    // Escuta o evento disparado pelo interceptor do Axios
    window.addEventListener('auth:expired', handleAuthExpired);
    
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, [addToast]);

  return (
    <> {/* Removido o div pai, pois o Layout o fornecerá para as rotas relevantes */}
      <Suspense fallback={<div className="d-flex justify-content-center mt-5"><div className="spinner-border text-primary"></div></div>}>
        <Routes>
          {/* Rotas que usam o layout padrão (Header, Footer) */}
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/status" element={<Status />} />
            <Route path="/meus-pedidos" element={<MyOrders />} />
          </Route>
          {/* Rotas que NÃO usam o layout padrão (ex: login, admin, 404) */}
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<ProtectedRoute roleRequired="admin"><Admin /></ProtectedRoute>} /> {/* Painel principal do admin */}
          <Route path="/admin/products" element={<ProtectedRoute roleRequired="admin"><ProductManagement /></ProtectedRoute>} /> {/* Gerenciamento de produtos */}
          <Route path="/admin/categories" element={<ProtectedRoute roleRequired="admin"><CategoryManagement /></ProtectedRoute>} /> {/* Gerenciamento de categorias */}
          <Route path="/admin/users" element={<ProtectedRoute roleRequired="admin"><UserManagement /></ProtectedRoute>} /> {/* Gerenciamento de utilizadores */}
          <Route path="/qrcodes" element={<ProtectedRoute roleRequired="admin"><QRGenerator /></ProtectedRoute>} /> {/* Geração de QR Codes */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;