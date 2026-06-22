import React, { useState } from 'react';
import FormInput from './FormInput';

function NameModal({ show, onSave }) {
  const [nome, setNome] = useState('');

  if (!show) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (nome.trim().length < 3) return;
    onSave(nome.trim());
  };

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 2000 }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '20px' }}>
          <div className="modal-header bg-primary text-white border-0 py-4 justify-content-center" style={{ borderRadius: '20px 20px 0 0' }}>
            <div className="text-center">
              <i className="fas fa-user-circle fa-3x mb-2"></i>
              <h5 className="modal-title fw-bold d-block w-100">Bem-vindo à Hamburgaria!</h5>
            </div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4 text-center">
              <p className="text-muted mb-4">Como gostaria de ser chamado para identificarmos o seu pedido?</p>
              <FormInput 
                placeholder="Digite seu nome (mín. 3 letras)"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                autoFocus
                className="form-control-lg text-center"
              />
            </div>
            <div className="modal-footer border-0 p-3 justify-content-center pb-4">
              <button 
                type="submit" 
                className="btn btn-primary btn-lg px-5 shadow-sm rounded-pill"
                disabled={nome.trim().length < 3}
              >
                Começar a Pedir
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default NameModal;