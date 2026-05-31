<?php
declare(strict_types=1);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

require_once dirname(__DIR__) . '/api/bootstrap.php';

use App\Database;
use App\Auth;

$database = Database::fromEnvironment();
$auth = new Auth($database);

function h(string|int|null $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function flash(?string $message = null): ?string
{
    if ($message !== null) {
        $_SESSION['flash'] = $message;
        return null;
    }

    $current = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return is_string($current) ? $current : null;
}

function current_user(): ?array
{
    return Auth::currentUser();
}

function redirect_to(string $path): never
{
    header('Location: ' . $path);
    exit;
}

function safe_return_path(string $path, string $fallback = '/home.php'): string
{
    $path = trim($path);
    if ($path === '' || !str_starts_with($path, '/') || str_starts_with($path, '//')) {
        return $fallback;
    }
    return $path;
}
