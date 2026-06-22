import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const EXPECTED_SCHEMA = {
    produtos: ['id', 'nome', 'preco', 'categoria', 'descricao', 'imagem', 'disponivel'],
    categorias: ['id', 'nome', 'icone_class'],
    users: ['id', 'name', 'username', 'email', 'password', 'role'],
    refresh_tokens: ['id', 'token', 'user_id', 'data_criacao'],
    pedidos: ['id', 'mesa', 'nome_cliente', 'total', 'status', 'data_criacao'],
    itens_pedido: ['id', 'pedido_id', 'produto_id', 'quantidade', 'preco_unitario', 'observacoes'],
    pedidos_historico: ['id', 'mesa', 'nome_cliente', 'total', 'status', 'data_criacao', 'data_arquivamento'],
    itens_pedido_historico: ['id', 'pedido_id', 'produto_id', 'quantidade', 'preco_unitario', 'observacoes']
};

async function verifySync() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASS,
            database: process.env.DB_NAME,
        });

        console.log(`\n🔍 Iniciando auditoria no banco: ${process.env.DB_NAME}\n`);
        let errors = 0;

        for (const [table, expectedColumns] of Object.entries(EXPECTED_SCHEMA)) {
            try {
                const [columns] = await connection.query(`DESCRIBE ${table}`);
                const existingColumns = columns.map(c => c.Field);
                
                console.log(`📊 Tabela [${table}]:`);
                
                expectedColumns.forEach(col => {
                    if (existingColumns.includes(col)) {
                        console.log(`  ✅ ${col}`);
                    } else {
                        console.error(`  ❌ FALTA: ${col}`);
                        errors++;
                    }
                });
            } catch (err) {
                console.error(`  ❌ TABELA NÃO ENCONTRADA: ${table}`);
                errors++;
            }
            console.log('');
        }

        await connection.end();

        if (errors === 0) {
            console.log('🚀 Sincronização perfeita! O banco de dados reflete o que o server.js espera.');
        } else {
            console.error(`⚠️ Foram encontrados ${errors} problemas de sincronia. Verifique seu banco de dados.`);
        }
    } catch (err) {
        console.error('❌ Erro ao conectar ao banco de dados:', err.message);
    }
}

verifySync();