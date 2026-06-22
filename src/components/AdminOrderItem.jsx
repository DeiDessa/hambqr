import React from 'react';
import StatusBadge from './StatusBadge';

function AdminOrderItem({ pedido, onUpdateStatus }) {
  return (
    <div className="card mb-3">
      <div className="card-header d-flex justify-content-between align-items-center">
        <div>
          <h5 className="mb-0">Pedido #{pedido.id}</h5>
          <small className="text-muted"><i className="fas fa-user me-1"></i>{pedido.nome_cliente || 'Anônimo'}</small>
        </div>
        <span className="badge bg-secondary">Mesa {pedido.mesa}</span>
      </div>
      <div className="card-body">
        <p className="mb-2">Status: <StatusBadge status={pedido.status} /></p>
        <ul className="list-group list-group-flush mb-3">
          {pedido.itens.map((item) => (
            <li key={`${pedido.id}-${item.id}`} className="list-group-item d-flex justify-content-between align-items-center">
              <div>
                <span className="fw-bold">{item.nome}</span>
                {item.observacoes && <div className="text-danger small mt-1"><i className="fas fa-exclamation-circle me-1"></i>{item.observacoes}</div>}
              </div>
              <span>{item.quantidade}x</span>
            </li>
          ))}
        </ul>
        <div className="d-flex gap-2">
          <button className="btn btn-warning" onClick={() => onUpdateStatus(pedido.id, 'Em Preparo')}>Em Preparo</button>
          <button className="btn btn-success" onClick={() => onUpdateStatus(pedido.id, 'Pronto')}>Pronto</button>
        </div>
      </div>
    </div>
  );
}

export default AdminOrderItem;
