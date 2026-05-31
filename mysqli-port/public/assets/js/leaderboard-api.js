export class LeaderboardApi {
  constructor(endpoint = './api/leaderboard.php') {
    this.endpoint = endpoint;
  }

  async list(limit = 8) {
    const response = await fetch(`${this.endpoint}?limit=${limit}`, {
      headers: { Accept: 'application/json' },
    });
    return this.parseResponse(response);
  }

  async create(payload) {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return this.parseResponse(response);
  }

  async parseResponse(response) {
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Leaderboard request failed.');
    }
    return data;
  }
}
