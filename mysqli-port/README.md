# Liar's Dice - Buckshot Roulette (PHP/MySQLi)

This folder is the PHP/MySQLi version of the site for the 3D browser game.

It only contains:

- the 3D game page
- player login, registration, and logout
- the 3D game leaderboard page
- the MySQLi API that saves and reads 3D game leaderboard entries

There is no admin panel or separate practical game in this version.

## Requirements

- PHP 8+
- PHP `mysqli` extension enabled
- MySQL or MariaDB
- Node.js only if you want to run the JavaScript rule tests

## Setup

1. Import the database file:

```sql
database/leaderboard.sql
```

This creates the `users` table and the `leaderboard_entries` table used by the 3D game.

2. Configure database credentials if your local setup is not the default:

```bash
LEADERBOARD_DB_HOST=127.0.0.1
LEADERBOARD_DB_PORT=3306
LEADERBOARD_DB_NAME=liars_dice_buckshot_roulette
LEADERBOARD_DB_USER=root
LEADERBOARD_DB_PASSWORD=
```

3. Start the PHP server from this folder:

```bash
php -S 127.0.0.1:8080 -t public
```

4. Open the game:

```txt
http://127.0.0.1:8080/
```

## Main Pages

- `/index.php` - redirects to the 3D game
- `/browser-game.php` - the 3D game
- `/home.php` - simple PHP home page
- `/register.php` - player account creation
- `/login.php` - player login
- `/logout.php` - logout
- `/scores.php` - 3D game leaderboard
- `/api/leaderboard.php` - JSON API used by the game

## How Scores Work

1. The player finishes the 3D game.
2. If the player is not logged in, the browser keeps the finished game result in local storage.
3. The player can login or register, then return to the 3D game without losing the result.
4. The game shows the codename save screen.
5. The browser sends the score to `/api/leaderboard.php`.
6. PHP checks the logged-in user session and validates the submitted data.
7. `src/Leaderboard.php` saves the entry with MySQLi prepared statements.
8. `/scores.php` and the in-game leaderboard both read from `leaderboard_entries`.

## Database Tables

The users table stores:

- `username`
- `password_hash`
- `created_at`

The leaderboard table stores:

- `user_id`
- `codename`
- `score`
- `outcome`
- `difficulty`
- `turns`
- `player_hp`
- `dealer_hp`
- `created_at`

## Syntax Checks

Run these from `mysqli-port`:

```bash
php -l public/index.php
php -l public/home.php
php -l public/browser-game.php
php -l public/login.php
php -l public/register.php
php -l public/logout.php
php -l public/scores.php
php -l public/api/leaderboard.php
php -l public/includes/init.php
php -l public/includes/header.php
php -l src/Database.php
php -l src/Auth.php
php -l src/Leaderboard.php
node --check public/assets/js/game.js
node --check public/assets/js/leaderboard-api.js
node --check public/assets/js/ui.js
```
