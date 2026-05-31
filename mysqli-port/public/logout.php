<?php
declare(strict_types=1);

require __DIR__ . '/includes/init.php';

$auth->logout();
redirect_to('/home.php');
