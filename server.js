import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mysql from 'mysql2/promise';
import cors from 'cors';
import dotenv from 'dotenv';
import winston from 'winston';
import multer from 'multer'; // Import multer
import path from 'path';    // Import path module
import fs from 'fs';        // Import fs module
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import DailyRotateFile from 'winston-daily-rotate-file';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!process.env.JWT_SECRET) {
    console.error("FATAL: JWT_SECRET não definida no arquivo .env");
    process.exit(1);
}
if (!process.env.REFRESH_SECRET) {
    console.error("FATAL: REFRESH_SECRET não definida no arquivo .env");
    process.exit(1);
}
const REFRESH_SECRET = process.env.REFRESH_SECRET;

// Validação básica de variáveis do banco de dados
const requiredEnv = ['DB_HOST', 'DB_USER', 'DB_NAME'];
requiredEnv.forEach(env => {
    if (!process.env[env]) {
        console.error(`FATAL: Variável de ambiente ${env} não definida.`);
        process.exit(1);
    }
});













const PORT = process.env.PORT || 3000;

const FRONTEND_URL = process.env.FRONTEND_URL;

const allowedOrigins = [
    FRONTEND_URL,
    'http://localhost:5173',
    'http://192.168.183.171:5173'
].filter(Boolean);

const app = express();

const httpServer = createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        credentials: true
    }
});

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Origem bloqueada pelo CORS'));
        }
    },
    credentials: true
}));















app.use(express.json());


// --- ROTA DE DIAGNÓSTICO (Prioridade máxima) ---
// Se vir uma tela branca no navegador, verifique se não existe um 'index.html' 
// dentro da pasta 'public' que esteja vazio ou corrompido.
app.get('/', (req, res) => {
    res.send(`
        <div style="font-family: sans-serif; text-align: center; margin-top: 50px; color: #2b2a28;">
            <h1 style="color: #0056b3;">🚀 API Hamburgaria Rodando!</h1>
            <hr style="max-width: 400px; border: 1px solid #eee;">
            <p>O servidor está ativo na porta <strong>${PORT}</strong>.</p>
            <p>Para ver o cardápio, aceda ao Frontend: <a href="http://localhost:5173" style="color: #0056b3; font-weight: bold;">http://localhost:5173</a></p>
            <div style="margin-top: 20px; padding: 10px; background: #f8f9fa; display: inline-block; border-radius: 8px; border: 1px solid #dee2e6;">
                <small>Status da Base de Dados: <span id="db-status">Verificando...</span></small>
            </div>
            <script>
                fetch('/api/produtos').then(r => {
                    document.getElementById('db-status').innerText = r.ok ? '✅ Ligado' : '❌ Erro na API';
                    document.getElementById('db-status').style.color = r.ok ? 'green' : 'red';
                }).catch(() => {
                    document.getElementById('db-status').innerText = '❌ Desligado';
                    document.getElementById('db-status').style.color = 'red';
                });
            </script>
        </div>
    `);
});

app.use(express.static('public'));

const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    defaultMeta: { 
        service: 'hamburgaria-api', 
        version: '0.1.0', 
        pid: process.pid 
    },
    transports: [
        // Arquivo para logs GERAIS (info, warn, error)
        new DailyRotateFile({
            filename: 'logs/combined-%DATE%.log',
            datePattern: 'YYYY-MM-DD',
            zippedArchive: true,
            maxSize: '20m',
            maxFiles: '14d'
        }),
        // Arquivo exclusivo para ERROS
        new DailyRotateFile({
            filename: 'logs/error-%DATE%.log',
            datePattern: 'YYYY-MM-DD',
            level: 'error', // Filtra apenas erros
            zippedArchive: true,
            maxSize: '20m',
            maxFiles: '30d' // Geralmente guardamos logs de erro por mais tempo
        }),
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            )
        })
    ]
});

io.on('connection', (socket) => {
    logger.info(`Socket conectado: ${socket.id}`);

    socket.on('join_mesa', (mesa) => {
        if (!mesa) return;
        const roomName = `mesa_${mesa}`;
        socket.join(roomName);
        logger.info(`Socket ${socket.id} entrou na sala ${roomName}`);
    });

    socket.on('join_admin', () => {
        socket.join('admin_room');
        logger.info(`Socket ${socket.id} entrou na sala administrativa.`);
    });

    socket.on('disconnect', (reason) => {
        logger.info(`Socket desconectado: ${socket.id}. Motivo: ${reason}`);
    });
});

const JWT_SECRET = process.env.JWT_SECRET;

// --- MIDDLEWARE DE AUTENTICAÇÃO ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) return res.status(401).json({ error: 'Acesso negado. Faça login primeiro.' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Token inválido ou expirado.' });
        req.user = user;
        next();
    });
};

// Middleware para verificar se o usuário é admin
const authorizeAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Acesso negado. Apenas administradores podem realizar esta ação.' });
    }
};

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
};

const pool = mysql.createPool(dbConfig);

const ensureDatabaseSchema = async () => {
    const connection = await pool.getConnection();

    try {
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) DEFAULT 'Usuário',
                username VARCHAR(255) NOT NULL UNIQUE,
                email VARCHAR(255) UNIQUE,
                password VARCHAR(255) NOT NULL,
                role ENUM('admin', 'user') DEFAULT 'user'
            )
        `);

        // Verifica e adiciona colunas ausentes na tabela 'users' se necessário
        const [usersColumns] = await connection.query(
            `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'`,
            [dbConfig.database]
        );
        const columnNames = usersColumns.map(c => c.COLUMN_NAME);
        
        await connection.query(`
CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mesa INT NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Pendente',
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

await connection.query(`
CREATE TABLE IF NOT EXISTS produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255),
    preco DECIMAL(10,2),
    categoria VARCHAR(100),
    descricao TEXT,
    imagem TEXT,
    disponivel BOOLEAN DEFAULT TRUE
)
`);

await connection.query(`
CREATE TABLE IF NOT EXISTS itens_pedido (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT,
    produto_id INT,
    quantidade INT,
    preco_unitario DECIMAL(10,2),

    FOREIGN KEY (pedido_id)
        REFERENCES pedidos(id)
        ON DELETE CASCADE,

    FOREIGN KEY (produto_id)
        REFERENCES produtos(id)
)
`);

await connection.query(`
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,

    token VARCHAR(512) NOT NULL,

    user_id INT NOT NULL,

    created_at TIMESTAMP
    DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_refresh_token (token),

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
)
`);

await connection.query(`
CREATE TABLE IF NOT EXISTS favoritos (
    produto_id INT PRIMARY KEY
)
`);
        if (!columnNames.includes('name')) {
            await connection.query('ALTER TABLE users ADD COLUMN name VARCHAR(255) DEFAULT "Usuário"');
        }
        if (!columnNames.includes('email')) {
            await connection.query('ALTER TABLE users ADD COLUMN email VARCHAR(255) UNIQUE');
        }

        await connection.query(`
            CREATE TABLE IF NOT EXISTS categorias (
                id INT AUTO_INCREMENT PRIMARY KEY,
                nome VARCHAR(100) NOT NULL UNIQUE,
                icone_class VARCHAR(50) DEFAULT 'fa-utensils'
            )
        `);

        // Verifica e adiciona a coluna 'nome_cliente' na tabela 'pedidos' se não existir
        const [pedidosColumns] = await connection.query(
            `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'pedidos' AND COLUMN_NAME = 'nome_cliente'`,
            [dbConfig.database]
        );
        if (pedidosColumns[0].count === 0) {
            await connection.query('ALTER TABLE pedidos ADD COLUMN nome_cliente VARCHAR(100) DEFAULT "Anônimo"');
        }

        // Verifica e adiciona a coluna 'observacoes' na tabela 'itens_pedido' se não existir
        const [itensPedidoColumns] = await connection.query(
            `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'itens_pedido' AND COLUMN_NAME = 'observacoes'`,
            [dbConfig.database]
        );
        if (itensPedidoColumns[0].count === 0) {
            await connection.query('ALTER TABLE itens_pedido ADD COLUMN observacoes TEXT');
        }

        await connection.query(`
            CREATE TABLE IF NOT EXISTS pedidos_historico (
                id INT NOT NULL,
                mesa INT NOT NULL,
                nome_cliente VARCHAR(100),
                total DECIMAL(10, 2) NOT NULL,
                status VARCHAR(50) NOT NULL,
                data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                data_arquivamento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id)
            )
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS itens_pedido_historico (
                id INT AUTO_INCREMENT PRIMARY KEY,
                pedido_id INT NOT NULL,
                produto_id INT NOT NULL,
                quantidade INT NOT NULL,
                preco_unitario DECIMAL(10, 2) NOT NULL,
                observacoes TEXT,
                FOREIGN KEY (pedido_id) REFERENCES pedidos_historico(id) ON DELETE CASCADE
            )
        `);

        // Verifica e cria o índice 'idx_pedidos_historico_data_arquivamento' se não existir
        const [idxPedidosHistorico] = await connection.query(
            `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'pedidos_historico' AND INDEX_NAME = 'idx_pedidos_historico_data_arquivamento'`,
            [dbConfig.database]
        );
        if (idxPedidosHistorico[0].count === 0) {
            await connection.query('CREATE INDEX idx_pedidos_historico_data_arquivamento ON pedidos_historico (data_arquivamento)');
        }

        // Verifica e cria o índice 'idx_produtos_categoria' se não existir
        const [idxProdutosCategoria] = await connection.query(
            `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'produtos' AND INDEX_NAME = 'idx_produtos_categoria'`,
            [dbConfig.database]
        );
        if (idxProdutosCategoria[0].count === 0) {
            await connection.query('CREATE INDEX idx_produtos_categoria ON produtos (categoria)');
        }

        // Verifica e cria o índice 'idx_produtos_nome' se não existir
        const [idxProdutosNome] = await connection.query(
            `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'produtos' AND INDEX_NAME = 'idx_produtos_nome'`,
            [dbConfig.database]
        );
        if (idxProdutosNome[0].count === 0) {
            await connection.query('CREATE INDEX idx_produtos_nome ON produtos (nome)');
        }

        // Garantir que a tabela refresh_tokens tem o índice necessário e tipo correto
        const [refreshTokenColumns] = await connection.query(
            `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'refresh_tokens' AND COLUMN_NAME = 'token'`,
            [dbConfig.database]
        );

        if (refreshTokenColumns.length > 0 && refreshTokenColumns[0].COLUMN_TYPE.includes('text')) {
            // Converte de TEXT para VARCHAR para permitir indexação eficiente
            await connection.query('ALTER TABLE refresh_tokens MODIFY COLUMN token VARCHAR(512) NOT NULL');
        }

        const [idxRefresh] = await connection.query(
            `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'refresh_tokens' AND INDEX_NAME = 'idx_refresh_token'`,
            [dbConfig.database]
        );
        if (idxRefresh[0].count === 0) {
            await connection.query('CREATE INDEX idx_refresh_token ON refresh_tokens (token)');
        }

    } finally {
        connection.release();
    }
};

const ensureSeedData = async () => {
    const connection = await pool.getConnection();

    try {
        const [[userCountRow]] = await connection.query('SELECT COUNT(*) AS total FROM users');
        if (Number(userCountRow.total) === 0) {
            const adminPassword = await bcrypt.hash('admin12345', 10);
            
            await connection.query(
                'INSERT INTO users (name, username, email, password, role) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)',
                [
                    'admin', 'admin', 'admin@localhost.com', adminPassword, 'admin',
                    
                ]
            );
        }

        const [[categoryCountRow]] = await connection.query('SELECT COUNT(*) AS total FROM categorias');
        if (Number(categoryCountRow.total) === 0) {
            await connection.query('INSERT INTO categorias (nome, icone_class) VALUES (?, ?), (?, ?), (?, ?)',
                ['Burgers', 'fa-hamburger', 'Acompanhamentos', 'fa-utensils', 'Bebidas', 'fa-glass-cheers']);
        }

      
    } finally {
        connection.release();
    }
};

// --- MULTER CONFIGURATION FOR IMAGE UPLOADS ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = 'public/uploads'; // Images will be stored here
        // Ensure the directory exists
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // Limite de 5MB para evitar DoS
    fileFilter: (req, file, cb) => {
        // Aceita apenas formatos de imagem comuns
        const filetypes = /jpeg|jpg|png|webp|gif/;
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = filetypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Apenas imagens (jpeg, jpg, png, webp, gif) são permitidas!'));
    }
});

// await ensureSeedData();
// --- TESTE DE CONEXÃO COM BANCO DE DADOS NO ARRANQUE ---
(async () => {
    try {
        const connection = await pool.getConnection();
        console.log('✅ [DATABASE] Conexão MySQL estabelecida com sucesso!');
        connection.release();

        await ensureDatabaseSchema();
        
        console.log('✅ [DATABASE] Migração e bootstrap de dados executados com sucesso.');
    } catch (err) {
        console.error('\n❌ [ERRO CRÍTICO] Falha ao conectar ao MySQL!');
        console.error('👉 Verifique se o Laragon (MySQL) está INICIADO.');
        console.error('👉 Verifique se a base de dados "hamburgaria_qr" existe.');
        console.error('Erro detalhado:', err.message, '\n');
    }
})();

// --- AUTH ---
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
        const user = users[0];

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
        }

        const payload = { id: user.id, username: user.username, role: user.role };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' }); // Token de acesso curto
        const refreshToken = jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' }); // Token de refresh longo

        // Persiste o Refresh Token para permitir invalidação no Logout
        await pool.query('INSERT INTO refresh_tokens (token, user_id) VALUES (?, ?)', [refreshToken, user.id]);

        res.json({ token, refreshToken, user: { username: user.username, role: user.role } });
    } catch (err) {
        logger.error('Login error:', err);
        res.status(500).json({ error: 'Erro interno ao processar login' });
    }
});

// --- REFRESH TOKEN ---
app.post('/api/auth/refresh', async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ error: 'Refresh Token não fornecido.' });

    try {
        // 1. Verifica se o token ainda consta como ativo no banco de dados
        const [rows] = await pool.query('SELECT * FROM refresh_tokens WHERE token = ?', [refreshToken]);
        if (rows.length === 0) return res.status(403).json({ error: 'Sessão encerrada ou token inválido.' });

        // 2. Valida a assinatura do JWT
        const user = jwt.verify(refreshToken, REFRESH_SECRET);
        const payload = { id: user.id, username: user.username, role: user.role };
        
        const newToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
        const newRefreshToken = jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });

        // 3. Rotação de Token: Apaga o antigo e insere o novo (Melhora a segurança)
        await pool.query('DELETE FROM refresh_tokens WHERE token = ?', [refreshToken]);
        await pool.query('INSERT INTO refresh_tokens (token, user_id) VALUES (?, ?)', [newRefreshToken, user.id]);

        res.json({ token: newToken, refreshToken: newRefreshToken });
    } catch (err) {
        // Se o token estiver expirado ou inválido, removemos qualquer rastro dele
        await pool.query('DELETE FROM refresh_tokens WHERE token = ?', [refreshToken]);
        res.status(403).json({ error: 'Falha na renovação da sessão.' });
    }
});

// --- LOGOUT ---
app.post('/api/auth/logout', async (req, res) => {
    const { refreshToken } = req.body;
    try {
        // Remove o token do banco, invalidando-o permanentemente
        await pool.query('DELETE FROM refresh_tokens WHERE token = ?', [refreshToken]);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: 'Erro ao processar logout' });
    }
});

// --- UPLOAD (Protegido) ---
app.post('/api/upload/product-image', authenticateToken, authorizeAdmin, upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Nenhuma imagem enviada.' });
    res.json({ imageUrl: `/uploads/${req.file.filename}` }); // Return path relative to public folder
});

// --- PRODUTOS ---
app.get('/api/produtos', async (req, res, next) => {
    const { categoria, nome } = req.query;
    try {
        let query = 'SELECT * FROM produtos';
        let params = [];
        let conditions = [];

        // Só mostra produtos indisponíveis se for um Admin autenticado
        const authHeader = req.headers['authorization'];
        let isAdmin = false;
        if (authHeader) {
            const token = authHeader.split(' ')[1];
            try {
                const decoded = jwt.verify(token, JWT_SECRET);
                if (decoded.role === 'admin') isAdmin = true;
            } catch (err) { /* Token inválido, segue como não-admin */ }
        }

        if (!isAdmin) {
            conditions.push('disponivel = 1');
        }

        if (categoria && categoria !== 'Todos') {
            conditions.push('categoria = ?');
            params.push(categoria);
        }

        if (nome) {
            conditions.push('nome LIKE ?');
            params.push(`%${nome}%`);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }







        
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        logger.error('Error fetching products:', err);
        res.status(500).json({ error: 'Erro ao buscar produtos' });
    }
});

app.post('/api/produtos', authenticateToken, authorizeAdmin, async (req, res) => {
    const { nome, preco, categoria, descricao, imagem, disponivel } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO produtos (nome, preco, categoria, descricao, imagem, disponivel) VALUES (?, ?, ?, ?, ?, ?)',
            [nome, preco, categoria, descricao, imagem, disponivel !== undefined ? disponivel : 1]
        );
        res.status(201).json({ id: result.insertId, ...req.body });
    } catch (err) {
        logger.error('Error adding product:', err);
        res.status(500).json({ error: 'Erro ao adicionar produto' });
    }
});

app.delete('/api/produtos/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        // First, get the image file name for deletion
        const [product] = await pool.query('SELECT imagem FROM produtos WHERE id = ?', [req.params.id]);
        if (product.length > 0 && product[0].imagem && !product[0].imagem.startsWith('http')) {
            const relativePath = product[0].imagem.startsWith('/') ? product[0].imagem.substring(1) : product[0].imagem;
            const imagePath = path.join(__dirname, 'public', relativePath);
            
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath); // Delete the physical file
                logger.info(`Ficheiro removido: ${imagePath}`);
            }
        }
        await pool.query('DELETE FROM produtos WHERE id = ?', [req.params.id]);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: 'Erro ao excluir produto' });
    }
});

app.patch('/api/produtos/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    const { nome, preco, categoria, descricao, imagem, disponivel } = req.body;
    const productId = req.params.id;
    try {
        const [result] = await pool.query(
            // Antes de atualizar, verifica se há uma nova imagem e se a antiga precisa ser removida
            'SELECT imagem FROM produtos WHERE id = ?',
            [productId]
        );
        const oldProduct = result[0];

        if (oldProduct && oldProduct.imagem && imagem && oldProduct.imagem !== imagem && !oldProduct.imagem.startsWith('http')) {
            const relativePath = oldProduct.imagem.startsWith('/') ? oldProduct.imagem.substring(1) : oldProduct.imagem;
            const oldImagePath = path.join(__dirname, 'public', relativePath);
            
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
                logger.info(`Ficheiro de imagem antigo removido: ${oldImagePath}`);
            }
        }

        // Agora, atualiza o produto na base de dados
        const [updateResult] = await pool.query(
            'UPDATE produtos SET nome = ?, preco = ?, categoria = ?, descricao = ?, imagem = ?, disponivel = ? WHERE id = ?',
            [nome, preco, categoria, descricao, imagem, disponivel, productId]
        );
        if (updateResult.affectedRows === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }
        res.json({ message: 'Produto atualizado com sucesso.' });
    } catch (err) {
        logger.error({
            type: 'PRODUCT_UPDATE_ERROR',
            message: 'Erro ao atualizar produto.',
            productId: productId, requestBody: req.body, error: err.message, stack: err.stack
        });
        res.status(500).json({ error: 'Erro ao atualizar produto' });
    }
});

// --- ADMIN: GESTÃO DE UTILIZADORES ---
app.get('/api/admin/users', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const [users] = await pool.query('SELECT id, username, role FROM users');
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao buscar utilizadores' });
    }
});

// --- CATEGORIAS ---
app.get('/api/categorias', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM categorias ORDER BY nome');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao buscar categorias' });
    }
});

app.post('/api/categorias', authenticateToken, authorizeAdmin, async (req, res) => {
    const { nome, icone_class } = req.body;

    if (!nome || !nome.trim()) {
        return res.status(400).json({ error: 'O nome da categoria é obrigatório.' });
    }

    try {
        // Verifica se já existe uma categoria com este nome
        const [existing] = await pool.query('SELECT id FROM categorias WHERE nome = ?', [nome.trim()]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Já existe uma categoria com este nome.' });
        }

        const [result] = await pool.query(
            'INSERT INTO categorias (nome, icone_class) VALUES (?, ?)',
            [nome.trim(), icone_class || 'fa-utensils']
        );

        res.status(201).json({ id: result.insertId, nome: nome.trim(), icone_class: icone_class || 'fa-utensils' });
    } catch (err) {
        logger.error('Error adding category:', err);
        res.status(500).json({ error: 'Erro ao adicionar categoria' });
    }
});

app.patch('/api/categorias/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    const { nome, icone_class } = req.body;

    if (!nome || !nome.trim()) {
        return res.status(400).json({ error: 'O nome da categoria é obrigatório.' });
    }

    try {
        // Verifica se o novo nome já está em uso por outra categoria
        const [existing] = await pool.query('SELECT id FROM categorias WHERE nome = ? AND id != ?', [nome.trim(), req.params.id]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Já existe outra categoria com este nome.' });
        }

        const [result] = await pool.query(
            'UPDATE categorias SET nome = ?, icone_class = ? WHERE id = ?',
            [nome.trim(), icone_class || 'fa-utensils', req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada.' });
        }

        res.json({ message: 'Categoria atualizada com sucesso.' });
    } catch (err) {
        logger.error('Error updating category:', err);
        res.status(500).json({ error: 'Erro ao atualizar categoria' });
    }
});

app.delete('/api/categorias/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        // 1. Obter o nome da categoria antes de apagar
        const [catRow] = await pool.query('SELECT nome FROM categorias WHERE id = ?', [req.params.id]);
        if (catRow.length === 0) return res.status(404).json({ error: 'Categoria não encontrada.' });
        
        const nomeCategoria = catRow[0].nome;

        // 2. Verificar se existem produtos associados
        const [products] = await pool.query('SELECT id FROM produtos WHERE categoria = ? LIMIT 1', [nomeCategoria]);
        
        if (products.length > 0) {
            return res.status(400).json({ 
                error: `Não é possível eliminar a categoria "${nomeCategoria}" porque existem produtos associados a ela. Altere a categoria dos produtos primeiro.` 
            });
        }

        const [result] = await pool.query('DELETE FROM categorias WHERE id = ?', [req.params.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Categoria não encontrada.' });
        }

        res.status(204).send();
    } catch (err) {
        logger.error('Error deleting category:', err);
        res.status(500).json({ error: 'Erro ao excluir categoria' });
    }
});

// --- FAVORITOS ---
app.get('/api/favoritos', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT produto_id FROM favoritos');
        res.json(rows.map(row => row.produto_id));
    } catch (err) {
        res.status(500).json({ error: 'Erro ao buscar favoritos' });
    }
});

app.post('/api/favoritos/toggle', async (req, res) => {
    const { id } = req.body;
    try {
        const [exists] = await pool.query('SELECT * FROM favoritos WHERE produto_id = ?', [id]);
        if (exists.length > 0) {
            await pool.query('DELETE FROM favoritos WHERE produto_id = ?', [id]);
        } else {
            await pool.query('INSERT INTO favoritos (produto_id) VALUES (?)', [id]);
        }
        const [updated] = await pool.query('SELECT produto_id FROM favoritos');
        res.json(updated.map(row => row.produto_id));
    } catch (err) {
        res.status(500).json({ error: 'Erro ao alternar favorito' });
    }
});

// --- PEDIDOS ---

// Dashboard Stats para o Admin
app.get('/api/admin/stats', authenticateToken, authorizeAdmin, async (req, res, next) => {
    try {
        const [stats] = await pool.query(`
            SELECT 
                COUNT(*) as total,
                COALESCE(SUM(total), 0) as receita,
                COUNT(CASE WHEN status = 'Pendente' THEN 1 END) as pendentes
            FROM pedidos 
            WHERE status != 'Cancelado'
        `);
        res.json(stats[0]);
    } catch (err) {
        next(err);
    }
});

app.get('/api/pedidos', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const [pedidos] = await pool.query('SELECT * FROM pedidos ORDER BY data_criacao DESC');
        
        if (pedidos.length === 0) return res.json([]);

        // Otimização: Busca todos os itens de todos os pedidos em uma única consulta
        const pedidoIds = pedidos.map(p => p.id);
       

        const [allItens] = await pool.query(`
            SELECT ip.*, p.nome 
            FROM itens_pedido ip 
            JOIN produtos p ON ip.produto_id = p.id 
            WHERE ip.pedido_id IN (?)`, [pedidoIds]);

        // Agrupa os itens de volta nos seus respectivos pedidos
        const pedidosComItens = pedidos.map(pedido => {
            const itensDoPedido = allItens.filter(item => item.pedido_id === pedido.id);
            return { ...pedido, itens: itensDoPedido.map(i => ({ ...i, preco: i.preco_unitario })) };
        });

        res.json(pedidosComItens);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao buscar pedidos' });
    }
});

// Buscar múltiplos pedidos por IDs (Otimização para o Histórico Local)
app.post('/api/pedidos/bulk', async (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) return res.json([]);

    try {
        // Busca os cabeçalhos dos pedidos
        const [pedidos] = await pool.query('SELECT * FROM pedidos WHERE id IN (?) ORDER BY data_criacao DESC', [ids]);
        
        if (pedidos.length === 0) return res.json([]);

        // Busca todos os itens de todos esses pedidos de uma vez
        const pedidoIds = pedidos.map(p => p.id);
        const [allItens] = await pool.query(`
            SELECT ip.*, p.nome 
            FROM itens_pedido ip 
            JOIN produtos p ON ip.produto_id = p.id 
            WHERE ip.pedido_id IN (?)`, [pedidoIds]);

        const result = pedidos.map(pedido => ({
            ...pedido,
            itens: allItens.filter(i => i.pedido_id === pedido.id).map(i => ({ ...i, preco: i.preco_unitario }))
        }));

        res.json(result);
    } catch (err) {
        logger.error('Bulk fetch orders error:', err);
        res.status(500).json({ error: 'Erro ao buscar histórico de pedidos' });
    }
});



app.patch('/api/pedidos/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    const { status } = req.body;
    try {
        // Primeiro, descobrimos a mesa deste pedido para notificar apenas os interessados
        const [orders] = await pool.query('SELECT mesa FROM pedidos WHERE id = ?', [req.params.id]);
        
        await pool.query('UPDATE pedidos SET status = ? WHERE id = ?', [status, req.params.id]);
        
        if (orders.length > 0) {
            const mesa = orders[0].mesa;
            // Envia apenas para os dispositivos na mesa correta
            io.to(`mesa_${mesa}`).emit('status_pedido', { id: Number(req.params.id), status });
        }

        res.json({ message: 'Status atualizado' });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao atualizar status' });
    }
});



































app.delete('/api/pedidos', authenticateToken, authorizeAdmin, async (req, res) => {

    const conn = await pool.getConnection();

    try {

        await conn.beginTransaction();

        await conn.query(
            'DELETE FROM pedidos'
        );

        await conn.commit();

        return res.status(204).send();

    }
    catch (err) {

        await conn.rollback();

        logger.error({
            type: 'DELETE_PEDIDOS_ERROR',
            error: err.message
        });

        return res.status(500).json({
            error: 'Erro ao remover pedidos.'
        });

    }
    finally {

        conn.release();

    }

});      





















app.get('/api/pedidos/:id', async (req, res) => {
    const pedidoId = Number(req.params.id);

    if (!pedidoId || pedidoId <= 0) {
        return res.status(400).json({
            error: 'ID do pedido inválido'
        });
    }

    try {
        const [pedidos] = await pool.query(
            'SELECT * FROM pedidos WHERE id = ? LIMIT 1',
            [pedidoId]
        );

        if (pedidos.length === 0) {
            return res.status(404).json({
                error: 'Pedido não encontrado'
            });
        }

        const pedido = pedidos[0];

        const [itens] = await pool.query(`
            SELECT
                ip.*,
                p.nome
            FROM itens_pedido ip
            JOIN produtos p
                ON p.id = ip.produto_id
            WHERE ip.pedido_id = ?
        `, [pedidoId]);

        return res.json({
            ...pedido,
            itens: itens.map(item => ({
                ...item,
                preco: item.preco_unitario
            }))
        });

    } catch (err) {
        logger.error({
            type: 'GET_PEDIDO_BY_ID_ERROR',
            pedidoId,
            error: err.message
        });

        return res.status(500).json({
            error: 'Erro ao buscar pedidoo'
        });
    }
});




// Criar um novo pedido
app.post('/api/pedidos', async (req, res) => {
    const { mesa, total, itens, nome } = req.body;

    // Validar itens
    if (
        !itens ||
        !Array.isArray(itens) ||
        itens.length === 0
    ) {
        return res.status(400).json({
            error: 'Pedido inválido. Adicione pelo menos um item.'
        });
    }

    // Validar estrutura dos itens
    if (
        itens.some(
            item =>
                !item.id ||
                !item.quantidade ||
                item.quantidade <= 0
        )
    ) {
        return res.status(400).json({
            error: 'Itens inválidos no pedido.'
        });
    }

    // Validação do nome
    if (nome) {
        const nameRegex =
        /^[a-zA-ZÀ-ÿ\s]{3,50}$/;

        if (!nameRegex.test(nome.trim())) {
            logger.warn({
                type: 'VALIDATION_FAILED_NAME',
                message:
                'Tentativa de pedido com nome inválido.',
                nome,
                mesa
            });

            return res.status(400).json({
                error:
                'Nome inválido.'
            });
        }
    }

    const conn =
    await pool.getConnection();

    try {
        await conn.beginTransaction();

        const itemIds =
        itens.map(
            item => item.id
        );

        const [produtosDb] =
        await conn.query(
            'SELECT id, preco FROM produtos WHERE id IN (?)',
            [itemIds]
        );


        let totalCalculado = 0;
        const itensParaInserir = [];

        for (const item of itens) {
            const produtoDb = produtosDb.find(p => p.id === item.id);
            if (!produtoDb) {
                const clientIp = req.ip || req.connection.remoteAddress;
                const userAgent = req.headers['user-agent'];

                logger.error({
                    type: 'INVALID_PRODUCT_ID_IN_ORDER',
                    message: `Produto com ID ${item.id} não encontrado no banco de dados durante o pedido.`,
                    clientIp: clientIp,
                    userAgent: userAgent,
                    mesa: mesa,
                    requestedItem: { id: item.id, qty: item.quantidade, clientPrice: item.preco }
                });

                throw new Error(`Produto com ID ${item.id} não encontrado no catálogo.`);
            }
            
            totalCalculado += Number(produtoDb.preco) * item.quantidade;
            itensParaInserir.push({
                produto_id: item.id,
                quantidade: item.quantidade,
                preco_unitario: produtoDb.preco,
                observacoes: item.observacoes || null
            });
        }

        // 2. Comparar o total (usando toFixed para evitar problemas de precisão de float)
        if (totalCalculado.toFixed(2) !== Number(total).toFixed(2)) {
            const clientIp = req.ip || req.connection.remoteAddress;
            const userAgent = req.headers['user-agent'];

            logger.warn({
                type: 'FRAUD_ATTEMPT_PRICE_MISMATCH',
                message: 'Divergência de valores detectada no pedido. Possível tentativa de fraude.',
                clientIp: clientIp,
                userAgent: userAgent,
                mesa: mesa,
                clientTotal: Number(total).toFixed(2),
                calculatedTotal: totalCalculado.toFixed(2),
                difference: (Number(total) - totalCalculado).toFixed(2),
                requestedItems: itens.map(item => ({ id: item.id, qty: item.quantidade, clientPrice: item.preco })),
                dbPrices: produtosDb.map(p => ({ id: p.id, dbPrice: p.preco }))
            });

            return res.status(400).json({ error: 'Divergência de valores detectada. O pedido foi cancelado por segurança.' });
        }

        // 3. Inserir o pedido com o total validado
        const [resPedido] = await conn.query(
            'INSERT INTO pedidos (mesa, total, status, nome_cliente) VALUES (?, ?, ?, ?)',
            [mesa, totalCalculado, 'Pendente', nome || 'Anônimo']
        );
        const pedidoId = resPedido.insertId;

        // 4. Inserir os itens usando os preços vindos do banco
        const values = itensParaInserir.map(i => [pedidoId, i.produto_id, i.quantidade, i.preco_unitario, i.observacoes]);
        await conn.query(
            'INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unitario, observacoes) VALUES ?',
            [values]
        );

        await conn.commit();
        
        // Enviar notificação em tempo real APENAS para a sala administrativa
        io.to('admin_room').emit('novo_pedido', { id: pedidoId, mesa });

        res.status(201).json({ id: pedidoId, message: 'Pedido criado!' });
    } catch (err) {
        await conn.rollback();
        const clientIp = req.ip || req.connection.remoteAddress;
        const userAgent = req.headers['user-agent'];

        // Log para erros inesperados ou exceções lançadas
        logger.error({
            type: 'ORDER_PROCESSING_ERROR',
            message: 'Erro inesperado ao processar pedido.',
            clientIp: clientIp,
            userAgent: userAgent,
            mesa: req.body.mesa, // Tenta pegar a mesa do body, se disponível
            requestBody: req.body,
            error: err.message,
            stack: err.stack
        });

        res.status(500).json({ error: 'Erro ao processar pedido' });
    } finally {
        conn.release();
    }
});

// --- MIDDLEWARE GLOBAL DE ERROS ---
// Este deve ser o ÚLTIMO middleware a ser definido, antes do listen
app.use((err, req, res, next) => {
    // Registra o erro detalhado no arquivo de log e console via Winston
    logger.error({
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        body: req.body,
        user: req.user ? req.user.username : 'Anonymous'
    });

    // Define o status code (500 por padrão)
    const statusCode = err.status || 500;
    
    // Retorna uma resposta amigável para o cliente
    res.status(statusCode).json({
    error:
        statusCode === 500
        ? 'Ocorreu um erro interno no servidor.'
        : err.message,

    timestamp:
        new Date().toISOString()
});
});

// --- CAPTURA DE ERROS FORA DO EXPRESS ---
// Evita que o servidor caia em caso de erros fora do fluxo das rotas
process.on('uncaughtException', (err) => {
    logger.error('FATAL: Uncaught Exception!', { message: err.message, stack: err.stack });
    // Em produção, aqui você poderia fechar conexões e reiniciar o processo
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', { promise, reason });
});

// Encerramento gracioso para evitar processos órfãos e portas presas
const gracefulShutdown = (signal) => {
    logger.info(`Recebido ${signal}. Encerrando servidor...`);
    httpServer.close(() => {
        logger.info('Servidor HTTP fechado.');
        pool.end().then(() => {
            logger.info('Conexões com o banco de dados encerradas.');
            process.exit(0);
        });
    });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));


httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 API e WebSocket rodando em http://0.0.0.0:${PORT}`);
}).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ [ERRO CRÍTICO] A porta ${PORT} já está em uso!`);
        console.error(`👉 Solução: taskkill /F /IM node.exe\n`);
        process.exit(1);
    } else {
        logger.error('Server listen error:', err);
        process.exit(1);
    }
});