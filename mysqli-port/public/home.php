<?php
declare(strict_types=1);

require __DIR__ . '/includes/init.php';

$pageTitle = "Liar's Dice - Buckshot Roulette";
require __DIR__ . '/includes/header.php';
?>
<section class="panel hero-home">
    <div>
        <h1>Liar's Dice - Buckshot Roulette</h1>
        <p class="muted">
            Play the 3D dice-and-revolver game, then save your score to the MySQLi leaderboard with a codename.
        </p>
        <a class="button" href="/browser-game.php">Play 3D Game</a>
        <a class="button secondary" href="/scores.php">View Leaderboard</a>
    </div>
    <img src="/background.png" alt="Screenshot of the 3D Liar's Dice game table">
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
