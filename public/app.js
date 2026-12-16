'use strict';

const app = document.querySelector('#app');
const headerActions = document.querySelector('#header-actions');
const state = {
  user: null,
  home: null,
  lessons: [],
  completed: [],
  route: 'dashboard',
  lessonId: null,
  placement: null,
  placementIndex: 0,
  placementAnswers: [],
  placementResult: null,
  errors: [],
  reviews: [],
  teacherMessages: [],
  teacherMode: 'chat',
  voiceControl: null,
  mp2iLanguage: null,
  mp2iAdvanced: false,
  mp2iAnalysis: false,
  mp2iAnalysisIndex: 0,
  mp2iEditorExample: null,
  mp2iLesson: 0,
  mp2iWorker: null,
  mp2iTimer: null,
  routeStartedAt: Date.now(),
  placementStartedAt: null,
  placementDismissed: false,
  activeCourseId: null,
  courseStep: 1,
  analyticsRange: 'week'
};

const levels = ['A2', 'A2+', 'B1', 'B1+', 'B2'];
const skills = {
  grammar: 'Grammaire',
  conjugation: 'Conjugaison',
  vocabulary: 'Vocabulaire',
  reading: 'Compréhension écrite',
  listening: 'Compréhension orale',
  speaking: 'Expression orale',
  writing: 'Expression écrite',
  pronunciation: 'Prononciation'
};
const levelDescriptions = {
  A2: 'Consolider les échanges du quotidien et raconter des expériences simples.',
  'A2+': 'Gagner en précision, enrichir son vocabulaire et automatiser les bases.',
  B1: 'Raconter, expliquer un point de vue et comprendre les idées principales.',
  'B1+': 'Développer la fluidité et organiser une argumentation plus nuancée.',
  B2: 'Argumenter avec précision, synthétiser et adapter son registre.'
};
const navigation = [
  ['dashboard', 'Tableau de bord', '⌂'],
  ['path', 'Mon parcours', '↗'],
  ['courses', 'Cours', '▤'],
  ['practice', 'Exercices', '✳'],
  ['mp2i', 'Informatique MP2I', '⌘'],
  ['teacher', 'Professeur', '◎'],
  ['listening', 'Compréhension orale', '♫'],
  ['writing', 'Expression écrite', '✎'],
  ['errors', 'Mes erreurs', '↻'],
  ['analytics', 'Ma progression', '▥'],
  ['settings', 'Paramètres', '⚙']
];

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function correctionMarkup(correction) {
  if (!correction) return '';
  const fields = [
    ['Phrase originale', correction.original],
    ['Phrase corrigée', correction.corrected],
    ['Type d’erreur', correction.errorType],
    ['Explication', correction.explanation],
    ['Conseil', correction.advice],
    ['Niveau indicatif', correction.cefrLevel],
    ['Exercice ciblé', correction.exercise]
  ];
  return `<dl class="correction-details">${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
}

async function api(url, data, method) {
  const requestMethod = method || (data === undefined ? 'GET' : 'POST');
  const options = { method: requestMethod };
  if (data !== undefined && requestMethod !== 'DELETE') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(data);
  }
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Une erreur est survenue.');
  return result;
}

function feedbackMarkup(message, type = 'info') {
  return `<p class="feedback feedback-${type}" role="status">${escapeHtml(message)}</p>`;
}

function showError(element, error) {
  if (!element) return;
  element.textContent = error.message || 'Une erreur est survenue. Réessayez.';
  element.hidden = false;
}

function stopVoiceCapture() {
  const control = state.voiceControl;
  if (!control) return;
  control.discard = true;
  clearTimeout(control.timer);
  if (control.recognition) {
    control.recognition.onend = null;
    control.recognition.onerror = null;
    try { control.recognition.stop(); } catch (error) {
      if (error.name !== 'InvalidStateError') console.error('Impossible d’arrêter la reconnaissance vocale :', error);
    }
  }
  if (control.recorder && control.recorder.state !== 'inactive') {
    control.recorder.onstop = null;
    try { control.recorder.stop(); } catch (error) {
      if (error.name !== 'InvalidStateError') console.error('Impossible d’arrêter l’enregistrement vocal :', error);
    }
  }
  control.stream?.getTracks().forEach(track => track.stop());
  state.voiceControl = null;
}

function durationSpent() {
  return Math.min(7200, Math.max(0, Math.round((Date.now() - state.routeStartedAt) / 1000)));
}

function renderHeader() {
  headerActions.innerHTML = state.user
    ? `<span class="user-greeting">${escapeHtml(state.user.name)}</span><button class="text-button" id="logout">Se déconnecter</button>`
    : '<span class="header-note">Votre professeur de français personnel</span>';
  const logout = document.querySelector('#logout');
  if (logout) logout.addEventListener('click', logoutUser);
}

function renderAuth(mode = 'register') {
  stopVoiceCapture();
  stopMp2iWorker();
  renderHeader();
  app.innerHTML = `
    <section class="auth-layout">
      <div class="auth-intro">
        <span class="eyebrow">FRANÇAIS+ · APPRENDRE AVEC UN CAP</span>
        <h1>Votre français.<br><em>Votre progression.</em></h1>
        <p>Un parcours vivant du niveau A2 au B2 : des objectifs clairs, des exercices utiles et un accompagnement adapté à vos difficultés.</p>
        <div class="auth-points">
          <div><span>01</span><strong>Un bilan pour commencer au bon endroit</strong></div>
          <div><span>02</span><strong>Un programme quotidien adapté à votre temps</strong></div>
          <div><span>03</span><strong>Des corrections et des révisions ciblées</strong></div>
        </div>
        <p class="arabic-note" lang="ar" dir="rtl">خطوة صغيرة كل يوم تقرّبك من هدفك.</p>
      </div>
      <section class="auth-card">
        <div class="auth-tabs" role="group" aria-label="Compte">
          <button type="button" class="${mode === 'register' ? 'active' : ''}" id="tab-register">Créer un compte</button>
          <button type="button" class="${mode === 'login' ? 'active' : ''}" id="tab-login">Se connecter</button>
        </div>
        <h2>${mode === 'register' ? 'Commençons ensemble' : 'Ravi de vous revoir'}</h2>
        <p class="muted">${mode === 'register' ? 'Votre parcours sera enregistré dans votre espace personnel.' : 'Retrouvez votre parcours et vos révisions.'}</p>
        <form id="auth-form">
          ${mode === 'register' ? '<label for="name">Prénom</label><input id="name" name="name" autocomplete="given-name" maxlength="50" required placeholder="Votre prénom">' : ''}
          <label for="email">Adresse e-mail</label><input id="email" name="email" type="email" autocomplete="email" maxlength="254" required placeholder="vous@exemple.fr">
          <label for="password">Mot de passe</label><input id="password" name="password" type="password" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}" minlength="8" maxlength="128" required placeholder="Au moins 8 caractères">
          <p id="auth-error" class="error" role="alert" hidden></p>
          <button class="button button-primary full" type="submit">${mode === 'register' ? 'Créer mon espace' : 'Me connecter'} <span>→</span></button>
        </form>
        <p class="auth-privacy">Vos réponses et votre progression restent associées à votre compte.</p>
      </section>
    </section>`;
  document.querySelector('#tab-register').addEventListener('click', () => renderAuth('register'));
  document.querySelector('#tab-login').addEventListener('click', () => renderAuth('login'));
  document.querySelector('#auth-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type=submit]');
    const errorBox = document.querySelector('#auth-error');
    button.disabled = true;
    errorBox.hidden = true;
    try {
      const values = Object.fromEntries(new FormData(form));
      const result = await api(mode === 'register' ? '/api/register' : '/api/login', values);
      state.user = result.user;
      await loadWorkspace();
      if (mode === 'register' && !state.home.profile.placementCompleted) {
        await openPlacement();
      } else {
        renderRoute();
      }
    } catch (error) {
      showError(errorBox, error);
    } finally {
      button.disabled = false;
    }
  });
}

async function loadWorkspace() {
  const [home, lessonData] = await Promise.all([api('/api/home'), api('/api/lessons')]);
  state.home = home;
  state.placementResult = home.placementResult;
  state.user = home.user;
  state.lessons = lessonData.lessons;
  state.completed = lessonData.completed;
}

async function refreshHome() {
  state.home = await api('/api/home');
}

function shell(content) {
  stopVoiceCapture();
  stopMp2iWorker();
  renderHeader();
  app.innerHTML = `
    <div class="workspace">
      <aside class="sidebar">
        <div class="sidebar-label">MON ESPACE</div>
        <nav class="side-nav" aria-label="Navigation principale">
          ${navigation.map(([route, label, icon]) => `<button class="nav-item ${state.route === route ? 'active' : ''}" data-route="${route}" ${state.route === route ? 'aria-current="page"' : ''}>
            <span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span>
          </button>`).join('')}
        </nav>
        <div class="sidebar-goal"><span class="sidebar-label">MON OBJECTIF</span><strong>${escapeHtml(state.home.profile.currentLevel)} <span>→</span> ${escapeHtml(state.home.profile.targetLevel)}</strong><small>${state.home.profile.dailyMinutes} min par jour</small></div>
      </aside>
      <main class="workspace-main">${content}</main>
    </div>`;
    document.querySelectorAll('.side-nav [data-route]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.route)));
}

function navigate(route) {
  stopVoiceCapture();
  state.route = route;
  state.routeStartedAt = Date.now();
  renderRoute();
  window.scrollTo(0, 0);
}

function renderRoute() {
  if (!state.user || !state.home) return renderAuth('login');
  state.routeStartedAt = Date.now();
  const routes = {
    dashboard: renderDashboard,
    path: renderPath,
    courses: renderCourses,
    course: renderCourse,
    practice: renderPractice,
    mp2i: renderMp2i,
    teacher: renderTeacher,
    listening: renderListening,
    writing: renderWriting,
    errors: renderErrors,
    analytics: renderAnalytics,
    settings: renderSettings,
    placement: renderPlacement
  };
  (routes[state.route] || renderDashboard)();
}

function stopMp2iWorker() {
  if (state.mp2iWorker) state.mp2iWorker.terminate();
  state.mp2iWorker = null;
  clearTimeout(state.mp2iTimer);
  state.mp2iTimer = null;
}

function renderMp2i() {
  const isOcaml = state.mp2iLanguage === 'ocaml';
  if (!state.mp2iLanguage) {
    shell(`${pageHeading('PARCOURS INFORMATIQUE', 'Informatique MP2I', 'Choisis un langage pour réviser et t’entraîner à ton rythme.')}
      <div class="mp2i-language-grid">
        <button type="button" class="panel mp2i-language-card" data-mp2i-language="c"><strong>Langage C</strong><span>Types, conditions, boucles, fonctions et pointeurs</span></button>
        <button type="button" class="panel mp2i-language-card" data-mp2i-language="ocaml"><strong>Langage OCaml</strong><span>Types, fonctions, récursivité, listes et filtrage</span></button>
      </div>`);
    document.querySelectorAll('[data-mp2i-language]').forEach(button => button.addEventListener('click', () => {
      state.mp2iLanguage = button.dataset.mp2iLanguage;
      state.mp2iLesson = 0;
      state.mp2iAdvanced = false;
      state.mp2iAnalysis = false;
      state.mp2iAnalysisIndex = 0;
      state.mp2iEditorExample = null;
      renderMp2i();
    }));
    return;
  }
  const language = isOcaml ? 'OCaml' : 'C';
  const lessons = isOcaml ? mp2iOcamlLessons : mp2iLessons;
  const chapters = isOcaml ? mp2iOcamlCurriculum : mp2iCurriculum;
  if (state.mp2iAdvanced) {
    renderMp2iAdvanced(language, isOcaml ? mp2iOcamlAdvancedQuiz : mp2iAdvancedQuiz);
    return;
  }
  if (state.mp2iAnalysis) {
    renderMp2iAnalysis(language, mp2iAnalysis[state.mp2iLanguage]);
    return;
  }
  const lesson = lessons[state.mp2iLesson];
  const curriculum = chapters[state.mp2iLesson];
  const editorExample = state.mp2iEditorExample;
  shell(`${pageHeading('PARCOURS INFORMATIQUE', `Réviser ${language} en MP2I`, 'Comprendre, s’entraîner et expérimenter étape par étape.')}
    <button type="button" class="button button-secondary mp2i-back" id="mp2i-back">← Choisir un langage</button>
    <div class="mp2i-layout">
      <nav class="panel mp2i-menu" aria-label="Leçons d’informatique">
        <h2>Parcours débutant</h2>
        ${lessons.map((item, index) => `<button type="button" class="mp2i-lesson-button ${index === state.mp2iLesson ? 'active' : ''}" data-lesson="${index}" ${index === state.mp2iLesson ? 'aria-current="true"' : ''}>${escapeHtml(item.title)}</button>`).join('')}
        <button type="button" class="mp2i-lesson-button mp2i-advanced-link" id="mp2i-advanced">Défi avancé · 10 questions</button>
        <button type="button" class="mp2i-lesson-button mp2i-advanced-link" id="mp2i-analysis">Décortiquer du code · 2 ateliers</button>
      </nav>
      <section class="panel mp2i-content">
        <h2>${escapeHtml(lesson.title)}</h2>
        <p>${escapeHtml(lesson.explanation)}</p>
        <section class="mp2i-synthesis" aria-label="Synthèse du cours">
          <h3>Synthèse du cours</h3>
          ${curriculum.synthesis.map(([title, text]) => `<div><h4>${escapeHtml(title)}</h4><p>${escapeHtml(text)}</p></div>`).join('')}
        </section>
        <h3>À toi de réfléchir</h3>
        <form id="mp2i-quiz">
          <fieldset><legend>${escapeHtml(lesson.question)}</legend>
            ${lesson.choices.map((choice, index) => `<label class="mp2i-choice"><input type="radio" name="choice" value="${index}" required> ${escapeHtml(choice)}</label>`).join('')}
          </fieldset>
          <button class="button button-secondary" type="submit">Vérifier ma réponse</button>
          <p id="mp2i-feedback" class="feedback" role="status"></p>
        </form>
        <h3>Exercice guidé</h3>
        <p>${escapeHtml(lesson.challenge)}</p>
        <details class="mp2i-solution"><summary>Voir une proposition de correction</summary><pre>${escapeHtml(lesson.solution)}</pre></details>
        <section class="mp2i-exercises" aria-label="Exercices progressifs">
          <h3>10 exercices progressifs</h3>
          <p>Commence par les questions, puis entraîne-toi à écrire du code. Les corrections sont accessibles à tout moment.</p>
          ${curriculum.exercises.map((exercise, index) => {
    const level = index < 3 ? 'Découverte' : index < 6 ? 'Application' : 'Programmation';
    if (exercise[0] === 'q') {
      return `<article class="mp2i-exercise">
        <h4>Exercice ${index + 1} · ${level}</h4>
        <form data-mp2i-exercise="${index}">
          <fieldset><legend>${escapeHtml(exercise[1])}</legend>
            ${exercise[2].map((choice, option) => `<label class="mp2i-choice"><input type="radio" name="choice" value="${option}" required> ${escapeHtml(choice)}</label>`).join('')}
          </fieldset>
          <button class="button button-secondary" type="submit">Vérifier</button>
          <p class="feedback" role="status"></p>
        </form></article>`;
    }
    return `<article class="mp2i-exercise"><h4>Exercice ${index + 1} · ${level} — ${escapeHtml(exercise[1])}</h4>
      <p>${escapeHtml(exercise[2])}</p>
      <button type="button" class="button button-secondary" data-mp2i-code-exercise="${index}">Préparer dans l’éditeur</button>
      <details class="mp2i-solution"><summary>Voir une proposition de correction</summary><pre>${escapeHtml(exercise[3])}</pre></details>
    </article>`;
  }).join('')}
        </section>
        <h3>Éditeur ${language}</h3>
        <p id="mp2i-selected-exercise" role="status">${editorExample ? `Atelier : ${escapeHtml(editorExample.title)}` : 'Exemple du cours'}</p>
        <p class="muted">Modifie le code puis exécute-le. Le code et les réponses ne sont pas sauvegardés.</p>
        <label for="mp2i-code">Code ${language}</label>
        <textarea id="mp2i-code" class="mp2i-code" rows="14" maxlength="20000" spellcheck="false">${escapeHtml(editorExample ? editorExample.code : lesson.code)}</textarea>
        <label for="mp2i-input">Entrée standard facultative (pour ${isOcaml ? 'read_line' : 'scanf'}, par exemple)</label>
        <textarea id="mp2i-input" rows="2" maxlength="4000" spellcheck="false"></textarea>
        <p class="muted">${isOcaml ? 'Interprétation' : 'Compilation et exécution'} sur cet appareil, sans envoyer ton code au serveur. ${isOcaml ? 'Premier chargement : environ 5 Mo et des bibliothèques selon les besoins.' : 'Premier chargement : environ 95 Mo.'} Compatible avec les navigateurs récents. L’exécution est arrêtée après 8 secondes.</p>
        <div class="mp2i-actions"><button type="button" class="button button-primary" id="mp2i-run">Compiler et exécuter</button>
          <button type="button" class="button" id="mp2i-cancel" disabled>Arrêter</button>
          <button type="button" class="button" id="mp2i-reset">Réinitialiser le code</button></div>
        <p class="voice-status" id="mp2i-status" role="status"></p>
        <label for="mp2i-output">Résultat et erreurs</label>
        <pre id="mp2i-output" class="mp2i-output" tabindex="0"></pre>
      </section>
    </div>`);

  document.querySelector('#mp2i-back').addEventListener('click', () => {
    if (code.value !== editorTemplate && !window.confirm('Quitter ce langage ? Le code non sauvegardé sera perdu.')) return;
    state.mp2iLanguage = null;
    renderMp2i();
  });
  document.querySelector('#mp2i-advanced').addEventListener('click', () => {
    if (code.value !== editorTemplate && !window.confirm('Ouvrir le défi ? Le code non sauvegardé sera perdu.')) return;
    state.mp2iAdvanced = true;
    renderMp2i();
  });
  document.querySelector('#mp2i-analysis').addEventListener('click', () => {
    if (code.value !== editorTemplate && !window.confirm('Ouvrir l’atelier ? Le code non sauvegardé sera perdu.')) return;
    state.mp2iAnalysis = true;
    state.mp2iEditorExample = null;
    renderMp2i();
  });
  document.querySelectorAll('[data-lesson]').forEach(button => button.addEventListener('click', () => {
    if (code.value !== editorTemplate && !window.confirm('Changer de chapitre ? Le code non sauvegardé sera perdu.')) return;
    state.mp2iEditorExample = null;
    state.mp2iLesson = Number(button.dataset.lesson);
    renderMp2i();
  }));
  document.querySelector('#mp2i-quiz').addEventListener('submit', event => {
    event.preventDefault();
    const choice = Number(new FormData(event.currentTarget).get('choice'));
    const feedback = document.querySelector('#mp2i-feedback');
    feedback.textContent = `${choice === lesson.answer ? 'Bonne réponse !' : 'Pas encore.'} ${lesson.feedback}`;
    feedback.className = `feedback ${choice === lesson.answer ? 'feedback-success' : 'feedback-info'}`;
  });
  const code = document.querySelector('#mp2i-code');
  const input = document.querySelector('#mp2i-input');
  const run = document.querySelector('#mp2i-run');
  const cancel = document.querySelector('#mp2i-cancel');
  const status = document.querySelector('#mp2i-status');
  const output = document.querySelector('#mp2i-output');
  let editorTemplate = editorExample ? editorExample.code : lesson.code;
  document.querySelectorAll('[data-mp2i-exercise]').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault();
    const exercise = curriculum.exercises[Number(form.dataset.mp2iExercise)];
    const correct = Number(new FormData(form).get('choice')) === exercise[3];
    const feedback = form.querySelector('.feedback');
    feedback.textContent = `${correct ? 'Bonne réponse !' : 'Pas encore.'} ${exercise[4]}`;
    feedback.className = `feedback ${correct ? 'feedback-success' : 'feedback-info'}`;
  }));
  document.querySelectorAll('[data-mp2i-code-exercise]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.mp2iCodeExercise);
    const exercise = curriculum.exercises[index];
    if (state.mp2iWorker) {
      status.textContent = 'Arrête l’exécution en cours avant de changer d’exercice.';
      return;
    }
    if (code.value !== editorTemplate && !window.confirm('Remplacer le code actuel par un nouveau programme ?')) return;
    editorTemplate = isOcaml ? '(* Écris ton programme ici. *)\n' : '#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}';
    code.value = editorTemplate;
    input.value = exercise[4] || '';
    output.textContent = '';
    status.textContent = '';
    document.querySelector('#mp2i-selected-exercise').textContent = `Exercice ${index + 1} — ${exercise[1]} : ${exercise[2]}`;
    code.focus();
    code.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  const finish = message => {
    stopMp2iWorker();
    run.disabled = false;
    cancel.disabled = true;
    status.textContent = message;
  };
  document.querySelector('#mp2i-reset').addEventListener('click', () => {
    code.value = editorTemplate;
    output.textContent = '';
  });
  cancel.addEventListener('click', () => finish('Exécution arrêtée.'));
  run.addEventListener('click', () => {
    if (!code.value.trim()) {
      status.textContent = `Saisis un programme ${language} avant de le lancer.`;
      return;
    }
    if (!window.Worker || !window.WebAssembly) {
      status.textContent = 'Ce navigateur ne prend pas en charge l’exécution locale.';
      return;
    }
    output.textContent = '';
    run.disabled = true;
    cancel.disabled = false;
    status.textContent = isOcaml ? 'Chargement de l’interpréteur…' : 'Chargement du compilateur et compilation…';
    try {
      const worker = isOcaml ? new Worker('/ocaml-runtime/worker-entry.js') : new Worker('/mp2i-worker.js', { type: 'module' });
      state.mp2iWorker = worker;
      state.mp2iTimer = setTimeout(() => finish('Chargement interrompu : délai de 120 secondes dépassé.'), 120000);
      worker.onmessage = event => {
        const result = event.data;
        if (isOcaml) {
          if (result[0] === 'ready') {
            clearTimeout(state.mp2iTimer);
            state.mp2iTimer = setTimeout(() => finish('Programme arrêté : limite de 8 secondes dépassée.'), 8000);
            status.textContent = 'Exécution en cours…';
            worker.postMessage({ code: code.value, input: input.value });
          } else if (result[0] === 'result') {
            const [, exitCode, , , outcome, combined, diagnostics] = result;
            output.textContent = [combined || diagnostics, outcome].filter(Boolean).join('\n') || '(aucune sortie)';
            finish(exitCode === 0 ? 'Exécution terminée.' : 'Analyse ou exécution échouée.');
          }
          return;
        }
        if (result.stage === 'run') {
          clearTimeout(state.mp2iTimer);
          state.mp2iTimer = setTimeout(() => finish('Programme arrêté : limite de 8 secondes dépassée.'), 8000);
          status.textContent = 'Exécution en cours…';
        } else if (result.stage === 'done') {
          output.textContent = [result.diagnostics, result.output].filter(Boolean).join('\n');
          finish(result.ok ? 'Exécution terminée.' : 'Compilation ou exécution échouée.');
        }
      };
      worker.onerror = () => finish('Impossible de charger ou d’exécuter le compilateur. Vérifie la connexion et réessaie.');
      if (!isOcaml) worker.postMessage({ source: code.value, stdin: input.value });
    } catch (error) {
      finish(`Impossible de démarrer le compilateur : ${error.message}`);
    }
  });
}

function renderMp2iAnalysis(language, programs) {
  const program = programs[state.mp2iAnalysisIndex];
  let stepIndex = 0;
  const answers = new Array(program.steps.length).fill(null);
  shell(`${pageHeading('ATELIER INFORMATIQUE MP2I', `Décortiquer du code ${language}`, 'Observe le programme, prédis son comportement et construis progressivement ton raisonnement.')}
    <button type="button" class="button button-secondary mp2i-back" id="mp2i-analysis-back">← Retour aux chapitres ${language}</button>
    <section class="panel mp2i-content">
      <h2>Choisir un programme</h2>
      <div class="mp2i-analysis-nav" aria-label="Programmes à analyser">
        ${programs.map((item, index) => `<button type="button" class="button button-secondary ${index === state.mp2iAnalysisIndex ? 'active' : ''}" data-analysis-program="${index}" ${index === state.mp2iAnalysisIndex ? 'aria-current="true"' : ''}>${escapeHtml(item.title)}</button>`).join('')}
      </div>
      <h2>${escapeHtml(program.title)}</h2>
      <p>${escapeHtml(program.summary)}</p>
      <p class="muted">Les lignes surlignées sont des repères pour la question courante, pas une exécution pas à pas. Les réponses ne sont pas sauvegardées si tu quittes cet atelier ou changes de programme.</p>
      <pre class="mp2i-trace-code" id="mp2i-trace-code" tabindex="0" aria-label="Programme numéroté"></pre>
      <div id="mp2i-analysis-step"></div>
      <div class="mp2i-actions">
        <button type="button" class="button button-secondary" id="mp2i-analysis-previous">Étape précédente</button>
        <button type="button" class="button button-secondary" id="mp2i-analysis-next">Étape suivante</button>
        <button type="button" class="button button-primary" id="mp2i-analysis-editor">Ouvrir le programme dans l’éditeur</button>
      </div>
    </section>`);

  const codeView = document.querySelector('#mp2i-trace-code');
  const stepView = document.querySelector('#mp2i-analysis-step');
  const previous = document.querySelector('#mp2i-analysis-previous');
  const next = document.querySelector('#mp2i-analysis-next');
  function showStep() {
    const step = program.steps[stepIndex];
    codeView.innerHTML = program.code.split('\n').map((line, index) =>
      `<span class="mp2i-trace-line ${index + 1 >= step.lines[0] && index + 1 <= step.lines[1] ? 'active' : ''}"><span class="mp2i-trace-number">${index + 1}</span>${escapeHtml(line)}</span>`).join('');
    stepView.innerHTML = `<section aria-labelledby="mp2i-analysis-title">
      <h3 id="mp2i-analysis-title">Étape ${stepIndex + 1} sur ${program.steps.length} · ${escapeHtml(step.title)}</h3>
      <p class="muted">Repère : lignes ${step.lines[0]} à ${step.lines[1]}.</p>
      <form id="mp2i-analysis-form">
        <fieldset><legend>${escapeHtml(step.question)}</legend>
          ${step.choices.map((choice, index) => `<label class="mp2i-choice"><input type="radio" name="choice" value="${index}" required ${answers[stepIndex] === index ? 'checked' : ''}> ${escapeHtml(choice)}</label>`).join('')}
        </fieldset>
        <details class="mp2i-solution"><summary>Afficher un indice</summary><p>${escapeHtml(step.hint)}</p></details>
        <button type="submit" class="button button-secondary">Vérifier ma réponse</button>
        <p id="mp2i-analysis-feedback" class="feedback" role="status"></p>
      </form>
    </section>`;
    const form = document.querySelector('#mp2i-analysis-form');
    const feedback = document.querySelector('#mp2i-analysis-feedback');
    function showFeedback(answer) {
      const correct = answer === step.answer;
      feedback.className = `feedback ${correct ? 'feedback-success' : 'feedback-info'}`;
      feedback.textContent = `${correct ? 'Bonne réponse !' : 'À revoir.'} Réponse : ${step.choices[step.answer]}. ${step.explanation}`;
    }
    if (answers[stepIndex] !== null) showFeedback(answers[stepIndex]);
    form.addEventListener('change', () => {
      answers[stepIndex] = null;
      feedback.textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const answer = Number(new FormData(form).get('choice'));
      answers[stepIndex] = answer;
      showFeedback(answer);
    });
    previous.disabled = stepIndex === 0;
    next.disabled = stepIndex === program.steps.length - 1;
  }
  previous.addEventListener('click', () => { stepIndex -= 1; showStep(); });
  next.addEventListener('click', () => { stepIndex += 1; showStep(); });
  document.querySelector('#mp2i-analysis-back').addEventListener('click', () => {
    state.mp2iAnalysis = false;
    renderMp2i();
  });
  document.querySelectorAll('[data-analysis-program]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.analysisProgram);
    if (index === state.mp2iAnalysisIndex) return;
    state.mp2iAnalysisIndex = index;
    renderMp2i();
  }));
  document.querySelector('#mp2i-analysis-editor').addEventListener('click', () => {
    state.mp2iEditorExample = { title: program.title, code: program.code };
    state.mp2iAnalysis = false;
    renderMp2i();
    const editor = document.querySelector('#mp2i-code');
    editor.focus();
    editor.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  showStep();
}

function renderMp2iAdvanced(language, questions) {
  shell(`${pageHeading('DÉFI INFORMATIQUE MP2I', `Défi avancé ${language}`, 'Dix questions pour analyser des programmes, les types et les cas limites.')}
    <button type="button" class="button button-secondary mp2i-back" id="mp2i-advanced-back">← Retour aux chapitres ${language}</button>
    <section class="panel mp2i-content">
      <h2>10 questions de niveau avancé</h2>
      <p>Choisis une réponse par question puis découvre ton score et les explications. Les réponses ne sont pas sauvegardées.</p>
      <form id="mp2i-advanced-quiz">
        ${questions.map((question, index) => `<article class="mp2i-exercise">
          <h3>Question ${index + 1} · ${escapeHtml(question.topic)}</h3>
          <fieldset>
            <legend>${escapeHtml(question.question)}</legend>
            ${question.code ? `<pre class="mp2i-quiz-code"><code>${escapeHtml(question.code)}</code></pre>` : ''}
            ${question.choices.map((choice, option) => `<label class="mp2i-choice"><input type="radio" name="question-${index}" value="${option}" required> ${escapeHtml(choice)}</label>`).join('')}
          </fieldset>
          <div class="feedback" data-advanced-feedback="${index}" hidden></div>
        </article>`).join('')}
        <div class="mp2i-actions">
          <button type="submit" class="button button-primary">Corriger le défi</button>
          <button type="reset" class="button button-secondary">Recommencer</button>
        </div>
        <p id="mp2i-advanced-score" class="feedback" role="status" aria-live="polite"></p>
      </form>
    </section>`);
  document.querySelector('#mp2i-advanced-back').addEventListener('click', () => {
    state.mp2iAdvanced = false;
    renderMp2i();
  });
  const form = document.querySelector('#mp2i-advanced-quiz');
  const score = document.querySelector('#mp2i-advanced-score');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answers = new FormData(form);
    let correctCount = 0;
    questions.forEach((question, index) => {
      const correct = answers.get(`question-${index}`) === String(question.answer);
      if (correct) correctCount += 1;
      const feedback = form.querySelector(`[data-advanced-feedback="${index}"]`);
      feedback.className = `feedback ${correct ? 'feedback-success' : 'feedback-info'}`;
      feedback.textContent = `${correct ? 'Bonne réponse !' : 'À revoir.'} Réponse : ${question.choices[question.answer]}. ${question.explanation}`;
      feedback.hidden = false;
    });
    score.textContent = `Score : ${correctCount} / ${questions.length}.`;
  });
  form.addEventListener('reset', () => {
    score.textContent = '';
    form.querySelectorAll('[data-advanced-feedback]').forEach(feedback => {
      feedback.hidden = true;
      feedback.textContent = '';
    });
  });
  form.addEventListener('change', event => {
    if (!event.target.matches('input[type="radio"]')) return;
    score.textContent = '';
    const feedback = event.target.closest('article').querySelector('[data-advanced-feedback]');
    feedback.hidden = true;
    feedback.textContent = '';
  });
}

function pageHeading(kicker, title, description) {
  return `<header class="page-heading"><div><span class="eyebrow">${escapeHtml(kicker)}</span><h1>${title}</h1><p>${escapeHtml(description)}</p></div></header>`;
}

function lessonProgress(lessonId) {
  return [1, 2, 3].filter(level => state.completed.includes(level === 1 ? lessonId : `${lessonId}:${level}`)).length;
}

function recommendedLesson() {
  const eligible = state.lessons.filter(lesson => lesson.cefr !== 'A1');
  return eligible.find(lesson => lessonProgress(lesson.id) < 3) || eligible[0] || state.lessons[0];
}

function renderDashboard() {
  const profile = state.home.profile;
  const stats = state.home.stats;
  const lesson = recommendedLesson();
  const eligible = state.lessons.filter(item => item.cefr !== 'A1');
  const currentLevel = profile.currentLevel.replace('+', '');
  const grammarLesson = eligible.find(item => item.cefr === currentLevel && item.category === 'Grammaire') || lesson;
  const conjugationLesson = eligible.find(item => item.cefr === currentLevel && item.id !== grammarLesson?.id && /verbe|temps|conjug|passé|imparfait|futur/i.test(item.grammar)) || grammarLesson;
  const vocabularyLesson = eligible.find(item => item.cefr === currentLevel && item.category === 'Vocabulaire') || lesson;
  const dailyPlans = {
    15: [
      { title: lesson?.title || 'Leçon recommandée', description: 'Leçon guidée', minutes: 8, course: lesson?.id },
      { title: 'Un exercice ciblé', description: 'Réviser une notion', minutes: 7, route: 'practice' }
    ],
    30: [
      { title: lesson?.title || 'Leçon recommandée', description: 'Leçon guidée', minutes: 10, course: lesson?.id },
      { title: 'Grammaire en contexte', description: grammarLesson?.title || 'Réviser une règle', minutes: 10, course: grammarLesson?.id },
      { title: 'Écouter et comprendre', description: 'Message court', minutes: 10, route: 'listening' }
    ],
    45: [
      { title: lesson?.title || 'Leçon recommandée', description: 'Leçon guidée', minutes: 10, course: lesson?.id },
      { title: 'Grammaire', description: grammarLesson?.title || 'Règle en contexte', minutes: 10, course: grammarLesson?.id },
      { title: 'Conjugaison', description: conjugationLesson?.title || 'Temps verbaux', minutes: 10, course: conjugationLesson?.id },
      { title: 'Compréhension orale', description: 'Écoute active', minutes: 10, route: 'listening' },
      { title: 'Expression écrite', description: 'Écrire quelques phrases', minutes: 5, route: 'writing' }
    ],
    60: [
      { title: lesson?.title || 'Leçon recommandée', description: 'Leçon guidée', minutes: 10, course: lesson?.id },
      { title: 'Grammaire', description: grammarLesson?.title || 'Règle en contexte', minutes: 10, course: grammarLesson?.id },
      { title: 'Conjugaison', description: conjugationLesson?.title || 'Temps verbaux', minutes: 10, course: conjugationLesson?.id },
      { title: 'Vocabulaire', description: vocabularyLesson?.title || 'Enrichir son lexique', minutes: 10, course: vocabularyLesson?.id },
      { title: 'Compréhension orale', description: 'Écoute active', minutes: 10, route: 'listening' },
      { title: 'Expression écrite', description: 'Écrire quelques phrases', minutes: 10, route: 'writing' }
    ]
  };
  const dailyPlan = dailyPlans[profile.dailyMinutes] || dailyPlans[15];
  const completedLessons = eligible.filter(item => lessonProgress(item.id) === 3).length;
  const progress = eligible.length ? Math.round(completedLessons / eligible.length * 100) : 0;
  const levelCourses = state.lessons.filter(item => item.cefr === profile.currentLevel.replace('+', '')).length;
  const errorSummary = state.home.difficulties.length
    ? state.home.difficulties.slice(0, 3).map(item => `<span class="tag">${escapeHtml(skills[item.tag] || item.tag)} · ${item.count}</span>`).join('')
    : '<p class="muted">Vos points à travailler apparaîtront au fil des exercices.</p>';
  const placementResult = state.placementResult;
  const placementSkillScores = placementResult ? Object.entries(placementResult.skills)
    .map(([skill, result]) => ({ skill, ...result, rate: Math.round(result.score / result.total * 100) }))
    .sort((left, right) => right.rate - left.rate) : [];
  const resultMarkup = placementResult && !state.placementDismissed ? `<section class="panel placement-report">
    <div class="panel-heading"><div><span class="eyebrow">VOTRE BILAN INITIAL</span><h2>Point de départ estimé : ${escapeHtml(placementResult.level)}</h2></div><button class="icon-button" id="dismiss-result" aria-label="Fermer">×</button></div>
    <p class="muted">Score objectif : ${placementResult.score}/${placementResult.total}. ${escapeHtml(placementResult.recommendation)}</p>
    <div class="report-skills">${placementSkillScores.map(item => `<div><span>${escapeHtml(skills[item.skill])}</span><strong>${item.score}/${item.total}</strong><progress class="bar-progress" value="${item.score}" max="${item.total}" aria-label="${escapeHtml(skills[item.skill])} : ${item.score} sur ${item.total}"></progress></div>`).join('')}</div>
    <div class="report-summary"><span><strong>Point fort à consolider :</strong> ${escapeHtml(skills[placementSkillScores[0]?.skill] || 'à évaluer')}</span><span><strong>Priorité de révision :</strong> ${escapeHtml(skills[placementSkillScores[placementSkillScores.length - 1]?.skill] || 'à évaluer')}</span></div>
  </section>` : '';
  shell(`
    <section class="dashboard-page">
      <div class="welcome-row">
        <div><span class="eyebrow">VOTRE ESPACE D’APPRENTISSAGE</span><h1>Bonjour, <em>${escapeHtml(state.user.name)}</em></h1>
          <p>Votre objectif : passer de <strong>${escapeHtml(profile.currentLevel)}</strong> à <strong>${escapeHtml(profile.targetLevel)}</strong>, à votre rythme.</p></div>
        <button class="button button-secondary" data-route="settings">Ajuster mon objectif</button>
      </div>
      ${!profile.placementCompleted ? `<section class="callout placement-callout"><div><span class="eyebrow">PREMIÈRE ÉTAPE</span><h2>Faisons le point sur votre français</h2><p>Un bilan court observe plusieurs compétences. Son résultat reste indicatif et ne remplace pas une évaluation humaine.</p></div><button class="button button-primary" id="start-placement">Commencer le bilan <span>→</span></button></section>` : ''}
      ${resultMarkup}
      <section class="metric-grid" aria-label="Résumé de progression">
        <article class="metric-card"><span>Niveau actuel</span><strong>${escapeHtml(profile.currentLevel)}</strong><small>Objectif ${escapeHtml(profile.targetLevel)}</small></article>
        <article class="metric-card"><span>Parcours terminé</span><strong>${progress}%</strong><small>${completedLessons} cours terminés</small></article>
        <article class="metric-card"><span>Régularité</span><strong>${stats.streak} <small>j</small></strong><small>jours consécutifs</small></article>
        <article class="metric-card"><span>Réussite aux exercices</span><strong>${stats.successRate}%</strong><small>${stats.exerciseCount} activités · ${stats.minutes} min</small></article>
      </section>
      <div class="dashboard-grid">
        <section class="panel daily-panel">
          <div class="panel-heading"><div><span class="eyebrow">AUJOURD’HUI · ${profile.dailyMinutes} MIN</span><h2>Votre programme du jour</h2></div><span class="panel-icon">✦</span></div>
          <div class="daily-steps">${dailyPlan.map((task, index) => `<button ${task.course ? `data-course="${escapeHtml(task.course)}"` : `data-route="${task.route}"`} class="daily-step">
            <span class="step-index">${String(index + 1).padStart(2, '0')}</span><span><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.description)} · ${task.minutes} min</small></span><b>→</b></button>`).join('')}</div>
          <div class="panel-footer"><span>${levelCourses} cours disponibles au niveau ${escapeHtml(profile.currentLevel.replace('+', ''))}</span><button class="text-link" data-route="path">Voir mon parcours →</button></div>
        </section>
        <section class="panel focus-panel">
          <div class="panel-heading"><div><span class="eyebrow">À REVOIR</span><h2>Mes difficultés</h2></div><span class="panel-icon blue">↻</span></div>
          <div class="tag-list">${errorSummary}</div>
          <div class="review-reminder"><strong>${stats.dueReviews}</strong><span>notion${stats.dueReviews === 1 ? '' : 's'} à réviser</span></div>
          <button class="button button-secondary full" data-route="errors">Ouvrir mes révisions</button>
        </section>
      </div>
      <section class="panel skill-panel">
        <div class="panel-heading"><div><span class="eyebrow">VUE D’ENSEMBLE</span><h2>Mes compétences</h2></div><button class="text-link" data-route="analytics">Voir les statistiques →</button></div>
        ${skillBars(state.home.skills)}
      </section>
      <p class="disclaimer">Les estimations et activités sont pédagogiques. Elles ne constituent pas une certification CECRL.</p>
    </section>`);
  document.querySelector('#start-placement')?.addEventListener('click', openPlacement);
  document.querySelector('#dismiss-result')?.addEventListener('click', () => { state.placementDismissed = true; renderDashboard(); });
  bindRouteButtons();
}

function bindRouteButtons() {
  document.querySelectorAll('.workspace-main [data-route]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.route)));
  document.querySelectorAll('.workspace-main [data-course]').forEach(button => button.addEventListener('click', () => {
    state.lessonId = button.dataset.course;
    state.activeCourseId = null;
    navigate('course');
  }));
}

function skillBars(data) {
  const bySkill = new Map(data.map(item => [item.skill, item]));
  return `<div class="skill-grid">${Object.entries(skills).slice(0, 6).map(([skill, label]) => {
    const result = bySkill.get(skill);
    const value = result ? result.successRate : 0;
    return `<div class="skill-row"><div><span>${label}</span><strong>${result ? `${value}%` : 'À évaluer'}</strong></div>
      <progress class="bar-progress" value="${value}" max="100" aria-label="${label} : ${value}%"></progress><small>${result ? `${result.count} réponses enregistrées` : 'Quelques exercices permettront de faire le point.'}</small></div>`;
  }).join('')}</div>`;
}

function renderPath() {
  const phases = [
    { level: 'A2', label: 'Consolider les bases', courseLevel: 'A2' },
    { level: 'A2+', label: 'Gagner en précision', courseLevel: 'A2' },
    { level: 'B1', label: 'Devenir autonome', courseLevel: 'B1' },
    { level: 'B1+', label: 'Développer sa fluidité', courseLevel: 'B1' },
    { level: 'B2', label: 'Argumenter avec nuance', courseLevel: 'B2' }
  ];
  shell(`${pageHeading('PARCOURS CECRL', 'Mon parcours', 'Une progression par étapes, avec des cours et des périodes de consolidation.') }
    <section class="phase-list">${phases.map((phase, index) => {
      const courses = state.lessons.filter(lesson => lesson.cefr === phase.courseLevel);
      const completed = courses.filter(lesson => lessonProgress(lesson.id) === 3).length;
      const isCurrent = state.home.profile.currentLevel === phase.level;
      return `<article class="phase-card ${isCurrent ? 'phase-current' : ''}">
        <div class="phase-number">${String(index + 1).padStart(2, '0')}</div>
        <div class="phase-main"><div class="phase-title"><span class="level-pill">${phase.level}</span><span class="muted">${phase.label}</span>${isCurrent ? '<span class="current-pill">Votre niveau</span>' : ''}</div>
          <p>${escapeHtml(levelDescriptions[phase.level])}</p>
          <div class="phase-progress"><span>${completed} / ${courses.length} cours terminés</span><progress class="bar-progress" value="${completed}" max="${Math.max(courses.length, 1)}" aria-label="${completed} cours terminés sur ${courses.length}"></progress></div>
          <div class="phase-actions">${courses.slice(0, 4).map(lesson => `<button class="course-chip" data-course="${escapeHtml(lesson.id)}">${escapeHtml(lesson.title)} <span>→</span></button>`).join('')}
            ${phase.level.endsWith('+') ? `<button class="course-chip" data-route="practice">Exercices de consolidation <span>→</span></button>` : ''}</div>
        </div></article>`;
    }).join('')}</section>
    <p class="disclaimer">Les phases A2+ et B1+ correspondent à des périodes de consolidation. Le niveau estimé doit être confirmé par plusieurs compétences.</p>`);
  bindRouteButtons();
}

function renderCourses() {
  const courses = state.lessons.filter(lesson => lesson.cefr !== 'A1');
  const categories = [...new Set(courses.map(lesson => lesson.category))];
  shell(`${pageHeading('APPRENDRE', 'Cours', 'Des notions contextualisées, classées par niveau et par compétence.') }
    <div class="filter-row"><span>${courses.length} leçons disponibles</span><label for="course-filter">Thématique</label><select id="course-filter"><option value="">Toutes</option>${categories.map(category => `<option>${escapeHtml(category)}</option>`).join('')}</select></div>
    ${levels.filter(level => !level.endsWith('+')).map(level => {
      const list = courses.filter(lesson => lesson.cefr === level);
      return `<section class="course-level"><div class="section-title"><span class="level-pill">${level}</span><h2>${level === 'A2' ? 'Consolider le quotidien' : level === 'B1' ? 'S’exprimer avec autonomie' : 'Nuancer et argumenter'}</h2><span class="muted">${list.length} cours</span></div>
        <div class="course-grid">${list.map(lesson => courseCard(lesson)).join('')}</div></section>`;
    }).join('')}`);
  bindRouteButtons();
  document.querySelector('#course-filter').addEventListener('change', event => {
    document.querySelectorAll('.course-card').forEach(card => {
      card.hidden = Boolean(event.target.value) && card.dataset.category !== event.target.value;
    });
  });
}

function courseCard(lesson) {
  const count = lessonProgress(lesson.id);
  return `<button class="course-card" data-course="${escapeHtml(lesson.id)}" data-category="${escapeHtml(lesson.category)}">
    <div class="course-card-top"><span class="course-icon">${escapeHtml(lesson.icon)}</span><span class="level-pill">${escapeHtml(lesson.cefr)}</span></div>
    <small>${escapeHtml(lesson.category)}</small><strong>${escapeHtml(lesson.title)}</strong><p>${escapeHtml(lesson.objective)}</p>
    <div class="course-card-bottom"><span>${count}/3 étapes</span><span>Ouvrir le cours →</span></div></button>`;
}

function renderCourse() {
  const lesson = state.lessons.find(item => item.id === state.lessonId);
  if (!lesson) return navigate('courses');
  if (state.activeCourseId !== lesson.id) {
    state.activeCourseId = lesson.id;
    state.courseStep = Math.min(lessonProgress(lesson.id) + 1, 3);
  }
  const stage = state.courseStep;
  const dialogueTurn = lesson.situation.dialogue[0];
  const steps = [
    {
      label: 'Les bases', words: lesson.words, prompt: lesson.question, promptAr: lesson.questionAr,
      options: lesson.options, topic: 'bases',
      explanation: lesson.grammar
    },
    {
      label: 'En situation', words: lesson.situation.words, prompt: lesson.situation.question,
      promptAr: lesson.situation.questionAr, options: lesson.situation.options,
      topic: 'situation',
      scene: lesson.situation.scene, explanation: lesson.grammar
    },
    {
      label: 'Dialogue guidé', words: [], prompt: dialogueTurn.prompt, promptAr: dialogueTurn.promptAr,
      options: dialogueTurn.options, topic: 'dialogue',
      scene: lesson.situation.scene, explanation: 'Choisissez la réponse qui convient à la situation et au registre.'
    }
  ];
  const step = steps[stage - 1];
  shell(`${pageHeading(`${lesson.cefr} · ${lesson.category}`, escapeHtml(lesson.title), lesson.objective)}
    <button class="text-link back-link" data-route="courses">← Retour aux cours</button>
    <section class="course-detail">
      <div class="course-steps" aria-label="Étapes du cours">${steps.map((item, index) => `<div class="course-step ${index + 1 === stage ? 'active' : ''} ${index + 1 < stage ? 'done' : ''}">
        <span>${index + 1 < stage ? '✓' : `0${index + 1}`}</span><strong>${escapeHtml(item.label)}</strong></div>`).join('')}</div>
      <div class="course-detail-grid">
        <article class="panel"><span class="eyebrow">À RETENIR</span><h2>${escapeHtml(lesson.grammar)}</h2><p>${escapeHtml(lesson.examTip)}</p></article>
        <article class="panel"><span class="eyebrow">OBJECTIF DU COURS</span><h2>${escapeHtml(lesson.objective)}</h2><p>${escapeHtml(lesson.description)}</p></article>
      </div>
      <section class="panel"><div class="panel-heading"><div><span class="eyebrow">EXEMPLES EN CONTEXTE</span><h2>Écouter, comprendre, réutiliser</h2></div></div>
        ${step.scene ? `<p class="teacher-disclosure">${escapeHtml(step.scene)}</p>` : ''}
        <div class="example-list">${step.words.map((word, index) => `<article class="example-item"><button class="sound-button" data-speak="${index}" aria-label="Écouter l’exemple">▶</button><div><strong>${escapeHtml(word[0])}</strong><small>${escapeHtml(word[2])}</small></div><span lang="ar" dir="rtl">${escapeHtml(word[1])}</span></article>`).join('')}</div>
      </section>
      <section class="panel exercise-panel"><span class="eyebrow">ÉTAPE ${stage} SUR 3 · ${escapeHtml(step.label.toUpperCase())}</span><h2>${escapeHtml(step.prompt)}</h2><p class="arabic-note" lang="ar" dir="rtl">${escapeHtml(step.promptAr)}</p>
        <div class="answer-list">${step.options.map((option, index) => `<button class="answer-option" data-course-answer="${index}">${escapeHtml(option)}</button>`).join('')}</div>
        <p id="course-feedback" class="feedback" aria-live="polite"></p>
        <button id="complete-course" class="button button-primary" hidden>${stage === 3 ? 'Terminer le cours' : 'Continuer'} <span>→</span></button>
        <p id="course-error" class="error" role="alert" hidden></p>
      </section>
      <p class="disclaimer">Le cours comporte trois activités différentes. Leur réussite contribue au suivi du cours, mais ne certifie pas un niveau CECRL.</p>
    </section>`);
  bindRouteButtons();
  document.querySelectorAll('[data-speak]').forEach(button => button.addEventListener('click', () => speakText(step.words[Number(button.dataset.speak)][0])));
  document.querySelectorAll('[data-course-answer]').forEach(button => button.addEventListener('click', async () => {
    if (button.disabled) return;
    const selected = Number(button.dataset.courseAnswer);
    button.disabled = true;
    try {
      const result = await api('/api/lesson/answer', { lessonId: lesson.id, stage, answer: selected });
      const feedback = document.querySelector('#course-feedback');
      const answerButtons = document.querySelectorAll('[data-course-answer]');
      if (result.correct) answerButtons.forEach(option => {
        option.disabled = true;
        if (Number(option.dataset.courseAnswer) === result.correctAnswerIndex) option.classList.add('answer-correct');
      });
      else button.classList.add('answer-incorrect');
      feedback.innerHTML = result.correct
        ? `<strong>Bonne réponse.</strong> ${escapeHtml(result.explanation)}`
        : `<strong>À revoir.</strong> ${escapeHtml(result.correctAnswer)} — ${escapeHtml(result.explanation)}`;
      feedback.className = `feedback ${result.correct ? 'feedback-success' : 'feedback-info'}`;
      await api('/api/activity', {
        eventType: 'exercise', skill: skillForCategory(lesson.category), cefr: lesson.cefr,
        correct: result.correct, errorTag: result.correct ? null : errorTagForCategory(lesson.category),
        topic: `${lesson.id}:${step.topic}`, durationSeconds: durationSpent(), payload: { answer: selected }
      });
      await refreshHome();
      if (result.correct) document.querySelector('#complete-course').hidden = false;
    } catch (error) {
      showError(document.querySelector('#course-error'), error);
      button.disabled = false;
    }
  }));
  document.querySelector('#complete-course').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const level = stage;
      await api('/api/progress', { lessonId: lesson.id, level });
      const progressId = level === 1 ? lesson.id : `${lesson.id}:${level}`;
      if (!state.completed.includes(progressId)) state.completed.push(progressId);
      await refreshHome();
      if (stage < 3) {
        state.courseStep += 1;
        renderCourse();
      } else {
        state.activeCourseId = null;
        navigate('courses');
      }
    } catch (error) {
      showError(document.querySelector('#course-error'), error);
      button.disabled = false;
    }
  });
}

function skillForCategory(category) {
  if (/conjugaison/i.test(category)) return 'conjugation';
  if (/vocabulaire/i.test(category)) return 'vocabulary';
  if (/compréhension/i.test(category)) return 'reading';
  if (/écrit/i.test(category)) return 'writing';
  if (/expression orale|interaction|argumentation/i.test(category)) return 'speaking';
  return 'grammar';
}

function errorTagForCategory(category) {
  return skillForCategory(category);
}

function renderPractice() {
  const lesson = state.lessons.find(item => item.id === state.lessonId && item.cefr !== 'A1') || recommendedLesson();
  if (!lesson) return shell(pageHeading('PRATIQUE', 'Exercices', 'Aucun exercice disponible pour le moment.'));
  shell(`${pageHeading('PRATIQUER', 'Un exercice à la fois', 'Répondez avant de consulter la correction. Les erreurs fréquentes alimentent vos révisions.') }
    <section class="panel exercise-panel practice-card"><div class="practice-meta"><span class="level-pill">${escapeHtml(lesson.cefr)}</span><span>${escapeHtml(lesson.category)}</span></div>
      <h2>${escapeHtml(lesson.question)}</h2><p class="arabic-note" lang="ar" dir="rtl">${escapeHtml(lesson.questionAr)}</p>
      <div class="answer-list">${lesson.options.map((option, index) => `<button class="answer-option" data-practice-answer="${index}">${escapeHtml(option)}</button>`).join('')}</div>
      <p id="practice-feedback" class="feedback" aria-live="polite"></p><p id="practice-error" class="error" role="alert" hidden></p>
      <button id="next-practice" class="button button-secondary" hidden>Autre exercice <span>↻</span></button>
    </section>
    <button class="text-link" data-route="courses">Explorer tous les cours →</button>`);
  bindRouteButtons();
  document.querySelectorAll('[data-practice-answer]').forEach(button => button.addEventListener('click', async () => {
    const selected = Number(button.dataset.practiceAnswer);
    button.disabled = true;
    try {
      const result = await api('/api/lesson/answer', { lessonId: lesson.id, stage: 1, answer: selected });
      document.querySelectorAll('[data-practice-answer]').forEach(option => {
        option.disabled = true;
        if (Number(option.dataset.practiceAnswer) === result.correctAnswerIndex) option.classList.add('answer-correct');
      });
      const feedback = document.querySelector('#practice-feedback');
      feedback.innerHTML = result.correct
        ? `<strong>Exact.</strong> ${escapeHtml(result.explanation)}`
        : `<strong>Bonne réponse : ${escapeHtml(result.correctAnswer)}.</strong> ${escapeHtml(result.explanation)}`;
      feedback.className = `feedback ${result.correct ? 'feedback-success' : 'feedback-info'}`;
      await api('/api/activity', {
        eventType: 'exercise', skill: skillForCategory(lesson.category), cefr: lesson.cefr,
        correct: result.correct, errorTag: result.correct ? null : errorTagForCategory(lesson.category),
        topic: lesson.id, durationSeconds: durationSpent(), payload: { answer: selected }
      });
      await refreshHome();
      document.querySelector('#next-practice').hidden = false;
    } catch (error) {
      showError(document.querySelector('#practice-error'), error);
      button.disabled = false;
    }
  }));
  document.querySelector('#next-practice').addEventListener('click', () => {
    const candidates = state.lessons.filter(item => item.cefr !== 'A1' && item.id !== lesson.id);
    state.lessonId = candidates[Math.floor(Math.random() * candidates.length)]?.id || lesson.id;
    renderPractice();
  });
}

async function renderTeacher() {
  let messages;
  try {
    messages = await api('/api/teacher');
    state.teacherMessages = messages.messages;
  } catch (error) {
    shell(`${pageHeading('ACCOMPAGNEMENT', 'Professeur de français', 'Posez une question ou demandez une correction.') }<p id="teacher-load-error" class="error"></p>`);
    return showError(document.querySelector('#teacher-load-error'), error);
  }
  shell(`${pageHeading('ACCOMPAGNEMENT', 'Professeur de français', 'Posez une question, travaillez une situation ou demandez une correction.') }
    <section class="teacher-disclosure"><span>ⓘ</span><p>${state.home.aiConfigured
      ? 'Le professeur IA est configuré. Le texte envoyé sera transmis au fournisseur IA défini par le service.'
      : 'Mode de démonstration : quelques erreurs fréquentes sont reconnues. Les questions libres sont limitées tant qu’aucun fournisseur IA n’est configuré.'}</p></section>
    <section class="teacher-disclosure voice-disclosure"><span>🎙</span><p>La dictée du navigateur peut être traitée par son fournisseur. Si elle n’est pas disponible, l’enregistrement de secours est envoyé à Gemini pour transcription et n’est pas conservé par l’application.</p></section>
    <section class="panel teacher-panel">
      <label for="teacher-mode">Mode d’échange</label><select id="teacher-mode">
        ${[['chat','Conversation libre'],['correction','Corriger une phrase'],['daily','Situation quotidienne'],['professional','Français professionnel'],['interview','Entretien d’embauche'],['administrative','Démarche administrative'],['debate','Débat et argumentation']].map(([value,label]) => `<option value="${value}" ${state.teacherMode === value ? 'selected' : ''}>${label}</option>`).join('')}
      </select>
      <div class="chat-history" id="teacher-history">${messages.messages.length ? messages.messages.map(message => `<article class="chat-message ${message.role === 'user' ? 'from-user' : 'from-teacher'}"><small>${message.role === 'user' ? 'VOUS' : 'PROFESSEUR'}</small><p>${escapeHtml(message.content)}</p></article>`).join('') : '<p class="muted chat-empty">Bonjour ! Écrivez une phrase ou posez votre première question.</p>'}</div>
      <form id="teacher-form"><label for="teacher-message">Votre message</label><textarea id="teacher-message" maxlength="2000" rows="3" required placeholder="Ex. Peux-tu m’expliquer la différence entre le passé composé et l’imparfait ?"></textarea>
        <div class="voice-controls">
          <label class="voice-consent"><input id="voice-consent" type="checkbox"><span>J’accepte le traitement de ma voix par le navigateur ou, si nécessaire, son envoi à Gemini pour transcription.</span></label>
          <button class="button button-secondary" id="voice-button" type="button" disabled>${state.home.aiProvider === 'gemini' ? 'Dicter ma réponse' : 'Dicter ma réponse (Gemini requis en secours)'} <span aria-hidden="true">🎙</span></button>
          <p id="voice-status" class="voice-status" role="status" aria-live="polite"></p>
        </div>
        <p id="teacher-error" class="error" role="alert" hidden></p>
        <button class="button button-primary" type="submit">Envoyer au professeur <span>→</span></button></form>
    </section>`);
  bindRouteButtons();
  document.querySelector('#teacher-mode').addEventListener('change', event => { state.teacherMode = event.target.value; });
  const consent = document.querySelector('#voice-consent');
  const voiceButton = document.querySelector('#voice-button');
  const voiceStatus = document.querySelector('#voice-status');
  const teacherMessage = document.querySelector('#teacher-message');
  const canUseSpeechRecognition = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const canTranscribeRecordedAudio = state.home.aiProvider === 'gemini'
    && Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  voiceButton.disabled = !consent.checked || (!canUseSpeechRecognition && !canTranscribeRecordedAudio);
  consent.addEventListener('change', () => { voiceButton.disabled = !consent.checked || (!canUseSpeechRecognition && !canTranscribeRecordedAudio); });
  voiceButton.addEventListener('click', async () => {
    const activeControl = state.voiceControl;
    if (activeControl) {
      voiceButton.disabled = true;
      voiceButton.textContent = 'Dicter ma réponse';
      if (activeControl.recognition) activeControl.recognition.stop();
      else if (activeControl.recorder && activeControl.recorder.state !== 'inactive') activeControl.recorder.stop();
      return;
    }
    if (!consent.checked) return;
    voiceButton.disabled = true;
    voiceStatus.textContent = 'Préparation du microphone…';
    const control = { discard: false, timer: null, recorder: null, recognition: null, stream: null };
    state.voiceControl = control;

    const startRecorder = async () => {
      voiceButton.disabled = true;
      if (!canTranscribeRecordedAudio) {
        voiceStatus.textContent = 'La dictée du navigateur est indisponible. Configurez Gemini ou saisissez votre message au clavier.';
        voiceButton.disabled = false;
        state.voiceControl = null;
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (control.discard || state.voiceControl !== control) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        control.stream = stream;
        const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/ogg']
          .find(type => MediaRecorder.isTypeSupported(type));
        if (!mimeType) throw new Error('Ce navigateur ne propose aucun format audio compatible.');
        const recorder = new MediaRecorder(stream, { mimeType });
        control.recorder = recorder;
        const chunks = [];
        recorder.ondataavailable = event => {
          if (event.data.size) chunks.push(event.data);
        };
        recorder.onerror = () => {
          voiceStatus.textContent = 'L’enregistrement a échoué. Vérifiez les permissions du microphone ou saisissez votre message.';
          stopVoiceCapture();
          voiceButton.disabled = false;
        };
        recorder.onstop = async () => {
          control.stream?.getTracks().forEach(track => track.stop());
          control.stream = null;
          if (control.discard) return;
          clearTimeout(control.timer);
          const audio = new Blob(chunks, { type: recorder.mimeType || mimeType });
          if (audio.size < 512 || audio.size > 5 * 1024 * 1024) {
            voiceStatus.textContent = audio.size > 5 * 1024 * 1024
              ? 'Enregistrement trop volumineux (limite : 5 Mo). Recommencez plus brièvement.'
              : 'Aucune parole n’a été enregistrée. Réessayez.';
            voiceButton.disabled = false;
            state.voiceControl = null;
            return;
          }
          voiceStatus.textContent = 'Transcription en cours…';
          try {
            const response = await fetch('/api/teacher/transcription', {
              method: 'POST',
              headers: { 'Content-Type': audio.type.split(';')[0] || mimeType.split(';')[0] },
              body: audio
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'La transcription a échoué.');
            if (result.transcript) {
              teacherMessage.value = `${teacherMessage.value.trim()}${teacherMessage.value.trim() ? ' ' : ''}${result.transcript}`.slice(0, 2000);
              voiceStatus.textContent = 'Transcription ajoutée. Relisez-la avant de l’envoyer.';
            } else {
              voiceStatus.textContent = 'Aucune parole intelligible détectée. Réessayez ou saisissez votre message.';
            }
          } catch (error) {
            voiceStatus.textContent = error.message || 'La transcription a échoué. Vous pouvez réessayer ou saisir votre message.';
          } finally {
            voiceButton.disabled = false;
            state.voiceControl = null;
          }
        };
        recorder.start();
        voiceStatus.textContent = 'Enregistrement… Parlez en français, puis appuyez sur « Terminer ». Arrêt automatique après 60 secondes.';
        voiceButton.textContent = 'Terminer l’enregistrement';
        voiceButton.disabled = false;
        control.timer = setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
          voiceButton.textContent = 'Dicter ma réponse';
          voiceButton.disabled = true;
        }, 60000);
      } catch (error) {
        control.stream?.getTracks().forEach(track => track.stop());
        voiceStatus.textContent = error.name === 'NotAllowedError' || error.name === 'SecurityError'
          ? 'Accès au microphone refusé. Autorisez le microphone dans les réglages du navigateur, puis réessayez.'
          : error.message || 'Impossible de démarrer le microphone. Réessayez ou saisissez votre message.';
        voiceButton.textContent = 'Dicter ma réponse';
        voiceButton.disabled = false;
        state.voiceControl = null;
      }
    };

    if (canUseSpeechRecognition) {
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new Recognition();
      control.recognition = recognition;
      let transcript = '';
      recognition.lang = 'fr-FR';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.onresult = event => {
        transcript = Array.from(event.results).map(result => result[0].transcript).join(' ');
        voiceStatus.textContent = `Écoute en cours… ${transcript}`.slice(0, 500);
      };
      recognition.onerror = event => {
        control.speechError = event.error;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          voiceStatus.textContent = 'Le navigateur n’autorise pas la reconnaissance vocale. Vérifiez les permissions du microphone.';
        }
      };
      recognition.onend = () => {
        if (control.discard || state.voiceControl !== control) return;
        voiceButton.textContent = 'Dicter ma réponse';
        if (control.speechError && ['network', 'service-not-allowed', 'language-not-supported'].includes(control.speechError)) {
          voiceStatus.textContent = 'Dictée du navigateur indisponible. Démarrage de la transcription de secours…';
          voiceButton.textContent = 'Dicter ma réponse';
          void startRecorder();
          return;
        }
        if (transcript) {
          teacherMessage.value = `${teacherMessage.value.trim()}${teacherMessage.value.trim() ? ' ' : ''}${transcript}`.slice(0, 2000);
          voiceStatus.textContent = 'Transcription ajoutée. Relisez-la avant de l’envoyer.';
        } else if (!control.speechError) {
          voiceStatus.textContent = 'Aucune parole détectée. Réessayez ou saisissez votre message.';
        }
        voiceButton.disabled = false;
        state.voiceControl = null;
      };
      try {
        recognition.start();
        voiceStatus.textContent = 'Écoute en cours… Parlez en français.';
        voiceButton.textContent = 'Arrêter la dictée';
        voiceButton.disabled = false;
      } catch {
        voiceButton.textContent = 'Dicter ma réponse';
        void startRecorder();
      }
    } else {
      await startRecorder();
    }
  });
  const history = document.querySelector('#teacher-history');
  history.scrollTop = history.scrollHeight;
  document.querySelector('#teacher-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type=submit]');
    const message = document.querySelector('#teacher-message').value.trim();
    const error = document.querySelector('#teacher-error');
    button.disabled = true;
    error.hidden = true;
    try {
      await api('/api/teacher', { message, mode: state.teacherMode });
      await refreshHome();
      renderTeacher();
    } catch (requestError) {
      showError(error, requestError);
      button.disabled = false;
    }
  });
}

function renderListening() {
  const activity = {
    level: state.home.profile.currentLevel.replace('+', ''),
    text: 'Bonjour, je vous appelle au sujet de la réunion. Elle est déplacée à jeudi, à neuf heures et demie. Merci de confirmer votre présence avant mardi.',
    question: 'Quand la réunion aura-t-elle lieu ?',
    options: ['Jeudi à 9 h 30', 'Mardi à 9 h', 'Vendredi à 10 h']
  };
  shell(`${pageHeading('ÉCOUTER', 'Compréhension orale', 'Écoutez une annonce courte, puis repérez les informations importantes.') }
    <section class="panel listening-card"><div class="practice-meta"><span class="level-pill">${escapeHtml(activity.level)}</span><span>Message · organisation</span></div>
      <div class="audio-player"><span class="audio-wave">♫</span><div><strong>Message téléphonique</strong><small>Lecture vocale de synthèse en français</small></div><button class="button button-secondary" id="play-listening">Écouter <span>▶</span></button></div>
      <p class="teacher-disclosure">La lecture utilise la synthèse vocale de votre navigateur. Si elle n’est pas disponible, le texte sera affiché. Aucune piste audio n’est envoyée par l’application.</p>
      <details class="transcript"><summary>Afficher le texte si nécessaire</summary><p>${escapeHtml(activity.text)}</p></details>
      <h2>${escapeHtml(activity.question)}</h2><div class="answer-list">${activity.options.map((option, index) => `<button class="answer-option" data-listen-answer="${index}">${escapeHtml(option)}</button>`).join('')}</div>
      <p id="listening-feedback" class="feedback" aria-live="polite"></p><p id="listening-error" class="error" role="alert" hidden></p>
    </section>`);
  bindRouteButtons();
  document.querySelector('#play-listening').addEventListener('click', () => speakText(activity.text));
  document.querySelectorAll('[data-listen-answer]').forEach(button => button.addEventListener('click', async () => {
    const selected = Number(button.dataset.listenAnswer);
    const correct = selected === 0;
    document.querySelectorAll('[data-listen-answer]').forEach(option => {
      option.disabled = true;
      if (Number(option.dataset.listenAnswer) === 0) option.classList.add('answer-correct');
    });
    const feedback = document.querySelector('#listening-feedback');
    feedback.textContent = correct ? 'Bonne écoute ! La réunion est jeudi à 9 h 30.' : 'Réécoutez l’annonce : la réunion est jeudi à 9 h 30.';
    feedback.className = `feedback ${correct ? 'feedback-success' : 'feedback-info'}`;
    try {
      await api('/api/activity', { eventType: 'listening', skill: 'listening', cefr: activity.level, correct, errorTag: correct ? null : 'listening', topic: 'message-reunion-jeudi', durationSeconds: durationSpent() });
      await refreshHome();
    } catch (error) {
      showError(document.querySelector('#listening-error'), error);
    }
  }));
}

function renderWriting() {
  shell(`${pageHeading('PRODUIRE', 'Expression écrite', 'Écrivez un court texte. Recevez un retour honnête sur les règles ciblées et les pistes d’amélioration.') }
    <section class="panel writing-panel"><label for="writing-topic">Sujet</label><select id="writing-topic">
      <option>Racontez une expérience récente.</option><option>Présentez un projet qui vous motive.</option><option>Donnez votre avis sur les transports en ville.</option><option>Rédigez un courriel professionnel pour demander un renseignement.</option>
    </select>
    <form id="writing-form"><label for="writing-text">Votre texte</label><textarea id="writing-text" name="text" rows="9" maxlength="2000" required minlength="10" placeholder="Écrivez quelques phrases en français…"></textarea>
      <div class="writing-meta"><span>Jusqu’à 2 000 caractères</span><span id="writing-count">0 / 2 000</span></div>
      <p class="teacher-disclosure">${state.home.aiConfigured
    ? 'Votre texte et le retour seront enregistrés dans vos activités. Pour générer l’analyse, le texte sera aussi envoyé au fournisseur IA configuré.'
    : 'Votre texte et le retour seront enregistrés dans vos activités. Sans service IA configuré, le retour est une démonstration limitée à quelques erreurs fréquentes, pas une correction complète.'}</p>
      <p id="writing-error" class="error" role="alert" hidden></p><button class="button button-primary" type="submit">Demander un retour <span>→</span></button>
    </form><section id="writing-result" class="writing-result" hidden></section></section>`);
  bindRouteButtons();
  const text = document.querySelector('#writing-text');
  text.addEventListener('input', () => { document.querySelector('#writing-count').textContent = `${text.value.length} / 2 000`; });
  document.querySelector('#writing-form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type=submit]');
    const error = document.querySelector('#writing-error');
    button.disabled = true;
    error.hidden = true;
    try {
      const result = await api('/api/writing', { text: `${document.querySelector('#writing-topic').value}\n\n${text.value.trim()}`, durationSeconds: durationSpent() });
      const output = document.querySelector('#writing-result');
      output.hidden = false;
      const feedback = result.correction
        ? result.feedback.split('\n\nPhrase originale :')[0]
        : result.feedback;
      output.innerHTML = `<span class="eyebrow">RETOUR PÉDAGOGIQUE</span><h2>${result.aiConfigured ? 'Analyse du texte' : 'Retour de démonstration'}</h2><p>${escapeHtml(feedback)}</p>${correctionMarkup(result.correction)}`;
      await refreshHome();
      output.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (requestError) {
      showError(error, requestError);
    } finally {
      button.disabled = false;
    }
  });
}

async function renderErrors() {
  try {
    const [errorData, reviewData] = await Promise.all([api('/api/errors'), api('/api/reviews')]);
    state.errors = errorData.errors;
    state.reviews = reviewData.reviews;
  } catch (error) {
    shell(`${pageHeading('MÉMOIRE PÉDAGOGIQUE', 'Mes erreurs', 'Retrouvez les notions à retravailler.') }<p id="errors-load-error" class="error"></p>`);
    return showError(document.querySelector('#errors-load-error'), error);
  }
  const due = state.reviews.filter(item => item.dueAt <= Date.now());
  shell(`${pageHeading('MÉMOIRE PÉDAGOGIQUE', 'Mes erreurs', 'Les difficultés reviennent dans vos révisions. Une notion se maîtrise avec des réussites répétées.') }
    <section class="panel"><div class="panel-heading"><div><span class="eyebrow">RÉVISIONS ESPACÉES</span><h2>${due.length} à revoir aujourd’hui</h2></div></div>
      ${state.reviews.length ? `<div class="review-list">${state.reviews.map(item => `<article class="review-item"><div><strong>${escapeHtml(item.topic)}</strong><small>${item.repetitions} réussite${item.repetitions === 1 ? '' : 's'} · prochaine révision ${item.dueAt <= Date.now() ? 'aujourd’hui' : new Date(item.dueAt).toLocaleDateString('fr-FR')}</small></div>
        <div class="review-actions"><button class="button button-secondary" data-review="${escapeHtml(item.topic)}" data-correct="false">À revoir</button><button class="button button-primary" data-review="${escapeHtml(item.topic)}" data-correct="true">Je maîtrise</button></div></article>`).join('')}</div>` : '<p class="empty-state">Aucune révision pour le moment. Les notions difficiles détectées dans les exercices apparaîtront ici.</p>'}
    </section>
    <section class="panel"><div class="panel-heading"><div><span class="eyebrow">ERREURS RÉCURRENTES</span><h2>Ce que je peux renforcer</h2></div></div>
      ${state.errors.length ? `<div class="review-list">${state.errors.map(error => `<article class="review-item"><div><strong>${escapeHtml(error.topic || skills[error.tag] || error.tag)}</strong><small>${escapeHtml(skills[error.tag] || error.tag)} · ${error.attempts} réponse${error.attempts === 1 ? '' : 's'} à revoir</small></div><button class="text-link" data-route="practice">Pratiquer →</button></article>`).join('')}</div>` : '<p class="empty-state">Pas encore d’erreur enregistrée. Faites un exercice pour alimenter votre mémoire pédagogique.</p>'}
    </section>`);
  bindRouteButtons();
  document.querySelectorAll('[data-review]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await api('/api/review', { topic: button.dataset.review, correct: button.dataset.correct === 'true' });
      await refreshHome();
      renderErrors();
    } catch (error) {
      button.disabled = false;
      const errorBox = document.createElement('p');
      errorBox.className = 'error';
      errorBox.textContent = error.message;
      button.parentElement.append(errorBox);
    }
  }));
}

function renderAnalytics() {
  const stats = state.home.stats;
  const days = state.analyticsRange === 'week' ? state.home.activityDays.slice(-7) : state.home.activityDays;
  const maxCount = Math.max(1, ...days.map(day => day.count));
  shell(`${pageHeading('MES RÉSULTATS', 'Ma progression', 'Un aperçu de votre régularité et des compétences travaillées.') }
    <section class="metric-grid">
      <article class="metric-card"><span>Exercices réalisés</span><strong>${stats.exerciseCount}</strong><small>réponses suivies</small></article>
      <article class="metric-card"><span>Taux de réussite</span><strong>${stats.successRate}%</strong><small>sur les exercices notés</small></article>
      <article class="metric-card"><span>Temps d’apprentissage</span><strong>${stats.minutes}<small> min</small></strong><small>déclaré dans les activités</small></article>
      <article class="metric-card"><span>Jours consécutifs</span><strong>${stats.streak}</strong><small>régularité actuelle</small></article>
    </section>
    <section class="panel"><div class="panel-heading"><div><span class="eyebrow">RÉGULARITÉ</span><h2>Activité sur ${state.analyticsRange === 'week' ? '7 jours' : '30 jours'}</h2></div>
      <div class="range-switch" role="group" aria-label="Période du graphique"><button class="${state.analyticsRange === 'week' ? 'active' : ''}" data-range="week">Semaine</button><button class="${state.analyticsRange === 'month' ? 'active' : ''}" data-range="month">Mois</button></div></div>
      <div class="activity-chart" role="img" aria-label="Nombre d’activités par jour">${days.map(day => `<div class="chart-column" title="${new Date(`${day.date}T12:00:00Z`).toLocaleDateString('fr-FR')}: ${day.count} activité${day.count === 1 ? '' : 's'}">
        <div class="chart-bar-wrap"><span class="chart-bar chart-bar-${day.count ? Math.max(1, Math.ceil(day.count / maxCount * 10)) : 0}"></span></div>
        <small>${state.analyticsRange === 'week' ? new Date(`${day.date}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short' }) : new Date(`${day.date}T12:00:00Z`).getDate()}</small></div>`).join('')}</div>
      <p class="muted chart-caption">Une activité est comptabilisée lorsqu’une réponse ou une production est enregistrée.</p>
    </section>
    <section class="panel skill-panel"><div class="panel-heading"><div><span class="eyebrow">COMPÉTENCES</span><h2>Résultats par compétence</h2></div></div>${skillBars(state.home.skills)}</section>
    <section class="panel"><div class="panel-heading"><div><span class="eyebrow">DERNIÈRES ACTIVITÉS</span><h2>Historique récent</h2></div></div>
      ${state.home.recent.length ? `<div class="activity-list">${state.home.recent.map(event => `<article><span class="activity-dot ${event.is_correct === 1 ? 'good' : event.is_correct === 0 ? 'retry' : ''}"></span><div><strong>${escapeHtml(skills[event.skill] || event.skill)} · ${escapeHtml(event.topic || event.event_type)}</strong><small>${escapeHtml(event.cefr)} · ${new Date(event.created_at).toLocaleString('fr-FR')}</small></div><span>${event.is_correct === 1 ? 'Réussi' : event.is_correct === 0 ? 'À revoir' : 'Rédaction'}</span></article>`).join('')}</div>` : '<p class="empty-state">Vos activités apparaîtront ici après votre première séance.</p>'}
    </section>
    <p class="disclaimer">Le temps cumulé est calculé à partir des activités enregistrées et n’inclut pas les temps de lecture sans interaction.</p>`);
  bindRouteButtons();
  document.querySelectorAll('[data-range]').forEach(button => button.addEventListener('click', () => {
    state.analyticsRange = button.dataset.range;
    renderAnalytics();
  }));
}

function renderSettings() {
  const profile = state.home.profile;
  shell(`${pageHeading('PRÉFÉRENCES', 'Paramètres', 'Adaptez votre objectif et votre rythme de travail.') }
    <section class="panel settings-panel"><form id="profile-form">
      <label for="current-level">Niveau actuel</label><select id="current-level" name="currentLevel">${levels.map(level => `<option ${profile.currentLevel === level ? 'selected' : ''}>${level}</option>`).join('')}</select>
      <label for="target-level">Niveau cible</label><select id="target-level" name="targetLevel">${levels.map(level => `<option ${profile.targetLevel === level ? 'selected' : ''}>${level}</option>`).join('')}</select>
      <label for="daily-minutes">Temps disponible par jour</label><select id="daily-minutes" name="dailyMinutes">${[15, 30, 45, 60].map(minutes => `<option value="${minutes}" ${profile.dailyMinutes === minutes ? 'selected' : ''}>${minutes} minutes</option>`).join('')}</select>
      <p id="profile-error" class="error" role="alert" hidden></p><p id="profile-success" class="feedback feedback-success" hidden>Préférences enregistrées.</p>
      <button class="button button-primary" type="submit">Enregistrer mes objectifs</button>
    </form></section>
    <section class="panel privacy-panel"><span class="eyebrow">CONFIDENTIALITÉ</span><h2>Vos conversations pédagogiques</h2><p>Les messages du professeur sont enregistrés pour retrouver le fil de la conversation. Vous pouvez les supprimer ici.</p>
      <button class="button button-secondary" id="clear-teacher-history">Supprimer l’historique du professeur</button><p id="privacy-error" class="error" role="alert" hidden></p></section>`);
  bindRouteButtons();
  document.querySelector('#profile-form').addEventListener('submit', async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    values.dailyMinutes = Number(values.dailyMinutes);
    const button = event.currentTarget.querySelector('button[type=submit]');
    button.disabled = true;
    document.querySelector('#profile-error').hidden = true;
    try {
      await api('/api/profile', values, 'PUT');
      await refreshHome();
      renderSettings();
      document.querySelector('#profile-success').hidden = false;
    } catch (error) {
      showError(document.querySelector('#profile-error'), error);
    } finally {
      button.disabled = false;
    }
  });
  document.querySelector('#clear-teacher-history').addEventListener('click', async event => {
    if (!window.confirm('Supprimer tout l’historique du professeur ?')) return;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await api('/api/teacher', {}, 'DELETE');
      button.textContent = 'Historique supprimé';
    } catch (error) {
      showError(document.querySelector('#privacy-error'), error);
      button.disabled = false;
    }
  });
}

async function openPlacement() {
  state.route = 'placement';
  state.routeStartedAt = Date.now();
  state.placementStartedAt = state.routeStartedAt;
  state.placementIndex = 0;
  state.placementAnswers = [];
  state.placementResult = null;
  state.placementDismissed = false;
  try {
    state.placement = await api('/api/placement');
    renderPlacement();
  } catch (error) {
    state.route = 'dashboard';
    renderDashboard();
    window.alert(error.message);
  }
}

function renderPlacement() {
  if (!state.placement) return navigate('dashboard');
  const question = state.placement.questions[state.placementIndex];
  const onWriting = !question;
  const answered = Number.isInteger(state.placementAnswers[state.placementIndex]);
  shell(`${pageHeading('BILAN INITIAL', 'Trouvons votre point de départ', 'Répondez sans aide. Ce bilan explore plusieurs compétences et reste une estimation indicative.') }
    <section class="panel placement-panel">
      <div class="placement-progress"><span>${onWriting ? 'Production écrite' : `Question ${state.placementIndex + 1} sur ${state.placement.questions.length}`}</span><progress class="bar-progress" value="${onWriting ? state.placement.questions.length : state.placementIndex + 1}" max="${state.placement.questions.length}" aria-label="Progression du bilan"></progress></div>
      ${question ? `<div class="practice-meta"><span class="level-pill">${escapeHtml(question.level)}</span><span>${escapeHtml(skills[question.skill])}</span></div><h2>${escapeHtml(question.prompt)}</h2>
        ${question.skill === 'listening' ? `<button class="button button-secondary" id="play-placement-audio">Écouter le message <span>▶</span></button>${!('speechSynthesis' in window) ? `<details><summary>Afficher le texte</summary><p>${escapeHtml(question.audio)}</p></details>` : ''}` : ''}
        <div class="answer-list">${question.options.map((option, index) => `<button class="answer-option ${state.placementAnswers[state.placementIndex] === index ? 'answer-selected' : ''}" data-placement-answer="${index}">${escapeHtml(option)}</button>`).join('')}</div>
        <div class="placement-actions"><button class="button button-secondary" id="placement-back" ${state.placementIndex === 0 ? 'disabled' : ''}>Précédent</button><button class="button button-primary" id="placement-next" ${!answered ? 'disabled' : ''}>${state.placementIndex === state.placement.questions.length - 1 ? 'Continuer vers mon texte' : 'Question suivante'} <span>→</span></button></div>`
        : `        <h2>${escapeHtml(state.placement.writingPrompt)}</h2><p class="muted">Ce texte aide à compléter le bilan et sera enregistré dans vos activités pédagogiques. Il n’est pas automatiquement noté comme une production certifiée.</p>
          <textarea id="placement-writing" rows="7" maxlength="2000" placeholder="Écrivez quelques phrases…"></textarea><p id="placement-error" class="error" role="alert" hidden></p>
          <div class="placement-actions"><button class="button button-secondary" id="placement-back">Revenir aux questions</button><button class="button button-primary" id="submit-placement">Voir mon bilan <span>→</span></button></div>`}
      <button class="text-link skip-placement" id="skip-placement">Continuer plus tard</button>
    </section>
    <p class="disclaimer">L’écoute utilise une voix de synthèse du navigateur. Les questions de positionnement ne remplacent pas une évaluation complète des quatre compétences par un professionnel.</p>`);
  if (question?.skill === 'listening') document.querySelector('#play-placement-audio').addEventListener('click', () => speakText(question.audio));
  document.querySelectorAll('[data-placement-answer]').forEach(button => button.addEventListener('click', () => {
    state.placementAnswers[state.placementIndex] = Number(button.dataset.placementAnswer);
    renderPlacement();
  }));
  document.querySelector('#placement-back')?.addEventListener('click', () => {
    if (state.placementIndex > 0) state.placementIndex -= 1;
    renderPlacement();
  });
  document.querySelector('#placement-next')?.addEventListener('click', () => {
    if (Number.isInteger(state.placementAnswers[state.placementIndex])) state.placementIndex += 1;
    renderPlacement();
  });
  document.querySelector('#submit-placement')?.addEventListener('click', submitPlacement);
  document.querySelector('#skip-placement').addEventListener('click', () => {
    state.route = 'dashboard';
    renderDashboard();
  });
}

async function submitPlacement() {
  const writingSample = document.querySelector('#placement-writing').value.trim();
  const error = document.querySelector('#placement-error');
  const button = document.querySelector('#submit-placement');
  error.hidden = true;
  button.disabled = true;
  try {
    const result = await api('/api/placement', {
      answers: state.placementAnswers, writingSample,
      durationSeconds: Math.min(7200, Math.round((Date.now() - state.placementStartedAt) / 1000))
    });
    state.placementResult = result;
    state.route = 'dashboard';
    await loadWorkspace();
    renderDashboard();
  } catch (requestError) {
    showError(error, requestError);
    button.disabled = false;
  }
}

function speakText(text) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    const details = document.querySelector('.transcript');
    if (details) details.open = true;
    else window.alert('La lecture vocale n’est pas disponible. Vous pouvez poursuivre avec le texte affiché.');
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  utterance.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

async function logoutUser() {
  try {
    await api('/api/logout', {});
    state.user = null;
    state.home = null;
    state.lessons = [];
    state.completed = [];
    state.route = 'dashboard';
    renderAuth('login');
  } catch (error) {
    window.alert(error.message);
  }
}

async function start() {
  try {
    const result = await api('/api/me');
    state.user = result.user;
    if (!state.user) return renderAuth('register');
    await loadWorkspace();
    renderRoute();
  } catch (error) {
    app.innerHTML = `<section class="startup-error"><h1>Impossible de charger votre espace</h1><p id="startup-message" class="error"></p><button class="button button-primary" id="retry-start">Réessayer</button></section>`;
    showError(document.querySelector('#startup-message'), error);
    document.querySelector('#retry-start').addEventListener('click', start);
  }
}

start();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js')
    .catch(error => console.error('Installation hors ligne indisponible :', error));
}
