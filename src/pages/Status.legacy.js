import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import { getPedidoById } from '../services/api';

function Status() {
  const [searchParams] = useSearchParams();
  const pedidoId = searchParams.get('pedido');
  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const carregarPedido = async () => {
      setLoading(true);
      const pedidoEncontrado = await getPedidoById(Number(pedidoId));
      setPedido(pedidoEncontrado);
      setLoading(false);
    };

    carregarPedido();
  }, [pedidoId]);

  return (
    <div className="container-fluid">
      <Header />
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <header className="text-center my-4">
            <h1>Status do Pedido</h1>
          </header>
          <div className="card">
            <div className="card-body">
              {loading ? (
                <p>Buscando pedido...</p>
              ) : pedido ? (
                <>
                  <div className="mb-3">
                    <strong>Pedido:</strong> {pedido.id}
                  </div>
                  <div className="mb-3">
                    <strong>Mesa:</strong> {pedido.mesa}
                  </div>
                  <div className="mb-3">
                    <strong>Cliente:</strong> {pedido.nome_cliente}
                  </div>
                  <div className="mb-3">
                    <strong>Status:</strong> <span className={`badge ${pedido.status === 'Pronto' ? 'bg-success' : pedido.status === 'Em Preparo' ? 'bg-warning' : 'bg-secondary'}`}>{pedido.status}</span>
                  </div>
                  <div className="mb-3">
                    <strong>Total:</strong> KZ {pedido.total.toFixed(2)}
                  </div>
                  <div>
                    <h5>Itens do pedido</h5>
                    <ul className="list-group list-group-flush">
                      {pedido.itens.map((item) => (
                        <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center">
                          {item.nome} x {item.quantidade}
                          <span>KZ {(item.preco * item.quantidade).toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p>Pedido não encontrado.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Status;