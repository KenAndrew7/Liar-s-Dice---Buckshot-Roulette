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

        return $db;
    }
}
