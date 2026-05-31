<?php
declare(strict_types=1);

namespace App;

use mysqli;
use mysqli_sql_exception;
use RuntimeException;

final class Auth
{
    private mysqli $db;

    public function __construct(private readonly Database $database)
    {
        $this->db = $this->database->connect();
    }

    public function register(string $username, string $password): int
    {
        $username = $this->cleanUsername($username);
        $this->validatePassword($password);

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $this->db->prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
        $stmt->bind_param('ss', $username, $hash);

        try {
            $stmt->execute();
        } catch (mysqli_sql_exception $exception) {
            if (($exception->getCode() ?? 0) === 1062) {
                throw new RuntimeException('Username already exists.', 0, $exception);
            }
            throw $exception;
        }

        return (int) $this->db->insert_id;
    }

    /**
     * @return array{id:int,username:string}
     */
    public function login(string $username, string $password): array
    {
        $username = $this->cleanUsername($username);
        $stmt = $this->db->prepare('SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1');
        $stmt->bind_param('s', $username);
        $stmt->execute();

        $user = $stmt->get_result()->fetch_assoc();
        if (!$user || !password_verify($password, (string) $user['password_hash'])) {
            throw new RuntimeException('Invalid username or password.');
        }

        $_SESSION['user'] = [
            'id' => (int) $user['id'],
            'username' => (string) $user['username'],
        ];

        return $_SESSION['user'];
    }

    public function logout(): void
    {
        unset($_SESSION['user']);
    }

    public static function currentUser(): ?array
    {
        $user = $_SESSION['user'] ?? null;
        if (!is_array($user) || !isset($user['id'], $user['username'])) {
            return null;
        }

        return [
            'id' => (int) $user['id'],
            'username' => (string) $user['username'],
        ];
    }

    private function cleanUsername(string $username): string
    {
        $username = trim($username);
        if (!preg_match('/^[A-Za-z0-9_-]{3,24}$/', $username)) {
            throw new RuntimeException('Username must be 3-24 characters using letters, numbers, underscore, or hyphen.');
        }

        return $username;
    }

    private function validatePassword(string $password): void
    {
        $length = strlen($password);
        if ($length < 12) {
            throw new RuntimeException('Password must be at least 12 characters.');
        }

        if (!preg_match('/[a-z]/', $password)) {
            throw new RuntimeException('Password must include at least one lowercase letter.');
        }

        if (!preg_match('/[A-Z]/', $password)) {
            throw new RuntimeException('Password must include at least one uppercase letter.');
        }

        if (!preg_match('/\d/', $password)) {
            throw new RuntimeException('Password must include at least one number.');
        }

        if (!preg_match('/[^A-Za-z0-9]/', $password)) {
            throw new RuntimeException('Password must include at least one symbol.');
        }

        if (preg_match('/\s/', $password)) {
            throw new RuntimeException('Password cannot contain spaces.');
        }
    }
}
