'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { openDatabase, isUniqueViolation } = require('./db');
const lessons = require('./lessons');
const assessments = require('./assessments');
const placement = require('./placement');
const { createAiService, formatFeedback } = require('./ai');

const DAY = 24 * 60 * 60 * 1000;
const LEVELS = ['A2', 'A2+', 'B1', 'B1+', 'B2'];
const SKILLS = new Set(['grammar', 'conjugation', 'vocabulary', 'reading', 'listening', 'speaking', 'writing', 'pronunciation']);
const EVENT_TYPES = new Set(['exercise', 'lesson', 'placement', 'writing', 'listening', 'review']);
const ERROR_TAGS = new Set(['grammar', 'conjugation', 'vocabulary', 'spelling', 'syntax', 'reading', 'listening', 'speaking', 'pronunciation']);
const publicFiles = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/mp2i.js': ['mp2i.js', 'text/javascript; charset=utf-8'],
  '/mp2i-ocaml.js': ['mp2i-ocaml.js', 'text/javascript; charset=utf-8'],
  '/mp2i-analysis.js': ['mp2i-analysis.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json; charset=utf-8'],
  '/service-worker.js': ['service-worker.js', 'text/javascript; charset=utf-8'],
  '/mp2i-worker.js': ['mp2i-worker.js', 'text/javascript; charset=utf-8'],
  '/icon.svg': ['icon.svg', 'image/svg+xml'],
  '/apple-touch-icon.png': ['apple-touch-icon.png', 'image/png']
};

const compilerFiles = {
  '/compiler/index.js': ['browsercc/dist/index.js', 'text/javascript; charset=utf-8'],
  '/compiler/clang.js': ['browsercc/dist/clang.js', 'text/javascript; charset=utf-8'],
  '/compiler/lld.js': ['browsercc/dist/lld.js', 'text/javascript; charset=utf-8'],
  '/compiler/clang.wasm': ['browsercc/dist/clang.wasm', 'application/wasm'],
  '/compiler/lld.wasm': ['browsercc/dist/lld.wasm', 'application/wasm'],
  '/compiler/sysroot.tar': ['browsercc/dist/sysroot.tar', 'application/x-tar']
};
for (const name of ['index', 'wasi', 'fd', 'fs_mem', 'fs_opfs', 'strace', 'wasi_defs', 'debug']) {
  compilerFiles[`/wasi/${name}.js`] = [`@bjorn3/browser_wasi_shim/dist/${name}.js`, 'text/javascript; charset=utf-8'];
}

function publicLesson(lesson) {
  const content = { ...lesson, situation: { ...lesson.situation } };
  delete content.answer;
  delete content.situation.answer;
  content.situation.dialogue = lesson.situation.dialogue.map(turn => {
    const publicTurn = { ...turn };
    delete publicTurn.answer;
    return publicTurn;
  });
  return content;
}

function createApp({
  databasePath = path.join(__dirname, 'data', 'app.sqlite'),
  databaseUrl,
  caCertificate,
  allowInsecureLocal = false,
  secureCookies = false,
  aiService = createAiService()
} = {}) {
  const db = openDatabase({ databasePath, databaseUrl, caCertificate, allowInsecureLocal });
  const attempts = new Map();
  const assistantAttempts = new Map();
  const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
  const cookieOptions = `HttpOnly; SameSite=Strict; Path=/${secureCookies ? '; Secure' : ''}`;

  function json(res, status, data, headers = {}) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
    res.end(JSON.stringify(data));
  }

  async function session(req) {
    const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith('session='));
    const token = cookie ? cookie.slice('session='.length) : '';
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    return db.get(`
      SELECT users.id, users.name, users.email
      FROM sessions JOIN users ON sessions.user_id = users.id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `, [hashToken(token), Date.now()]);
  }

  async function newSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    await db.run('DELETE FROM sessions WHERE expires_at <= ?', [Date.now()]);
    await db.run('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', [hashToken(token), userId, Date.now() + 30 * DAY]);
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

  async function audioBody(req, limit = 5 * 1024 * 1024) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) {
        const error = new Error('L’enregistrement dépasse la limite de 5 Mo.');
        error.status = 413;
        throw error;
      }
      chunks.push(chunk);
    }
    return Buffer.concat(chunks, size);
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

  async function learnerProfile(userId) {
    const now = Date.now();
    await db.run(
      'INSERT INTO learner_profiles (user_id, current_level, target_level, daily_minutes, placement_completed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id) DO NOTHING',
      [userId, 'A2', 'B2', 15, 0, now, now]
    );
    return db.get('SELECT * FROM learner_profiles WHERE user_id = ?', [userId]);
  }

  function assistantFallback(message, mode = 'chat') {
    const original = message.trim();
    const lower = original.toLocaleLowerCase('fr-FR');
    const siConditional = original.match(/(si\s+[^.!?]*\bavais\b[^.!?]*,\s*je\s+)([a-zà-ÿ]+rai)\b/i);
    if (siConditional) {
      const correctedVerb = siConditional[2].replace(/rai$/i, 'rais');
      const corrected = original.replace(siConditional[0], `${siConditional[1]}${correctedVerb}`);
      return `Ta phrase est presque correcte !\n\nPhrase corrigée : « ${corrected} »\n\nRègle : si + imparfait → conditionnel présent. Ici, on écrit « ${correctedVerb} » et non « ${siConditional[2]} ».\n\nExemple : « Si j’avais plus de temps, je lirais davantage. »\n\nÀ toi : complète « Si nous habitions près de la mer, nous ___ souvent. »`;
    }
    if (/\bbeaucoup\s+des\b/i.test(original)) {
      return `Correction : remplace « beaucoup des » par « beaucoup de » devant un nom en général.\n\nExemple : « Elle lit beaucoup de livres. »\n\nEssaie de corriger ta phrase avec cette règle.`;
    }
    if (/\bdepuis\b/i.test(original) && /\b(j'ai|tu as|il a|elle a|nous avons|vous avez|ils ont|elles ont)\b/i.test(original)) {
      return `Si la situation continue au présent, on emploie souvent le présent avec « depuis ».\n\nExemple : « J’habite ici depuis deux ans. »\n\nCette règle dépend du sens : indique si l’action est toujours en cours pour que je puisse vérifier ta phrase.`;
    }
    if (mode === 'writing') {
      return `Merci pour ton texte. Je peux t’aider à l’améliorer, mais la correction automatique de base ne vérifie que quelques règles ciblées et ne peut pas certifier l’orthographe ou le niveau.\n\nConseil : vérifie les accords sujet-verbe, les temps verbaux et les connecteurs. Pour une analyse phrase par phrase, l’administrateur peut configurer un service IA côté serveur.`;
    }
    if (/\b(exemple|exemples|comment|pourquoi|règle)\b/i.test(lower)) {
      return `Bien sûr ! Pour que je t’explique précisément, envoie le mot, la règle ou la phrase qui te pose question. Je peux déjà t’aider sur quelques difficultés fréquentes, comme « si + imparfait → conditionnel ».\n\nExemple : « Si j’avais le temps, je voyagerais. »`;
    }
    return `Merci pour ta question ! Je suis ton professeur de français. Pour une explication précise, envoie une phrase complète ou nomme la notion (grammaire, conjugaison, vocabulaire…).\n\nLe mode de démonstration reconnaît quelques erreurs fréquentes. Pour une conversation libre et des corrections détaillées, un service IA doit être configuré par l’administrateur.`;
  }

  async function assistantReply(messages, mode = 'chat', level = 'A2') {
    const result = await aiService.generate(messages, mode, level);
    if (result) return result;
    return {
      reply: assistantFallback(messages[messages.length - 1].content, mode),
      hasCorrection: false,
      correction: null
    };
  }

  function assistantRateLimited(req) {
    const address = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    for (const [key, entry] of assistantAttempts) {
      if (entry.expires <= now) assistantAttempts.delete(key);
    }
    const entry = assistantAttempts.get(address);
    if (!entry || entry.expires <= now) {
      assistantAttempts.set(address, { count: 1, expires: now + 60 * 1000 });
      return false;
    }
    entry.count += 1;
    return entry.count > 8;
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    try {
      await db.ready;
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && url.pathname === '/health') {
        return json(res, 200, { ok: true });
      }
      const ocamlAsset = /^\/ocaml-runtime\/(worker-entry\.js|worker\.js|(?:stdlib|libs)\/[a-zA-Z0-9_.-]+\.(?:cmi|cma|txt))$/.exec(url.pathname);
      if (req.method === 'GET' && ocamlAsset) {
        const host = req.headers.host;
        if (!host || !/^(?:[a-zA-Z0-9.-]+|\[[0-9a-fA-F:]+\])(?::\d{1,5})?$/.test(host)) {
          return json(res, 400, { error: 'Hôte invalide.' });
        }
        const forwardedProtocol = req.headers['x-forwarded-proto'];
        const protocol = req.socket.encrypted || forwardedProtocol === 'https' ? 'https' : 'http';
        const assetSource = `${protocol}://${host}/ocaml-runtime/`;
        res.setHeader('Content-Security-Policy', `default-src 'none'; script-src ${assetSource} 'unsafe-eval'; connect-src ${assetSource}`);
        const file = path.join(__dirname, 'node_modules', '@live-codes', 'ocaml', 'assets', 'interpreter', ocamlAsset[1]);
        const stream = fs.createReadStream(file);
        stream.on('open', () => {
          res.writeHead(200, {
            'Content-Type': ocamlAsset[1].endsWith('.js') ? 'text/javascript; charset=utf-8' : 'application/octet-stream',
            'Cache-Control': 'public, max-age=86400'
          });
          stream.pipe(res);
        });
        stream.on('error', error => {
          console.error('Erreur de chargement de l’interpréteur OCaml :', error);
          if (!res.headersSent) json(res, error.code === 'ENOENT' ? 404 : 500, { error: 'Ressource OCaml indisponible.' });
          else res.destroy(error);
        });
        res.on('close', () => stream.destroy());
        return;
      }
      if (req.method === 'GET' && compilerFiles[url.pathname]) {
        const [file, type] = compilerFiles[url.pathname];
        const stream = fs.createReadStream(path.join(__dirname, 'node_modules', file));
        stream.on('open', () => {
          res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' });
          stream.pipe(res);
        });
        stream.on('error', error => {
          console.error('Erreur de chargement du compilateur local :', error);
          if (!res.headersSent) json(res, 500, { error: 'Le compilateur local est indisponible.' });
          else res.destroy(error);
        });
        res.on('close', () => stream.destroy());
        return;
      }
      if (req.method === 'GET' && publicFiles[url.pathname]) {
        const [file, type] = publicFiles[url.pathname];
        if (url.pathname === '/mp2i-worker.js') {
          res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'");
        }
        res.writeHead(200, {
          'Content-Type': type,
          'Cache-Control': 'no-cache',
          ...(url.pathname === '/service-worker.js' ? { 'Service-Worker-Allowed': '/' } : {})
        });
        fs.createReadStream(path.join(__dirname, 'public', file)).pipe(res);
        return;
      }
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.headers.origin) {
        let origin;
        try { origin = new URL(req.headers.origin); } catch { return json(res, 403, { error: 'Origine non autorisée.' }); }
        if (origin.host !== req.headers.host || !['http:', 'https:'].includes(origin.protocol)) {
          return json(res, 403, { error: 'Origine non autorisée.' });
        }
      }
      const isAudioTranscription = req.method === 'POST' && url.pathname === '/api/teacher/transcription';
      if (['POST', 'PUT', 'PATCH'].includes(req.method)
        && !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')
        && !(isAudioTranscription && /^audio\//i.test(req.headers['content-type'] || ''))) {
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
          const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
          if (existing) {
            return json(res, 409, { error: 'Cette adresse e-mail est déjà utilisée.' });
          }
          const salt = crypto.randomBytes(16).toString('hex');
          const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
          try {
            await db.run('INSERT INTO users (name, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)', [name, email, passwordHash, salt, Date.now()]);
          } catch (error) {
            if (isUniqueViolation(error)) {
              return json(res, 409, { error: 'Cette adresse e-mail est déjà utilisée.' });
            }
            throw error;
          }
          const user = await db.get('SELECT id FROM users WHERE email = ?', [email]);
          return json(res, 201, { user: { name, email } }, { 'Set-Cookie': await newSession(user.id) });
        }
        const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
        if (password.length > 128) return json(res, 401, { error: 'Adresse e-mail ou mot de passe incorrect.' });
        const candidate = crypto.scryptSync(password, user ? user.salt : '00000000000000000000000000000000', 64);
        const expected = user ? Buffer.from(user.password_hash, 'hex') : Buffer.alloc(64);
        if (!user || !crypto.timingSafeEqual(candidate, expected)) {
          return json(res, 401, { error: 'Adresse e-mail ou mot de passe incorrect.' });
        }
        return json(res, 200, { user: { name: user.name, email: user.email } }, { 'Set-Cookie': await newSession(user.id) });
      }
      if (req.method === 'GET' && url.pathname === '/api/me') {
        const user = await session(req);
        return json(res, 200, { user: user ? { name: user.name, email: user.email } : null });
      }
      if (req.method === 'POST' && url.pathname === '/api/logout') {
        const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith('session='));
        const token = cookie ? cookie.slice('session='.length) : '';
        if (/^[a-f0-9]{64}$/.test(token)) await db.run('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
        return json(res, 200, { ok: true }, { 'Set-Cookie': `session=; ${cookieOptions}; Max-Age=0` });
      }
      if (url.pathname.startsWith('/api/')) {
        const user = await session(req);
        if (!user) return json(res, 401, { error: 'Connectez-vous pour continuer.' });
        if (req.method === 'GET' && url.pathname === '/api/home') {
          const profile = await learnerProfile(user.id);
          const now = Date.now();
          const totals = await db.get(
            'SELECT COUNT(is_correct) AS exercise_count, COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_count, COALESCE(SUM(duration_seconds), 0) AS duration_seconds FROM learning_events WHERE user_id = ?',
            [user.id]
          );
          const skills = await db.all(
            'SELECT skill, COUNT(*) AS count, COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_count FROM learning_events WHERE user_id = ? AND is_correct IS NOT NULL GROUP BY skill',
            [user.id]
          );
          const recent = await db.all(
            'SELECT event_type, skill, cefr, is_correct, error_tag, topic, duration_seconds, created_at FROM learning_events WHERE user_id = ? AND (topic IS NULL OR topic != ?) ORDER BY created_at DESC LIMIT 20',
            [user.id, 'placement-summary']
          );
          const recentDays = await db.all(
            'SELECT created_at FROM learning_events WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 2000',
            [user.id, now - 40 * DAY]
          );
          const activeDates = [...new Set(recentDays.map(event => new Date(event.created_at).toISOString().slice(0, 10)))];
          let streak = 0;
          let date = new Date();
          const today = date.toISOString().slice(0, 10);
          if (activeDates[0] !== today) date.setUTCDate(date.getUTCDate() - 1);
          while (activeDates.includes(date.toISOString().slice(0, 10))) {
            streak += 1;
            date.setUTCDate(date.getUTCDate() - 1);
          }
          const difficulties = await db.all(
            'SELECT error_tag, COUNT(*) AS count FROM learning_events WHERE user_id = ? AND is_correct = 0 AND error_tag IS NOT NULL GROUP BY error_tag ORDER BY count DESC LIMIT 5',
            [user.id]
          );
          const dueReviews = await db.get('SELECT COUNT(*) AS count FROM review_items WHERE user_id = ? AND due_at <= ?', [user.id, now]);
          const completed = await db.get('SELECT COUNT(*) AS count FROM progress WHERE user_id = ? AND lesson_id NOT LIKE ?', [user.id, 'assessment:%']);
          const placementRecord = await db.get(
            'SELECT payload_json FROM learning_events WHERE user_id = ? AND topic = ? ORDER BY created_at DESC LIMIT 1',
            [user.id, 'placement-summary']
          );
          const placementResult = placementRecord?.payload_json ? JSON.parse(placementRecord.payload_json) : null;
          const monthEvents = await db.all(
            'SELECT created_at, duration_seconds, is_correct FROM learning_events WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 2000',
            [user.id, now - 30 * DAY]
          );
          const activityByDay = new Map();
          for (const event of monthEvents) {
            const day = new Date(event.created_at).toISOString().slice(0, 10);
            const activity = activityByDay.get(day) || { count: 0, correct: 0, seconds: 0 };
            activity.count += 1;
            activity.correct += Number(event.is_correct === 1);
            activity.seconds += Number(event.duration_seconds) || 0;
            activityByDay.set(day, activity);
          }
          const activityDays = Array.from({ length: 30 }, (_, offset) => {
            const day = new Date(now);
            day.setUTCHours(0, 0, 0, 0);
            day.setUTCDate(day.getUTCDate() - (29 - offset));
            const key = day.toISOString().slice(0, 10);
            const activity = activityByDay.get(key) || { count: 0, correct: 0, seconds: 0 };
            return { date: key, count: activity.count, correct: activity.correct, minutes: Math.floor(activity.seconds / 60) };
          });
          const exerciseCount = Number(totals.exercise_count) || 0;
          return json(res, 200, {
            user: { name: user.name, email: user.email },
            profile: {
              currentLevel: profile.current_level,
              targetLevel: profile.target_level,
              dailyMinutes: profile.daily_minutes,
              placementCompleted: Boolean(profile.placement_completed)
            },
            placementResult,
            stats: {
              progressCount: Number(completed.count) || 0,
              exerciseCount,
              successRate: exerciseCount ? Math.round(Number(totals.correct_count) / exerciseCount * 100) : 0,
              minutes: Math.floor((Number(totals.duration_seconds) || 0) / 60),
              streak,
              dueReviews: Number(dueReviews.count) || 0
            },
            skills: skills.map(item => ({
              skill: item.skill,
              count: Number(item.count),
              successRate: Math.round(Number(item.correct_count) / Number(item.count) * 100)
            })),
            activityDays,
            difficulties: difficulties.map(item => ({ tag: item.error_tag, count: Number(item.count) })),
            recent,
            aiConfigured: Boolean(aiService.configured),
            aiProvider: aiService.provider
          });
        }
        if (req.method === 'PUT' && url.pathname === '/api/profile') {
          const input = await body(req);
          if (!LEVELS.includes(input.currentLevel) || !LEVELS.includes(input.targetLevel)
            || LEVELS.indexOf(input.targetLevel) < LEVELS.indexOf(input.currentLevel)
            || ![15, 30, 45, 60].includes(input.dailyMinutes)) {
            return json(res, 400, { error: 'Choisissez un niveau actuel et un objectif entre A2 et B2, ainsi qu’une durée de 15, 30, 45 ou 60 minutes.' });
          }
          const now = Date.now();
          await learnerProfile(user.id);
          await db.run(
            'UPDATE learner_profiles SET current_level = ?, target_level = ?, daily_minutes = ?, updated_at = ? WHERE user_id = ?',
            [input.currentLevel, input.targetLevel, input.dailyMinutes, now, user.id]
          );
          return json(res, 200, {
            profile: {
              currentLevel: input.currentLevel,
              targetLevel: input.targetLevel,
              dailyMinutes: input.dailyMinutes
            }
          });
        }
        if (req.method === 'GET' && url.pathname === '/api/placement') {
          return json(res, 200, {
            questions: placement.publicQuestions(),
            writingPrompt: 'En 5 à 8 phrases, racontez une expérience récente ou expliquez un projet qui compte pour vous.',
            audioSupported: true
          });
        }
        if (req.method === 'POST' && url.pathname === '/api/placement') {
          const input = await body(req);
          if (typeof input.writingSample !== 'string' || input.writingSample.trim().length < 40 || input.writingSample.length > 2000) {
            return json(res, 400, { error: 'Ajoutez au moins quelques phrases (40 caractères minimum, 2 000 maximum) pour compléter le bilan.' });
          }
          if (!Number.isInteger(input.durationSeconds) || input.durationSeconds < 0 || input.durationSeconds > 7200) {
            return json(res, 400, { error: 'Durée du bilan invalide.' });
          }
          const result = placement.evaluatePlacement(input.answers, input.writingSample);
          if (!result) return json(res, 400, { error: 'Le test de positionnement est incomplet ou invalide.' });
          const now = Date.now();
          for (let index = 0; index < input.answers.length; index += 1) {
            const question = placement.questions[index];
            const correct = input.answers[index] === question.answer;
            await db.run(
              'INSERT INTO learning_events (user_id, event_type, skill, cefr, is_correct, error_tag, topic, duration_seconds, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [user.id, 'placement', question.skill, question.level, Number(correct), correct ? null : question.skill, `placement-${question.level}-${question.skill}`, index === 0 ? input.durationSeconds : 0, JSON.stringify({ questionIndex: index }), now]
            );
            if (!correct) {
              const dueAt = now + DAY;
              await db.run(
                'INSERT INTO review_items (user_id, topic, repetitions, interval_days, due_at, last_result, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, topic) DO UPDATE SET repetitions = 0, interval_days = 1, due_at = ?, last_result = 0, updated_at = ?',
                [user.id, `placement-${question.level}-${question.skill}`, 0, 1, dueAt, 0, now, dueAt, now]
              );
            }
          }
          if (input.writingSample.trim()) {
            await db.run(
              'INSERT INTO learning_events (user_id, event_type, skill, cefr, is_correct, error_tag, topic, duration_seconds, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [user.id, 'placement', 'writing', result.level.replace('+', ''), null, null, 'production-ecrite', 0, JSON.stringify({ text: input.writingSample.trim() }), now]
            );
          }
          await learnerProfile(user.id);
          await db.run(
            'UPDATE learner_profiles SET current_level = ?, placement_completed = 1, updated_at = ? WHERE user_id = ?',
            [result.level, now, user.id]
          );
          await db.run(
            'INSERT INTO learning_events (user_id, event_type, skill, cefr, is_correct, error_tag, topic, duration_seconds, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [user.id, 'placement', 'writing', result.level.replace('+', ''), null, null, 'placement-summary', 0, JSON.stringify(result), now]
          );
          return json(res, 200, result);
        }
        if (req.method === 'POST' && url.pathname === '/api/activity') {
          const input = await body(req);
          const topic = typeof input.topic === 'string' ? input.topic.trim().slice(0, 100) : '';
          const errorTag = typeof input.errorTag === 'string' && ERROR_TAGS.has(input.errorTag) ? input.errorTag : null;
          if (!EVENT_TYPES.has(input.eventType) || !SKILLS.has(input.skill) || !LEVELS.includes(input.cefr)
            || (input.correct !== null && typeof input.correct !== 'boolean')
            || !Number.isInteger(input.durationSeconds) || input.durationSeconds < 0 || input.durationSeconds > 7200
            || (input.errorTag != null && !errorTag)) {
            return json(res, 400, { error: 'Données d’activité invalides.' });
          }
          const now = Date.now();
          const payload = input.payload && typeof input.payload === 'object' ? JSON.stringify(input.payload) : null;
          if (payload && payload.length > 4000) return json(res, 400, { error: 'Le détail de cette activité est trop volumineux.' });
          await db.run(
            'INSERT INTO learning_events (user_id, event_type, skill, cefr, is_correct, error_tag, topic, duration_seconds, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [user.id, input.eventType, input.skill, input.cefr, input.correct === null ? null : Number(input.correct), errorTag, topic || null, input.durationSeconds, payload, now]
          );
          if (errorTag && topic) {
            const existing = await db.get('SELECT * FROM review_items WHERE user_id = ? AND topic = ?', [user.id, topic]);
            const repetitions = input.correct ? (Number(existing?.repetitions) || 0) + 1 : 0;
            const intervalDays = input.correct
              ? [1, 3, 7, 14, 30][Math.min(repetitions - 1, 4)]
              : 1;
            const dueAt = now + intervalDays * DAY;
            await db.run(
              'INSERT INTO review_items (user_id, topic, repetitions, interval_days, due_at, last_result, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, topic) DO UPDATE SET repetitions = ?, interval_days = ?, due_at = ?, last_result = ?, updated_at = ?',
              [user.id, topic, repetitions, intervalDays, dueAt, Number(input.correct), now, repetitions, intervalDays, dueAt, Number(input.correct), now]
            );
          }
          return json(res, 201, { ok: true });
        }
        if (req.method === 'GET' && url.pathname === '/api/errors') {
          const errors = await db.all(
            'SELECT topic, error_tag, COUNT(*) AS attempts, MAX(created_at) AS last_seen FROM learning_events WHERE user_id = ? AND is_correct = 0 AND error_tag IS NOT NULL GROUP BY topic, error_tag ORDER BY last_seen DESC LIMIT 100',
            [user.id]
          );
          return json(res, 200, {
            errors: errors.map(error => ({
              topic: error.topic,
              tag: error.error_tag,
              attempts: Number(error.attempts),
              lastSeen: Number(error.last_seen)
            }))
          });
        }
        if (req.method === 'GET' && url.pathname === '/api/reviews') {
          const reviews = await db.all(
            'SELECT topic, repetitions, interval_days, due_at, last_result FROM review_items WHERE user_id = ? ORDER BY due_at LIMIT 100',
            [user.id]
          );
          return json(res, 200, {
            reviews: reviews.map(item => ({
              topic: item.topic,
              repetitions: Number(item.repetitions),
              intervalDays: Number(item.interval_days),
              dueAt: Number(item.due_at),
              lastResult: item.last_result === null ? null : Boolean(item.last_result)
            }))
          });
        }
        if (req.method === 'POST' && url.pathname === '/api/review') {
          const input = await body(req);
          const topic = typeof input.topic === 'string' ? input.topic.trim() : '';
          if (topic.length < 1 || topic.length > 100 || typeof input.correct !== 'boolean') {
            return json(res, 400, { error: 'Réponse de révision invalide.' });
          }
          const now = Date.now();
          const existing = await db.get('SELECT * FROM review_items WHERE user_id = ? AND topic = ?', [user.id, topic]);
          const repetitions = input.correct ? (Number(existing?.repetitions) || 0) + 1 : 0;
          const intervalDays = input.correct ? [1, 3, 7, 14, 30][Math.min(repetitions - 1, 4)] : 1;
          const dueAt = now + intervalDays * DAY;
          await db.run(
            'INSERT INTO review_items (user_id, topic, repetitions, interval_days, due_at, last_result, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, topic) DO UPDATE SET repetitions = ?, interval_days = ?, due_at = ?, last_result = ?, updated_at = ?',
            [user.id, topic, repetitions, intervalDays, dueAt, Number(input.correct), now, repetitions, intervalDays, dueAt, Number(input.correct), now]
          );
          return json(res, 200, { ok: true, intervalDays });
        }
        if (req.method === 'GET' && url.pathname === '/api/teacher') {
          await db.run(
            "DELETE FROM teacher_messages WHERE user_id = ? AND role = 'user' AND id > COALESCE((SELECT MAX(id) FROM teacher_messages WHERE user_id = ? AND role = 'assistant'), 0)",
            [user.id, user.id]
          );
          const messages = await db.all(
            'SELECT role, content, created_at FROM teacher_messages WHERE user_id = ? ORDER BY id DESC LIMIT 40',
            [user.id]
          );
          return json(res, 200, { messages: messages.reverse() });
        }
        if (req.method === 'DELETE' && url.pathname === '/api/teacher') {
          await db.run('DELETE FROM teacher_messages WHERE user_id = ?', [user.id]);
          return json(res, 200, { ok: true });
        }
        if (isAudioTranscription) {
          if (assistantRateLimited(req)) return json(res, 429, { error: 'Vous avez envoyé plusieurs demandes. Réessayez dans une minute.' });
          if (aiService.provider !== 'gemini' || typeof aiService.transcribeAudio !== 'function') {
            return json(res, 503, { error: 'La transcription vocale nécessite que Gemini soit configuré. Vous pouvez saisir votre réponse au clavier.' });
          }
          const mimeType = (req.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase();
          const audio = await audioBody(req);
          const transcript = await aiService.transcribeAudio(audio, mimeType);
          return json(res, 200, { transcript });
        }
        if (req.method === 'POST' && url.pathname === '/api/teacher') {
          if (assistantRateLimited(req)) return json(res, 429, { error: 'Vous avez envoyé plusieurs demandes. Réessayez dans une minute.' });
          const input = await body(req);
          const message = typeof input.message === 'string' ? input.message.trim() : '';
          const modes = new Set(['chat', 'correction', 'daily', 'professional', 'interview', 'administrative', 'debate']);
          if (!message || message.length > 2000 || !modes.has(input.mode)) {
            return json(res, 400, { error: 'Écrivez un message de 2 000 caractères maximum et choisissez un mode valide.' });
          }
          const profile = await learnerProfile(user.id);
          const history = await db.all(
            'SELECT role, content FROM teacher_messages WHERE user_id = ? ORDER BY id DESC LIMIT 12',
            [user.id]
          );
          const conversation = [...history.reverse().slice(-11), { role: 'user', content: message }];
          const result = await assistantReply(conversation, input.mode, profile.current_level);
          const reply = formatFeedback(result);
          await db.run('INSERT INTO teacher_messages (user_id, role, content, created_at) VALUES (?, ?, ?, ?)', [user.id, 'user', message, Date.now()]);
          await db.run('INSERT INTO teacher_messages (user_id, role, content, created_at) VALUES (?, ?, ?, ?)', [user.id, 'assistant', reply, Date.now()]);
          await db.run('DELETE FROM teacher_messages WHERE user_id = ? AND id NOT IN (SELECT id FROM teacher_messages WHERE user_id = ? ORDER BY id DESC LIMIT 40)', [user.id, user.id]);
          return json(res, 200, {
            reply,
            correction: result.hasCorrection ? result.correction : null,
            aiConfigured: Boolean(aiService.configured),
            aiProvider: aiService.provider
          });
        }
        if (req.method === 'POST' && url.pathname === '/api/writing') {
          if (assistantRateLimited(req)) return json(res, 429, { error: 'Vous avez envoyé plusieurs demandes. Réessayez dans une minute.' });
          const input = await body(req);
          const text = typeof input.text === 'string' ? input.text.trim() : '';
          if (text.length < 10 || text.length > 2000
            || !Number.isInteger(input.durationSeconds) || input.durationSeconds < 0 || input.durationSeconds > 7200) {
            return json(res, 400, { error: 'Votre texte doit contenir entre 10 et 2 000 caractères.' });
          }
          const profile = await learnerProfile(user.id);
          const result = await assistantReply([{ role: 'user', content: text }], 'writing', profile.current_level);
          const feedback = formatFeedback(result);
          await db.run(
            'INSERT INTO learning_events (user_id, event_type, skill, cefr, is_correct, error_tag, topic, duration_seconds, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [user.id, 'writing', 'writing', profile.current_level.replace('+', ''), null, null, 'production-ecrite', input.durationSeconds, JSON.stringify({ text, feedback, correction: result.hasCorrection ? result.correction : null }), Date.now()]
          );
          return json(res, 200, {
            feedback,
            correction: result.hasCorrection ? result.correction : null,
            aiConfigured: Boolean(aiService.configured),
            aiProvider: aiService.provider
          });
        }
        if (req.method === 'GET' && url.pathname === '/api/assessment') {
          const publicAssessments = Object.fromEntries(Object.entries(assessments).map(([cefr, assessment]) => [
            cefr,
            { ...assessment, questions: assessment.questions.map(({ prompt, options }) => ({ prompt, options })) }
          ]));
          return json(res, 200, { assessments: publicAssessments });
        }
        if (req.method === 'POST' && url.pathname === '/api/assessment/answer') {
          const input = await body(req);
          if (!Object.hasOwn(assessments, input.cefr) || !Number.isInteger(input.questionIndex)
            || input.questionIndex < 0 || input.questionIndex >= assessments[input.cefr].questions.length
            || !Number.isInteger(input.answer)) {
            return json(res, 400, { error: 'Réponse de mini-test invalide.' });
          }
          return json(res, 200, {
            correct: input.answer === assessments[input.cefr].questions[input.questionIndex].answer
          });
        }
        if (req.method === 'POST' && url.pathname === '/api/assessment') {
          const input = await body(req);
          if (!Object.hasOwn(assessments, input.cefr)) return json(res, 400, { error: 'Niveau d’évaluation inconnu.' });
          const assessment = assessments[input.cefr];
          if (!Array.isArray(input.answers) || input.answers.length !== assessment.questions.length
            || input.answers.some((answer, index) => !Number.isInteger(answer) || answer !== assessment.questions[index].answer)) {
            return json(res, 400, { error: 'Réponses incorrectes : reprenez le mini-test.' });
          }
          await db.run(
            'INSERT INTO progress (user_id, lesson_id, completed_at) VALUES (?, ?, ?) ON CONFLICT (user_id, lesson_id) DO NOTHING',
            [user.id, `assessment:${input.cefr}`, Date.now()]
          );
          return json(res, 200, { ok: true });
        }
        if (req.method === 'GET' && url.pathname === '/api/lessons') {
          const completed = (await db.all('SELECT lesson_id FROM progress WHERE user_id = ?', [user.id])).map(row => row.lesson_id);
          return json(res, 200, { lessons: lessons.map(publicLesson), completed });
        }
        if (req.method === 'POST' && url.pathname === '/api/lesson/answer') {
          const input = await body(req);
          const lesson = lessons.find(item => item.id === input.lessonId);
          if (!lesson || !Number.isInteger(input.stage) || input.stage < 1 || input.stage > 3) {
            return json(res, 400, { error: 'Question de cours invalide.' });
          }
          const question = input.stage === 1
            ? lesson
            : input.stage === 2
              ? lesson.situation
              : lesson.situation.dialogue[0];
          if (!Number.isInteger(input.answer) || input.answer < 0 || input.answer >= question.options.length) {
            return json(res, 400, { error: 'Réponse de cours invalide.' });
          }
          return json(res, 200, {
            correct: input.answer === question.answer,
            correctAnswer: question.options[question.answer],
            correctAnswerIndex: question.answer,
            explanation: lesson.grammar
          });
        }
        if (req.method === 'POST' && url.pathname === '/api/progress') {
          const input = await body(req);
          if (!lessons.some(lesson => lesson.id === input.lessonId)) return json(res, 400, { error: 'Leçon inconnue.' });
          const level = input.level === undefined ? 1 : input.level;
          if (!Number.isInteger(level) || level < 1 || level > 3) return json(res, 400, { error: 'Niveau inconnu.' });
          const progressId = level === 1 ? input.lessonId : `${input.lessonId}:${level}`;
          await db.run('INSERT INTO progress (user_id, lesson_id, completed_at) VALUES (?, ?, ?) ON CONFLICT (user_id, lesson_id) DO NOTHING', [user.id, progressId, Date.now()]);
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
  return { server, close: () => db.close(), ready: db.ready };
}

if (require.main === module) {
  const host = process.env.HOST || '0.0.0.0';
  const port = Number(process.env.PORT || 3000);
  const app = createApp({
    databaseUrl: process.env.DATABASE_URL,
    caCertificate: process.env.DATABASE_CA_CERT,
    allowInsecureLocal: process.env.ALLOW_INSECURE_DATABASE === 'true',
    secureCookies: process.env.SECURE_COOKIES === 'true'
  });

  app.ready.catch(error => {
    console.error('Impossible de préparer la base de données :', error.message);
    process.exit(1);
  }).then(() => {
    app.server.listen(port, host, () => console.log(`Application disponible sur le port ${port}`));
  });

  const shutdown = () => {
    app.server.close(async () => {
      await app.close();
      process.exit(0);
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

module.exports = { createApp };
