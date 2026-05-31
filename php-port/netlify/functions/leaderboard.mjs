import { handleLeaderboardRequest } from '../../server/leaderboard-handler.mjs';

export async function handler(event) {
  return handleLeaderboardRequest(event);
}
