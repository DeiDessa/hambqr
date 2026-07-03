import React, { useState, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Header from '@/components/Header';
import AdminOrderItem from '@/components/AdminOrderItem';
import EditProductModal from '@/components/EditProductModal';
import ConfirmModal from '@/components/ConfirmModal';
import ClearAllDataModal from '@/components/ClearAllDataModal';
import { BASE_URL } from '@/services/api';
import { useToast } from '@/components/ToastProvider';
import { formatPrice } from '@/components/format';
import { useAuth } from '@/context/AuthContext';
import { useProducts } from '@/pages/useProducts';
import { useOrders } from '@/pages/useOrders';

function Admin() {
  const [editingProduct, setEditingProduct] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showClearDataModal, setShowClearDataModal] = useState(false);
  
  const { isAdmin, loading: authLoading } = useAuth();
  const { addToast } = useToast();

  const handleAdicionarProduto = async (values) => {
    if (await adicionarNovoProduto(values)) {
      setShowAddModal(false);
    }
  };

  // Callback para quando um novo pedido chega via Socket (gerenciado pelo hook)
  const handleNewOrderNotify = useCallback((dados) => {
    addToast(`Novo pedido recebido da Mesa ${dados.mesa}!`, 'info');
  }, [addToast]);

  // Hook centralizado de Pedidos e Estatísticas
  const { 
    pedidos, 
    loading: loadingPedidos, 
    atualizarStatus, 
    stats 
  } = useOrders(handleNewOrderNotify);

  // Hook centralizado de Produtos
  const { 
    produtos, 
    loading: loadingProdutos, 
    adicionarNovoProduto, 
    editarProduto, 
    excluirProduto 
  } = useProducts();

  const handleEditarProduto = async (id, values) => {
    if (await editarProduto(id, values)) {
      setEditingProduct(null);
    }
  };

  const handleExcluirProduto = async (id) => {
    if (await excluirProduto(id)) {
      setProductToDelete(null);
    }
  };

  const handleClearData = () => {
    setShowClearDataModal(true);
  };

  if (authLoading) return <div className="text-center p-5">Carregando...</div>;
  if (!isAdmin) return <Navigate to="/login" replace />;

  return (
    <div className="container-fluid mt-5 pt-4">
      

<ul className="navbar-nav ms-auto navbar navbar-expand-lg navbar-dark bg-primary shadow-sm fixed-top" >
  {/* <div className="navbar-nav ms-auto"> */}
    <li className="nav-item"><a className="nav-link" href="/">Home</a></li>
 <li className="nav-item"><a className="nav-link" href="/qrcodes">QR Codes</a></li>
  {/* Links específicos do Painel Administrativo */}
  <li className="nav-item"><a className="nav-link" href="/admin">Dashboard</a></li>
  {/* <li className="nav-item"><a className="nav-link" href="/admin/produtos">Produtos</a></li> */}
   {/* </div> */}
</ul>
<br /><br />

      <a href="#main-content" className="skip-link">Pular para o conteúdo principal</a>
      <div className="row justify-content-center mb-4">
        <div className="col-12">
          <header className="text-center my-4">
            <h1>
              <i className="fas fa-tachometer-alt me-2"></i>
              Painel Administrativo
            </h1>
            <p>Atualize pedidos, adicione produtos e gerencie seu cardápio.</p>
          </header>
        </div>
      </div>
      
      {/* Conteúdo principal da página */}
      <div className="row mb-4">
        <div className="col-md-4 mb-3">
          <div className="card text-center shadow animate__animated animate__fadeInUp">
            <div className="card-body">
              <i className="fas fa-receipt fa-2x text-primary mb-2"></i>
              <h5 className="card-title">Total de Pedidos</h5>
              <p className="card-text display-4 fw-bold">{stats.total}</p>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-3">
          <div className="card text-center shadow animate__animated animate__fadeInUp">
            <div className="card-body">
              <i className="fas fa-clock fa-2x text-warning mb-2"></i>
              <h5 className="card-title">Pedidos Pendentes</h5>
              <p className="card-text display-4 fw-bold">{stats.pendentes}</p>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-3">
          <div className="card text-center shadow animate__animated animate__fadeInUp">
            <div className="card-body">
              <i className="fas fa-dollar-sign fa-2x text-success mb-2"></i>
              <h5 className="card-title">Receita Total</h5>
              <p className="card-text display-4 fw-bold">{formatPrice(stats.receita)}</p>
            </div>
          </div>
        </div>
      </div>

      <div id="main-content" className="row">
        <div className="col-12 col-lg-6 mb-4"style={{ maxHeight: '600px', overflowY: 'auto' }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title mb-0">Pedidos em andamento</h2>
            </div>
            <div className="card-body">
              {loadingPedidos ? (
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

        <div className="col-12 col-lg-6 mb-4" >
          <section className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
  <h2 className="card-title mb-0">Gerenciar produtos</h2>

  <button
    className="btn btn-success btn-sm"
    onClick={() => setShowAddModal(true)}
  >
    + Adicionar Produto
  </button>
</div>
            <div className="card-body" >
              {loadingProdutos ? (
                <p>Carregando produtos...</p>
              ) : (
                <ul className="list-group list-group-flush">
                  {produtos.map((produto) => (
                    <li key={produto.id} className="list-group-item d-flex justify-content-between align-items-center">
                      <div className="d-flex align-items-center">
                        <img
                          src={produto.imagem?.startsWith('http') ? produto.imagem : `${BASE_URL}${produto.imagem}`}
                          alt={produto.nome}
                          className="rounded me-3"
                          style={{ width: '70px', height: '56px', objectFit: 'cover' }}
                        />
                        <div>
                          <div className="fw-bold">{produto.nome}</div>
                          <div className="text-muted small">{formatPrice(produto.preco)}</div>
                        </div>
                      </div>
                      <div>
                        <button className="btn btn-sm btn-outline-primary me-2" onClick={() => setEditingProduct(produto)}>
                          Editar
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => setProductToDelete(produto)}>
                          Excluir
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Secção de Gerenciamento de Dados */}
      <div className="row mb-4">
        <div className="col-12">
          <section className="card border-danger">
            <div className="card-header bg-danger text-white">
              <h2 className="card-title mb-0">
                <i className="fas fa-exclamation-triangle me-2"></i>
                Gerenciamento de Dados do Sistema
              </h2>
            </div>
            <div className="card-body">
              <p className="text-muted mb-3">
                Operações sensíveis que afetam toda a base de dados.
              </p>
              <button
                className="btn btn-danger"
                onClick={handleClearData}
              >
                <i className="fas fa-trash-alt me-2"></i>
                Apagar Todos os Pedidos
              </button>
              <small className="text-danger d-block mt-2">
                ⚠️ Esta ação é irreversível!
              </small>
            </div>
          </section>
        </div>
      </div>

      {editingProduct && (
        <EditProductModal
          produto={editingProduct}
          onSave={handleEditarProduto}
          onClose={() => setEditingProduct(null)}
        />
      )}
      {showAddModal && (
  <EditProductModal
    produto={null}
    onSave={handleAdicionarProduto}
    onClose={() => setShowAddModal(false)}
  />
)}
      {productToDelete && (
        <ConfirmModal
          show={!!productToDelete}
          title="Excluir Produto"
          message={`Tem certeza que deseja excluir "${productToDelete.nome}"?`}
          onConfirm={() => handleExcluirProduto(productToDelete.id)}
          onCancel={() => setProductToDelete(null)}
        />
      )}

      <ClearAllDataModal
        show={showClearDataModal}
        onClose={() => setShowClearDataModal(false)}
      />
    </div>
  );
  
};

export default Admin;
