<?php
declare(strict_types=1);
require __DIR__ . '/api/bootstrap.php';
require __DIR__ . '/views/templates.php';

use App\Auth;

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$authUser = Auth::currentUser();
$gameConfig = [
    'MAX_HEALTH' => 5,
    'CYLINDER_CAPACITY' => 6,
    'STARTING_DICE' => 5,
    'ITEM_TYPES' => [
        'MAGNIFYING_GLASS',
        'CIGARETTES',
        'HANDCUFFS',
        'LOADED_DIE',
        'BURNER_PHONE',
        'BEER',
        'HANDSAW',
    ],
    'ITEM_DETAILS' => [
        'MAGNIFYING_GLASS' => [
            'name' => 'Magnifying Glass',
            'iconClass' => 'uil-search',
            'desc' => "Peek at one of the Dealer's dice.",
            'color' => 'item-blue',
            'border' => 'item-blue-border',
        ],
        'CIGARETTES' => [
            'name' => 'Cigarettes',
            'iconClass' => 'uil-fire',
            'desc' => 'Restore one health.',
            'color' => 'item-orange',
            'border' => 'item-orange-border',
        ],
        'HANDCUFFS' => [
            'name' => 'Handcuffs',
            'iconClass' => 'uil-padlock',
            'desc' => 'Force opponent to raise quantity next bid.',
            'color' => 'item-zinc',
            'border' => 'item-zinc-border',
        ],
        'LOADED_DIE' => [
            'name' => 'Loaded Die',
            'iconClass' => 'uil-cube',
            'desc' => 'Flip one of your dice to a 6.',
            'color' => 'item-red',
            'border' => 'item-red-border',
        ],
        'BURNER_PHONE' => [
            'name' => 'Burner Phone',
            'iconClass' => 'uil-mobile-android',
            'desc' => 'Check if the current chamber is live.',
            'color' => 'item-green',
            'border' => 'item-green-border',
        ],
        'BEER' => [
            'name' => 'Cold Beer',
            'iconClass' => 'uil-glass',
            'desc' => 'Safely eject the current shell from the chamber.',
            'color' => 'item-yellow',
            'border' => 'item-yellow-border',
        ],
        'HANDSAW' => [
            'name' => 'Handsaw',
            'iconClass' => 'uil-wrench',
            'desc' => 'Saw the barrel. Next live round deals double damage.',
            'color' => 'item-purple',
            'border' => 'item-purple-border',
        ],
    ],
];
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Liar's Dice - Buckshot Roulette</title>
    <link rel="stylesheet" href="./assets/css/style.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
    <a class="back-to-webpage" href="/home.php">BACK TO WEBPAGE</a>
    <div id="app">
        <div id="scene-root"></div>
        <div id="ui-root"></div>
    </div>
    <script>
      window.__GAME_CONFIG__ = <?php echo json_encode($gameConfig, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?>;
      window.__AUTH_USER__ = <?php echo json_encode($authUser, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?>;
    </script>
    <?php echo php_ui_templates(); ?>
    <script type="module" src="./assets/js/game.js"></script>
</body>
</html>
