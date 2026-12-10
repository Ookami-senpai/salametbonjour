'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const lessons = require('./lessons');

const DAY = 24 * 60 * 60 * 1000;
const publicFiles = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json; charset=utf-8'],
  '/icon.svg': ['icon.svg', 'image/svg+xml'],
  '/apple-touch-icon.png': ['apple-touch-icon.png', 'image/png']
};

function createApp({ databasePath = path.join(__dirname, 'data', 'app.sqlite'), secureCookies = false } = {}) {
  if (databasePath !== ':memory:') fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(`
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
  `);
  const attempts = new Map();
  const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
  const cookieOptions = `HttpOnly; SameSite=Strict; Path=/${secureCookies ? '; Secure' : ''}`;

  function json(res, status, data, headers = {}) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
    res.end(JSON.stringify(data));
  }

  function session(req) {
    const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith('session='));
    const token = cookie ? cookie.slice('session='.length) : '';
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    return db.prepare(`
      SELECT users.id, users.name, users.email
      FROM sessions JOIN users ON sessions.user_id = users.id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(hashToken(token), Date.now()) || null;
  }

  function newSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hashToken(token), userId, Date.now() + 30 * DAY);
    return `session=${token}; ${cookieOptions}; Max-Age=${30 * 24 * 60 * 60}`;
  }

  async function body(req) {
    let data = '';
    for await (const chunk of req) {
      data += chunk;
      if (Buffer.byteLength(data) > 8192) {
        const error = new Error('Données trop volumineuses.');
        error.status = 413;
        throw error;
      }
    }
    try {
      const parsed = JSON.parse(data);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new SyntaxError();
      return parsed;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      error.status = 400;
      error.message = 'Données invalides.';
      throw error;
    }
  }

  function rateLimited(req) {
    const now = Date.now();
    for (const [address, entry] of attempts) {
      if (entry.expires <= now) attempts.delete(address);
    }
    const address = req.socket.remoteAddress || 'unknown';
    const entry = attempts.get(address) || { count: 0, expires: now + 15 * 60 * 1000 };
    entry.count += 1;
    attempts.set(address, entry);
    return entry.count > 20;
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && publicFiles[url.pathname]) {
        const [file, type] = publicFiles[url.pathname];
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
        fs.createReadStream(path.join(__dirname, 'public', file)).pipe(res);
        return;
      }
      if (req.method === 'POST' && req.headers.origin) {
        let origin;
        try { origin = new URL(req.headers.origin); } catch { return json(res, 403, { error: 'Origine non autorisée.' }); }
        if (origin.host !== req.headers.host || !['http:', 'https:'].includes(origin.protocol)) {
          return json(res, 403, { error: 'Origine non autorisée.' });
        }
      }
      if (req.method === 'POST' && !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
        return json(res, 415, { error: 'Format de données non accepté.' });
      }
      if (req.method === 'POST' && (url.pathname === '/api/register' || url.pathname === '/api/login')) {
        if (rateLimited(req)) return json(res, 429, { error: 'Trop de tentatives. Réessayez dans quelques minutes.' });
        const input = await body(req);
        const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
        const password = typeof input.password === 'string' ? input.password : '';
        if (url.pathname === '/api/register') {
          const name = typeof input.name === 'string' ? input.name.trim() : '';
          if (name.length < 1 || name.length > 50 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128) {
            return json(res, 400, { error: 'Vérifiez votre prénom, votre adresse e-mail et votre mot de passe (8 à 128 caractères).' });
          }
          if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
            return json(res, 409, { error: 'Cette adresse e-mail est déjà utilisée.' });
          }
          const salt = crypto.randomBytes(16).toString('hex');
          const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
          const result = db.prepare('INSERT INTO users (name, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)').run(name, email, passwordHash, salt, Date.now());
          return json(res, 201, { user: { name, email } }, { 'Set-Cookie': newSession(Number(result.lastInsertRowid)) });
        }
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (password.length > 128) return json(res, 401, { error: 'Adresse e-mail ou mot de passe incorrect.' });
        const candidate = crypto.scryptSync(password, user ? user.salt : '00000000000000000000000000000000', 64);
        const expected = user ? Buffer.from(user.password_hash, 'hex') : Buffer.alloc(64);
        if (!user || !crypto.timingSafeEqual(candidate, expected)) {
          return json(res, 401, { error: 'Adresse e-mail ou mot de passe incorrect.' });
        }
        return json(res, 200, { user: { name: user.name, email: user.email } }, { 'Set-Cookie': newSession(user.id) });
      }
      if (req.method === 'GET' && url.pathname === '/api/me') {
        const user = session(req);
        return json(res, 200, { user: user ? { name: user.name, email: user.email } : null });
      }
      if (req.method === 'POST' && url.pathname === '/api/logout') {
        const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith('session='));
        const token = cookie ? cookie.slice('session='.length) : '';
        if (/^[a-f0-9]{64}$/.test(token)) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
        return json(res, 200, { ok: true }, { 'Set-Cookie': `session=; ${cookieOptions}; Max-Age=0` });
      }
      if (url.pathname.startsWith('/api/')) {
        const user = session(req);
        if (!user) return json(res, 401, { error: 'Connectez-vous pour continuer.' });
        if (req.method === 'GET' && url.pathname === '/api/lessons') {
          const completed = db.prepare('SELECT lesson_id FROM progress WHERE user_id = ?').all(user.id).map(row => row.lesson_id);
          return json(res, 200, { lessons, completed });
        }
        if (req.method === 'POST' && url.pathname === '/api/progress') {
          const input = await body(req);
          if (!lessons.some(lesson => lesson.id === input.lessonId)) return json(res, 400, { error: 'Leçon inconnue.' });
          const level = input.level === undefined ? 1 : input.level;
          if (!Number.isInteger(level) || level < 1 || level > 3) return json(res, 400, { error: 'Niveau inconnu.' });
          const progressId = level === 1 ? input.lessonId : `${input.lessonId}:${level}`;
          db.prepare('INSERT OR IGNORE INTO progress (user_id, lesson_id, completed_at) VALUES (?, ?, ?)').run(user.id, progressId, Date.now());
          return json(res, 200, { ok: true });
        }
      }
      return json(res, 404, { error: 'Page introuvable.' });
    } catch (error) {
      if (!error.status) console.error('Erreur serveur :', error);
      if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : 'Une erreur serveur est survenue.' });
      else res.destroy(error);
    }
  });
  return { server, close: () => db.close() };
}

if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 3000);
  const app = createApp({ secureCookies: process.env.SECURE_COOKIES === 'true' });
  app.server.listen(port, host, () => console.log(`Application disponible sur http://${host}:${port}`));
}

module.exports = { createApp };
