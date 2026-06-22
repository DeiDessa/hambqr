import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getPedidosByIds } from '../services/api';
import { useToast } from '../components/ToastProvider';
import { useSocket } from '../context/SocketContext';

function MyOrders() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showClearModal, setShowClearModal] = useState(false);
  const [updatedOrderId, setUpdatedOrderId] = useState(null);
  const [filtroData, setFiltroData] = useState('');
  const [filtroMesa, setFiltroMesa] = useState('');
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { socket } = useSocket();

  // Estados para Pull to Refresh e Cache
  const [startY, setStartY] = useState(0);
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const carregar = async (isManual = false) => {
    const localOrderIds = JSON.parse(localStorage.getItem('hqr_order_history') || '[]');
    
    // 1. Tenta carregar do cache para exibição instantânea
    if (!isManual) {
      const cache = localStorage.getItem('hqr_pedidos_cache');
      if (cache) {
        setPedidos(JSON.parse(cache));
        setLoading(false); // Já temos dados para mostrar, podemos tirar o spinner principal
      }
    }

    if (localOrderIds.length === 0) {
      setPedidos([]);
      setLoading(false);
      return;
    }

    // Só mostramos o loading se não houver cache
    if (!isManual && !localStorage.getItem('hqr_pedidos_cache')) setLoading(true);
    setRefreshing(true);

    try {
      // Otimização Crítica: Busca em lote (Bulk fetch)
      const results = await getPedidosByIds(localOrderIds);
      
      const validOrders = results.filter(p => p !== null);
      const sorted = validOrders.sort((a, b) => new Date(b.data_criacao) - new Date(a.data_criacao));
      
      setPedidos(sorted);
      // 2. Atualiza o cache para a próxima visualização/uso offline
      localStorage.setItem('hqr_pedidos_cache', JSON.stringify(sorted));
      
      if (isManual) addToast('Pedidos atualizados!', 'info');
    } catch (error) {
      console.error('Falha ao sincronizar pedidos:', error);
      if (isManual) addToast('Sem conexão. Exibindo histórico offline.', 'warning');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    carregar();

    if (!socket) return;

    const handleStatusUpdate = (dados) => {
      const localOrderIds = JSON.parse(localStorage.getItem('hqr_order_history') || '[]');
      
      // Verifica se o pedido atualizado pertence a este cliente
      if (localOrderIds.includes(dados.id)) {
        setPedidos(prev => {
          const newPedidos = prev.map(p => p.id === dados.id ? { ...p, status: dados.status } : p);
          // Atualiza o cache também para refletir a mudança de status no próximo acesso offline
          localStorage.setItem('hqr_pedidos_cache', JSON.stringify(newPedidos));
          return newPedidos;
        });
        
        // Ativa o efeito visual de destaque
        setUpdatedOrderId(dados.id);
        setTimeout(() => setUpdatedOrderId(null), 3000); // Remove após 3 segundos
        
        if (dados.status === 'Pronto') {
          addToast(`O seu pedido #${dados.id} está PRONTO! 🍔`, 'success');
        }
      }
    };

    socket.on('status_pedido', handleStatusUpdate);
    return () => socket.off('status_pedido', handleStatusUpdate);
  }, [addToast, socket]);

  // Handlers para o gesto de puxar (Pull to Refresh)
  const handleTouchStart = (e) => {
    if (window.scrollY === 0) setStartY(e.touches[0].pageY);
  };

  const handleTouchMove = (e) => {
    if (window.scrollY === 0 && startY > 0) {
      const currentY = e.touches[0].pageY;
      const diff = currentY - startY;
      if (diff > 0) setPullY(Math.min(diff * 0.4, 80)); // Resistência do arraste
    }
  };

  const handleTouchEnd = () => {
    if (pullY >= 60) carregar(true);
    setPullY(0);
    setStartY(0);
  };

  const pedidosFiltrados = pedidos.filter(pedido => {
    try {
      const correspondeMesa = !filtroMesa || pedido.mesa?.toString() === filtroMesa;
      if (!pedido.data_criacao) return !filtroData && correspondeMesa;

      const dataObjeto = new Date(pedido.data_criacao);
      if (isNaN(dataObjeto)) return !filtroData && correspondeMesa;

      const dataPedido = dataObjeto.toISOString().split('T')[0];
      const correspondeData = !filtroData || dataPedido === filtroData;
      return correspondeData && correspondeMesa;
    } catch (e) {
      return false;
    }
  });

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pendente': return 'bg-warning text-dark';
      case 'Em Preparo': return 'bg-info text-white';
      case 'Pronto': return 'bg-success text-white';
      default: return 'bg-secondary text-white';
    }
  };

  const handleRepeatOrder = (itens) => {
    localStorage.setItem('hqr_repeat_order', JSON.stringify(itens));
    navigate('/menu');
  };

  const handleConfirmClear = async () => {
    setLoading(true);
    try {
      // Remove apenas o histórico local do cliente, não deleta do banco de dados global
      localStorage.removeItem('hqr_order_history');
      localStorage.removeItem('hqr_pedidos_cache');
      setPedidos([]);
      addToast('Histórico limpo com sucesso.', 'info');
    } catch (error) {
      addToast('Erro ao limpar histórico.', 'danger');
    } finally {
      setLoading(false);
      setShowClearModal(false);
    }
  };

  return (
    <div className="pb-5" // Removido container-fluid, mantido pb-5 para espaçamento
         onTouchStart={handleTouchStart}
         onTouchMove={handleTouchMove}
         onTouchEnd={handleTouchEnd}>
      <div className="row justify-content-center"> {/* Removido py-4, pois o Layout já o fornece */}
        <div className="col-12 col-lg-8">
          
          {/* Indicador de Pull to Refresh */}
          <motion.div 
            className="text-center overflow-hidden text-primary"
            style={{ height: pullY, opacity: pullY / 60 }}
            animate={refreshing && pullY === 0 ? { height: 40, opacity: 1 } : {}}
          >
            <i className={`fas fa-sync-alt ${refreshing ? 'fa-spin' : ''} fa-lg mt-2`}></i>
          </motion.div>
<br /><br /><br />
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1 className="mb-0">
              <i className="fas fa-history me-2 text-primary"></i>
              Meus Pedidos
            </h1>
            <div className="d-flex gap-2">
              {pedidos.length > 0 && (
                <button 
                  className="btn btn-outline-danger btn-sm"
                  onClick={() => setShowClearModal(true)}
                >
                  <i className="fas fa-trash-alt me-1"></i> Limpar Tudo
                </button>
              )}
              <Link to="/menu" className="btn btn-outline-primary btn-sm">
                <i className="fas fa-arrow-left me-1"></i> Voltar
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
              <p className="mt-2 text-muted">A carregar o seu histórico...</p>
            </div>
          ) : pedidos.length === 0 ? (
            <div className="card shadow-sm text-center py-5 border-0">
              <div className="card-body">
                <i className="fas fa-receipt fa-4x text-muted mb-3 opacity-25"></i>
                <h3>Ainda não fez nenhum pedido.</h3>
                <p className="text-muted">Explore o nosso menu e peça algo delicioso!</p>
                <Link to="/menu" className="btn btn-primary mt-3">Ver Menu Completo</Link>
              </div>
            </div>
          ) : (
            <>
              <div className="card shadow-sm border-0 mb-4 p-3 rounded-4">
                <div className="row g-2">
                  <div className="col-md-6">
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0 text-muted">
                        <i className="fas fa-calendar-alt"></i>
                      </span>
                      <input 
                        type="date" 
                        className="form-control border-start-0 ps-0" 
                        value={filtroData}
                        onChange={(e) => setFiltroData(e.target.value)}
                        title="Filtrar por data"
                      />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0 text-muted">
                        <i className="fas fa-chair"></i>
                      </span>
                      <input 
                        type="number" 
                        className="form-control border-start-0 ps-0" 
                        placeholder="Número da Mesa"
                        value={filtroMesa}
                        onChange={(e) => setFiltroMesa(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                {(filtroData || filtroMesa) && (
                  <div className="text-end mt-2">
                    <button 
                      className="btn btn-link btn-sm text-decoration-none text-danger p-0" 
                      onClick={() => { setFiltroData(''); setFiltroMesa(''); }}
                    >
                      Limpar Filtros
                    </button>
                  </div>
                )}
              </div>

              {pedidosFiltrados.length === 0 ? (
                <div className="text-center py-5">
                  <i className="fas fa-search fa-3x text-muted mb-3 opacity-25"></i>
                  <p className="text-muted">Nenhum pedido encontrado para os filtros selecionados.</p>
                </div>
              ) : (
                <div className="accordion shadow-sm rounded-4 overflow-hidden" id="accordionOrders">
                  {pedidosFiltrados.map((pedido) => (
                    <motion.div 
                      className="accordion-item border-0 border-bottom" 
                      key={pedido.id}
                      animate={updatedOrderId === pedido.id ? {
                        backgroundColor: ["#ffffff", "#f0f7ff", "#ffffff"],
                        boxShadow: [
                          "0px 0px 0px rgba(13, 110, 253, 0)",
                          "0px 0px 20px rgba(13, 110, 253, 0.4)",
                          "0px 0px 0px rgba(13, 110, 253, 0)"
                        ]
                      } : {}}
                      transition={{ duration: 1.5 }}
                    >
                      <h2 className="accordion-header">
                        <button 
                          className="accordion-button collapsed py-3" 
                          type="button" 
                          data-bs-toggle="collapse" 
                          data-bs-target={`#order-${pedido.id}`}
                        >
                          <div className="d-flex justify-content-between w-100 align-items-center pe-3">
                            <div>
                              <span className="fw-bold d-block text-dark">Pedido #{pedido.id?.toString().slice(-5) || '---'}</span>
                              <small className="text-muted">
                                Mesa {pedido.mesa} • {pedido.data_criacao ? `${new Date(pedido.data_criacao).toLocaleDateString('pt-PT')} às ${new Date(pedido.data_criacao).toLocaleTimeString('pt-PT', {hour: '2-digit', minute:'2-digit'})}` : 'Data pendente'}
                              </small>
                            </div>
                            <span className={`badge rounded-pill ${getStatusBadgeClass(pedido.status)} ms-2`}>
                              {pedido.status}
                            </span>
                          </div>
                        </button>
                      </h2>
                      <div id={`order-${pedido.id}`} className="accordion-collapse collapse" data-bs-parent="#accordionOrders">
                        <div className="accordion-body bg-light">
                          <div className="list-group list-group-flush bg-transparent">
                            {pedido.itens.map((item, idx) => (
                              <div key={idx} className="list-group-item d-flex justify-content-between align-items-center bg-transparent px-0">
                                <div>
                                  <span>{item.quantidade}x {item.nome}</span>
                                  {item.observacoes && <small className="d-block text-muted italic">Obs: {item.observacoes}</small>}
                                </div>
                                <span className="text-muted">KZ {(Number(item.preco) * item.quantidade).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                          <div className="border-top mt-3 pt-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div className="d-flex gap-2">
                              <button 
                                className="btn btn-sm btn-primary"
                                onClick={() => handleRepeatOrder(pedido.itens)}
                              >
                                <i className="fas fa-redo me-1"></i>
                                Repetir Pedido
                              </button>
                              <Link to={`/status?pedido=${pedido.id}`} className="btn btn-sm btn-outline-primary">
                                <i className="fas fa-eye me-1"></i>
                                Ver Detalhes
                              </Link>
                            </div>
                            <span className="fw-bold fs-5 text-primary">KZ {Number(pedido.total).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {showClearModal && (
        <ConfirmModal
          show={showClearModal}
          title="Limpar Histórico"
          message="Tem certeza que deseja apagar todos os seus pedidos anteriores? Esta ação não pode ser desfeita."
          onConfirm={handleConfirmClear}
          onCancel={() => setShowClearModal(false)}
          loading={loading}
        />
      )}
    </div>
  );
}

export default MyOrders;