'use strict';

const fs = require('node:fs');
const path = require('node:path');

const sqliteSchema = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    completed_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, lesson_id)
  );
  CREATE TABLE IF NOT EXISTS learner_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    current_level TEXT NOT NULL DEFAULT 'A2',
    target_level TEXT NOT NULL DEFAULT 'B2',
    daily_minutes INTEGER NOT NULL DEFAULT 15,
    placement_completed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS learning_events (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    skill TEXT NOT NULL,
    cefr TEXT NOT NULL,
    is_correct INTEGER,
    error_tag TEXT,
    topic TEXT,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    payload_json TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS learning_events_user_created_idx ON learning_events (user_id, created_at);
  CREATE TABLE IF NOT EXISTS review_items (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    repetitions INTEGER NOT NULL DEFAULT 0,
    interval_days INTEGER NOT NULL DEFAULT 0,
    due_at INTEGER NOT NULL,
    last_result INTEGER,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, topic)
  );
  CREATE TABLE IF NOT EXISTS teacher_messages (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
`;

// RLS without policies blocks Supabase's public Data API; the server's database role still has access.
const postgresSchema = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
  CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    completed_at BIGINT NOT NULL,
    PRIMARY KEY (user_id, lesson_id)
  );
  CREATE TABLE IF NOT EXISTS learner_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    current_level TEXT NOT NULL DEFAULT 'A2',
    target_level TEXT NOT NULL DEFAULT 'B2',
    daily_minutes INTEGER NOT NULL DEFAULT 15,
    placement_completed INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS learning_events (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    skill TEXT NOT NULL,
    cefr TEXT NOT NULL,
    is_correct INTEGER,
    error_tag TEXT,
    topic TEXT,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    payload_json TEXT,
    created_at BIGINT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS learning_events_user_created_idx ON learning_events (user_id, created_at);
  CREATE TABLE IF NOT EXISTS review_items (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    repetitions INTEGER NOT NULL DEFAULT 0,
    interval_days INTEGER NOT NULL DEFAULT 0,
    due_at BIGINT NOT NULL,
    last_result INTEGER,
    updated_at BIGINT NOT NULL,
    PRIMARY KEY (user_id, topic)
  );
  CREATE TABLE IF NOT EXISTS teacher_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at BIGINT NOT NULL
  );
  ALTER TABLE users ENABLE ROW LEVEL SECURITY;
  ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
  ALTER TABLE progress ENABLE ROW LEVEL SECURITY;
  ALTER TABLE learner_profiles ENABLE ROW LEVEL SECURITY;
  ALTER TABLE learning_events ENABLE ROW LEVEL SECURITY;
  ALTER TABLE review_items ENABLE ROW LEVEL SECURITY;
  ALTER TABLE teacher_messages ENABLE ROW LEVEL SECURITY;
`;

function openSqlite(databasePath) {
  const { DatabaseSync } = require('node:sqlite');
  if (databasePath !== ':memory:') fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(sqliteSchema);
  return {
    ready: Promise.resolve(),
    get: async (sql, params = []) => db.prepare(sql).get(...params) || null,
    all: async (sql, params = []) => db.prepare(sql).all(...params),
    run: async (sql, params = []) => { db.prepare(sql).run(...params); },
    close: async () => db.close()
  };
}

function postgresConfig(databaseUrl, caCertificate, allowInsecureLocal) {
  const url = new URL(databaseUrl);
  for (const parameter of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']) {
    url.searchParams.delete(parameter);
  }
  const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname);
  let ssl;
  if (caCertificate) {
    ssl = { ca: caCertificate.replace(/\\n/g, '\n'), rejectUnauthorized: true };
  } else if (local && allowInsecureLocal) {
    ssl = undefined;
  } else if (local) {
    ssl = undefined;
  } else {
    ssl = { rejectUnauthorized: false };
  }
  return { connectionString: url.toString(), ssl, max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 };
}

function openPostgres(databaseUrl, { caCertificate, allowInsecureLocal = false } = {}) {
  const { Pool, types } = require('pg');
  types.setTypeParser(20, value => Number(value));
  const pool = new Pool(postgresConfig(databaseUrl, caCertificate, allowInsecureLocal));
  pool.on('error', error => console.error('Erreur PostgreSQL :', error.message));
  const convert = sql => {
    let index = 0;
    return sql.replace(/\?/g, () => `$${++index}`);
  };
  return {
    ready: pool.query(postgresSchema).then(() => undefined),
    get: async (sql, params = []) => (await pool.query(convert(sql), params)).rows[0] || null,
    all: async (sql, params = []) => (await pool.query(convert(sql), params)).rows,
    run: async (sql, params = []) => { await pool.query(convert(sql), params); },
    close: () => pool.end()
  };
}

function openDatabase({ databaseUrl, databasePath, caCertificate, allowInsecureLocal }) {
  return databaseUrl
    ? openPostgres(databaseUrl, { caCertificate, allowInsecureLocal })
    : openSqlite(databasePath);
}

function isUniqueViolation(error) {
  return error && (error.code === '23505' || /UNIQUE constraint failed/.test(error.message || ''));
}

module.exports = { openDatabase, isUniqueViolation };
