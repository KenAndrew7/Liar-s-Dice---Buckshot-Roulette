<?php
declare(strict_types=1);

require __DIR__ . '/includes/init.php';

$returnTo = safe_return_path((string) ($_GET['return'] ?? ($_POST['return'] ?? '/browser-game.php')), '/browser-game.php');
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        $username = (string) ($_POST['username'] ?? '');
        $password = (string) ($_POST['password'] ?? '');
        $auth->register($username, $password);
        $auth->login($username, $password);
        redirect_to($returnTo);
    } catch (Throwable $exception) {
        $error = $exception->getMessage();
    }
}

$pageTitle = 'Register';
require __DIR__ . '/includes/header.php';
?>
<section class="panel">
    <h1>Register</h1>
    <p class="muted">Create a player account so your finished 3D game scores can be saved.</p>
    <?php if ($error !== ''): ?>
        <div class="feedback try"><?= h($error) ?></div>
    <?php endif; ?>
    <form method="post">
        <input type="hidden" name="return" value="<?= h($returnTo) ?>">
        <label for="username">Username</label>
        <input id="username" name="username" autocomplete="username" required>
        <p class="muted">3-24 characters. Letters, numbers, underscore, or hyphen.</p>

        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="new-password" required>
        <p class="muted">At least 12 characters, with uppercase, lowercase, a number, and a symbol. No spaces.</p>

        <button type="submit">Register</button>
        <a class="button secondary" href="/login.php?return=<?= h(rawurlencode($returnTo)) ?>">Already Have Account</a>
    </form>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
