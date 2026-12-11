'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');
const lessons = require('../lessons');
const assessments = require('../assessments');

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
  for (const cefr of ['A1', 'A2', 'B1', 'B2']) {
    assert.ok(lessons.filter(lesson => lesson.cefr === cefr).length >= 8);
  }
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
    assert.ok(situation.dialogue.length >= 2);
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
