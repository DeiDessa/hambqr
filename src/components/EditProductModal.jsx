import React, { useState, useEffect } from 'react';
import FormInput from './FormInput';

function EditProductModal({ produto, onSave, onClose }) {
  const [formData, setFormData] = useState({
    nome: '',
    preco: '',
    descricao: '',
    imagem: '',
    categoria: ''
  });

  useEffect(() => {
    if (produto) {
      setFormData({
        nome: produto.nome || '',
        preco: produto.preco || '',
        descricao: produto.descricao || '',
        imagem: produto.imagem || '',
        categoria: produto.categoria || ''
      });
    }
  }, [produto]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
  e.preventDefault();

  if (produto) {
    onSave(produto.id, formData); // editar
  } else {
    onSave(formData); // criar
  }
};

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 1060 }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '15px' }}>
          <div className="modal-header bg-primary text-white border-0" style={{ borderRadius: '15px 15px 0 0' }}>
            <h5 className="modal-title fw-bold">
              <i className="fas fa-edit me-2"></i>
              Editar Produto
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              <FormInput 
                label="Nome do Produto"
                name="nome"
                value={formData.nome}
                onChange={handleChange}
                required 
              />
              <div className="mb-3">
                <label className="form-label small text-muted fw-bold">Descrição</label>
                <textarea 
                  name="descricao" 
                  className="form-control shadow-sm border-2" 
                  value={formData.descricao} 
                  onChange={handleChange} 
                  rows="2" 
                  required
                />
              </div>
              <div className="row">
                <div className="col-md-6">
                  <FormInput 
                    label="Preço (KZ)"
                    name="preco"
                    type="number"
                    value={formData.preco}
                    onChange={handleChange}
                    step="0.01"
                    required 
                  />
                </div>
                <div className="col-md-6">
                  <FormInput 
                    label="Categoria"
                    name="categoria"
                    value={formData.categoria}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <FormInput 
                label="URL da Imagem"
                name="imagem"
                type="url"
                value={formData.imagem}
                onChange={handleChange}
                required 
              />
            </div>
            <div className="modal-footer border-0 p-3">
              <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn btn-primary px-4 shadow-sm">Salvar Alterações</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditProductModal;