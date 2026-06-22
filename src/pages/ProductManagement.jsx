import React, { useState, useEffect } from 'react';
import { BASE_URL } from '../services/api';
import { useProducts } from './useProducts';
import AdminProductForm from '../components/AdminProductForm';
import EditProductModal from '../components/EditProductModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatPrice } from '../components/format';

function ProductManagement() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [productToEdit, setProductToEdit] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);

  const { produtos, loading, adicionarNovoProduto, editarProduto, excluirProduto } = useProducts();

  const handleAdd = async (novoProduto) => {
    if (await adicionarNovoProduto(novoProduto)) {
      setShowAddForm(false);
    }
  };

  const handleUpdate = async (id, valores) => {
    if (await editarProduto(id, valores)) {
      setProductToEdit(null);
    }
  };

  const handleDelete = async () => {
    if (await excluirProduto(productToDelete.id)) {
      setProductToDelete(null);
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0">Gestão do Cardápio</h1>
        <button 
          className={`btn ${showAddForm ? 'btn-secondary' : 'btn-primary'}`}
          onClick={() => setShowAddForm(!showAddForm)}
        >
          <i className={`fas ${showAddForm ? 'fa-times' : 'fa-plus'} me-2`}></i>
          {showAddForm ? 'Cancelar' : 'Novo Produto'}
        </button>
      </div>

      {showAddForm && (
        <div className="animate__animated animate__fadeInDown">
          <AdminProductForm onAddProduct={handleAdd} />
        </div>
      )}

      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Imagem</th>
                <th>Nome</th>
                <th>Categoria</th>
                <th>Preço</th>
                <th className="text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="text-center py-4">Carregando...</td></tr>
              ) : produtos.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-4 text-muted">Nenhum produto cadastrado.</td></tr>
              ) : (
                produtos.map(produto => (
                  <tr key={produto.id}>
                    <td>
                      <img 
                        src={produto.imagem?.startsWith('http') ? produto.imagem : `${BASE_URL}${produto.imagem}`} 
                        alt={produto.nome}
                        className="rounded"
                        style={{ width: '45px', height: '45px', objectFit: 'cover' }}
                      />
                    </td>
                    <td>
                      <div className="fw-bold">{produto.nome}</div>
                      <small className="text-muted d-block text-truncate" style={{ maxWidth: '200px' }}>{produto.descricao}</small>
                    </td>
                    <td><span className="badge bg-light text-dark">{produto.categoria}</span></td>
                    <td className="fw-bold text-primary">{formatPrice(produto.preco)}</td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-outline-primary me-2" onClick={() => setProductToEdit(produto)}>
                        <i className="fas fa-edit"></i>
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => setProductToDelete(produto)}>
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {productToEdit && (
        <EditProductModal 
          produto={productToEdit} 
          onSave={handleUpdate} 
          onClose={() => setProductToEdit(null)} 
        />
      )}

      <ConfirmModal 
        show={!!productToDelete}
        title="Excluir Produto"
        message={`Tem certeza que deseja excluir "${productToDelete?.nome}"?`}
        onConfirm={handleDelete}
        onCancel={() => setProductToDelete(null)}
      />
    </div>
  );
}

export default ProductManagement;