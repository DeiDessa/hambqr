import React from 'react';

function ConfirmModal({ show, title, message, onConfirm, onCancel, loading }) {
  if (!show) return null;

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '20px' }}>
          <div className="modal-header bg-primary text-white border-0 py-3" style={{ borderRadius: '20px 20px 0 0' }}>
            <h5 className="modal-title fw-bold">
              <i className="fas fa-question-circle me-2"></i>
              {title}
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onCancel} disabled={loading}></button>
          </div>
          <div className="modal-body py-4 text-center">
            <p className="mb-0 fs-5 text-dark">{message}</p>
          </div>
          <div className="modal-footer bg-light border-0 justify-content-center pb-4" style={{ borderRadius: '0 0 20px 20px' }}>
            <button type="button" className="btn btn-outline-secondary px-4" onClick={onCancel} disabled={loading}>
              Não, voltar
            </button>
            <button
  type="button"
  className="btn btn-primary px-4 shadow-sm"
  onClick={() => {
    console.log("🔥 CONFIRM BUTTON CLICK");
    onConfirm();
  }}
  disabled={loading}
>
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Enviando...
                </>
              ) : (
                'Sim, confirmar pedido'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
  
}

export default ConfirmModal;