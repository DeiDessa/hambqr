import React from 'react';
import { BASE_URL } from '../services/api';

function ProductCard({ produto, onAdd, isFavorite, onToggleFavorite }) {
  return (
    <article className="card h-100 shadow-sm" aria-labelledby={`prod-title-${produto.id}`}>
      <div className="position-relative">
        <img 
          src={produto.imagem?.startsWith('http') ? produto.imagem : `${BASE_URL}${produto.imagem}`} 
          className="card-img-top" 
          alt={produto.nome} 
          style={{ height: '200px', objectFit: 'cover', borderRadius: '15px 15px 0 0' }} 
        />
        <button 
          className={`btn-favorite position-absolute top-0 start-0 m-2 ${isFavorite ? 'active' : ''}`}
          onClick={() => onToggleFavorite(produto.id)}
          aria-label={isFavorite ? `Remover ${produto.nome} dos favoritos` : `Adicionar ${produto.nome} aos favoritos`}
          aria-pressed={isFavorite}
        >
          <i className={`${isFavorite ? 'fas' : 'far'} fa-heart`} aria-hidden="true"></i>
        </button>
        <span className="position-absolute top-0 end-0 m-2 badge rounded-pill bg-warning text-dark fs-6 shadow">
          <span className="visually-hidden">Preço: </span>KZ {parseFloat(produto.preco).toFixed(2)}
        </span>
      </div>
      <div className="card-body d-flex flex-column">
        <h5 id={`prod-title-${produto.id}`} className="card-title fw-bold">{produto.nome}</h5>
        <p className="card-text text-muted small">{produto.descricao}</p>
        <button className="btn btn-primary mt-auto w-100" onClick={() => onAdd(produto)} aria-label={`Adicionar ${produto.nome} ao carrinho`}>
          <i className="fas fa-plus me-2" aria-hidden="true"></i>Adicionar
        </button>
      </div>
    </article>
  );
}

export default ProductCard;
