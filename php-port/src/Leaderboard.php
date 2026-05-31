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
            'POST' => ['id' => $this->create($body)],
            'PUT' => ['updated' => $this->update($body)],
            'DELETE' => ['deleted' => $this->delete($body, $query)],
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
            'SELECT id, codename, score, outcome, difficulty, turns, player_hp, dealer_hp, created_at, updated_at
             FROM leaderboard_entries
             ORDER BY score DESC, created_at DESC
             LIMIT ?'
        );
        $stmt->bind_param('i', $limit);
        $stmt->execute();

        $result = $stmt->get_result();
        $items = [];
        while ($row = $result->fetch_assoc()) {
            $items[] = [
                'id' => (int) $row['id'],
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

    public function create(array $body): int
    {
        $entry = $this->entryFromBody($body);
        $stmt = $this->db->prepare(
            'INSERT INTO leaderboard_entries (codename, score, outcome, difficulty, turns, player_hp, dealer_hp)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->bind_param(
            'sissiii',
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

    public function update(array $body): int
    {
        $entry = $this->entryFromBody($body, true);
        $stmt = $this->db->prepare(
            'UPDATE leaderboard_entries
             SET codename = ?, score = ?, outcome = ?, difficulty = ?, turns = ?, player_hp = ?, dealer_hp = ?
             WHERE id = ?'
        );
        $stmt->bind_param(
            'sissiiii',
            $entry['codename'],
            $entry['score'],
            $entry['outcome'],
            $entry['difficulty'],
            $entry['turns'],
            $entry['player_hp'],
            $entry['dealer_hp'],
            $entry['id']
        );

        try {
            $stmt->execute();
        } catch (mysqli_sql_exception $exception) {
            if (($exception->getCode() ?? 0) === 1062) {
                throw new RuntimeException('Codename already exists. Pick a unique one.', 0, $exception);
            }
            throw $exception;
        }

        return $stmt->affected_rows;
    }

    public function delete(array $body, array $query): int
    {
        $id = (int) ($body['id'] ?? ($query['id'] ?? 0));
        if ($id <= 0) {
            throw new RuntimeException('Entry id is required.');
        }

        $stmt = $this->db->prepare('DELETE FROM leaderboard_entries WHERE id = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();

        return $stmt->affected_rows;
    }

    /**
     * @return array{id:int,codename:string,score:int,outcome:string,difficulty:string,turns:int,player_hp:int,dealer_hp:int}
     */
    private function entryFromBody(array $body, bool $requireId = false): array
    {
        $id = isset($body['id']) ? (int) $body['id'] : 0;
        if ($requireId && $id <= 0) {
            throw new RuntimeException('Entry id is required.');
        }

        return [
            'id' => $id,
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
