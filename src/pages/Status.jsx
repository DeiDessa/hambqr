import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../components/ToastProvider';
import { useSocket } from '../context/SocketContext';
import { getPedidoById } from '../services/api';
import { formatPrice } from '../components/format';
import StatusBadge from '../components/StatusBadge';

function Status() {
  const [searchParams] = useSearchParams();
  const pedidoId = searchParams.get('pedido');
  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();
  const { socket } = useSocket();

  // Estados para gerenciar as vozes
  const [voices, setVoices] = useState([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState(localStorage.getItem('hq_preferred_voice') || '');
  const [voiceRate, setVoiceRate] = useState(Number(localStorage.getItem('hq_voice_rate')) || 1); // 0.1 a 10, 1 é o padrão
  const [voicePitch, setVoicePitch] = useState(Number(localStorage.getItem('hq_voice_pitch')) || 1); // 0 a 2, 1 é o padrão

  // Refs para evitar que o socket precise de reconectar quando as configs de voz mudam
  const voiceSettingsRef = useRef({ selectedVoiceName, voiceRate, voicePitch, voices });
  
  useEffect(() => {
    voiceSettingsRef.current = { selectedVoiceName, voiceRate, voicePitch, voices };
  }, [selectedVoiceName, voiceRate, voicePitch, voices]);

  useEffect(() => {
    const loadVoices = () => {
      // Filtra apenas vozes em português (Brasil ou Portugal)
      const availableVoices = window.speechSynthesis.getVoices()
        .filter(v => v.lang.startsWith('pt'));
      
      setVoices(availableVoices);

      // Define uma voz padrão inicial se disponível
      if (availableVoices.length > 0 && !selectedVoiceName) {
        setSelectedVoiceName(availableVoices[0].name);
      }
    };

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [selectedVoiceName]); // Removido 'voices' para evitar loop infinito

  const testarVoz = () => {
    if ('speechSynthesis' in window) {
      const texto = 'Este é um exemplo de como eu avisarei quando seu pedido estiver pronto.';
      const utterance = new SpeechSynthesisUtterance(texto);
      const voice = voices.find(v => v.name === selectedVoiceName);
      if (voice) utterance.voice = voice;
      utterance.lang = 'pt-BR';
      utterance.rate = voiceRate;
      utterance.pitch = voicePitch;
      window.speechSynthesis.cancel(); // Interrompe qualquer fala em andamento antes de testar
      window.speechSynthesis.speak(utterance);
    }
  };

  const resetSettings = () => {
    setVoiceRate(1);
    setVoicePitch(1);
    localStorage.removeItem('hq_voice_rate');
    localStorage.removeItem('hq_voice_pitch');
    localStorage.removeItem('hq_preferred_voice');
    if (voices.length > 0) {
      setSelectedVoiceName(voices[0].name);
    }
    addToast('Configurações de voz restauradas.', 'info');
  };

  useEffect(() => {
    const carregarPedido = async () => {
  setLoading(true);

  try {
    const historico = JSON.parse(
      localStorage.getItem('hqr_order_history') || '[]'
    );

    // Verifica se este pedido pertence a este dispositivo
    if (!historico.includes(Number(pedidoId))) {
      addToast('Pedido não autorizado.', 'danger');
      setLoading(false);
      return;
    }

    const pedidoEncontrado = await getPedidoById(Number(pedidoId));
    setPedido(pedidoEncontrado);

  } catch (error) {
    console.error(error);
    addToast('Erro ao carregar pedido.', 'danger');
  } finally {
    setLoading(false);
  }
};

    carregarPedido();

    if (!socket) return;

    const handleConnect = () => {
      if (pedido && pedido.mesa) {
        socket.emit('join_mesa', pedido.mesa);
      }
    };

    // Se já estiver conectado, entra logo na sala
    if (socket.connected) handleConnect();

    // Garante a adesão em caso de reconexão automática do Socket.io
    socket.on('connect', handleConnect);

    const handleStatusUpdate = (dados) => {
      if (dados.id === Number(pedidoId)) {
        // Atualiza o status na tela sem recarregar a página
        setPedido(prev => ({ ...prev, status: dados.status }));
        
        if (dados.status === 'Pronto') {
          addToast('🍔 Oba! Seu pedido está pronto! Procure um atendente.', 'success');
          
          // Aciona a vibração do dispositivo
          if ("vibrate" in navigator) {
            // Padrão: vibra 300ms, pausa 100ms, vibra 300ms
            navigator.vibrate([300, 100, 300]);
          }

          // Narração em voz alta usando a Speech Synthesis API
          if ('speechSynthesis' in window) {
            const texto = 'Seu pedido está pronto! Por favor, procure um atendente.';
            const utterance = new SpeechSynthesisUtterance(texto);
            
            // Usa o ref para garantir que os valores mais recentes das configurações
            // de voz são usados, evitando o problema de stale closure
            const { selectedVoiceName: voiceName, voiceRate: rate, voicePitch: pitch, voices: availableVoices } = voiceSettingsRef.current;
            const voice = availableVoices.find(v => v.name === voiceName);
            if (voice) utterance.voice = voice;
            
            utterance.rate = rate;
            utterance.pitch = pitch;
            utterance.lang = 'pt-BR';
            window.speechSynthesis.speak(utterance);
          }
        }
      }
    };

    socket.on('status_pedido', handleStatusUpdate);
    return () => {
      socket.off('connect', handleConnect);
      socket.off('status_pedido', handleStatusUpdate);
    };
  }, [socket, pedidoId, pedido?.mesa, addToast]); // Agora é estável

  return (
    <div className="row justify-content-center"> {/* O Layout já fornece o container-fluid */}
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
                  {/* <div className="mb-3">
                    <strong>Pedido:</strong> {pedido.id}
                  </div> */}
                  <div className="mb-3">
                    <strong>Mesa:</strong> {pedido.mesa}
                  </div>
                  <div className="mb-3">
                    <strong>Cliente:</strong> {pedido.nome_cliente || 'Anônimo'}
                  </div>
                  <div className="mb-3">
                    <strong>Status:</strong> 
                    <StatusBadge 
                      status={pedido.status} 
                      className="ms-2" 
                      aria-live="assertive"
                    />
                  </div>
                  <div className="mb-3">
                    <strong>Total:</strong> {formatPrice(pedido.total)}
                  </div>
                  <div>
                    <h5>Itens do pedido</h5>
                    <ul className="list-group list-group-flush">
                      {pedido.itens.map((item) => (
                        <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center">
                          {item.nome} x {item.quantidade}
                          <span>{formatPrice(Number(item.preco || 0) * item.quantidade)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p>Pedido não encontrado.</p>
              )}
            </div>
            {/* Seletor de Vozes */}
            {voices.length > 0 && (
              <div className="card-footer bg-light border-0 pb-3">
                <label className="form-label d-block small text-muted mb-1">
                  <i className="fas fa-volume-up me-1"></i> Escolha a voz de notificação:
                </label>
                <div className="d-flex gap-2">
                  <select 
                    className="form-select form-select-sm" 
                    value={selectedVoiceName}
                    onChange={(e) => {
                      const voiceName = e.target.value;
                      setSelectedVoiceName(voiceName);
                      localStorage.setItem('hq_preferred_voice', voiceName);
                    }}
                  >
                    {voices.map(voice => (
                      <option key={voice.name} value={voice.name}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                  <button 
                    className="btn btn-sm btn-outline-primary"
                    onClick={testarVoz}
                    title="Testar voz"
                  >
                    <i className="fas fa-play"></i>
                  </button>
                </div>
              </div>
            )}
            {/* Controles de Velocidade e Tom */}
            {voices.length > 0 && (
              <div className="card-footer bg-light border-0 pt-0 pb-3">
                <div className="mb-3">
                  <label htmlFor="voiceRate" className="form-label small text-muted mb-1">
                    <i className="fas fa-tachometer-alt me-1"></i> Velocidade da Voz: ({voiceRate.toFixed(1)})
                  </label>
                  <input
                    type="range"
                    className="form-range"
                    id="voiceRate"
                    min="0.5"
                    max="2"
                    step="0.1"
                    value={voiceRate}
                    onChange={(e) => {
                      const newRate = Number(e.target.value);
                      setVoiceRate(newRate);
                      localStorage.setItem('hq_voice_rate', newRate.toString());
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="voicePitch" className="form-label small text-muted mb-1">
                    <i className="fas fa-volume-up me-1"></i> Tom da Voz: ({voicePitch.toFixed(1)})
                  </label>
                  <input
                    type="range"
                    className="form-range"
                    id="voicePitch"
                    min="0"
                    max="2"
                    step="0.1"
                    value={voicePitch}
                    onChange={(e) => {
                      const newPitch = Number(e.target.value);
                      setVoicePitch(newPitch);
                      localStorage.setItem('hq_voice_pitch', newPitch.toString());
                    }}
                  />
                </div>
                <div className="text-center mt-3">
                  <button className="btn btn-sm btn-link text-muted text-decoration-none" onClick={resetSettings}>
                    <i className="fas fa-undo me-1"></i>
                    Restaurar padrões de voz
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
    );
}

export default Status;