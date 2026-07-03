import React, { useState } from 'react';
import { useToast } from '../components/ToastProvider';
import api from '../services/api';

/**
 * Modal de confirmação para apagar TODOS os dados do sistema
 * Requer dois cliques de confirmação + input de validação
 */
function ClearAllDataModal({ show, onClose }) {
  const { addToast } = useToast();
  const [step, setStep] = useState(1); // 1: aviso, 2: confirmação, 3: input
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleReset = () => {
    setStep(1);
    setInputValue('');
    setError('');
    setLoading(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (inputValue.toLowerCase() !== 'apagar tudo') {
      setError('Texto incorreto. Digite "apagar tudo" para confirmar.');
      return;
    }

    setLoading(true);
    try {
      // Apaga todos os pedidos
      await api.delete('/pedidos');
      
      addToast('✓ Todos os dados foram apagados com sucesso!', 'success');
      handleClose();
    } catch (err) {
      console.error('Erro ao apagar dados:', err);
      setError('Erro ao apagar dados. Tente novamente.');
      addToast('✗ Erro ao apagar dados do sistema.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-danger">
          <div className="modal-header bg-danger text-white">
            <h5 className="modal-title">
              <i className="fas fa-exclamation-triangle me-2"></i>
              ⚠️ APAGAR TODOS OS DADOS
            </h5>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={handleClose}
              disabled={loading}
            ></button>
          </div>

          <div className="modal-body">
            {step === 1 && (
              <div>
                <p className="text-danger fw-bold mb-3">
                  ⚠️ ATENÇÃO: Esta ação é IRREVERSÍVEL!
                </p>
                <p className="mb-2">
                  Todos os <strong>pedidos</strong> do sistema serão apagados permanentemente.
                </p>
                <p className="text-muted small mb-3">
                  Produtos, categorias e utilizadores serão mantidos.
                </p>
                <div className="alert alert-danger">
                  <strong>Aviso:</strong> Esta operação não pode ser desfeita!
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <p className="mb-3">
                  Tem <strong>certeza absoluta</strong> que deseja apagar TODOS os pedidos?
                </p>
                <div className="alert alert-warning">
                  Esta é a sua última chance de voltar atrás!
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <p className="mb-3">
                  Para confirmar, digite exatamente: <code>apagar tudo</code>
                </p>
                <input
                  type="text"
                  className="form-control"
                  placeholder='Digite "apagar tudo"'
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    setError('');
                  }}
                  disabled={loading}
                />
                {error && <div className="text-danger small mt-2">{error}</div>}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleClose}
              disabled={loading}
            >
              Cancelar
            </button>

            {step < 3 && (
              <button
                type="button"
                className="btn btn-warning"
                onClick={() => setStep(step + 1)}
                disabled={loading}
              >
                Continuar
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDelete}
                disabled={loading || inputValue.toLowerCase() !== 'apagar tudo'}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Apagando...
                  </>
                ) : (
                  'Apagar Tudo'
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClearAllDataModal;
