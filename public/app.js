'use strict';

const app = document.querySelector('#app');
const headerActions = document.querySelector('#header-actions');
const state = { user: null, lessons: [], completed: [], lesson: null, authMode: 'register' };
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

async function api(url, data) {
  const options = data === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  };
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Une erreur est survenue.');
  return result;
}

function showError(element, error) {
  element.textContent = error.message || 'Une erreur est survenue. Réessayez.';
  element.hidden = false;
}

function renderHeader() {
  headerActions.innerHTML = state.user
    ? `<span class="user-greeting">Bonjour, ${escapeHtml(state.user.name)} <span>✦</span></span><button class="text-button" id="logout">Se déconnecter <span lang="ar" dir="rtl">تسجيل الخروج</span></button>`
    : '<span class="header-note">Pour tous les nouveaux départs <span>✳</span></span>';
  const logout = document.querySelector('#logout');
  if (logout) logout.addEventListener('click', async () => {
    try {
      await api('/api/logout', {});
      state.user = null;
      state.lessons = [];
      state.completed = [];
      state.lesson = null;
      renderAuth();
    } catch (error) {
      window.alert(error.message);
    }
  });
}

function renderAuth() {
  renderHeader();
  const register = state.authMode === 'register';
  app.innerHTML = `
    <section class="welcome-layout">
      <div class="welcome-copy">
        <div class="eyebrow"><span class="eyebrow-dot"></span> VOTRE NOUVEAU DÉPART COMMENCE ICI</div>
        <h1>Le français,<br><em>à votre rythme.</em></h1>
        <p class="arabic hero-ar" lang="ar" dir="rtl">تعلم الفرنسية، خطوة بخطوة</p>
        <p class="hero-description">Les premiers mots, les petites conversations, la vie de tous les jours. Apprenez depuis le début, en toute confiance.</p>
        <div class="hero-features">
          <div><span class="feature-icon">✦</span><span><strong>Vraiment débutant</strong><small>On commence ensemble à zéro</small></span></div>
          <div><span class="feature-icon peach">文</span><span><strong>Avec l’arabe</strong><small>Pour comprendre à chaque étape</small></span></div>
          <div><span class="feature-icon yellow">♫</span><span><strong>À voix haute</strong><small>Écoutez et répétez les mots</small></span></div>
        </div>
        <div class="welcome-quote">« Chaque grand voyage commence par un premier mot. »</div>
      </div>
      <div class="auth-card">
        <div class="card-sparkle">✳</div>
        <div class="auth-tabs" role="group" aria-label="Compte">
          <button type="button" class="${register ? 'active' : ''}" id="tab-register">Créer un compte<br><span lang="ar" dir="rtl">إنشاء حساب</span></button>
          <button type="button" class="${!register ? 'active' : ''}" id="tab-login">Se connecter<br><span lang="ar" dir="rtl">تسجيل الدخول</span></button>
        </div>
        <h2>${register ? 'Bienvenue !' : 'Heureux de vous revoir !'}</h2>
        <p class="auth-subtitle">${register ? 'Un petit pas aujourd’hui, un grand chemin demain.' : 'Reprenez votre apprentissage là où vous étiez.'}</p>
        <p class="arabic auth-ar" lang="ar" dir="rtl">${register ? 'أنشئ حسابك وابدأ التعلم' : 'سجّل الدخول وتابع التعلم'}</p>
        <form id="auth-form">
          ${register ? '<label for="name">Prénom <span lang="ar" dir="rtl">الاسم</span></label><input id="name" name="name" autocomplete="given-name" maxlength="50" required placeholder="Votre prénom">' : ''}
          <label for="email">Adresse e-mail <span lang="ar" dir="rtl">البريد الإلكتروني</span></label>
          <input id="email" name="email" type="email" autocomplete="email" maxlength="254" required placeholder="vous@exemple.fr">
          <label for="password">Mot de passe <span lang="ar" dir="rtl">كلمة المرور</span></label>
          <input id="password" name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" minlength="8" maxlength="128" required placeholder="Au moins 8 caractères">
          <p id="auth-error" class="error" role="alert" hidden></p>
          <button class="button button-primary full" type="submit">${register ? 'Commencer · ابدأ التعلم' : 'Se connecter · تسجيل الدخول'} <span>→</span></button>
        </form>
        <p class="auth-footnote">Gratuit · À votre rythme · Dès le début<br><span lang="ar" dir="rtl">مجاني · حسب وتيرتك · من البداية</span></p>
      </div>
    </section>
    <section class="bottom-strip"><span>UN MOT APRÈS L’AUTRE</span><span class="strip-star">✳</span><span>UNE NOUVELLE VIE S’OUVRE À VOUS</span><span class="strip-ar" lang="ar" dir="rtl">كل كلمة هي بداية جديدة</span></section>`;
  document.querySelector('#tab-register').addEventListener('click', () => { state.authMode = 'register'; renderAuth(); });
  document.querySelector('#tab-login').addEventListener('click', () => { state.authMode = 'login'; renderAuth(); });
  document.querySelector('#auth-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type=submit]');
    const errorBox = document.querySelector('#auth-error');
    const values = Object.fromEntries(new FormData(form));
    button.disabled = true;
    errorBox.hidden = true;
    try {
      const result = await api(register ? '/api/register' : '/api/login', values);
      state.user = result.user;
      await loadLessons();
      renderDashboard();
    } catch (error) {
      showError(errorBox, error);
    } finally {
      button.disabled = false;
    }
  });
}

async function loadLessons() {
  const result = await api('/api/lessons');
  state.lessons = result.lessons;
  state.completed = result.completed;
}

function progressId(id, level) {
  return level === 1 ? id : `${id}:${level}`;
}

function firstIncompleteLevel(lesson) {
  return [1, 2, 3].find(level => !state.completed.includes(progressId(lesson.id, level))) || 1;
}

function renderDashboard() {
  renderHeader();
  const count = state.lessons.reduce((total, lesson) => total + [1, 2, 3].filter(level => state.completed.includes(progressId(lesson.id, level))).length, 0);
  const total = state.lessons.length * 3;
  const percent = Math.round(count / total * 100);
  const next = state.lessons.find(lesson => [1, 2, 3].some(level => !state.completed.includes(progressId(lesson.id, level)))) || state.lessons[0];
  app.innerHTML = `
    <div class="dashboard page-wrap">
      <div class="dashboard-heading">
        <div><div class="eyebrow"><span class="eyebrow-dot"></span> VOTRE ESPACE D’APPRENTISSAGE</div>
          <h1>Bonjour, <em>${escapeHtml(state.user.name)} !</em> <span class="wave">✳</span></h1>
          <p>Un petit pas chaque jour. Vous êtes au bon endroit.</p>
          <p class="arabic dashboard-ar" lang="ar" dir="rtl">خطوة صغيرة كل يوم. أنت في المكان المناسب.</p>
        </div>
        <div class="progress-card">
          <div><span class="progress-label">VOTRE PROGRESSION</span><span class="progress-percent">${percent}%</span></div>
          <progress class="progress-track" value="${percent}" max="100" aria-label="Progression : ${percent}%"></progress>
          <p>${count} / ${total} niveaux terminés <span lang="ar" dir="rtl">مستويات مكتملة</span></p>
        </div>
      </div>
      <section class="journey-banner">
        <div class="journey-icon">✺</div><div><div class="banner-kicker">3 NIVEAUX PAR LEÇON · ٣ مستويات لكل درس</div>
          <h2>Des premiers mots aux conversations.</h2><p>Découvrez les bases, pratiquez une situation, puis échangez dans un dialogue guidé.</p>
          <span lang="ar" dir="rtl">تعلم الأساسيات، تدرب على موقف، ثم شارك في حوار موجه</span></div>
        <button class="button button-light" id="continue">${count ? 'Continuer · متابعة' : 'Commencer · ابدأ'} <span>→</span></button>
      </section>
      <div class="section-heading"><div><div class="eyebrow">APPRENEZ À VOTRE RYTHME</div><h2>Vos premières leçons <span>✳</span></h2></div>
        <p lang="ar" dir="rtl">دروسك الأولى</p></div>
      <div class="lesson-grid">${state.lessons.map((lesson, index) => {
        const doneCount = [1, 2, 3].filter(level => state.completed.includes(progressId(lesson.id, level))).length;
        return `<button class="lesson-card" data-lesson="${lesson.id}">
          <div class="lesson-top"><span class="lesson-icon">${lesson.icon}</span><span class="lesson-number">${doneCount === 3 ? '✓ TERMINÉE' : `LEÇON ${String(index + 1).padStart(2, '0')}`}</span></div>
          <span class="lesson-category">${escapeHtml(lesson.category)}</span><strong>${escapeHtml(lesson.title)}</strong>
          <span class="lesson-ar arabic" lang="ar" dir="rtl">${escapeHtml(lesson.titleAr)}</span><span class="lesson-description">${escapeHtml(lesson.description)}</span>
          <span class="lesson-description">${doneCount} / 3 niveaux terminés · مستويات مكتملة</span>
          <span class="lesson-link">${doneCount ? 'Continuer ou revoir' : 'Découvrir la leçon'} <span>↗</span></span>
        </button>`;
      }).join('')}</div>
      <p class="dashboard-note">✦ &nbsp; Prenez votre temps. Vous pouvez revoir chaque leçon autant de fois que vous le souhaitez.</p>
    </div>`;
  document.querySelector('#continue').addEventListener('click', () => renderLesson(next.id, firstIncompleteLevel(next)));
  document.querySelectorAll('[data-lesson]').forEach(button => button.addEventListener('click', () => {
    const lesson = state.lessons.find(item => item.id === button.dataset.lesson);
    renderLesson(lesson.id, firstIncompleteLevel(lesson));
  }));
}

function speak(text, errorBox) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    showError(errorBox, new Error('La lecture audio n’est pas disponible sur ce navigateur. / الصوت غير متاح في هذا المتصفح.'));
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  utterance.rate = 0.8;
  utterance.onerror = event => {
    if (event.error !== 'canceled' && event.error !== 'interrupted') {
      showError(errorBox, new Error('La lecture audio a échoué. Vérifiez le son de votre appareil. / تعذّر تشغيل الصوت.'));
    }
  };
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function renderLesson(id, level = 1) {
  const lesson = state.lessons.find(item => item.id === id);
  if (!lesson) return;
  const content = level === 1 ? lesson : lesson.situation;
  state.lesson = id;
  renderHeader();
  app.innerHTML = `
    <div class="lesson-page page-wrap">
      <button class="back-button" id="back">← &nbsp; Toutes les leçons <span lang="ar" dir="rtl">كل الدروس</span></button>
      <div class="lesson-intro"><span class="lesson-icon large">${lesson.icon}</span>
        <div><div class="eyebrow">LEÇON &nbsp; / &nbsp; ${escapeHtml(lesson.category.toUpperCase())}</div><h1>${escapeHtml(lesson.title)}</h1>
          <p class="arabic lesson-title-ar" lang="ar" dir="rtl">${escapeHtml(lesson.titleAr)}</p></div></div>
      <nav class="level-nav" aria-label="Niveaux de la leçon">
        ${[['Les bases', 'الأساسيات'], ['En situation', 'في موقف'], ['Conversation guidée', 'حوار موجه']].map(([label, labelAr], index) => {
          const number = index + 1;
          const done = state.completed.includes(progressId(id, number));
          return `<button class="level-button ${number === level ? 'active' : ''}" data-level="${number}" ${number === level ? 'aria-current="step"' : ''}>
            <span class="level-badge">${done ? '✓' : number}</span><span><strong>${escapeHtml(label)}</strong><small lang="ar" dir="rtl">${escapeHtml(labelAr)}</small></span></button>`;
        }).join('')}
      </nav>
      <div id="level-content"></div>
    </div>`;
  document.querySelector('#back').addEventListener('click', renderDashboard);
  document.querySelectorAll('[data-level]').forEach(button => button.addEventListener('click', () => renderLesson(id, Number(button.dataset.level))));
  if (level === 3) {
    renderConversation(lesson);
    window.scrollTo(0, 0);
    return;
  }
  document.querySelector('#level-content').innerHTML = `
      ${level === 2 ? `<div class="situation-intro"><strong>${escapeHtml(content.title)}</strong><span lang="ar" dir="rtl">${escapeHtml(content.titleAr)}</span></div>` : ''}
      <div class="lesson-content">
        <section><div class="content-heading"><span class="step-number">01</span><div><h2>Écoutez et répétez</h2><p lang="ar" dir="rtl">استمع وكرر</p></div></div>
          <p class="content-help">Appuyez sur le bouton audio, écoutez le français et répétez à voix haute.</p>
          <p class="content-help arabic help-ar" lang="ar" dir="rtl">اضغط على زر الصوت، واستمع إلى الفرنسية ثم كرر بصوت عالٍ.</p>
          <p id="audio-error" class="error" role="alert" hidden></p>
          <div class="word-list">${content.words.map((word, index) => `<div class="word-card"><button class="sound-button" data-word="${index}" aria-label="Écouter ${escapeHtml(word[0])}">▶</button>
            <div class="word-main"><strong>${escapeHtml(word[0])}</strong><small>${escapeHtml(word[2])}</small></div><span class="word-ar arabic" lang="ar" dir="rtl">${escapeHtml(word[1])}</span></div>`).join('')}</div>
          <p class="audio-note">♫ &nbsp; La voix dépend de votre appareil. Cette version ne corrige pas encore la prononciation.</p>
        </section>
        <section class="quiz-card"><div class="content-heading"><span class="step-number">02</span><div><h2>À vous de jouer !</h2><p lang="ar" dir="rtl">حان دورك!</p></div></div>
          <p class="quiz-question">${escapeHtml(content.question)}</p>
          <p class="quiz-help arabic" lang="ar" dir="rtl">${escapeHtml(content.questionAr)}<br>اختر الإجابة الصحيحة</p>
          <div class="quiz-options">${content.options.map((option, index) => `<button class="quiz-option" data-answer="${index}"><span>${String.fromCharCode(65 + index)}</span>${escapeHtml(option)}</button>`).join('')}</div>
          <p id="quiz-message" class="quiz-message" role="status" aria-live="polite"></p>
          <button class="button button-primary full" id="finish" hidden>Terminer le niveau · إنهاء المستوى <span>→</span></button>
        </section>
      </div>`;
  document.querySelectorAll('[data-word]').forEach(button => button.addEventListener('click', () => {
    const errorBox = document.querySelector('#audio-error');
    errorBox.hidden = true;
    speak(content.words[Number(button.dataset.word)][0], errorBox);
  }));
  document.querySelectorAll('[data-answer]').forEach(button => button.addEventListener('click', () => {
    const message = document.querySelector('#quiz-message');
    const correct = Number(button.dataset.answer) === content.answer;
    document.querySelectorAll('[data-answer]').forEach(option => option.classList.remove('correct', 'incorrect'));
    button.classList.add(correct ? 'correct' : 'incorrect');
    message.textContent = correct ? 'Bravo, c’est la bonne réponse ! / أحسنت، الإجابة صحيحة!' : 'Presque ! Essayez encore. / حاول مرة أخرى';
    message.className = `quiz-message ${correct ? 'success-text' : 'retry-text'}`;
    document.querySelector('#finish').hidden = !correct;
  }));
  document.querySelector('#finish').addEventListener('click', event => completeLevel(event.currentTarget, id, level));
  window.scrollTo(0, 0);
}

async function completeLevel(button, id, level) {
  button.disabled = true;
  try {
    await api('/api/progress', { lessonId: id, level });
    const key = progressId(id, level);
    if (!state.completed.includes(key)) state.completed.push(key);
    if (level < 3) renderLesson(id, level + 1);
    else renderDashboard();
    window.scrollTo(0, 0);
  } catch (error) {
    showError(document.querySelector('#quiz-message'), error);
    button.disabled = false;
  }
}

function renderConversation(lesson) {
  const situation = lesson.situation;
  const container = document.querySelector('#level-content');
  const completedTurns = [];

  function draw() {
    const turn = situation.dialogue[completedTurns.length];
    container.innerHTML = `
      <section class="conversation">
        <div class="conversation-heading"><div><div class="eyebrow">NIVEAU 03 · CONVERSATION GUIDÉE</div>
          <h2>À vous de répondre</h2><p class="arabic" lang="ar" dir="rtl">حان دورك للإجابة</p></div><span class="conversation-icon">💬</span></div>
        <div class="scene"><strong>La situation · الموقف</strong><p>${escapeHtml(situation.scene)}</p><p class="arabic" lang="ar" dir="rtl">${escapeHtml(situation.sceneAr)}</p></div>
        <p class="conversation-help">Choisissez une réponse à chaque étape. C’est un dialogue préparé, pas une conversation libre avec une personne ou une IA.</p>
        <p class="conversation-help arabic" lang="ar" dir="rtl">اختر إجابة في كل خطوة. هذا حوار مُعد مسبقًا وليس محادثة حرة.</p>
        <p id="audio-error" class="error" role="alert" hidden></p>
        <div class="chat" aria-live="polite">
          ${completedTurns.map((answer, index) => `<div class="chat-row"><span class="chat-label">INTERLOCUTEUR · المحاور</span><div class="chat-bubble">
            <p>${escapeHtml(situation.dialogue[index].prompt)}</p><p class="chat-ar arabic" lang="ar" dir="rtl">${escapeHtml(situation.dialogue[index].promptAr)}</p></div></div>
            <div class="chat-row own"><span class="chat-label">VOUS · أنت</span><div class="chat-bubble">${escapeHtml(answer)}</div></div>`).join('')}
          ${turn ? `<div class="chat-row"><span class="chat-label">INTERLOCUTEUR · المحاور</span><div class="chat-bubble">
            <div class="chat-prompt"><p>${escapeHtml(turn.prompt)}</p><button class="sound-button" id="listen-prompt" aria-label="Écouter la phrase">▶</button></div>
            <p class="chat-ar arabic" lang="ar" dir="rtl">${escapeHtml(turn.promptAr)}</p></div></div>` : ''}
        </div>
        ${turn ? `<div class="conversation-choices"><strong>Votre réponse · إجابتك</strong>
          <div class="quiz-options">${turn.options.map((option, index) => `<button class="quiz-option" data-choice="${index}"><span>${String.fromCharCode(65 + index)}</span>${escapeHtml(option)}</button>`).join('')}</div>
          <p id="quiz-message" class="quiz-message" role="status" aria-live="polite"></p>
          <button class="button button-primary full" id="next-turn" hidden>${completedTurns.length + 1 === situation.dialogue.length ? 'Voir la fin · متابعة' : 'Continuer · متابعة'} <span>→</span></button>
        </div>` : `<div class="conversation-complete"><strong>Bravo, vous avez terminé le dialogue ! ✨</strong><p lang="ar" dir="rtl">أحسنت، لقد أكملت الحوار!</p>
          <p id="quiz-message" class="quiz-message" role="status" aria-live="polite"></p>
          <button class="button button-primary full" id="finish-conversation">Terminer le niveau · إنهاء المستوى <span>→</span></button></div>`}
      </section>`;
    if (!turn) {
      document.querySelector('#finish-conversation').addEventListener('click', event => completeLevel(event.currentTarget, lesson.id, 3));
      return;
    }
    document.querySelector('#listen-prompt').addEventListener('click', () => {
      const errorBox = document.querySelector('#audio-error');
      errorBox.hidden = true;
      speak(turn.prompt, errorBox);
    });
    document.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => {
      const correct = Number(button.dataset.choice) === turn.answer;
      document.querySelectorAll('[data-choice]').forEach(option => option.classList.remove('correct', 'incorrect'));
      button.classList.add(correct ? 'correct' : 'incorrect');
      const message = document.querySelector('#quiz-message');
      message.textContent = correct ? 'Bravo, cette réponse convient ! / أحسنت، هذه الإجابة مناسبة!' : 'Essayez encore. / حاول مرة أخرى';
      message.className = `quiz-message ${correct ? 'success-text' : 'retry-text'}`;
      document.querySelector('#next-turn').hidden = !correct;
    }));
    document.querySelector('#next-turn').addEventListener('click', () => {
      completedTurns.push(turn.options[turn.answer]);
      draw();
    });
  }
  draw();
}

async function start() {
  try {
    const result = await api('/api/me');
    state.user = result.user;
    if (state.user) {
      await loadLessons();
      renderDashboard();
    } else {
      renderAuth();
    }
  } catch (error) {
    app.innerHTML = '<div class="page-wrap"><p id="startup-error" class="error" role="alert"></p><button class="button button-primary" id="retry">Réessayer / إعادة المحاولة</button></div>';
    showError(document.querySelector('#startup-error'), error);
    document.querySelector('#retry').addEventListener('click', start);
  }
}

start();
