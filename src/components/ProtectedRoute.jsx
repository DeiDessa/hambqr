import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, roleRequired }) => {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <div className="text-center p-5">Verificando autenticação...</div>;

  if (!user) {
    // Redireciona para login salvando a página que o usuário tentou acessar
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  console.log('ProtectedRoute User:', user);
console.log('ProtectedRoute IsAdmin:', isAdmin);
console.log('ProtectedRoute RoleRequired:', roleRequired);
  if (roleRequired === 'admin' && !isAdmin) {
  console.warn("Acesso negado: Utilizador não possui privilégios de administrador.");
  return <Navigate to="/" replace state={{ error: "Acesso restrito a administradores." }} />;
}

  return children;
};

export default ProtectedRoute;