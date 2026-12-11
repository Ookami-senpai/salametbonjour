'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');
const { openDatabase } = require('../db');
const lessons = require('../lessons');
const assessments = require('../assessments');
const placement = require('../placement');
const { createAiService, validateFeedback } = require('../ai');

async function listen(databasePath, options = {}) {
  const app = createApp({ databasePath, ...options });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  async function request(url, { method = 'GET', body, rawBody, cookie, origin, contentType = 'application/json' } = {}) {
    const headers = {};
    if (cookie) headers.cookie = cookie;
    if (origin) headers.origin = origin;
    if (body !== undefined || rawBody !== undefined) headers['content-type'] = contentType;
    const response = await fetch(base + url, {
      method, headers, body: rawBody !== undefined ? rawBody : body === undefined ? undefined : JSON.stringify(body)
    });
    const type = response.headers.get('content-type');
    return {
      status: response.status,
      data: type && type.includes('application/json') ? await response.json() : await response.text(),
      cookie: response.headers.get('set-cookie')
    };
  }
  async function close() {
    await new Promise((resolve, reject) => app.server.close(error => error ? reject(error) : resolve()));
    await app.close();
  }
  return { request, close };
}

test('inscription, connexion et progression persistent et restent propres à chaque compte', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'salam-bonjour-test-'));
  const database = path.join(directory, 'test.sqlite');
  let running;
  try {
    running = await listen(database);
    const first = await running.request('/api/register', { method: 'POST', body: { name: 'Samira', email: 'SAMIRA@example.fr', password: 'motdepasse123' } });
    assert.equal(first.status, 201);
    assert.match(first.cookie, /HttpOnly; SameSite=Strict/);
    const firstCookie = first.cookie.split(';')[0];
    assert.equal((await running.request('/api/register', { method: 'POST', body: { name: 'Samira', email: 'samira@example.fr', password: 'motdepasse123' } })).status, 409);
    assert.equal((await running.request('/api/lessons')).status, 401);
    const publicLessons = (await running.request('/api/lessons', { cookie: firstCookie })).data.lessons;
    const publicLesson = publicLessons.find(lesson => lesson.id === lessons[0].id);
    assert.ok(!('answer' in publicLesson));
    assert.ok(!('answer' in publicLesson.situation));
    assert.ok(publicLesson.situation.dialogue.every(turn => !('answer' in turn)));
    assert.equal((await running.request('/api/lesson/answer', {
      method: 'POST', cookie: firstCookie,
      body: { lessonId: lessons[0].id, stage: 1, answer: (lessons[0].answer + 1) % lessons[0].options.length }
    })).data.correct, false);
    const correctAnswer = await running.request('/api/lesson/answer', {
      method: 'POST', cookie: firstCookie,
      body: { lessonId: lessons[0].id, stage: 1, answer: lessons[0].answer }
    });

    assert.equal(correctAnswer.data.correct, true);
    assert.equal(correctAnswer.data.correctAnswerIndex, lessons[0].answer);
    for (const [stage, answer] of [
      [2, lessons[0].situation.answer],
      [3, lessons[0].situation.dialogue[0].answer]
    ]) {
      const result = await running.request('/api/lesson/answer', {
        method: 'POST', cookie: firstCookie,
        body: { lessonId: lessons[0].id, stage, answer }
      });
      assert.equal(result.data.correct, true);
    }
    assert.equal((await running.request('/api/lesson/answer', {
      method: 'POST', cookie: firstCookie, body: { lessonId: lessons[0].id, stage: 4, answer: 0 }
    })).status, 400);
    assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, body: { lessonId: 'inconnue' } })).status, 400);
    assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, body: { lessonId: lessons[0].id } })).status, 200);
    assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, body: { lessonId: lessons[0].id } })).status, 200);
    assert.deepEqual((await running.request('/api/lessons', { cookie: firstCookie })).data.completed, [lessons[0].id]);
    for (const invalid of [0, 4, '2', null]) {
      assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, body: { lessonId: lessons[0].id, level: invalid } })).status, 400);
    }
    for (const level of [2, 3]) {
      assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, body: { lessonId: lessons[0].id, level } })).status, 200);
      assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, body: { lessonId: lessons[0].id, level } })).status, 200);
    }
    const expectedProgress = [lessons[0].id, `${lessons[0].id}:2`, `${lessons[0].id}:3`];
    assert.deepEqual((await running.request('/api/lessons', { cookie: firstCookie })).data.completed.sort(), expectedProgress.sort());

    const second = await running.request('/api/register', { method: 'POST', body: { name: 'Ali', email: 'ali@example.fr', password: 'motdepasse456' } });
    assert.equal(second.status, 201);
    assert.deepEqual((await running.request('/api/lessons', { cookie: second.cookie.split(';')[0] })).data.completed, []);
    assert.equal((await running.request('/api/login', { method: 'POST', body: { email: 'samira@example.fr', password: 'mauvais' } })).status, 401);
    assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, origin: 'https://exemple-malveillant.fr', body: { lessonId: lessons[1].id } })).status, 403);
    assert.equal((await running.request('/api/progress', { method: 'POST', cookie: firstCookie, contentType: 'text/plain', body: { lessonId: lessons[1].id } })).status, 415);

    await running.close();
    running = await listen(database);
    assert.deepEqual((await running.request('/api/lessons', { cookie: firstCookie })).data.completed.sort(), expectedProgress.sort());
    assert.equal((await running.request('/api/logout', { method: 'POST', cookie: firstCookie, body: {} })).status, 200);
    assert.equal((await running.request('/api/lessons', { cookie: firstCookie })).status, 401);
    const login = await running.request('/api/login', { method: 'POST', body: { email: 'samira@example.fr', password: 'motdepasse123' } });
    assert.equal(login.status, 200);
    assert.deepEqual((await running.request('/api/lessons', { cookie: login.cookie.split(';')[0] })).data.completed.sort(), expectedProgress.sort());
  } finally {
    if (running) await running.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('le contenu est cohérent et les fichiers de l’interface sont servis', async () => {
  assert.ok(lessons.length >= 30);
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length);
  assert.deepEqual([...new Set(lessons.map(lesson => lesson.cefr))].sort(), ['A1', 'A2', 'B1', 'B2']);
  assert.ok(lessons.filter(lesson => lesson.cefr === 'A2').length >= 8);
  assert.ok(lessons.filter(lesson => lesson.cefr === 'B1').length >= 8);
  assert.ok(lessons.filter(lesson => lesson.cefr === 'B2').length >= 7);
  for (const lesson of lessons) {
    assert.ok(lesson.objective && lesson.grammar && lesson.examTip);
    assert.ok(lesson.words.length > 0);
    assert.ok(lesson.options[lesson.answer]);
    assert.ok(lesson.titleAr && lesson.questionAr);
    const situation = lesson.situation;
    assert.ok(situation.title && situation.titleAr && situation.scene && situation.sceneAr);
    assert.ok(situation.words.length >= 3);
    assert.ok(situation.words.every(word => word.length === 3 && word.every(Boolean)));
    assert.ok(situation.question && situation.questionAr && situation.options[situation.answer]);
    assert.notEqual(situation.question, lesson.question);
    assert.ok(situation.dialogue.length >= 2);
    assert.notEqual(situation.dialogue[0].prompt, situation.question);
    for (const turn of situation.dialogue) {
      assert.ok(turn.prompt && turn.promptAr && turn.options.length >= 2 && turn.options[turn.answer]);
    }
  }
  const running = await listen(':memory:');
  try {
    for (const url of ['/', '/app.js', '/style.css', '/manifest.webmanifest', '/service-worker.js', '/icon.svg', '/apple-touch-icon.png']) {
      assert.equal((await running.request(url)).status, 200, url);
    }
    assert.equal((await running.request('/api/register', { method: 'POST', body: { name: '', email: 'non valide', password: 'court' } })).status, 400);
  } finally {
    await running.close();
  }
});

test('les mini-tests A1 à B2 sont valides et leur progression est enregistrée par compte', async () => {
  for (const cefr of ['A1', 'A2', 'B1', 'B2']) {
    const assessment = assessments[cefr];
    assert.ok(assessment.title && assessment.description && assessment.oral);
    assert.equal(assessment.questions.length, 5);
    for (const question of assessment.questions) {
      assert.ok(question.prompt && question.options[question.answer]);
    }
  }

  const running = await listen(':memory:');
  try {
    assert.equal((await running.request('/api/assessment')).status, 401);
    const register = await running.request('/api/register', {
      method: 'POST',
      body: { name: 'Nour', email: 'nour@example.fr', password: 'motdepasse123' }
    });
    const cookie = register.cookie.split(';')[0];
    const publicAssessment = (await running.request('/api/assessment', { cookie })).data.assessments.A1;
    assert.equal(publicAssessment.questions.length, 5);
    assert.equal(Object.hasOwn(publicAssessment.questions[0], 'answer'), false);
    assert.equal((await running.request('/api/assessment', { method: 'POST', cookie, body: { cefr: 'C2' } })).status, 400);
    assert.equal((await running.request('/api/assessment', { method: 'POST', cookie, body: { cefr: 'A1', answers: [] } })).status, 400);
    assert.equal((await running.request('/api/assessment/answer', {
      method: 'POST', cookie, body: { cefr: 'A1', questionIndex: 0, answer: assessments.A1.questions[0].answer }
    })).data.correct, true);
    const answers = assessments.A1.questions.map(question => question.answer);
    assert.equal((await running.request('/api/assessment', { method: 'POST', cookie, body: { cefr: 'A1', answers } })).status, 200);
    assert.equal((await running.request('/api/assessment', { method: 'POST', cookie, body: { cefr: 'A1', answers } })).status, 200);
    assert.ok((await running.request('/api/lessons', { cookie })).data.completed.includes('assessment:A1'));
  } finally {
    await running.close();
  }
});

test('profil, bilan multi-compétences, erreurs et révisions sont isolés par utilisateur', async () => {
  const running = await listen(':memory:');
  try {
    assert.equal((await running.request('/api/home')).status, 401);
    const registration = await running.request('/api/register', {
      method: 'POST',
      body: { name: 'Nour', email: 'nour@example.fr', password: 'motdepasse123' }
    });
    const cookie = registration.cookie.split(';')[0];

    const home = await running.request('/api/home', { cookie });
    assert.equal(home.status, 200);
    assert.deepEqual(home.data.profile, {
      currentLevel: 'A2', targetLevel: 'B2', dailyMinutes: 15, placementCompleted: false
    });
    assert.equal(home.data.stats.exerciseCount, 0);

    assert.equal((await running.request('/api/profile', {
      method: 'PUT', cookie, body: { currentLevel: 'B1', targetLevel: 'B2', dailyMinutes: 30 }
    })).status, 200);
    assert.equal((await running.request('/api/profile', {
      method: 'PUT', cookie, body: { currentLevel: 'C2', targetLevel: 'B2', dailyMinutes: 10 }
    })).status, 400);

    const publicPlacement = await running.request('/api/placement', { cookie });
    assert.equal(publicPlacement.status, 200);
    assert.equal(publicPlacement.data.questions.length, 12);
    assert.ok(publicPlacement.data.questions.some(question => question.skill === 'reading'));
    assert.ok(publicPlacement.data.questions.some(question => question.skill === 'listening'));
    assert.equal(Object.hasOwn(publicPlacement.data.questions[0], 'answer'), false);

    const answers = placement.questions.map(question => question.answer);
    const placementResult = await running.request('/api/placement', {
      method: 'POST', cookie, body: {
        answers,
        writingSample: 'Hier, je suis allé au marché avec une amie. Nous avons acheté des fruits et nous avons préparé le dîner ensemble.',
        durationSeconds: 600
      }
    });
    assert.equal(placementResult.status, 200);
    assert.equal(placementResult.data.level, 'B1');
    assert.equal(Object.keys(placementResult.data.skills).length, 4);
    assert.equal((await running.request('/api/home', { cookie })).data.profile.placementCompleted, true);
    assert.equal((await running.request('/api/placement', {
      method: 'POST', cookie, body: { answers: [], writingSample: '' }
    })).status, 400);

    assert.equal((await running.request('/api/activity', {
      method: 'POST', cookie,
      body: { eventType: 'exercise', skill: 'grammar', cefr: 'B1', correct: false, errorTag: 'grammar', topic: 'conditionnel-present', durationSeconds: 30 }
    })).status, 201);
    const errors = await running.request('/api/errors', { cookie });
    assert.equal(errors.data.errors[0].topic, 'conditionnel-present');
    const reviews = await running.request('/api/reviews', { cookie });
    assert.equal(reviews.data.reviews.length, 1);
    assert.ok(reviews.data.reviews[0].dueAt <= Date.now() + 1000 * 60 * 60 * 24);
    assert.equal((await running.request('/api/review', {
      method: 'POST', cookie, body: { topic: 'conditionnel-present', correct: true }
    })).data.intervalDays, 1);
    assert.equal((await running.request('/api/review', {
      method: 'POST', cookie, body: { topic: 'conditionnel-present', correct: true }
    })).data.intervalDays, 3);

    const second = await running.request('/api/register', {
      method: 'POST', body: { name: 'Ali', email: 'ali@example.fr', password: 'motdepasse456' }
    });
    assert.deepEqual((await running.request('/api/errors', { cookie: second.cookie.split(';')[0] })).data.errors, []);
  } finally {
    await running.close();
  }
});

test('professeur de démonstration et expression écrite restent côté serveur', async () => {
  const running = await listen(':memory:');
  try {
    const registration = await running.request('/api/register', {
      method: 'POST',
      body: { name: 'Samira', email: 'samira@example.fr', password: 'motdepasse123' }
    });

    test('GPT-4o mini est sélectionnable même si Gemini est configuré et renvoie des corrections structurées', async () => {
      const feedback = {
        reply: 'Tu as bien exprimé ton idée. Voici la correction.',
        hasCorrection: true,
        correction: {
          original: 'Hier, je allé au marché.',
          corrected: 'Hier, je suis allé au marché.',
          errorType: 'Conjugaison / auxiliaire',
          explanation: 'Le verbe aller se conjugue avec être au passé composé.',
          advice: 'Mémorise les verbes fréquents qui se conjuguent avec être.',
          cefrLevel: 'A2',
          exercise: 'Complète : Hier, nous ___ partis tôt.'
        }
      };
      let requestUrl;
      let requestOptions;
      const service = createAiService({
        env: {
          AI_PROVIDER: 'openai-compatible',
          AI_API_KEY: 'test-secret',
          GEMINI_API_KEY: 'gemini-secret'
        },
        fetchImpl: async (url, options) => {
          requestUrl = url;
          requestOptions = options;
          if (url.includes('generativelanguage.googleapis.com')) {
            return new Response(JSON.stringify({
              candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Bonjour.' }] } }]
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
          }
          return new Response(JSON.stringify({
            choices: [{ message: { content: JSON.stringify(feedback) } }]
          }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
      });

      assert.equal(service.provider, 'openai-compatible');
      assert.equal(service.configured, true);
      assert.deepEqual(await service.generate([
        { role: 'user', content: 'Hier, je allé au marché.' }
      ], 'correction', 'A2'), feedback);
      assert.equal(requestUrl, 'https://api.openai.com/v1/chat/completions');
      assert.equal(requestUrl.includes('test-secret'), false);
      assert.equal(requestOptions.headers.Authorization, 'Bearer test-secret');
      const request = JSON.parse(requestOptions.body);
      assert.equal(request.model, 'gpt-4o-mini');
      assert.equal(request.response_format.type, 'json_schema');
      assert.equal(request.response_format.json_schema.strict, true);
      assert.deepEqual(request.response_format.json_schema.schema.required, ['reply', 'hasCorrection', 'correction']);
      assert.deepEqual(request.response_format.json_schema.schema.properties.correction.required, [
        'original', 'corrected', 'errorType', 'explanation', 'advice', 'cefrLevel', 'exercise'
      ]);
      assert.match(request.messages[0].content, /chaque champ de correction/);
      assert.equal(await service.transcribeAudio(Buffer.alloc(512), 'audio/webm'), 'Bonjour.');
      assert.match(requestUrl, /:generateContent$/);
    });

    test('la sélection explicite d’un fournisseur IA signale une configuration manquante ou invalide', () => {
      assert.throws(
        () => createAiService({ env: { AI_PROVIDER: 'openai-compatible' } }),
        /nécessite AI_API_KEY/
      );
      assert.throws(
        () => createAiService({ env: { AI_PROVIDER: 'inconnu' } }),
        /AI_PROVIDER doit être/
      );
    });

    test('les erreurs fournisseur IA journalisent le quota et les limites sans exposer de secrets ni de messages', async () => {
      const entries = [];
      const logger = {
        info: message => entries.push(message),
        error: message => entries.push(message)
      };
      const service = createAiService({
        env: {
          AI_PROVIDER: 'openai-compatible',
          AI_API_KEY: 'test-secret',
          AI_API_URL: 'https://api.groq.com/openai/v1/chat/completions?token=query-secret',
          AI_MODEL: 'openai/gpt-oss-20b'
        },
        logger,
        fetchImpl: async () => new Response(JSON.stringify({
          error: {
            type: 'tokens',
            code: 'rate_limit_exceeded',
            message: 'Provider rejected token test-secret and private user message'
          }
        }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '8',
            'X-Request-Id': 'request-123',
            'X-RateLimit-Limit-Tokens': '18000',
            'X-RateLimit-Remaining-Tokens': '0',
            'X-RateLimit-Reset-Tokens': '7s'
          }
        })
      });

      await assert.rejects(
        service.generate([{ role: 'user', content: 'private user message' }], 'chat', 'A2'),
        error => error.status === 429
      );
      assert.equal(entries.length, 1);
      const logged = JSON.parse(entries[0]);
      assert.equal(logged.event, 'ai.upstream.http_error');
      assert.equal(logged.provider, 'openai-compatible');
      assert.equal(logged.model, 'openai/gpt-oss-20b');
      assert.equal(logged.endpoint, 'https://api.groq.com/openai/v1/chat/completions');
      assert.equal(logged.status, 429);
      assert.equal(logged.requestId, 'request-123');
      assert.equal(logged.rateLimits['retry-after'], '8');
      assert.equal(logged.rateLimits['x-ratelimit-remaining-tokens'], '0');
      assert.equal(logged.upstreamError.code, 'rate_limit_exceeded');
      assert.doesNotMatch(entries[0], /test-secret|query-secret|private user message/);
    });

    test('une réponse IA au mauvais format journalise uniquement sa structure', async () => {
      const entries = [];
      const logger = {
        info: message => entries.push(message),
        error: message => entries.push(message)
      };
      const service = createAiService({
        env: {
          AI_PROVIDER: 'openai-compatible',
          AI_API_KEY: 'test-secret',
          AI_MODEL: 'openai/gpt-oss-20b'
        },
        logger,
        fetchImpl: async () => new Response(JSON.stringify({
          choices: [{ message: { content: JSON.stringify({
            reply: 'private model text',
            hasCorrection: false,
            correction: ['private user text']
          }) } }]
        }), { status: 200 })
      });

      await assert.rejects(
        service.generate([{ role: 'user', content: 'private user text' }], 'chat', 'A2'),
        /format attendu/
      );
      const diagnostic = entries.map(JSON.parse).find(entry => entry.event === 'ai.upstream.invalid_response');
      assert.ok(diagnostic);
      assert.equal(diagnostic.provider, 'openai-compatible');
      assert.equal(diagnostic.responseShape.correctionType, 'array');
      assert.doesNotMatch(JSON.stringify(diagnostic), /private model text|private user text|test-secret/);
    });

    const cookie = registration.cookie.split(';')[0];
    const correction = await running.request('/api/teacher', {
      method: 'POST', cookie,
      body: { mode: 'correction', message: 'Si j’avais plus de temps, je travaillerai davantage.' }
    });
    assert.equal(correction.status, 200);
    assert.match(correction.data.reply, /travaillerais/);
    assert.equal(correction.data.aiConfigured, false);
    assert.equal((await running.request('/api/teacher', { cookie })).data.messages.length, 2);

    const writing = await running.request('/api/writing', {
      method: 'POST', cookie, body: {
        text: 'Racontez une expérience récente.\n\nJ’apprends le français depuis quelques mois.',
        durationSeconds: 90
      }
    });

    test('Gemini reçoit une requête structurée et sa réponse est validée côté serveur', async () => {
      const feedback = {
        reply: 'Tu as bien exprimé ton idée. Voici la correction.',
        hasCorrection: true,
        correction: {
          original: 'Hier, je allé au marché.',
          corrected: 'Hier, je suis allé au marché.',
          errorType: 'Conjugaison / auxiliaire',
          explanation: 'Le verbe aller se conjugue avec être au passé composé.',
          advice: 'Mémorise les verbes fréquents qui se conjuguent avec être.',
          cefrLevel: 'A2',
          exercise: 'Complète : Hier, nous ___ partis tôt.'
        }
      };
      let requestUrl;
      let requestOptions;
      const service = createAiService({
        env: { GEMINI_API_KEY: 'test-secret', AI_API_KEY: 'legacy-secret', GEMINI_MODEL: 'gemini-test' },
        fetchImpl: async (url, options) => {
          requestUrl = url;
          requestOptions = options;
          return new Response(JSON.stringify({
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(feedback) }] } }]
          }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
      });

      assert.equal(service.provider, 'gemini');
      assert.equal(service.configured, true);
      assert.deepEqual(await service.generate([
        { role: 'user', content: 'Hier, je allé au marché.' },
        { role: 'assistant', content: 'Raconte-moi ta journée.' }
      ], 'correction', 'A2'), feedback);
      assert.equal(requestUrl, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent');
      assert.equal(requestUrl.includes('test-secret'), false);
      assert.equal(requestOptions.headers['x-goog-api-key'], 'test-secret');
      const request = JSON.parse(requestOptions.body);
      assert.equal(request.contents[0].role, 'user');
      assert.equal(request.contents[1].role, 'model');
      assert.equal(request.generationConfig.responseFormat.text.mimeType, 'APPLICATION_JSON');
      assert.deepEqual(request.generationConfig.responseFormat.text.schema.required, ['reply', 'hasCorrection', 'correction']);
      assert.throws(() => validateFeedback({ ...feedback, correction: { ...feedback.correction, cefrLevel: 'C2' } }), /incomplète/);
    });

    test('Gemini expose les erreurs de quota et les réponses JSON invalides', async () => {
      const quotaService = createAiService({
        env: { GEMINI_API_KEY: 'test-secret' },
        fetchImpl: async () => new Response('{}', { status: 429 })
      });
      await assert.rejects(quotaService.generate([{ role: 'user', content: 'Bonjour' }], 'chat', 'A2'), error => {
        assert.equal(error.status, 429);
        assert.match(error.message, /quota Gemini/i);
        return true;
      });

      const invalidService = createAiService({
        env: { GEMINI_API_KEY: 'test-secret' },
        fetchImpl: async () => new Response(JSON.stringify({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"reply":"Réponse sans schéma"}' }] } }]
        }), { status: 200 })
      });
      await assert.rejects(invalidService.generate([{ role: 'user', content: 'Bonjour' }], 'chat', 'A2'), error => {
        assert.equal(error.status, 502);
        assert.match(error.message, /JSON invalide|format attendu/);
        return true;
      });
    });

    test('Gemini distingue le délai réseau, une clé refusée et un modèle introuvable', async () => {
      const timeoutService = createAiService({
        env: { GEMINI_API_KEY: 'test-secret' },
        fetchImpl: async () => {
          const error = new Error('The operation was aborted due to timeout');
          error.name = 'TimeoutError';
          throw error;
        }
      });
      await assert.rejects(timeoutService.generate([{ role: 'user', content: 'Bonjour' }], 'chat', 'A2'), error => {
        assert.equal(error.status, 504);
        assert.match(error.message, /trop de temps/);
        return true;
      });

      for (const [status, expected] of [
        [403, /refusé la clé API/],
        [404, /modèle Gemini configuré est introuvable/]
      ]) {
        const service = createAiService({
          env: { GEMINI_API_KEY: 'test-secret' },
          fetchImpl: async () => new Response('{}', { status })
        });
        await assert.rejects(service.generate([{ role: 'user', content: 'Bonjour' }], 'chat', 'A2'), error => {
          assert.equal(error.status, 502);
          assert.match(error.message, expected);
          return true;
        });
      }
    });

    test('Gemini structure les corrections du professeur et de l’expression écrite sans modifier les données existantes', async () => {
      const structured = {
        reply: 'Bonne tentative. Regardons la construction du passé composé.',
        hasCorrection: true,
        correction: {
          original: 'Hier, je allé au marché.',
          corrected: 'Hier, je suis allé au marché.',
          errorType: 'Conjugaison / auxiliaire',
          explanation: 'Le verbe aller se conjugue avec être au passé composé.',
          advice: 'Apprends les verbes fréquents construits avec être.',
          cefrLevel: 'A2',
          exercise: 'Complète : Hier, elle ___ arrivée à midi.'
        }
      };
      const aiService = {
        provider: 'gemini',
        configured: true,
        generate: async () => structured
      };
      const running = await listen(':memory:', { aiService });
      try {
        const registration = await running.request('/api/register', {
          method: 'POST',
          body: { name: 'Samira', email: 'gemini@example.fr', password: 'motdepasse123' }
        });
        const cookie = registration.cookie.split(';')[0];

        assert.equal((await running.request('/api/home', { cookie })).data.aiConfigured, true);
        assert.equal((await running.request('/api/home', { cookie })).data.aiProvider, 'gemini');
        const teacher = await running.request('/api/teacher', {
          method: 'POST', cookie,
          body: { mode: 'correction', message: 'Hier, je allé au marché.' }
        });
        assert.equal(teacher.status, 200);
        assert.equal(teacher.data.aiProvider, 'gemini');
        assert.deepEqual(teacher.data.correction, structured.correction);
        assert.match(teacher.data.reply, /Phrase corrigée : Hier, je suis allé au marché\./);
        assert.match((await running.request('/api/teacher', { cookie })).data.messages[1].content, /Type d’erreur : Conjugaison/);

        const writing = await running.request('/api/writing', {
          method: 'POST', cookie,
          body: { text: 'Racontez une expérience récente.\n\nHier, je allé au marché.', durationSeconds: 30 }
        });
        assert.equal(writing.status, 200);
        assert.deepEqual(writing.data.correction, structured.correction);
        assert.match(writing.data.feedback, /Explication : Le verbe aller/);
      } finally {
        await running.close();
      }
    });

    test('la transcription Gemini est authentifiée, limitée aux formats audio attendus et ne conserve pas le fichier', async () => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'salam-bonjour-audio-'));
      let receivedAudio;
      let receivedMimeType;
      const aiService = {
        provider: 'gemini',
        configured: true,
        generate: async () => null,
        transcribeAudio: async (audio, mimeType) => {
          receivedAudio = audio;
          receivedMimeType = mimeType;
          return 'Bonjour, je voudrais pratiquer le français.';
        }
      };
      const running = await listen(path.join(directory, 'audio.sqlite'), { aiService });
      try {
        const audio = Buffer.alloc(1024, 1);
        assert.equal((await running.request('/api/teacher/transcription', {
          method: 'POST', rawBody: audio, contentType: 'audio/webm'
        })).status, 401);

        const registration = await running.request('/api/register', {
          method: 'POST',
          body: { name: 'Samira', email: 'audio@example.fr', password: 'motdepasse123' }
        });
        const cookie = registration.cookie.split(';')[0];

        assert.equal((await running.request('/api/teacher/transcription', {
          method: 'POST', cookie, rawBody: audio, contentType: 'text/plain'
        })).status, 415);

        const transcription = await running.request('/api/teacher/transcription', {
          method: 'POST', cookie, rawBody: audio, contentType: 'audio/webm;codecs=opus'
        });
        assert.equal(transcription.status, 200);
        assert.equal(transcription.data.transcript, 'Bonjour, je voudrais pratiquer le français.');
        assert.equal(receivedMimeType, 'audio/webm');
        assert.deepEqual(receivedAudio, audio);
        assert.deepEqual((await running.request('/api/teacher', { cookie })).data.messages, []);

        const oversized = await running.request('/api/teacher/transcription', {
          method: 'POST', cookie,
          rawBody: Buffer.alloc(5 * 1024 * 1024 + 1),
          contentType: 'audio/webm'
        });
        assert.equal(oversized.status, 413);
      } finally {
        await running.close();
        fs.rmSync(directory, { recursive: true, force: true });
      }
    });

    test('Gemini reçoit un audio en mémoire et la transcription refuse les formats ou tailles invalides', async () => {
      let requestUrl;
      let requestOptions;
      const service = createAiService({
        env: { GEMINI_API_KEY: 'test-secret', GEMINI_MODEL: 'gemini-test' },
        fetchImpl: async (url, options) => {
          requestUrl = url;
          requestOptions = options;
          return new Response(JSON.stringify({
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Bonjour, je parle français.' }] } }]
          }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
      });
      const audio = Buffer.from('audio bytes');
      assert.equal(await service.transcribeAudio(audio, 'audio/webm'), 'Bonjour, je parle français.');
      assert.match(requestUrl, /:generateContent$/);
      assert.equal(requestOptions.headers['x-goog-api-key'], 'test-secret');
      assert.equal(requestUrl.includes('test-secret'), false);
      const request = JSON.parse(requestOptions.body);
      assert.equal(request.contents[0].parts[1].inlineData.mimeType, 'audio/webm');
      assert.equal(request.contents[0].parts[1].inlineData.data, audio.toString('base64'));

      await assert.rejects(service.transcribeAudio(audio, 'video/webm'), error => error.status === 415);
      await assert.rejects(service.transcribeAudio(Buffer.alloc(10), 'audio/webm'), error => error.status === 413);
    });

    test('un message envoyé au professeur n’est enregistré que si Gemini répond', async () => {
      const aiService = {
        provider: 'gemini',
        configured: true,
        generate: async () => {
          const error = new Error('Gemini met trop de temps à répondre.');
          error.status = 504;
          throw error;
        }
      };
      const running = await listen(':memory:', { aiService });
      try {
        const registration = await running.request('/api/register', {
          method: 'POST',
          body: { name: 'Samira', email: 'teacher-timeout@example.fr', password: 'motdepasse123' }
        });
        const cookie = registration.cookie.split(';')[0];

        const response = await running.request('/api/teacher', {
          method: 'POST',
          cookie,
          body: { mode: 'chat', message: 'Bonjour, peux-tu m’aider ?' }
        });
        assert.equal(response.status, 504);
        assert.match(response.data.error, /trop de temps/);
        assert.deepEqual((await running.request('/api/teacher', { cookie })).data.messages, []);
      } finally {
        await running.close();
      }
    });

    test('l’historique supprime les anciens messages utilisateur restés sans réponse', async () => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'salam-bonjour-orphan-'));
      const databasePath = path.join(directory, 'orphan.sqlite');
      const running = await listen(databasePath);
      let legacyDatabase;
      try {
        const registration = await running.request('/api/register', {
          method: 'POST',
          body: { name: 'Samira', email: 'teacher-orphan@example.fr', password: 'motdepasse123' }
        });
        const cookie = registration.cookie.split(';')[0];

        legacyDatabase = openDatabase({ databasePath });
        await legacyDatabase.ready;
        const user = await legacyDatabase.get('SELECT id FROM users WHERE email = ?', ['teacher-orphan@example.fr']);
        await legacyDatabase.run(
          'INSERT INTO teacher_messages (user_id, role, content, created_at) VALUES (?, ?, ?, ?)',
          [user.id, 'user', 'Message resté sans réponse avant le correctif.', Date.now()]
        );
        await legacyDatabase.close();
        legacyDatabase = null;

        const history = await running.request('/api/teacher', { cookie });
        assert.deepEqual(history.data.messages, []);
      } finally {
        if (legacyDatabase) await legacyDatabase.close();
        await running.close();
        fs.rmSync(directory, { recursive: true, force: true });
      }
    });
    assert.equal(writing.status, 200);
    assert.match(writing.data.feedback, /démonstration|règles ciblées|service IA/i);
    assert.equal((await running.request('/api/teacher', { method: 'DELETE', cookie })).status, 200);
    assert.deepEqual((await running.request('/api/teacher', { cookie })).data.messages, []);
    assert.equal((await running.request('/api/writing', {
      method: 'POST', cookie, body: { text: 'court' }
    })).status, 400);
  } finally {
    await running.close();
  }
});
