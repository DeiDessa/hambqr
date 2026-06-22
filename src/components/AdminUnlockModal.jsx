import React, { useState } from 'react';
import { unlockAdmin } from '../services/api';
import { useToast } from './ToastProvider';

const AdminUnlockModal = ({ show, onClose }) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code) return;

    setLoading(true);
    try {
      await unlockAdmin(code);
      addToast('Acesso administrativo liberado!', 'success');
      onClose(); // O reload em unlockAdmin fará o resto
    } catch (error) {
      const msg = error.response?.data?.error || 'Código de desbloqueio inválido.';
      addToast(msg, 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 2000 }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-header bg-light border-0">
            <h5 className="modal-title">
              <i className="fas fa-user-shield me-2 text-primary"></i>
              Modo Administrativo
            </h5>
            <button type="button" className="btn-close" onClick={onClose} disabled={loading}></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4 text-center">
              <p className="text-muted small mb-4">Insira o código de segurança para habilitar as funções de gerência.</p>
              <input
                type="password"
                className="form-control form-control-lg text-center fw-bold"
                placeholder="••••••"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoFocus
                required
                style={{ letterSpacing: '0.5rem', fontSize: '1.5rem' }}
              />
            </div>
            <div className="modal-footer border-0 p-3">
              <button type="button" className="btn btn-link text-muted text-decoration-none" onClick={onClose} disabled={loading}>
                Voltar
              </button>
              <button type="submit" className="btn btn-primary px-4 shadow-sm" disabled={loading || !code}>
                {loading ? <span className="spinner-border spinner-border-sm me-2"></span> : 'Desbloquear'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminUnlockModal;