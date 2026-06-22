import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

function Header() {
  const { user, logout, isAdmin } = useAuth();

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm fixed-top">
      <div className="container-fluid">
        <Link className="navbar-brand fw-bold" to="/">
          <i className="fas fa-hamburger me-2"></i>Hamburgaria QR
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link" to="/">
                <i className="fas fa-home me-1"></i> Início
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/menu">
                <i className="fas fa-utensils me-1"></i> Cardápio
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/meus-pedidos">
                <i className="fas fa-history me-1"></i> Meus Pedidos
              </NavLink>
            </li>

            {/* Links de Administração (visíveis apenas para administradores) */}
            {isAdmin && (
              <li className="nav-item dropdown">
               <Link className="nav-link" to="/admin">
  <i className="fas fa-user-shield me-1"></i> Administrar
</Link>
                <ul className="dropdown-menu dropdown-menu-dark" aria-labelledby="adminDropdown">
                  <li>
                    <NavLink className="dropdown-item" to="/admin">
                      <i className="fas fa-tachometer-alt me-1"></i> Painel Admin
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="dropdown-item" to="/admin/products">
                      <i className="fas fa-boxes me-1"></i> Gerir Produtos
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="dropdown-item" to="/admin/categories">
                      <i className="fas fa-tags me-1"></i> Gerir Categorias
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="dropdown-item" to="/admin/users">
                      <i className="fas fa-users-cog me-1"></i> Gerir Utilizadores
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="dropdown-item" to="/qrcodes">
                      <i className="fas fa-qrcode me-1"></i> Gerar QR Codes
                    </NavLink>
                  </li>
                </ul>
              </li>
            )}
          </ul>

          <ul className="navbar-nav">
            {user ? (
              <li className="nav-item">
                <button className="btn btn-outline-light" onClick={logout}>
                  <i className="fas fa-sign-out-alt me-1"></i> Sair ({user.username})
                </button>
              </li>
            ) : (
              <li className="nav-item">
                <Link className="btn btn-outline-light" to="/login">
                  <i className="fas fa-sign-in-alt me-1"></i> Login
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Header;