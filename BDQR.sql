-- --------------------------------------------------------
-- Anfitrião:                    127.0.0.1
-- Versão do servidor:           8.4.3 - MySQL Community Server - GPL
-- SO do servidor:               Win64
-- HeidiSQL Versão:              12.8.0.6908
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- A despejar estrutura da base de dados para hamburgaria_qr
CREATE DATABASE IF NOT EXISTS `hamburgaria_qr` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `hamburgaria_qr`;

-- A despejar estrutura para tabela hamburgaria_qr.categorias
CREATE TABLE IF NOT EXISTS `categorias` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `icone_class` varchar(50) DEFAULT 'fa-utensils',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.categorias: ~3 rows (aproximadamente)
INSERT INTO `categorias` (`id`, `nome`, `icone_class`) VALUES
	(1, 'Burgers', 'fa-hamburger'),
	(2, 'Acompanhamentos', 'fa-utensils'),
	(3, 'Bebidas', 'fa-glass-cheers');

-- A despejar estrutura para evento hamburgaria_qr.clean_expired_refresh_tokens
DELIMITER //
CREATE EVENT `clean_expired_refresh_tokens` ON SCHEDULE EVERY 1 DAY STARTS '2026-06-04 03:00:00' ON COMPLETION NOT PRESERVE ENABLE COMMENT 'Remove tokens de refresh com mais de 7 dias de idade' DO DELETE FROM refresh_tokens 
  WHERE data_criacao < NOW() - INTERVAL 7 DAY//
DELIMITER ;

-- A despejar estrutura para tabela hamburgaria_qr.favoritos
CREATE TABLE IF NOT EXISTS `favoritos` (
  `produto_id` int NOT NULL,
  PRIMARY KEY (`produto_id`),
  CONSTRAINT `favoritos_ibfk_1` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.favoritos: ~2 rows (aproximadamente)

-- A despejar estrutura para tabela hamburgaria_qr.itens_pedido
CREATE TABLE IF NOT EXISTS `itens_pedido` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pedido_id` int NOT NULL,
  `produto_id` int NOT NULL,
  `quantidade` int NOT NULL,
  `preco_unitario` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `pedido_id` (`pedido_id`),
  KEY `produto_id` (`produto_id`),
  CONSTRAINT `itens_pedido_ibfk_1` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `itens_pedido_ibfk_2` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.itens_pedido: ~0 rows (aproximadamente)

-- A despejar estrutura para tabela hamburgaria_qr.itens_pedido_historico
CREATE TABLE IF NOT EXISTS `itens_pedido_historico` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pedido_id` int NOT NULL,
  `produto_id` int NOT NULL,
  `quantidade` int NOT NULL,
  `preco_unitario` decimal(10,2) NOT NULL,
  `observacoes` text,
  PRIMARY KEY (`id`),
  KEY `pedido_id` (`pedido_id`),
  CONSTRAINT `itens_pedido_historico_ibfk_1` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos_historico` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.itens_pedido_historico: ~0 rows (aproximadamente)

-- A despejar estrutura para tabela hamburgaria_qr.pedidos
CREATE TABLE IF NOT EXISTS `pedidos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `mesa` int NOT NULL,
  `status` enum('Pendente','Em Preparo','Pronto','Entregue','Cancelado') DEFAULT 'Pendente',
  `total` decimal(10,2) NOT NULL,
  `data_criacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `nome_cliente` varchar(100) DEFAULT 'Anônimo',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.pedidos: ~0 rows (aproximadamente)

-- A despejar estrutura para tabela hamburgaria_qr.pedidos_historico
CREATE TABLE IF NOT EXISTS `pedidos_historico` (
  `id` int NOT NULL,
  `mesa` int NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `status` varchar(50) NOT NULL,
  `data_criacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `data_arquivamento` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.pedidos_historico: ~0 rows (aproximadamente)

-- A despejar estrutura para tabela hamburgaria_qr.produtos
CREATE TABLE IF NOT EXISTS `produtos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(255) NOT NULL,
  `preco` decimal(10,2) NOT NULL,
  `categoria` varchar(100) DEFAULT NULL,
  `descricao` text,
  `imagem` varchar(255) DEFAULT NULL,
  `disponivel` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.produtos: ~1 rows (aproximadamente)

-- A despejar estrutura para tabela hamburgaria_qr.refresh_tokens
CREATE TABLE IF NOT EXISTS `refresh_tokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `token` text NOT NULL,
  `user_id` int NOT NULL,
  `data_criacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `refresh_tokens_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.refresh_tokens: ~5 rows (aproximadamente)
INSERT INTO `refresh_tokens` (`id`, `token`, `user_id`, `data_criacao`) VALUES
	(6, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc4MTA5NzEwMiwiZXhwIjoxNzgxNzAxOTAyfQ.XKYibo_wYP8b1ScBtbIKnM0VZ_NpnKOmLr0Ku5uXV94', 1, '2026-06-10 13:11:42'),
	(7, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc4MTEzNjAxNSwiZXhwIjoxNzgxNzQwODE1fQ.nrHMebgrO64Y1DH255bnCxY8I2I8UBphJO9Q-52Uqlg', 1, '2026-06-11 00:00:15'),
	(8, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc4MTE0MDQ0NiwiZXhwIjoxNzgxNzQ1MjQ2fQ.8oJORKwNf0k6B3DsI_S2trfcWrUjtvimWcPpxhhi0uw', 1, '2026-06-11 01:14:06'),
	(9, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc4MTE0MDU0MCwiZXhwIjoxNzgxNzQ1MzQwfQ.RS0iWidDKi5Zn2SbaMML1KDr9avQHbBKgd4vPvYkX8Q', 1, '2026-06-11 01:15:40'),
	(10, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc4MTE0MDU2MSwiZXhwIjoxNzgxNzQ1MzYxfQ.YKcUjrMLF2N3oV4iiQnVxJhU4NdweC7XNvvqZ0TTO6M', 1, '2026-06-11 01:16:01');

-- A despejar estrutura para tabela hamburgaria_qr.users
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','user') DEFAULT 'user',
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A despejar dados para tabela hamburgaria_qr.users: ~2 rows (aproximadamente)
INSERT INTO `users` (`id`, `username`, `password`, `role`) VALUES
	(1, 'admin', '$2b$10$LkDVIpY5ljVInImaGMV/Xu05m3Y0Dir8aJqvClwL0XJxg4o9VZie.', 'admin'),
	(2, 'cliente', '$2b$10$KJj6SUT2NufJ5Z8gTHeo2.GQCO22Ud0xwK2uE5Iz5lMm.lFUlsqNO', 'user');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
