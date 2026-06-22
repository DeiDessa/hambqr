import React, { useState } from 'react';
import { uploadProductImage, BASE_URL } from '../services/api';
import FormInput from './FormInput';

function AdminProductForm({ onAddProduct }) {
  const [produto, setProduto] = useState({
    nome: '',
    preco: '',
    categoria: '',
    descricao: '',
    imagem: ''
  });
  const [uploading, setUploading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProduto(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploading(true);
      const data = await uploadProductImage(file);
      // O backend configurado com Multer retorna { imageUrl: "/uploads/nome-da-imagem.jpg" }
      setProduto(prev => ({ ...prev, imagem: data.imageUrl }));
    } catch (error) {
      alert('Falha ao subir imagem: ' + error.message);
      e.target.value = null; // Limpa o input em caso de erro
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!produto.nome || !produto.preco) {
      alert('Preencha pelo menos o nome e o preço!');
      return;
    }
    
    onAddProduct({ 
      ...produto, 
      preco: parseFloat(produto.preco) 
    });

    // Reseta o formulário
    setProduto({ nome: '', preco: '', categoria: '', descricao: '', imagem: '' });
    e.target.reset();
  };

  return (
    <form onSubmit={handleSubmit} className="mb-4 p-3 border rounded bg-light">
      <h4 className="mb-3">Novo Produto</h4>
      <div className="row g-3">
        <div className="col-md-4">
          <FormInput 
            label="Nome do Produto"
            name="nome"
            value={produto.nome}
            onChange={handleChange}
            placeholder="Ex: Smash Burger"
            required 
          />
        </div>
        <div className="col-md-4">
          <FormInput 
            label="Preço (KZ)"
            type="number"
            name="preco"
            value={produto.preco}
            onChange={handleChange}
            step="0.01"
            required 
          />
        </div>
        <div className="col-md-4">
          <FormInput 
            label="Categoria"
            name="categoria"
            value={produto.categoria}
            onChange={handleChange}
            placeholder="Ex: Bebidas"
          />
        </div>
        <div className="col-md-6">
          <label className="form-label small text-muted">Imagem do Produto</label>
          <input type="file" onChange={handleFileChange} className="form-control form-control-sm" accept="image/*" />
          
          {uploading && (
            <div className="mt-2">
              <span className="spinner-border spinner-border-sm text-primary me-2"></span>
              <small className="text-primary">Subindo arquivo...</small>
            </div>
          )}

          {produto.imagem && !uploading && (
            <div className="mt-2 position-relative d-inline-block">
              <img 
                src={produto.imagem?.startsWith('http') ? produto.imagem : `${BASE_URL}${produto.imagem}`} 
                alt="Preview" 
                className="img-thumbnail shadow-sm" 
                style={{ width: '80px', height: '80px', objectFit: 'cover' }}
              />
              <small className="text-success d-block mt-1"><i className="fas fa-check-circle me-1"></i>Pronto</small>
            </div>
          )}
        </div>
        <div className="col-12">
          <textarea name="descricao" value={produto.descricao} onChange={handleChange} className="form-control" placeholder="Descrição dos ingredientes" rows="2"></textarea>
        </div>
        <div className="col-12">
          <button type="submit" className="btn btn-primary w-100" disabled={uploading}>
            {uploading ? (
              <><span className="spinner-border spinner-border-sm me-2"></span>Processando...</>
            ) : 'Adicionar Produto'}
          </button>
        </div>
      </div>
    </form>
  );
}

export default AdminProductForm;