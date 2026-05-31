<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

use App\Database;
use App\Auth;
use App\Leaderboard;

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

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
    $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if ($method === 'POST') {
        $user = Auth::currentUser();
        if ($user === null) {
            api_reply(false, ['error' => 'Login required to save score.'], 401);
        }
        $result = ['id' => $leaderboard->create(api_body(), (int) $user['id'])];
    } else {
        $result = $leaderboard->handle($method, $_GET, api_body());
    }

    api_reply(true, $result, $method === 'POST' ? 201 : 200);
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
