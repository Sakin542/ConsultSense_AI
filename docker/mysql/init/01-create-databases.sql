-- Runs once when the MySQL volume is first created.
-- The application database itself comes from MYSQL_DATABASE (docker-compose.yml).
ALTER DATABASE `consultsense_ai` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Separate database for the automated test suite (RefreshDatabase wipes it).
CREATE DATABASE IF NOT EXISTS `consultsense_ai_testing` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
