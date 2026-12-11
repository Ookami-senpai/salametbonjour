'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');
const lessons = require('../lessons');
const assessments = require('../assessments');
const placement = require('../placement');

async function listen(databasePath) {
  const app = createApp({ databasePath });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  async function request(url, { method = 'GET', body, cookie, origin, contentType = 'application/json' } = {}) {
    const headers = {};
    if (cookie) headers.cookie = cookie;
    if (origin) headers.origin = origin;
    if (body !== undefined) headers['content-type'] = contentType;
    const response = await fetch(base + url, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body)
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
