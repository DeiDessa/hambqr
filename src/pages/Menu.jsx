import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import Header from '../components/Header';
import ConfirmModal from '../components/ConfirmModal';
import ProductCard from '../components/ProductCard';
import NameModal from '../components/NameModal';
import SkeletonCard from '../components/SkeletonCard';
import Cart from '../components/Cart'; // Importação que estava faltando
import { getProdutos, createPedido, getFavoritos, toggleFavorito } from '../services/api';
import { useToast } from '../components/ToastProvider';
import { motion, AnimatePresence } from 'framer-motion';
import { formatPrice } from '../components/format';
import api from '../services/api'

function Menu() {
  const [searchParams] = useSearchParams();

const mesa = React.useMemo(() => {
  const mesaUrl = Number(searchParams.get('mesa'));

  if (Number.isInteger(mesaUrl) && mesaUrl > 0) {
    sessionStorage.setItem('mesa', mesaUrl);
    return mesaUrl;
  }

  const mesaGuardada = Number(sessionStorage.getItem('mesa'));

  if (Number.isInteger(mesaGuardada) && mesaGuardada > 0) {
    return mesaGuardada;
  }

  return 1;
}, [searchParams]);


//  const mesa = React.useMemo(() => {
//   const mesaUrl = Number(searchParams.get('mesa'));

//   if (Number.isInteger(mesaUrl) && mesaUrl > 0) {
//     sessionStorage.setItem('mesa', mesaUrl);
//     return mesaUrl;
//   }

//   const mesaGuardada = Number(sessionStorage.getItem('mesa'));

//   if (Number.isInteger(mesaGuardada) && mesaGuardada > 0) {
//     return mesaGuardada;
//   }

//   return 1;
// }, [searchParams]);

  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [busca, setBusca] = useState(''); // Termo que dispara a API
  const [termoInput, setTermoInput] = useState(''); // Valor real do input
  const [nomeCliente, setNomeCliente] = useState(sessionStorage.getItem('nomeCliente') || '');
  const [favoritos, setFavoritos] = useState([]);
  const [carrinho, setCarrinho] = useState([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [showScrollTop, setShowScrollTop] = useState(false);

  // Monitora o scroll da página para mostrar/esconder o botão
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  useEffect(() => {
    // Se não houver nome no sessionStorage, abre o modal de identificação
    if (!sessionStorage.getItem('nomeCliente')) {
      setShowNameModal(true);
    }
  }, []);

  // Implementação de Debounce para a busca
  useEffect(() => {
    const timer = setTimeout(() => {
      setBusca(termoInput);
    }, 500);
    return () => clearTimeout(timer);
  }, [termoInput]);

  useEffect(() => {
  const fetchAllData = async () => {
    setLoading(true);

    try {
      const [produtosData, favoritosData] = await Promise.all([
        getProdutos({
          categoria: categoriaAtiva !== 'Favoritos'
            ? categoriaAtiva
            : undefined,
          nome: busca.trim() || undefined,
        }),
        getFavoritos(),
      ]);

      const produtosFiltrados =
        categoriaAtiva === 'Favoritos'
          ? produtosData.filter(prod =>
              favoritosData.some(fav => fav.produto_id === prod.id)
            )
          : produtosData;

      setProdutos(produtosFiltrados);
      setFavoritos(favoritosData);

    } catch (error) {
      addToast('Erro ao carregar dados: ' + error.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  fetchAllData();
}, [categoriaAtiva, busca, addToast]);











  // Carregar carrinho do localStorage ao montar o componente
  useEffect(() => {
    const savedCart = localStorage.getItem('hqr_cart');
    if (savedCart) {
      setCarrinho(JSON.parse(savedCart));
    }
  }, []); // Executa apenas uma vez ao montar

  // Salvar carrinho no localStorage sempre que ele mudar
  useEffect(() => {
    localStorage.setItem('hqr_cart', JSON.stringify(carrinho));
  }, [carrinho]); // Executa sempre que o carrinho mudar

  useEffect(() => {
    const repetido = localStorage.getItem('hqr_repeat_order');
    if (repetido) {
      const itens = JSON.parse(repetido);
      setCarrinho(itens);
      localStorage.removeItem('hqr_repeat_order');
      addToast('Itens do pedido anterior adicionados ao carrinho!', 'info');
    }
  }, [addToast]);

  const categorias = ['Todos', 'Favoritos', 'Hambúrgueres', 'Acompanhamentos', 'Bebidas'];

  const adicionarAoCarrinho = (produto) => {
    setCarrinho((current) => {
      const existente = current.find((item) => item.id === produto.id);
      if (existente) {
        return current.map((item) =>
          item.id === produto.id ? { ...item, quantidade: item.quantidade + 1 } : item
        );
      }
      return [...current, { ...produto, quantidade: 1, observacoes: '' }];
    });
  };

  const alterarQuantidade = (produtoId, delta) => {
    setCarrinho((current) =>
      current
        .map((item) =>
          item.id === produtoId ? { ...item, quantidade: item.quantidade + delta } : item
        )
        .filter((item) => item.quantidade > 0)
    );
  };

  const atualizarObservacao = (produtoId, texto) => {
    setCarrinho((current) =>
      current.map((item) =>
        item.id === produtoId ? { ...item, observacoes: texto } : item
      )
    );
  };

  const handleSaveName = (nome) => {
    setNomeCliente(nome);
    sessionStorage.setItem('nomeCliente', nome);
    setShowNameModal(false);
    addToast(`Olá, ${nome}! Já pode escolher suas delícias.`, 'success');
  };

  const removerItem = (produtoId) => {
    setCarrinho((current) => current.filter((item) => item.id !== produtoId));
  };

  const handleToggleFavorite = async (id) => {
    try {
      const novosFavoritos = await toggleFavorito(id);
      setFavoritos(novosFavoritos);
      addToast(novosFavoritos.includes(id) ? 'Adicionado aos favoritos!' : 'Removido dos favoritos.', 'info');
    } catch (error) {
      addToast('Erro ao atualizar favoritos.', 'danger');
    }
  };

  const total = carrinho.reduce((sum, item) => sum + item.preco * item.quantidade, 0);

  // Filtra os produtos localmente caso a categoria "Favoritos" esteja selecionada
  const produtosFiltrados = categoriaAtiva === 'Favoritos'
    ? produtos.filter(p => favoritos.includes(p.id))
    : produtos;

  



const enviarPedido = () => {
  if (carrinho.length === 0) {
    addToast('Carrinho vazio! Adicione pelo menos um produto.', 'warning');
    return;
  }

  // Abre diretamente a confirmação final
  setShowConfirmModal(true);
};


const confirmarEnvio = async () => {
  setLoading(true);

  try {
    const pedido = await createPedido({
      mesa,
      itens: carrinho,
      total,
      nome: nomeCliente
    });

    setCarrinho([]);

    const historicoLocal = JSON.parse(
      localStorage.getItem('hqr_order_history') || '[]'
    );

    localStorage.setItem(
      'hqr_order_history',
      JSON.stringify([...historicoLocal, pedido.id])
    );

    setShowConfirmModal(false);

    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#a4161a', '#fca311', '#606c38']
    });

    addToast('Pedido enviado com sucesso!', 'success');
    navigate(`/status?pedido=${pedido.id}`);

} catch (error) {
    addToast('Erro ao enviar pedido. Tente novamente.', 'danger');
    console.error(error);
} finally { 
    setLoading(false);
}
};



  return (
    <> {/* Usamos um Fragment pois o Layout já fornece o container principal */}
      <div className="row justify-content-center">
        <div className="col-12">
          <header className="text-center my-4">
            <h1>
              <i className="fas fa-utensils me-2"></i>
              Menu da Hamburgaria
            </h1>
            <p>Mesa: {mesa} {nomeCliente && `| Cliente: ${nomeCliente}`}</p>
          </header>
        </div>
      </div>
      <div className="row">
        <div className="col-12 col-md-8">
          <section className="mb-4">
            <div className="category-scroll mb-4">
              {categorias.map(cat => (
                <button
                  key={cat}
                  className={`btn btn-category ${categoriaAtiva === cat ? 'active' : ''}`}
                  onClick={() => setCategoriaAtiva(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="search-container mb-4">
              <div className="input-group shadow-sm">
                <span className="input-group-text bg-white border-end-0 text-muted">
                  <i className="fas fa-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="O que você deseja comer hoje?"
                  value={termoInput}
                  onChange={(e) => setTermoInput(e.target.value)}
                />
              </div>
            </div>

            <h2>Escolha o seu pedido</h2>
            {loading ? (
              <div className="row">
                {[1, 2, 3, 4, 5, 6].map(i => <SkeletonCard key={i} />)}
              </div>
            ) : (
              <div className="row overflow-hidden">
                {produtosFiltrados.length === 0 ? (
                  <div className="col-12 text-center py-4">
                    <p className="text-muted">Nenhum produto encontrado para sua busca.</p>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {produtosFiltrados.map((produto) => (
                      <motion.div
                        key={produto.id}
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.2 }}
                        className="col-12 col-sm-6 col-md-4 mb-3"
                      >
                        <ProductCard 
                          produto={produto}
                          onAdd={adicionarAoCarrinho} 
                          isFavorite={favoritos.includes(produto.id)}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>
            )}
          </section>
        </div>

        <NameModal 
  show={showNameModal} 
  onSave={handleSaveName} 
/>

        <div className="col-12 col-md-4">
          <Cart
            items={carrinho}
            total={total}
            onIncrement={(id) => alterarQuantidade(id, 1)}
            onDecrement={(id) => alterarQuantidade(id, -1)}
            onUpdateObservation={atualizarObservacao}
            onRemove={removerItem}
            onSubmit={enviarPedido}
            disabled={loading}
          />
        </div>
      </div>
      
        {showConfirmModal && (
  <ConfirmModal
    show={showConfirmModal}
    title="Confirmar Pedido"
    message={`Deseja enviar seu pedido da Mesa ${mesa} no valor de ${formatPrice(total)}?`}
    onConfirm={confirmarEnvio} // Certifique-se que esta linha existe!
    onCancel={() => setShowConfirmModal(false)}
    loading={loading}
  />
)}

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 20 }}
            onClick={scrollToTop}
            className="btn btn-primary rounded-circle shadow-lg p-0"
            style={{
              position: 'fixed',
              bottom: '30px',
              right: '30px',
              width: '50px',
              height: '50px',
              zIndex: 1050,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <i className="fas fa-arrow-up"></i>
          </motion.button>
        )}
      </AnimatePresence>
    </>
    
  );
  
}

export default Menu;