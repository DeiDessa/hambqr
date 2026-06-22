import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import AdminOrderItem from '../components/AdminOrderItem';
import AdminProductForm from '../components/AdminProductForm';
import { getPedidos, updatePedidoStatus, getProdutos, addProduto, removeProduto } from '../services/api';

function Admin() {
  const [pedidos, setPedidos] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(true);

  const carregarDados = async () => {
    setLoading(true);
    const [pedidosData, produtosData] = await Promise.all([getPedidos(), getProdutos()]);
    setPedidos(pedidosData);
    setProdutos(produtosData);
    setLoading(false);
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const atualizarStatus = async (id, status) => {
    await updatePedidoStatus(id, status);
    carregarDados();
  };

  const adicionarNovoProduto = async (produto) => {
    await addProduto(produto);
    carregarDados();
  };

  const excluirProduto = async (produtoId) => {
    await removeProduto(produtoId);
    carregarDados();
  };

  return (
    <div className="container-fluid">
      <Header />
      <div className="row justify-content-center">
        <div className="col-12">
          <header className="text-center my-4">
            <h1>Painel Administrativo</h1>
            <p>Atualize pedidos, adicione produtos e gerencie seu cardápio.</p>
          </header>
        </div>
      </div>

      <div className="row">
        <div className="col-12 col-lg-6 mb-4">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title mb-0">Pedidos em andamento</h2>
            </div>
            <div className="card-body">
              {loading ? (
                <p>Carregando pedidos...</p>
              ) : pedidos.length === 0 ? (
                <p>Nenhum pedido encontrado.</p>
              ) : (
                <div>
                  {pedidos.map((pedido) => (
                    <AdminOrderItem
                      key={pedido.id}
                      pedido={pedido}
                      onUpdateStatus={atualizarStatus}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="col-12 col-lg-6 mb-4">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title mb-0">Gerenciar produtos</h2>
            </div>
            <div className="card-body">
              <AdminProductForm onAddProduct={adicionarNovoProduto} />
              {loading ? (
                <p>Carregando produtos...</p>
              ) : (
                <ul className="list-group list-group-flush">
                  {produtos.map((produto) => (
                    <li key={produto.id} className="list-group-item d-flex justify-content-between align-items-center">
                      <div>
                        <span>{produto.nome}</span>
                        <span className="ms-2">KZ {produto.preco.toFixed(2)}</span>
                      </div>
                      <button className="btn btn-danger btn-sm" onClick={() => excluirProduto(produto.id)}>
                        Excluir
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Admin;