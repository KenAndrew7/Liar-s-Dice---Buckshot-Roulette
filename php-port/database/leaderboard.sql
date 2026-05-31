CREATE DATABASE IF NOT EXISTS liars_dice_buckshot_roulette
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE liars_dice_buckshot_roulette;

CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codename VARCHAR(24) NOT NULL,
  score INT UNSIGNED NOT NULL DEFAULT 0,
  outcome ENUM('WIN', 'LOSS') NOT NULL,
  difficulty ENUM('NORMAL', 'HARD') NOT NULL DEFAULT 'NORMAL',
  turns INT UNSIGNED NOT NULL DEFAULT 0,
  player_hp TINYINT UNSIGNED NOT NULL DEFAULT 0,
  dealer_hp TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_leaderboard_codename (codename),
  KEY idx_leaderboard_score (score DESC),
  KEY idx_leaderboard_created_at (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
