import React, { useState, useEffect } from 'react';
import { getCategorias, addCategory, updateCategory, deleteCategory } from '@/services/api';
import { useToast } from '@/components/ToastProvider';

function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ nome: '', icone_class: 'fa-utensils' });
  const { addToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const data = await getCategorias();
      setCategories(data);
    } catch (err) {
      addToast('Erro ao carregar categorias.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await updateCategory(editId, formData);
        addToast('Categoria atualizada com sucesso!', 'success');
      } else {
        await addCategory(formData);
        addToast('Categoria criada com sucesso!', 'success');
      }
      setFormData({ nome: '', icone_class: 'fa-utensils' });
      setEditId(null);
      load();
    } catch (err) {
      // Captura a mensagem específica do Backend (Problema #8)
      const errorMsg = err.response?.data?.error || 'Erro ao guardar categoria.';
      addToast(errorMsg, 'danger');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem a certeza que deseja eliminar esta categoria?')) return;
    try {
      await deleteCategory(id);
      addToast('Categoria eliminada!', 'success');
      load();
    } catch (err) {
      // Captura a mensagem de bloqueio por produtos associados (Problema #9)
      const errorMsg = err.response?.data?.error || 'Erro ao eliminar categoria.';
      addToast(errorMsg, 'danger');
    }
  };

  return (
    <div className="container mt-4">
      <h1><i className="fas fa-tags me-2 text-primary"></i>Gestão de Categorias</h1>
      
      <div className="card shadow-sm mb-4 border-0 rounded-4">
        <div className="card-body">
          <form onSubmit={handleSubmit} className="row g-3 align-items-end">
            <div className="col-md-5">
              <label className="form-label">Nome da Categoria</label>
              <input 
                type="text" 
                className="form-control" 
                value={formData.nome}
                onChange={e => setFormData({...formData, nome: e.target.value})}
                required 
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Ícone (FontAwesome)</label>
              <div className="input-group">
                <span className="input-group-text"><i className={`fas ${formData.icone_class}`}></i></span>
                <select 
                  className="form-select"
                  value={formData.icone_class}
                  onChange={e => setFormData({...formData, icone_class: e.target.value})}
                >
                  <option value="fa-utensils">Utensílios</option>
                  <option value="fa-hamburger">Hambúrguer</option>
                  <option value="fa-glass-cheers">Bebidas</option>
                  <option value="fa-ice-cream">Sobremesas</option>
                  <option value="fa-pepper-hot">Picante</option>
                </select>
              </div>
            </div>
            <div className="col-md-3 d-flex gap-2">
              <button type="submit" className="btn btn-primary w-100">
                {editId ? 'Atualizar' : 'Adicionar'}
              </button>
              {editId && (
                <button type="button" className="btn btn-outline-secondary" onClick={() => { setEditId(null); setFormData({nome:'', icone_class:'fa-utensils'}); }}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-4">Ícone</th>
                <th>Nome</th>
                <th className="text-end pe-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="3" className="text-center py-4">A carregar...</td></tr>
              ) : categories.map(cat => (
                <tr key={cat.id}>
                  <td className="ps-4"><i className={`fas ${cat.icone_class} fa-lg text-muted`}></i></td>
                  <td className="fw-bold">{cat.nome}</td>
                  <td className="text-end pe-4">
                    <button 
                      className="btn btn-sm btn-outline-primary me-2" 
                      onClick={() => { setEditId(cat.id); setFormData({nome: cat.nome, icone_class: cat.icone_class}); }}
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(cat.id)}>
                      <i className="fas fa-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
export default CategoryManagement;