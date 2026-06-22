import { useState, useCallback, useEffect, useMemo } from 'react';
import { getPedidos, updatePedidoStatus } from '../services/api';
import { useToast } from '../components/ToastProvider';
import { useSocket } from '../context/SocketContext';

export function useOrders(onNewOrder) {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();
  const { socket } = useSocket();

  const carregarPedidos = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPedidos();
      setPedidos(data || []);
    } catch (error) {
      addToast('Falha ao carregar pedidos.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  const atualizarStatus = useCallback(async (id, status) => {
    try {
      await updatePedidoStatus(id, status);
      const pedidoOriginal = pedidos.find(p => p.id === id);
      
      if (status === 'Pronto') {
        addToast(`✅ Pedido #${id} (Mesa ${pedidoOriginal?.mesa}) marcado como PRONTO!`, 'success');
      } else {
        addToast(`Status do pedido #${id} alterado para "${status}".`, 'info');
      }

      await carregarPedidos();
      return true;
    } catch (error) {
      addToast('Erro ao atualizar status. Tente novamente.', 'danger');
      return false;
    }
  }, [pedidos, carregarPedidos, addToast]);

  useEffect(() => {
    carregarPedidos();
  }, [carregarPedidos]);

 useEffect(() => {
  if (!socket) return;

  const handleNovoPedido = (dados) => {
    if (onNewOrder) onNewOrder(dados);
    carregarPedidos();
  };

  const handlePedidoAtualizado = () => {
    carregarPedidos();
  };

  const handlePedidoRemovido = () => {
    carregarPedidos();
  };

  const handlePedidoCancelado = () => {
    carregarPedidos();
  };

  socket.on('novo_pedido', handleNovoPedido);
  socket.on('pedido_atualizado', handlePedidoAtualizado);
  socket.on('pedido_removido', handlePedidoRemovido);
  socket.on('pedido_cancelado', handlePedidoCancelado);

  return () => {
    socket.off('novo_pedido', handleNovoPedido);
    socket.off('pedido_atualizado', handlePedidoAtualizado);
    socket.off('pedido_removido', handlePedidoRemovido);
    socket.off('pedido_cancelado', handlePedidoCancelado);
  };
}, [socket, carregarPedidos, onNewOrder]);

  const stats = useMemo(() => {
    // Agrupar vendas por dia
    const salesByDay = pedidos.reduce((acc, pedido) => {
      if (pedido.status === 'Cancelado' || !pedido.data_criacao) return acc;
      
      // Formata a data para DD/MM
      const dateObj = new Date(pedido.data_criacao);
      const label = dateObj.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
      
      acc[label] = (acc[label] || 0) + Number(pedido.total);
      return acc;
    }, {});

    // Converter o objeto para o formato esperado pelo Recharts (Array de objetos)
    const dailyChartData = Object.keys(salesByDay)
      .map(label => ({ name: label, vendas: salesByDay[label] }))
      .reverse(); // Garante a ordem cronológica se os pedidos vierem ordenados por data decrescente

    return {
      total: pedidos.length,
      pendentes: pedidos.filter(p => p.status === 'Pendente').length,
      receita: pedidos.reduce((sum, p) => sum + (Number(p.total) || 0), 0),
      dailyChartData
    };
  }, [pedidos]);

  return { pedidos, loading, atualizarStatus, stats, refreshOrders: carregarPedidos };
}