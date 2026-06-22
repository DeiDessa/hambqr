import React from 'react';
import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="container-fluid">
      <div className="row justify-content-center">
        <div className="col-12 col-md-6 text-center">
          <div className="card">
            <div className="card-body">
              <h1 className="display-1">Erro 404</h1>
              <h2>Página não encontrada</h2>
              <p className="lead">A página que você está procurando não existe.</p>
              <Link to="/" className="btn btn-primary">Voltar ao Início</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotFound;