<?php
declare(strict_types=1);

namespace App;

use mysqli;
use mysqli_sql_exception;
use RuntimeException;

final class Leaderboard
{
    private mysqli $db;

    public function __construct(private readonly Database $database)
    {
        $this->db = $this->database->connect();
    }

    public function handle(string $method, array $query, array $body): array
    {
        return match (strtoupper($method)) {
            'GET' => ['items' => $this->all((int) ($query['limit'] ?? 8))],
            default => throw new RuntimeException('Method not allowed.'),
        };
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function all(int $limit = 8): array
    {
        $limit = max(1, min(20, $limit));
        $stmt = $this->db->prepare(
            'SELECT leaderboard_entries.id,
                    leaderboard_entries.codename,
                    leaderboard_entries.score,
                    leaderboard_entries.outcome,
                    leaderboard_entries.difficulty,
                    leaderboard_entries.turns,
                    leaderboard_entries.player_hp,
                    leaderboard_entries.dealer_hp,
                    leaderboard_entries.created_at,
                    leaderboard_entries.updated_at,
                    users.username
             FROM leaderboard_entries
             INNER JOIN users ON users.id = leaderboard_entries.user_id
             ORDER BY leaderboard_entries.score DESC, leaderboard_entries.created_at DESC
             LIMIT ?'
        );
        $stmt->bind_param('i', $limit);
        $stmt->execute();

        $result = $stmt->get_result();
        $items = [];
        while ($row = $result->fetch_assoc()) {
            $items[] = [
                'id' => (int) $row['id'],
                'username' => (string) $row['username'],
                'codename' => (string) $row['codename'],
                'score' => (int) $row['score'],
                'outcome' => (string) $row['outcome'],
                'difficulty' => (string) $row['difficulty'],
                'turns' => (int) $row['turns'],
                'player_hp' => (int) $row['player_hp'],
                'dealer_hp' => (int) $row['dealer_hp'],
                'created_at' => (string) $row['created_at'],
                'updated_at' => (string) $row['updated_at'],
            ];
        }

        $stmt->close();
        return $items;
    }

    public function create(array $body, int $userId): int
    {
        if ($userId <= 0) {
            throw new RuntimeException('Login required to save score.');
        }

        $entry = $this->entryFromBody($body);
        $stmt = $this->db->prepare(
            'INSERT INTO leaderboard_entries (user_id, codename, score, outcome, difficulty, turns, player_hp, dealer_hp)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->bind_param(
            'isissiii',
            $userId,
            $entry['codename'],
            $entry['score'],
            $entry['outcome'],
            $entry['difficulty'],
            $entry['turns'],
            $entry['player_hp'],
            $entry['dealer_hp']
        );

        try {
            $stmt->execute();
        } catch (mysqli_sql_exception $exception) {
            if (($exception->getCode() ?? 0) === 1062) {
                throw new RuntimeException('Codename already exists. Pick a unique one.', 0, $exception);
            }
            throw $exception;
        }

        return (int) $this->db->insert_id;
    }

    /**
     * @return array{id:int,codename:string,score:int,outcome:string,difficulty:string,turns:int,player_hp:int,dealer_hp:int}
     */
    private function entryFromBody(array $body): array
    {
        return [
            'id' => 0,
            'codename' => $this->validateCodename((string) ($body['codename'] ?? '')),
            'score' => max(0, (int) ($body['score'] ?? 0)),
            'outcome' => $this->validateEnum((string) ($body['outcome'] ?? 'LOSS'), ['WIN', 'LOSS'], 'Outcome'),
            'difficulty' => $this->validateEnum((string) ($body['difficulty'] ?? 'NORMAL'), ['NORMAL', 'HARD'], 'Difficulty'),
            'turns' => max(0, (int) ($body['turns'] ?? 0)),
            'player_hp' => max(0, (int) ($body['player_hp'] ?? 0)),
            'dealer_hp' => max(0, (int) ($body['dealer_hp'] ?? 0)),
        ];
    }

    private function validateCodename(string $value): string
    {
        $value = strtoupper(trim($value));
        $value = preg_replace('/[^A-Z0-9_-]/', '', $value) ?? '';
        $value = substr($value, 0, 16);

        if ($value === '') {
            throw new RuntimeException('Codename is required.');
        }

        if (!preg_match('/^[A-Z0-9][A-Z0-9_-]{2,15}$/', $value)) {
            throw new RuntimeException('Codename must be 3-16 chars, letters/numbers/underscore/hyphen only.');
        }

        return $value;
    }

    /**
     * @param array<int, string> $allowed
     */
    private function validateEnum(string $value, array $allowed, string $label): string
    {
        $value = strtoupper(trim($value));
        if (!in_array($value, $allowed, true)) {
            throw new RuntimeException($label . ' must be ' . implode(' or ', $allowed) . '.');
        }

        return $value;
    }
}
