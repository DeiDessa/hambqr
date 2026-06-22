import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
};

async function seed() {
    let connection;

    try {
        connection = await mysql.createConnection(dbConfig);

        console.log('🌱 Iniciando Seeder...');

        await connection.beginTransaction();

        // Limpar tokens antigos primeiro (evita FK errors)
        console.log('🧹 Limpando refresh_tokens...');
        await connection.query('DELETE FROM refresh_tokens');

        // Limpar users
        console.log('🧹 Limpando tabela users...');
        await connection.query('DELETE FROM users');

        // Reset AUTO_INCREMENT
        await connection.query('ALTER TABLE users AUTO_INCREMENT = 1');

        // Criar admin
        console.log('👤 Criando administrador...');
        const adminPassword = await bcrypt.hash('admin12345', 10);

        await connection.query(
            `
            INSERT INTO users (
                name,
                username,
                email,
                password,
                role
            )
            VALUES (?, ?, ?, ?, ?)
            `,
            [
                'Administrador',
                'admin',
                'admin@localhost.com',
                adminPassword,
                'admin'
            ]
        );

        await connection.commit();

        console.log('✅ Seeder concluído com sucesso!');
        console.log('🔑 Credenciais:');
        console.log('Usuário: admin');
        console.log('Senha: admin12345');

    } catch (err) {
        if (connection) {
            await connection.rollback();
        }

        console.error('❌ Erro durante o seed:', err.message);
    } finally {
        if (connection) {
            await connection.end();
        }

        process.exit(0);
    }
}

seed();