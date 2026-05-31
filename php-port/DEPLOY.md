# Deploy Guide (Vercel / Netlify + MongoDB)

This project now supports static hosting with a serverless leaderboard API.

## What changed

- Static frontend entry: `public/index.html`
- Shared MongoDB API logic: `server/leaderboard-handler.mjs`
- Vercel function: `api/leaderboard.mjs`
- Netlify function: `netlify/functions/leaderboard.mjs`
- Netlify config: `netlify.toml`
- Vercel config: `vercel.json`

## 1) Install deps

```bash
npm install
```

## 2) MongoDB env vars

Set these in your hosting dashboard:

- `MONGODB_URI`
- `MONGODB_DB_NAME` (default: `liars_dice_buckshot_roulette`)
- `MONGODB_COLLECTION` (default: `leaderboard_entries`)

Do not put secrets in source files.

## 3) Deploy to Vercel

1. Import the `php-port` folder as the project root.
2. Framework preset: `Other`.
3. Build command: none.
4. Output directory: `public` (already set in `vercel.json`).
5. Add env vars above.
6. Deploy.

Leaderboard endpoint uses `/api/leaderboard`.

## 4) Deploy to Netlify

1. Import the repo and set base directory to `php-port`.
2. Build command: none.
3. Publish directory: `public` (already set in `netlify.toml`).
4. Functions directory: `netlify/functions` (already set in `netlify.toml`).
5. Add env vars above.
6. Deploy.

`netlify.toml` rewrites `/api/*` to Netlify functions.

## 5) Local runs

- Legacy PHP mode:
  ```bash
  php -S 127.0.0.1:8080 -t public
  ```
  Uses `./api/leaderboard.php` on localhost.

- Static mode:
  ```bash
  npm run start:static
  ```
  For static mode + leaderboard locally, run under Netlify/Vercel local dev tooling or set up your own `/api/leaderboard`.
