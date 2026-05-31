import { MongoClient } from 'mongodb';

const DEFAULT_LIMIT = 8;
const MAX_LIMIT = 20;
const COLLECTION_NAME = process.env.MONGODB_COLLECTION || 'leaderboard_entries';
const DATABASE_NAME = process.env.MONGODB_DB_NAME || 'liars_dice_buckshot_roulette';

let clientPromise;
let indexesPromise;

class LeaderboardUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LeaderboardUnavailableError';
  }
}

function getMongoClient() {
  if (!clientPromise) {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!uri) {
      throw new LeaderboardUnavailableError('Missing MONGO_URI (or MONGODB_URI).');
    }
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 4000,
      socketTimeoutMS: 5000,
      maxPoolSize: 2,
    });
    clientPromise = client.connect();
  }
  return clientPromise;
}

async function getCollection() {
  try {
    const client = await getMongoClient();
    const collection = client.db(DATABASE_NAME).collection(COLLECTION_NAME);
    if (!indexesPromise) {
      indexesPromise = collection.createIndex({ codename: 1 }, { unique: true });
    }
    await indexesPromise;
    return collection;
  } catch (error) {
    clientPromise = null;
    indexesPromise = null;
    if (error instanceof LeaderboardUnavailableError) {
      throw error;
    }
    throw new LeaderboardUnavailableError(error.message || 'Leaderboard database is unavailable.');
  }
}

function readBody(event) {
  if (!event.body) {
    return {};
  }
  try {
    return JSON.parse(event.body);
  } catch {
    return {};
  }
}

function parseLimit(params) {
  const raw = Number(params.get('limit') || DEFAULT_LIMIT);
  if (!Number.isFinite(raw)) {
    return DEFAULT_LIMIT;
  }
  return Math.max(1, Math.min(MAX_LIMIT, Math.trunc(raw)));
}

function sanitizeCodename(value) {
  const codename = String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);

  if (!codename) {
    throw new Error('Codename is required.');
  }
  if (!/^[A-Z0-9][A-Z0-9_-]{2,15}$/.test(codename)) {
    throw new Error('Codename must be 3-16 chars, letters/numbers/underscore/hyphen only.');
  }
  return codename;
}

function sanitizeEnum(value, allowed, label) {
  const normalized = String(value || '').trim().toUpperCase();
  if (!allowed.includes(normalized)) {
    throw new Error(`${label} must be ${allowed.join(' or ')}.`);
  }
  return normalized;
}

function toInt(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return 0;
  }
  return Math.max(0, Math.trunc(n));
}

function mapEntry(doc) {
  return {
    id: String(doc._id),
    codename: doc.codename,
    score: doc.score,
    outcome: doc.outcome,
    difficulty: doc.difficulty,
    turns: doc.turns,
    player_hp: doc.player_hp,
    dealer_hp: doc.dealer_hp,
    created_at: doc.created_at?.toISOString?.() || null,
    updated_at: doc.updated_at?.toISOString?.() || null,
  };
}

function response(statusCode, payload) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  };
}

async function listEntries(url) {
  const limit = parseLimit(url.searchParams);
  try {
    const collection = await getCollection();
    const docs = await collection.find({}, { sort: { score: -1, created_at: -1 }, limit }).toArray();
    return response(200, { ok: true, items: docs.map(mapEntry) });
  } catch (error) {
    return response(200, {
      ok: true,
      items: [],
      warning: error.message || 'Leaderboard is temporarily unavailable.',
    });
  }
}

async function createEntry(event) {
  const body = readBody(event);
  const now = new Date();
  const entry = {
    codename: sanitizeCodename(body.codename),
    score: toInt(body.score),
    outcome: sanitizeEnum(body.outcome || 'LOSS', ['WIN', 'LOSS'], 'Outcome'),
    difficulty: sanitizeEnum(body.difficulty || 'NORMAL', ['NORMAL', 'HARD'], 'Difficulty'),
    turns: toInt(body.turns),
    player_hp: toInt(body.player_hp),
    dealer_hp: toInt(body.dealer_hp),
    created_at: now,
    updated_at: now,
  };

  const collection = await getCollection();
  try {
    const duplicate = await collection.findOne({ codename: entry.codename }, { projection: { _id: 1 } });
    if (duplicate) {
      return response(409, { ok: false, error: 'Codename already exists. Pick a unique one.' });
    }

    const result = await collection.insertOne(entry);
    return response(201, { ok: true, id: String(result.insertedId) });
  } catch (error) {
    if (error?.code === 11000) {
      return response(409, { ok: false, error: 'Codename already exists. Pick a unique one.' });
    }
    throw error;
  }
}

export async function handleLeaderboardRequest(event) {
  try {
    const base = `https://${event.headers?.host || 'localhost'}`;
    const url = new URL(event.path || '/', base);
    if (event.rawQuery) {
      url.search = event.rawQuery;
    }

    const method = (event.httpMethod || event.method || 'GET').toUpperCase();
    if (method === 'GET') {
      return await listEntries(url);
    }
    if (method === 'POST') {
      return await createEntry(event);
    }
    return response(405, { ok: false, error: 'Method not allowed.' });
  } catch (error) {
    if (error instanceof LeaderboardUnavailableError) {
      return response(503, { ok: false, error: 'Leaderboard database is unavailable. Check MONGO_URI and MongoDB Atlas Network Access.' });
    }
    return response(422, { ok: false, error: error.message || 'Request failed.' });
  }
}
