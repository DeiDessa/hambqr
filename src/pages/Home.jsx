import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
// import { BASE_URL, getProdutos } from '../services/api';
// import api from '../services/api';
import api, { BASE_URL } from '../services/api';

function Home() {
  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/produtos')
      .then((response) => setProdutos(response.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="row justify-content-center py-5 bg-light mb-5 border-bottom">
        <div className="col-12">
          <div className="text-center">
            <h1>
              <i className="fas fa-hamburger fa-2x text-primary mb-3"></i><br />
              <span className="fw-black">HAMBURGARIA</span> <span className="text-primary">QR</span>
            </h1>
            <p className="lead mb-4">O sabor irresistível a um toque de distância.</p>
            {/* <Link to="/qrcodes" className="btn btn-warning btn-lg shadow">
              <i className="fas fa-qrcode me-2"></i>
              Ver QR Codes das Mesas
            </Link> */}
          </div>
        </div>
      </div>

      <div className="row justify-content-center">
        <div className="col-12 col-lg-10">
          {loading ? (
            <div className="text-center">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Carregando...</span>
              </div>
              <p className="mt-2">Carregando cardápio...</p>
            </div>
          ) : (
            <div className="row">
              {produtos.map((produto) => (
                <div key={produto.id} className="col-12 col-sm-6 col-md-4 col-lg-3 mb-4">
                  <div className="card h-100 shadow-sm animate__animated animate__fadeInUp">
                    <img 
                      src={produto.imagem?.startsWith('http') ? produto.imagem : `${BASE_URL}${produto.imagem}`} 
                      className="card-img-top" 
                      alt={produto.nome} 
                      style={{ height: '200px', objectFit: 'cover' }} />
                    <div className="card-body d-flex flex-column">
                      <h5 className="card-title fw-bold">{produto.nome}</h5>
                      <p className="card-text text-muted small">{produto.descricao}</p>
                      <p className="card-text text-success fw-semibold fs-5 mt-auto">KZ {Number(produto.preco || 0).toFixed(2)}</p>  
                      <Link to={`/menu?mesa=1`} className="btn btn-primary">
                        <i className="fas fa-cart-plus me-1"></i>
                        Ver Menu Completo
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Home;