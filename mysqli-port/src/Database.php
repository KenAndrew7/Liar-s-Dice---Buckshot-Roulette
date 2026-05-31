<?php
declare(strict_types=1);

namespace App;

use mysqli;

final class Database
{
    public function __construct(
        private readonly string $host = '127.0.0.1',
        private readonly int $port = 3306,
        private readonly string $name = 'liars_dice_buckshot_roulette',
        private readonly string $user = 'root',
        private readonly string $password = '',
    ) {
    }

    public static function fromEnvironment(): self
    {
        return new self(
            getenv('LEADERBOARD_DB_HOST') ?: '127.0.0.1',
            (int) (getenv('LEADERBOARD_DB_PORT') ?: 3306),
            getenv('LEADERBOARD_DB_NAME') ?: 'liars_dice_buckshot_roulette',
            getenv('LEADERBOARD_DB_USER') ?: 'root',
            getenv('LEADERBOARD_DB_PASSWORD') ?: '',
        );
    }

    public function connect(): mysqli
    {
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

        $db = new mysqli(
            $this->host,
            $this->user,
            $this->password,
            $this->name,
            $this->port
        );
        $db->set_charset('utf8mb4');
        $this->ensureSchema($db);

        return $db;
    }

    private function ensureSchema(mysqli $db): void
    {
        $db->query(
            "CREATE TABLE IF NOT EXISTS users (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT,
                username VARCHAR(24) NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY uq_users_username (username)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        $systemUserId = $this->ensureSystemUser($db);

        if (!$this->tableExists($db, 'leaderboard_entries')) {
            $db->query(
                sprintf(
                    "CREATE TABLE leaderboard_entries (
                        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
                        user_id INT UNSIGNED NOT NULL DEFAULT %d,
                        codename VARCHAR(24) NOT NULL,
                        score INT UNSIGNED NOT NULL DEFAULT 0,
                        outcome ENUM('WIN', 'LOSS') NOT NULL,
                        difficulty ENUM('NORMAL', 'HARD') NOT NULL DEFAULT 'NORMAL',
                        turns INT UNSIGNED NOT NULL DEFAULT 0,
                        player_hp TINYINT UNSIGNED NOT NULL DEFAULT 0,
                        dealer_hp TINYINT UNSIGNED NOT NULL DEFAULT 0,
                        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        PRIMARY KEY (id),
                        UNIQUE KEY uq_leaderboard_codename (codename),
                        KEY idx_leaderboard_user_id (user_id),
                        KEY idx_leaderboard_score (score DESC),
                        KEY idx_leaderboard_created_at (created_at DESC),
                        CONSTRAINT fk_leaderboard_user
                          FOREIGN KEY (user_id) REFERENCES users(id)
                          ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                    $systemUserId
                )
            );
            return;
        }

        if (!$this->columnExists($db, 'leaderboard_entries', 'user_id')) {
            $db->query(
                sprintf(
                    'ALTER TABLE leaderboard_entries
                     ADD COLUMN user_id INT UNSIGNED NOT NULL DEFAULT %d AFTER id',
                    $systemUserId
                )
            );
        }

        if ($this->tableExists($db, 'leaderboard_entries')) {
            $db->query(
                sprintf(
                    'UPDATE leaderboard_entries
                     SET user_id = %d
                     WHERE user_id IS NULL OR user_id = 0',
                    $systemUserId
                )
            );

            $db->query(
                sprintf(
                    'ALTER TABLE leaderboard_entries
                     MODIFY user_id INT UNSIGNED NOT NULL DEFAULT %d',
                    $systemUserId
                )
            );

            if (!$this->foreignKeyExists($db, 'leaderboard_entries', 'fk_leaderboard_user')) {
                $db->query(
                    'ALTER TABLE leaderboard_entries
                     ADD CONSTRAINT fk_leaderboard_user
                     FOREIGN KEY (user_id) REFERENCES users(id)
                     ON DELETE CASCADE'
                );
            }
        }
    }

    private function ensureSystemUser(mysqli $db): int
    {
        $username = 'legacy_player';
        $stmt = $db->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
        $stmt->bind_param('s', $username);
        $stmt->execute();
        $existing = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (is_array($existing) && isset($existing['id'])) {
            return (int) $existing['id'];
        }

        $hash = password_hash(bin2hex(random_bytes(12)), PASSWORD_DEFAULT);
        $stmt = $db->prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
        $stmt->bind_param('ss', $username, $hash);
        $stmt->execute();
        $stmt->close();

        return (int) $db->insert_id;
    }

    private function tableExists(mysqli $db, string $table): bool
    {
        $stmt = $db->prepare(
            'SELECT 1
             FROM information_schema.TABLES
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = ?
             LIMIT 1'
        );
        $stmt->bind_param('s', $table);
        $stmt->execute();
        $exists = (bool) $stmt->get_result()->fetch_row();
        $stmt->close();

        return $exists;
    }

    private function columnExists(mysqli $db, string $table, string $column): bool
    {
        $stmt = $db->prepare(
            'SELECT 1
             FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = ?
               AND COLUMN_NAME = ?
             LIMIT 1'
        );
        $stmt->bind_param('ss', $table, $column);
        $stmt->execute();
        $exists = (bool) $stmt->get_result()->fetch_row();
        $stmt->close();

        return $exists;
    }

    private function foreignKeyExists(mysqli $db, string $table, string $keyName): bool
    {
        $stmt = $db->prepare(
            'SELECT 1
             FROM information_schema.TABLE_CONSTRAINTS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = ?
               AND CONSTRAINT_NAME = ?
               AND CONSTRAINT_TYPE = "FOREIGN KEY"
             LIMIT 1'
        );
        $stmt->bind_param('ss', $table, $keyName);
        $stmt->execute();
        $exists = (bool) $stmt->get_result()->fetch_row();
        $stmt->close();

        return $exists;
    }
}
