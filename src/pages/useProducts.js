import { useState, useCallback, useEffect } from 'react';
import { getProdutos, addProduto, removeProduto, updateProduto } from '../services/api';
import { useToast } from '../components/ToastProvider';

export function useProducts() {
  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const carregarProdutos = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const data = await getProdutos(filters);
      setProdutos(data || []);
    } catch (error) {
      addToast('Erro ao carregar produtos.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  const adicionarNovoProduto = async (produto) => {
    try {
      await addProduto(produto);
      addToast('Produto adicionado com sucesso!', 'success');
      await carregarProdutos();
      return true;
    } catch (error) {
      addToast('Erro ao adicionar produto.', 'danger');
      return false;
    }
  };

  const editarProduto = async (id, values) => {
    try {
      await updateProduto(id, values);
      addToast('Produto atualizado com sucesso!', 'success');
      await carregarProdutos();
      return true;
    } catch (error) {
      addToast('Erro ao atualizar produto.', 'danger');
      return false;
    }
  };

  const excluirProduto = async (id) => {
    try {
      await removeProduto(id);
      addToast('Produto removido com sucesso!', 'success');
      await carregarProdutos();
      return true;
    } catch (error) {
      addToast('Erro ao remover produto.', 'danger');
      return false;
    }
  };

  useEffect(() => {
    carregarProdutos();
  }, [carregarProdutos]);

  return { produtos, loading, refreshProdutos: carregarProdutos, adicionarNovoProduto, editarProduto, excluirProduto };
}