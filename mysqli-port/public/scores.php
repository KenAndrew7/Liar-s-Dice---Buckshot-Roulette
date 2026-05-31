<?php
declare(strict_types=1);

require __DIR__ . '/includes/init.php';

use App\Leaderboard;

$leaderboard = new Leaderboard($database);
$entries = $leaderboard->all(20);

$pageTitle = '3D Game Leaderboard';
require __DIR__ . '/includes/header.php';
?>
<section class="panel">
    <h1>3D Game Leaderboard</h1>
    <p class="muted">These entries come from the 3D game codename save screen.</p>
    <table>
        <thead>
            <tr>
                <th>#</th>
                <th>Player</th>
                <th>Codename</th>
                <th>Score</th>
                <th>Outcome</th>
                <th>Difficulty</th>
                <th>Turns</th>
                <th>Player HP</th>
                <th>Dealer HP</th>
                <th>Date</th>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($entries as $index => $entry): ?>
                <tr>
                    <td><?= $index + 1 ?></td>
                    <td><?= h($entry['username']) ?></td>
                    <td><?= h($entry['codename']) ?></td>
                    <td><?= h($entry['score']) ?></td>
                    <td><?= h($entry['outcome']) ?></td>
                    <td><?= h($entry['difficulty']) ?></td>
                    <td><?= h($entry['turns']) ?></td>
                    <td><?= h($entry['player_hp']) ?></td>
                    <td><?= h($entry['dealer_hp']) ?></td>
                    <td><?= h($entry['created_at']) ?></td>
                </tr>
            <?php endforeach; ?>
            <?php if ($entries === []): ?>
                <tr><td colspan="10">No 3D game scores yet.</td></tr>
            <?php endif; ?>
        </tbody>
    </table>
    <a class="button" href="/browser-game.php">Play 3D Game</a>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
