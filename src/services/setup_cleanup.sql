-- 1. Garante que o Agendador de Eventos do MySQL esteja ativado
SET GLOBAL event_scheduler = ON;

-- 2. Criação das Tabelas Principais (Se não existirem)

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'user'
);

CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    icone_class VARCHAR(50) DEFAULT 'fa-utensils'
);

CREATE TABLE IF NOT EXISTS produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    preco DECIMAL(10, 2) NOT NULL,
    categoria VARCHAR(100),
    descricao TEXT,
    imagem VARCHAR(255),
    disponivel BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS favoritos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    produto_id INT NOT NULL,
    FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mesa INT NOT NULL,
    nome_cliente VARCHAR(100) DEFAULT 'Anônimo',
    total DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Pendente',
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (status),
    INDEX (mesa)
);

CREATE TABLE IF NOT EXISTS itens_pedido (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    produto_id INT NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    observacoes TEXT,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token TEXT NOT NULL,
    user_id INT NOT NULL,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Tabela para histórico de pedidos
CREATE TABLE IF NOT EXISTS pedidos_historico (
    id INT NOT NULL, -- Mantém o ID original para rastreabilidade
    mesa INT NOT NULL,
    nome_cliente VARCHAR(100),
    total DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    data_arquivamento TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Quando foi movido para o histórico
    PRIMARY KEY (id)
);

-- 5. Tabela para histórico de itens de pedidos
CREATE TABLE IF NOT EXISTS itens_pedido_historico (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    produto_id INT NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    observacoes TEXT,
    FOREIGN KEY (pedido_id) REFERENCES pedidos_historico(id) ON DELETE CASCADE
);

-- 5. Evento para limpeza de tokens (03:00 AM)
DROP EVENT IF EXISTS clean_expired_refresh_tokens;
CREATE EVENT clean_expired_refresh_tokens
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 3 HOUR)
COMMENT 'Remove tokens de refresh com mais de 7 dias de idade'
DO
  DELETE FROM refresh_tokens 
  WHERE data_criacao < NOW() - INTERVAL 7 DAY;

-- 6. Índices para performance de busca no cardápio
CREATE INDEX idx_produtos_categoria ON produtos(categoria);
CREATE INDEX idx_produtos_nome ON produtos(nome);

-- Garante que a coluna observacoes existe na tabela ativa
ALTER TABLE itens_pedido ADD COLUMN IF NOT EXISTS observacoes TEXT;
