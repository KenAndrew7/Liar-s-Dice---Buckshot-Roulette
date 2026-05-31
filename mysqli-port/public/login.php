<?php
declare(strict_types=1);

require __DIR__ . '/includes/init.php';

$returnTo = safe_return_path((string) ($_GET['return'] ?? ($_POST['return'] ?? '/browser-game.php')), '/browser-game.php');
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        $auth->login((string) ($_POST['username'] ?? ''), (string) ($_POST['password'] ?? ''));
        redirect_to($returnTo);
    } catch (Throwable $exception) {
        $error = $exception->getMessage();
    }
}

$pageTitle = 'Login';
require __DIR__ . '/includes/header.php';
?>
<section class="panel">
    <h1>Login</h1>
    <p class="muted">Login to save your 3D game score to the leaderboard.</p>
    <?php if ($error !== ''): ?>
        <div class="feedback try"><?= h($error) ?></div>
    <?php endif; ?>
    <form method="post">
        <input type="hidden" name="return" value="<?= h($returnTo) ?>">
        <label for="username">Username</label>
        <input id="username" name="username" autocomplete="username" required>

        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required>

        <button type="submit">Login</button>
        <a class="button secondary" href="/register.php?return=<?= h(rawurlencode($returnTo)) ?>">Create Account</a>
    </form>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
