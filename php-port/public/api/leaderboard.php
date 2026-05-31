<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

use App\Database;
use App\Leaderboard;

header('Content-Type: application/json; charset=utf-8');

function api_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function api_reply(bool $ok, array $payload = [], int $status = 200): never
{
    http_response_code($status);
    echo json_encode(array_merge(['ok' => $ok], $payload), JSON_UNESCAPED_SLASHES);
    exit;
}

try {
    $leaderboard = new Leaderboard(Database::fromEnvironment());
    $result = $leaderboard->handle(
        $_SERVER['REQUEST_METHOD'] ?? 'GET',
        $_GET,
        api_body()
    );

    api_reply(true, $result, ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST' ? 201 : 200);
} catch (RuntimeException $exception) {
    $message = $exception->getMessage();
    if ($message === 'Method not allowed.') {
        api_reply(false, ['error' => $message], 405);
    }
    if ($message === 'Codename already exists. Pick a unique one.') {
        api_reply(false, ['error' => $message], 409);
    }

    api_reply(false, ['error' => $message], 422);
} catch (Throwable $exception) {
    api_reply(false, ['error' => 'Internal server error'], 500);
}
