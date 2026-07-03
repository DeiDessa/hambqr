-- ============================================================================
-- SCRIPT DE CORREÇÃO - ADICIONAR TABELAS E ÍNDICES FALTANTES
-- ============================================================================

-- 1. Verificar e corrigir tabela PEDIDOS (adicionar colunas faltantes)
ALTER TABLE pedidos 
ADD COLUMN IF NOT EXISTS mesa_id INT,
ADD COLUMN IF NOT EXISTS numero_pedido VARCHAR(20) UNIQUE,
ADD COLUMN IF NOT EXISTS confirmado_em TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS entregue_em TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS cancelado_em TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS prioridade ENUM('normal', 'urgente') DEFAULT 'normal',
CHANGE COLUMN status status ENUM('pendente', 'confirmado', 'em_preparacao', 'pronto', 'entregue', 'cancelado') DEFAULT 'pendente',
ADD COLUMN IF NOT EXISTS observacoes TEXT;

-- 2. Criar tabela MESAS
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

-- 3. Adicionar colunas faltantes em ITENS_PEDIDO
ALTER TABLE itens_pedido 
ADD COLUMN IF NOT EXISTS status_item ENUM('pendente', 'preparando', 'pronto', 'cancelado') DEFAULT 'pendente',
ADD COLUMN IF NOT EXISTS criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- 4. Criar tabela AUDIT_LOG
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
    
    INDEX idx_user_id (user_id),
    INDEX idx_tabela (tabela),
    INDEX idx_criado_em (criado_em),
    INDEX idx_acao (acao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rastreamento de todas as operações';

-- 5. Criar tabela VENDAS_DIARIAS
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

-- 6. Criar tabela PRODUTOS_RANKING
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

-- 7. Adicionar índices compostos em PEDIDOS
CREATE INDEX IF NOT EXISTS idx_pedidos_status_criacao ON pedidos(status, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_pedidos_mesa_status ON pedidos(mesa_id, status);

-- 8. Adicionar índices em ITENS_PEDIDO
CREATE INDEX IF NOT EXISTS idx_itens_pedido_status ON itens_pedido(pedido_id, status_item);

-- 9. Adicionar coluna categoria_id em PRODUTOS (se não existir)
ALTER TABLE produtos 
ADD COLUMN IF NOT EXISTS categoria_id INT,
ADD FOREIGN KEY IF NOT EXISTS fk_produtos_categoria (categoria_id) 
  REFERENCES categorias(id) ON DELETE RESTRICT;

-- 10. Melhorar tabela USUARIOS
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS email VARCHAR(120) UNIQUE,
ADD COLUMN IF NOT EXISTS name VARCHAR(255) DEFAULT 'Usuário',
ADD COLUMN IF NOT EXISTS ativo BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS ultimo_login TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS role ENUM('admin', 'user', 'waiter', 'kitchen') DEFAULT 'user',
CHANGE COLUMN username username VARCHAR(50) UNIQUE NOT NULL;

-- 11. Melhorar tabela REFRESH_TOKENS
ALTER TABLE refresh_tokens 
CHANGE COLUMN data_criacao criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS expira_em TIMESTAMP NOT NULL DEFAULT (DATE_ADD(NOW(), INTERVAL 7 DAY)),
ADD COLUMN IF NOT EXISTS revogado_em TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS ip_address VARCHAR(45),
ADD COLUMN IF NOT EXISTS user_agent VARCHAR(500);

-- 12. Adicionar índices em REFRESH_TOKENS
CREATE INDEX IF NOT EXISTS idx_refresh_expira ON refresh_tokens(expira_em);
CREATE INDEX IF NOT EXISTS idx_refresh_revogado ON refresh_tokens(revogado_em);

-- 13. Melhorar tabela CATEGORIAS
ALTER TABLE categorias 
ADD COLUMN IF NOT EXISTS descricao TEXT,
ADD COLUMN IF NOT EXISTS ordem INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS ativa BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS criada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS atualizada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- 14. Melhorar tabela PRODUTOS
ALTER TABLE produtos 
ADD COLUMN IF NOT EXISTS ordem INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS tempo_preparacao INT DEFAULT 15 COMMENT 'Tempo em minutos',
ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- 15. Inserir MESAS padrão (se vazias)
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

-- 16. Inserir ADMIN padrão (se não existir)
INSERT IGNORE INTO users (username, email, password, name, role) VALUES
('admin', 'admin@hamburgaria.local', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36P4/TVm', 'Administrador', 'admin');

-- 17. Inserir CATEGORIAS padrão (se vazias)
INSERT IGNORE INTO categorias (nome, descricao, icone_class, ordem) VALUES
('Burgers', 'Hambúrgueres caseiros', 'fa-hamburger', 1),
('Acompanhamentos', 'Batatas fritas, anéis de cebola, etc.', 'fa-utensils', 2),
('Bebidas', 'Bebidas frias e quentes', 'fa-glass-cheers', 3),
('Sobremesas', 'Doces e gelados', 'fa-ice-cream', 4);

-- ============================================================================
-- VERIFICAÇÃO FINAL
-- ============================================================================

SELECT '✅ Base de dados atualizada com sucesso!' AS status;
SHOW TABLES;
