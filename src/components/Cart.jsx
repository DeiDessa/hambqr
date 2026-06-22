import React from 'react';

function Cart({ items, onIncrement, onDecrement, onUpdateObservation, onRemove, onSubmit, total, disabled }) {
  return (
    <div className="card sticky-top animate__animated animate__fadeInRight" style={{ top: '90px' }}>
      <div className="card-header bg-dark text-white py-3">
        <h2 className="card-title mb-0">
          <i className="fas fa-shopping-cart me-2"></i>
          Carrinho
        </h2>
      </div>
      <div className="card-body">
        {items.length === 0 ? (
          <p className="text-muted text-center">
            <i className="fas fa-shopping-basket fa-2x mb-2"></i><br />
            Seu carrinho está vazio. Adicione itens ao pedido.
          </p>
        ) : (
          <ul className="list-group list-group-flush mb-3">
            {items.map((item) => (
              <li key={item.id} className="list-group-item px-0 py-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                <div className="flex-grow-1">
                  <strong>{item.nome}</strong>
                  <p className="mb-1 text-primary fw-bold">KZ {parseFloat(item.preco).toFixed(2)}</p>
                </div>
                <div>
                  <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => onDecrement(item.id)}>
                    <i className="fas fa-minus"></i>
                  </button>
                  <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => onIncrement(item.id)}>
                    <i className="fas fa-plus"></i>
                  </button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => onRemove(item.id)}>
                    <i className="fas fa-times"></i>
                  </button>
                </div>
                </div>
                <div className="mt-1">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0"><i className="fas fa-comment-dots text-muted"></i></span>
                    <input 
                      type="text" 
                      className="form-control border-start-0 ps-0" 
                      placeholder="Ex: Sem cebola, bem passado..."
                      value={item.observacoes || ''}
                      onChange={(e) => onUpdateObservation(item.id, e.target.value)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="d-flex justify-content-between align-items-center my-3 fw-bold fs-5 border-top pt-3">
          <span>Total</span>
          <span className="text-primary">KZ {(Number(total) || 0).toFixed(2)}</span>
        </div>
        

<button
  className="btn btn-primary w-100 mt-3 py-2" // Adicionada estilização
  onClick={() => {
    console.log("🔥 CLICK NO CART");
    onSubmit?.();
  }}
  disabled={disabled} // Corrigido de false para a prop disabled
>
  <i className="fas fa-paper-plane me-1"></i>
  {disabled ? 'Enviando...' : 'Enviar Pedido'}
</button>
      </div>
    </div>
  );
}

export default Cart;
