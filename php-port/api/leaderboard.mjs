import { handleLeaderboardRequest } from '../server/leaderboard-handler.mjs';

export default async function handler(req, res) {
  const rawQuery = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
  const event = {
    method: req.method,
    httpMethod: req.method,
    path: req.url.split('?')[0],
    rawQuery,
    body: req.body ? JSON.stringify(req.body) : '',
    headers: req.headers,
  };

  const result = await handleLeaderboardRequest(event);
  res.status(result.statusCode).setHeader('Content-Type', 'application/json; charset=utf-8').send(result.body);
}
