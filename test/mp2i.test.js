'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createApp } = require('../server');

test('les leçons MP2I ont des questions et des corrections complètes', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'public', 'mp2i.js'), 'utf8');
  const lessons = vm.runInNewContext(`${content}\nmp2iLessons`);
  assert.equal(lessons.length, 6);
  for (const lesson of lessons) {
    assert.ok(lesson.title && lesson.explanation && lesson.code && lesson.question && lesson.feedback && lesson.challenge && lesson.solution);
    assert.equal(lesson.choices.length, 3);
    assert.ok(Number.isInteger(lesson.answer) && lesson.answer >= 0 && lesson.answer < lesson.choices.length);
  }
});

test('chaque chapitre comprend une synthèse et dix exercices progressifs corrigés', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'public', 'mp2i.js'), 'utf8');
  const { lessons, curriculum } = vm.runInNewContext(`${content}\n({ lessons: mp2iLessons, curriculum: mp2iCurriculum })`);
  assert.equal(curriculum.length, lessons.length);
  for (const chapter of curriculum) {
    assert.ok(chapter.synthesis.length >= 4);
    for (const [title, text] of chapter.synthesis) assert.ok(title && text);
    assert.equal(chapter.exercises.length, 10);
    assert.equal(chapter.exercises.filter(exercise => exercise[0] === 'q').length, 6);
    assert.equal(chapter.exercises.filter(exercise => exercise[0] === 'code').length, 4);
    for (const exercise of chapter.exercises) {
      if (exercise[0] === 'q') {
        assert.ok(exercise[1] && exercise[4]);
        assert.equal(exercise[2].length, 3);
        assert.ok(Number.isInteger(exercise[3]) && exercise[3] >= 0 && exercise[3] < exercise[2].length);
      } else {
        assert.equal(exercise[0], 'code');
        assert.ok(exercise[1] && exercise[2] && exercise[3].includes('int main(void)'));
      }
    }
  }
});

test('le parcours OCaml comprend six chapitres et soixante exercices corrigés', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'public', 'mp2i-ocaml.js'), 'utf8');
  const { lessons, curriculum } = vm.runInNewContext(`${content}\n({ lessons: mp2iOcamlLessons, curriculum: mp2iOcamlCurriculum })`);
  assert.equal(lessons.length, 6);
  assert.equal(curriculum.length, lessons.length);
  for (const [index, chapter] of curriculum.entries()) {
    const lesson = lessons[index];
    assert.ok(lesson.title && lesson.explanation && lesson.code && lesson.question && lesson.feedback && lesson.challenge && lesson.solution);
    assert.equal(lesson.choices.length, 3);
    assert.ok(Number.isInteger(lesson.answer) && lesson.answer >= 0 && lesson.answer < lesson.choices.length);
    assert.ok(chapter.synthesis.length >= 4);
    for (const [title, text] of chapter.synthesis) assert.ok(title && text);
    assert.equal(chapter.exercises.length, 10);
    assert.equal(chapter.exercises.filter(exercise => exercise[0] === 'q').length, 6);
    assert.equal(chapter.exercises.filter(exercise => exercise[0] === 'code').length, 4);
    for (const exercise of chapter.exercises) {
      if (exercise[0] === 'q') {
        assert.ok(exercise[1] && exercise[4]);
        assert.equal(exercise[2].length, 3);
        assert.ok(Number.isInteger(exercise[3]) && exercise[3] >= 0 && exercise[3] < exercise[2].length);
      } else {
        assert.equal(exercise[0], 'code');
        assert.ok(exercise[1] && exercise[2] && exercise[3]);
      }
    }
  }
});

test('chaque langage propose dix questions avancées avec une correction exploitable', () => {
  for (const [file, variable] of [['mp2i.js', 'mp2iAdvancedQuiz'], ['mp2i-ocaml.js', 'mp2iOcamlAdvancedQuiz']]) {
    const content = fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
    const questions = vm.runInNewContext(`${content}\n${variable}`);
    assert.equal(questions.length, 10, file);
    for (const question of questions) {
      assert.ok(question.topic && question.question && question.code && question.explanation, file);
      assert.equal(question.choices.length, 3, file);
      assert.equal(new Set(question.choices).size, 3, file);
      assert.ok(question.choices.every(choice => typeof choice === 'string' && choice.trim()), file);
      assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < question.choices.length, file);
    }
  }
});

test('les ateliers de lecture proposent des programmes complets et des étapes guidées', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'public', 'mp2i-analysis.js'), 'utf8');
  const workshops = vm.runInNewContext(`${content}\nmp2iAnalysis`);
  for (const language of ['c', 'ocaml']) {
    assert.equal(workshops[language].length, 2, language);
    for (const program of workshops[language]) {
      assert.ok(program.title && program.summary && program.output);
      const lineCount = program.code.split('\n').length;
      assert.ok(lineCount >= 25, `${language}: programme trop court`);
      assert.equal(program.steps.length, 5);
      for (const step of program.steps) {
        assert.ok(step.title && step.question && step.hint && step.explanation);
        assert.equal(step.choices.length, 3);
        assert.equal(new Set(step.choices).size, 3);
        assert.ok(step.choices.every(choice => typeof choice === 'string' && choice.trim()));
        assert.ok(Number.isInteger(step.answer) && step.answer >= 0 && step.answer < step.choices.length);
        assert.ok(Number.isInteger(step.lines[0]) && Number.isInteger(step.lines[1]));
        assert.ok(step.lines[0] >= 1 && step.lines[1] >= step.lines[0] && step.lines[1] <= lineCount);
      }
    }
  }
});

test('les ressources OCaml sont isolées et seules les ressources autorisées sont servies', async () => {
  const app = createApp({ databasePath: ':memory:' });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    for (const url of ['/mp2i-ocaml.js', '/ocaml-runtime/worker-entry.js', '/ocaml-runtime/worker.js', '/ocaml-runtime/stdlib/stdlib.cmi', '/ocaml-runtime/libs/manifest.txt']) {
      const response = await fetch(base + url);
      assert.equal(response.status, 200, url);
      if (url.startsWith('/ocaml-runtime/')) {
        const csp = response.headers.get('content-security-policy');
        assert.ok(csp.includes(`connect-src ${base}/ocaml-runtime/`), csp);
        assert.ok(!csp.includes("connect-src 'self'"), csp);
      }
      await response.arrayBuffer();
    }
    for (const url of ['/ocaml-runtime/package.json', '/ocaml-runtime/libs/not-an-asset.js', '/ocaml-runtime/stdlib%2fstdlib.cmi']) {
      const response = await fetch(base + url);
      assert.notEqual(response.status, 200, url);
    }
  } finally {
    await new Promise((resolve, reject) => app.server.close(error => error ? reject(error) : resolve()));
    await app.close();
  }
});

test('le compilateur et ses composants sont servis avec les types et la politique attendus', async () => {
  const app = createApp({ databasePath: ':memory:' });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    const worker = await fetch(`${base}/mp2i-worker.js`);
    assert.equal(worker.status, 200);
    assert.match(worker.headers.get('content-security-policy'), /wasm-unsafe-eval/);
    assert.match(await worker.text(), /compileC/);
    for (const url of ['/mp2i.js', '/mp2i-analysis.js', '/compiler/index.js', '/compiler/clang.js', '/compiler/lld.js', '/wasi/index.js', '/wasi/wasi.js']) {
      const response = await fetch(base + url);
      assert.equal(response.status, 200, url);
      assert.match(response.headers.get('content-type'), /javascript/, url);
      await response.text();
    }
    const wasm = await fetch(`${base}/compiler/clang.wasm`);
    assert.equal(wasm.status, 200);
    assert.equal(wasm.headers.get('content-type'), 'application/wasm');
    await wasm.body.cancel();
    const unknown = await fetch(`${base}/compiler/package.json`);
    assert.notEqual(unknown.status, 200);
  } finally {
    await new Promise((resolve, reject) => app.server.close(error => error ? reject(error) : resolve()));
    await app.close();
  }
});
