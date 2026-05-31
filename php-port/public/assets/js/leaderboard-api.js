export class LeaderboardApi {
  constructor(endpoint = LeaderboardApi.resolveDefaultEndpoint()) {
    this.endpoint = endpoint;
  }

  static resolveDefaultEndpoint() {
    if (typeof window.__LEADERBOARD_ENDPOINT__ === 'string' && window.__LEADERBOARD_ENDPOINT__.trim()) {
      return window.__LEADERBOARD_ENDPOINT__.trim();
    }

    const host = window.location.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') {
      return './api/leaderboard.php';
    }

    return '/api/leaderboard';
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

  async update(payload) {
    const response = await fetch(this.endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return this.parseResponse(response);
  }

  async remove(id) {
    const response = await fetch(`${this.endpoint}?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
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
