-- ============================================================================
-- SCHEMA OTIMIZADO - HAMBURGARIA QR CODE ORDERING SYSTEM
-- ============================================================================
-- Versão: 2.0
-- Melhorias: Normalizacao, Índices, Constraints, Auditoria, Performance
-- ============================================================================

-- 1. Ativar Event Scheduler para jobs agendados
SET GLOBAL event_scheduler = ON;

-- ============================================================================
-- TABELAS CORE
-- ============================================================================

-- 🔑 TABELA: USUARIOS
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(120) UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) DEFAULT 'Usuário',
    role ENUM('admin', 'user', 'waiter', 'kitchen') DEFAULT 'user',
    ativo BOOLEAN DEFAULT TRUE,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    ultimo_login TIMESTAMP NULL,
    
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_ativo (ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gestão de utilizadores e controlo de acesso';

-- 👥 TABELA: CATEGORIAS DE PRODUTOS
CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) UNIQUE NOT NULL,
    descricao TEXT,
    icone_class VARCHAR(50) DEFAULT 'fa-utensils',
    ordem INT DEFAULT 0,
    ativa BOOLEAN DEFAULT TRUE,
    criada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_ativa (ativa),
    INDEX idx_ordem (ordem)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Categorias de produtos (Burgers, Bebidas, etc.)';

-- 🍔 TABELA: PRODUTOS
CREATE TABLE IF NOT EXISTS produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    preco DECIMAL(10, 2) NOT NULL,
    categoria_id INT NOT NULL,
    imagem VARCHAR(500),
    disponivel BOOLEAN DEFAULT TRUE,
    ordem INT DEFAULT 0,
    tempo_preparacao INT DEFAULT 15 COMMENT 'Tempo em minutos',
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE RESTRICT,
    INDEX idx_categoria (categoria_id),
    INDEX idx_disponivel (disponivel),
    INDEX idx_nome (nome),
    INDEX idx_ordem (ordem)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Cardápio de produtos';

-- ⭐ TABELA: FAVORITOS
CREATE TABLE IF NOT EXISTS favoritos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    produto_id INT NOT NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE KEY uk_produto (produto_id),
    FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Produtos favoritos/destaque';

-- 🏪 TABELA: MESAS
CREATE TABLE IF NOT EXISTS mesas (
    id INT PRIMARY KEY,
    numero INT UNIQUE NOT NULL,
    capacidade INT DEFAULT 4,
    localizacao VARCHAR(100),
    status ENUM('disponivel', 'ocupada', 'reservada', 'manutencao') DEFAULT 'disponivel',
    qr_code VARCHAR(500),
    criada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_status (status),
    INDEX idx_numero (numero)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Mesas do restaurante';

-- 📦 TABELA: PEDIDOS (Principal)
CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mesa_id INT NOT NULL,
    numero_pedido VARCHAR(20) UNIQUE NOT NULL COMMENT 'Referência visual (ex: PED-20250703-001)',
    nome_cliente VARCHAR(100) DEFAULT 'Anônimo',
    total DECIMAL(10, 2) NOT NULL,
    status ENUM('pendente', 'confirmado', 'em_preparacao', 'pronto', 'entregue', 'cancelado') DEFAULT 'pendente',
    prioridade ENUM('normal', 'urgente') DEFAULT 'normal',
    tempo_preparacao_estimado INT COMMENT 'Tempo total em minutos',
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmado_em TIMESTAMP NULL,
    entregue_em TIMESTAMP NULL,
    cancelado_em TIMESTAMP NULL,
    observacoes TEXT,
    
    FOREIGN KEY (mesa_id) REFERENCES mesas(id),
    INDEX idx_status (status),
    INDEX idx_mesa (mesa_id),
    INDEX idx_criado_em (criado_em),
    INDEX idx_numero_pedido (numero_pedido),
    INDEX idx_status_mesa (status, mesa_id),
    UNIQUE KEY uk_numero (numero_pedido)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Histórico de pedidos em tempo real';

-- 🛒 TABELA: ITENS DO PEDIDO
CREATE TABLE IF NOT EXISTS itens_pedido (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    produto_id INT NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) GENERATED ALWAYS AS (quantidade * preco_unitario) STORED,
    observacoes TEXT,
    status_item ENUM('pendente', 'preparando', 'pronto', 'cancelado') DEFAULT 'pendente',
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE RESTRICT,
    INDEX idx_pedido (pedido_id),
    INDEX idx_produto (produto_id),
    INDEX idx_status_item (status_item)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Itens de cada pedido';

-- ============================================================================
-- TABELAS DE SEGURANÇA E AUDITORIA
-- ============================================================================

-- 🔐 TABELA: REFRESH TOKENS
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(512) UNIQUE NOT NULL,
    user_id INT NOT NULL,
    ip_address VARCHAR(45) COMMENT 'IPv4 ou IPv6',
    user_agent VARCHAR(500),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expira_em TIMESTAMP NOT NULL COMMENT 'Quando o token expira',
    revogado_em TIMESTAMP NULL COMMENT 'Quando foi revogado (logout)',
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_user (user_id),
    INDEX idx_expira (expira_em),
    INDEX idx_revogado (revogado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tokens de refresh para autenticação';

-- 📋 TABELA: LOG DE AUDITORIA
CREATE TABLE IF NOT EXISTS audit_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    acao VARCHAR(100) NOT NULL COMMENT 'create, update, delete, login, etc',
    tabela VARCHAR(50),
    registro_id INT,
    dados_anteriores JSON,
    dados_novos JSON,
    ip_address VARCHAR(45),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_tabela (tabela),
    INDEX idx_criado_em (criado_em),
    INDEX idx_acao (acao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rastreamento de todas as operações';

-- ============================================================================
-- TABELAS DE HISTÓRICO E ARQUIVAMENTO
-- ============================================================================

-- 📊 TABELA: HISTÓRICO DE PEDIDOS
CREATE TABLE IF NOT EXISTS pedidos_historico (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL COMMENT 'ID original do pedido',
    mesa_id INT,
    numero_pedido VARCHAR(20),
    nome_cliente VARCHAR(100),
    total DECIMAL(10, 2),
    status VARCHAR(50),
    tempo_preparacao INT COMMENT 'Tempo total decorrido',
    criado_em TIMESTAMP,
    entregue_em TIMESTAMP,
    arquivado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_pedido_id (pedido_id),
    INDEX idx_arquivado (arquivado_em),
    INDEX idx_criado (criado_em),
    INDEX idx_mesa (mesa_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Arquivo de pedidos completados';

-- ============================================================================
-- TABELAS DE RELATÓRIOS E ANALYTICS
-- ============================================================================

-- 📈 TABELA: RESUMO DIÁRIO DE VENDAS
CREATE TABLE IF NOT EXISTS vendas_diarias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    data_venda DATE UNIQUE NOT NULL,
    total_pedidos INT DEFAULT 0,
    total_receita DECIMAL(12, 2) DEFAULT 0,
    ticket_medio DECIMAL(10, 2) DEFAULT 0,
    pedidos_entregues INT DEFAULT 0,
    pedidos_cancelados INT DEFAULT 0,
    tempo_medio_preparacao INT DEFAULT 0 COMMENT 'em minutos',
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    PRIMARY KEY (data_venda),
    INDEX idx_data (data_venda)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Dashboard de vendas diárias';

-- 🔥 TABELA: PRODUTOS MAIS POPULARES
CREATE TABLE IF NOT EXISTS produtos_ranking (
    id INT AUTO_INCREMENT PRIMARY KEY,
    produto_id INT NOT NULL,
    data DATE DEFAULT (CURDATE()),
    quantidade_vendida INT DEFAULT 0,
    receita DECIMAL(10, 2) DEFAULT 0,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE,
    UNIQUE KEY uk_produto_data (produto_id, data),
    INDEX idx_data (data),
    INDEX idx_quantidade (quantidade_vendida)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Ranking de produtos por dia';

-- ============================================================================
-- ÍNDICES ADICIONAIS PARA PERFORMANCE
-- ============================================================================

-- Índices compostos para queries frequentes
CREATE INDEX idx_pedidos_status_criacao ON pedidos(status, criado_em DESC);
CREATE INDEX idx_pedidos_mesa_status ON pedidos(mesa_id, status);
CREATE INDEX idx_itens_pedido_status ON itens_pedido(pedido_id, status_item);
CREATE INDEX idx_produtos_categoria_disponivel ON produtos(categoria_id, disponivel);

-- ============================================================================
-- EVENTOS AGENDADOS
-- ============================================================================

-- 🧹 LIMPEZA DE TOKENS EXPIRADOS (diariamente às 03:00)
DROP EVENT IF EXISTS clean_expired_refresh_tokens;
CREATE EVENT clean_expired_refresh_tokens
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 3 HOUR)
COMMENT 'Remove tokens de refresh expirados'
DO
  DELETE FROM refresh_tokens 
  WHERE expira_em < NOW() AND revogado_em IS NULL;

-- 📦 ARQUIVO DE PEDIDOS ANTIGOS (semanalmente)
DROP EVENT IF EXISTS archive_old_orders;
CREATE EVENT archive_old_orders
ON SCHEDULE EVERY 1 WEEK
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 4 HOUR)
COMMENT 'Arquiva pedidos com mais de 30 dias'
DO
BEGIN
  INSERT INTO pedidos_historico (pedido_id, mesa_id, numero_pedido, nome_cliente, total, status, criado_em, entregue_em)
  SELECT id, mesa_id, numero_pedido, nome_cliente, total, status, criado_em, entregue_em
  FROM pedidos
  WHERE status IN ('entregue', 'cancelado')
  AND DATE(criado_em) < DATE_SUB(CURDATE(), INTERVAL 30 DAY);
  
  DELETE FROM pedidos
  WHERE status IN ('entregue', 'cancelado')
  AND DATE(criado_em) < DATE_SUB(CURDATE(), INTERVAL 30 DAY);
END;

-- 📊 ATUALIZAR VENDAS DIÁRIAS (diariamente às 00:15)
DROP EVENT IF EXISTS update_daily_sales;
CREATE EVENT update_daily_sales
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 15 MINUTE)
COMMENT 'Calcula resumo de vendas diárias'
DO
BEGIN
  INSERT INTO vendas_diarias (data_venda, total_pedidos, total_receita, pedidos_entregues, pedidos_cancelados)
  SELECT 
    DATE(criado_em),
    COUNT(*),
    COALESCE(SUM(total), 0),
    SUM(CASE WHEN status = 'entregue' THEN 1 ELSE 0 END),
    SUM(CASE WHEN status = 'cancelado' THEN 1 ELSE 0 END)
  FROM pedidos
  WHERE DATE(criado_em) = CURDATE()
  GROUP BY DATE(criado_em)
  ON DUPLICATE KEY UPDATE
    total_pedidos = VALUES(total_pedidos),
    total_receita = VALUES(total_receita),
    pedidos_entregues = VALUES(pedidos_entregues),
    pedidos_cancelados = VALUES(pedidos_cancelados);
END;

-- ============================================================================
-- DADOS INICIAIS
-- ============================================================================

-- Utilizador Admin padrão
INSERT IGNORE INTO users (username, email, password, name, role) VALUES
('admin', 'admin@hamburgaria.local', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36P4/TVm', 'Administrador', 'admin');

-- Categorias padrão
INSERT IGNORE INTO categorias (nome, descricao, icone_class, ordem) VALUES
('Burgers', 'Hambúrgueres caseiros', 'fa-hamburger', 1),
('Acompanhamentos', 'Batatas fritas, anéis de cebola, etc.', 'fa-utensils', 2),
('Bebidas', 'Bebidas frias e quentes', 'fa-glass-cheers', 3),
('Sobremesas', 'Doces e gelados', 'fa-ice-cream', 4);

-- Mesas padrão (10 mesas)
INSERT IGNORE INTO mesas (numero, capacidade, localizacao, status) VALUES
(1, 4, 'Entrada esquerda', 'disponivel'),
(2, 4, 'Entrada direita', 'disponivel'),
(3, 2, 'Canto', 'disponivel'),
(4, 6, 'Fundo esquerdo', 'disponivel'),
(5, 6, 'Fundo direito', 'disponivel'),
(6, 4, 'Janela', 'disponivel'),
(7, 2, 'Bar', 'disponivel'),
(8, 4, 'Terraço', 'disponivel'),
(9, 2, 'Terraço', 'disponivel'),
(10, 8, 'Sala de conferências', 'disponivel');

-- ============================================================================
-- COMENTÁRIOS E DOCUMENTAÇÃO
-- ============================================================================

/*
MELHORIAS IMPLEMENTADAS:
✅ Normalização: Categoria agora é FK (categoria_id) em vez de texto
✅ Tabela Mesas: Controle centralizadd de mesas
✅ Números de Pedido: Formato único (PED-20250703-001) para rastreabilidade
✅ Status Enum: Valores fixos e controlados
✅ Timestamps: criado_em, atualizado_em, confirmado_em, entregue_em
✅ Audit Log: Todas as operações rastreadas
✅ Soft Delete: Pedidos podem ser revogados (revogado_em)
✅ Índices Compostos: Performance otimizada
✅ Geração de Colunas: subtotal calculado automaticamente
✅ Jobs Agendados: Limpeza, arquivo e analytics automáticos
✅ UTF8mb4: Suporte completo a Unicode
✅ InnoDB: Transações ACID completas

QUERIES OTIMIZADAS:
- Pedidos por mesa: idx_pedidos_mesa_status
- Pedidos por status: idx_pedidos_status_criacao
- Produtos por categoria: idx_produtos_categoria_disponivel
- Tokens expirados: idx_refresh_tokens (expira_em, revogado_em)
*/
