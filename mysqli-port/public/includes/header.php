<?php
$pageTitle = $pageTitle ?? "Liar's Dice - Buckshot Roulette";
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= h($pageTitle) ?></title>
    <link rel="stylesheet" href="/assets/css/rubric.css">
</head>
<body>
<header class="site-header">
    <a class="brand" href="/home.php">Liar's Dice - Buckshot Roulette</a>
    <nav>
        <a href="/home.php">Home</a>
        <a href="/scores.php">Leaderboard</a>
        <a href="/browser-game.php">3D Game</a>
        <?php if ($user = current_user()): ?>
            <span class="nav-user"><?= h($user['username']) ?></span>
            <a href="/logout.php">Logout</a>
        <?php else: ?>
            <a href="/login.php">Login</a>
            <a href="/register.php">Register</a>
        <?php endif; ?>
    </nav>
</header>
<main class="page">
    <?php if ($message = flash()): ?>
        <div class="flash"><?= h($message) ?></div>
    <?php endif; ?>
