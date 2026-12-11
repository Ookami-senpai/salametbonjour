'use strict';

const app = document.querySelector('#app');
const headerActions = document.querySelector('#header-actions');
const state = { user: null, lessons: [], completed: [], lesson: null, authMode: 'register' };
const cefrLevels = ['A1', 'A2', 'B1', 'B2'];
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
        <p class="hero-description">Des premiers mots à l’argumentation avancée : progressez de A1 à B2 avec des cours guidés, des explications en arabe et des mini-tests.</p>
        <div class="hero-features">
          <div><span class="feature-icon">✦</span><span><strong>Vraiment débutant</strong><small>On commence ensemble à zéro</small></span></div>
          <div><span class="feature-icon peach">文</span><span><strong>Avec l’arabe</strong><small>Pour comprendre à chaque étape</small></span></div>
          <div><span class="feature-icon yellow">♫</span><span><strong>À voix haute</strong><small>Écoutez, répétez et vérifiez une transcription</small></span></div>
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
  const groupedLessons = cefrLevels.map(cefr => ({
    cefr,
    lessons: state.lessons.filter(lesson => lesson.cefr === cefr)
  }));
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
        <div class="journey-icon">✺</div><div><div class="banner-kicker">PARCOURS CECRL · A1 → B2</div>
          <h2>Progressez du français débutant à avancé.</h2><p>Cours guidés, grammaire en contexte, mini-tests et pratique orale à chaque étape.</p>
          <span lang="ar" dir="rtl">دروس موجهة وقواعد واختبارات قصيرة وتدرب شفهي</span></div>
        <button class="button button-light" id="continue">${count ? 'Continuer · متابعة' : 'Commencer · ابدأ'} <span>→</span></button>
      </section>
      ${groupedLessons.map(({ cefr, lessons }) => {
        const finishedTest = state.completed.includes(`assessment:${cefr}`);
        return `<section class="level-section" aria-labelledby="heading-${cefr}">
          <div class="level-section-heading">
            <div><div class="eyebrow">NIVEAU CECRL</div><h2 id="heading-${cefr}">${cefr}<span> · ${escapeHtml(levelNames[cefr])}</span></h2>
              <p>${escapeHtml(levelDescriptions[cefr])}</p></div>
            <button class="button ${finishedTest ? 'button-secondary' : 'button-primary'} assessment-start" data-assessment="${cefr}">
              ${finishedTest ? 'Revoir le mini-test' : `Mini-test ${cefr}`} <span>${finishedTest ? '✓' : '→'}</span>
            </button>
          </div>
          <div class="level-outcome"><strong>${finishedTest ? 'Mini-test terminé' : 'À la fin du parcours'}</strong>
            <span>${finishedTest ? 'Vous pouvez le refaire à tout moment.' : `Vérifiez les acquis ${cefr} par un mini-test écrit et oral.`}</span></div>
          <div class="lesson-grid">${lessons.map(lesson => {
            const doneCount = [1, 2, 3].filter(level => state.completed.includes(progressId(lesson.id, level))).length;
            return `<button class="lesson-card" data-lesson="${escapeHtml(lesson.id)}">
              <div class="lesson-top"><span class="lesson-icon">${escapeHtml(lesson.icon)}</span><span class="lesson-number">${doneCount === 3 ? '✓ TERMINÉE' : `${cefr} · ${String(lessons.indexOf(lesson) + 1).padStart(2, '0')}`}</span></div>
              <span class="lesson-category">${escapeHtml(lesson.category)}</span><strong>${escapeHtml(lesson.title)}</strong>
              <span class="lesson-ar arabic" lang="ar" dir="rtl">${escapeHtml(lesson.titleAr)}</span><span class="lesson-description">${escapeHtml(lesson.description)}</span>
              <span class="lesson-description">${doneCount} / 3 étapes terminées · مراحل مكتملة</span>
              <span class="lesson-link">${doneCount ? 'Continuer ou revoir' : 'Découvrir le cours'} <span>↗</span></span>
            </button>`;
          }).join('')}</div>
        </section>`;
      }).join('')}
      <p class="dashboard-note">✦ &nbsp; Les exercices sont originaux et s’inspirent des compétences du CECRL ; ils ne remplacent ni un test officiel ni une certification.</p>
    </div>`;
  document.querySelector('#continue').addEventListener('click', () => renderLesson(next.id, firstIncompleteLevel(next)));
  document.querySelectorAll('[data-lesson]').forEach(button => button.addEventListener('click', () => {
    const lesson = state.lessons.find(item => item.id === button.dataset.lesson);
    renderLesson(lesson.id, firstIncompleteLevel(lesson));
  }));
  document.querySelectorAll('[data-assessment]').forEach(button => button.addEventListener('click', () => {
    renderAssessment(button.dataset.assessment);
  }));
}

const levelNames = {
  A1: 'Découverte', A2: 'Élémentaire', B1: 'Intermédiaire', B2: 'Avancé'
};
const levelDescriptions = {
  A1: 'Se présenter, comprendre et utiliser des expressions très courantes.',
  A2: 'Gérer des échanges simples, raconter et parler de projets.',
  B1: 'Comprendre les points essentiels, raconter et défendre un avis.',
  B2: 'Argumenter avec nuance, synthétiser et interagir avec aisance.'
};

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

function speechRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function normalizeSpeech(text) {
  return text.toLocaleLowerCase('fr-FR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]/g, '');
}

function transcriptionSimilarity(expected, actual) {
  const left = normalizeSpeech(expected);
  const right = normalizeSpeech(actual);
  if (!left || !right) return 0;
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= right.length; column += 1) {
      const above = previous[column];
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (left[row - 1] === right[column - 1] ? 0 : 1)
      );
      diagonal = above;
    }
  }
  return 1 - previous[right.length] / Math.max(left.length, right.length);
}

function oralPracticeMarkup(text) {
  return `<section class="oral-card" aria-labelledby="oral-title">
    <div class="content-heading"><span class="step-number">03</span><div><h2 id="oral-title">Mini-test oral</h2><p lang="ar" dir="rtl">اختبار شفهي قصير</p></div></div>
    <p class="oral-instruction">Écoutez la phrase, puis prononcez-la à votre tour pour vérifier sa transcription.</p>
    <div class="oral-target"><strong>${escapeHtml(text)}</strong><button class="sound-button" id="listen-oral-target" aria-label="Écouter la phrase attendue">▶</button></div>
    <p class="privacy-note">La reconnaissance peut traiter la voix via le service de votre navigateur ou de votre appareil. Cette application n’enregistre ni ne stocke l’audio. Le résultat compare le texte reconnu : il ne note pas précisément l’accent ou les sons.</p>
    <p id="oral-message" class="quiz-message" role="status" aria-live="polite"></p>
    <div class="oral-actions"><button class="button button-secondary" id="record-oral">🎙️ Vérifier ma prononciation</button>
      <button class="text-button oral-skip" id="skip-oral" hidden>Continuer sans évaluation orale</button></div>
  </section>`;
}

function bindOralPractice(text, onPass, onUnavailable) {
  const Recognition = speechRecognition();
  const recordButton = document.querySelector('#record-oral');
  const skipButton = document.querySelector('#skip-oral');
  const message = document.querySelector('#oral-message');
  const listenButton = document.querySelector('#listen-oral-target');
  const errorBox = document.querySelector('#audio-error');
  listenButton.addEventListener('click', () => speak(text, errorBox));

  function unavailable(reason) {
    message.textContent = reason;
    message.className = 'quiz-message retry-text';
    skipButton.hidden = false;
    recordButton.disabled = true;
    onUnavailable();
  }

  skipButton.addEventListener('click', () => {
    message.textContent = 'Évaluation vocale ignorée : votre parcours continue sans note orale.';
    message.className = 'quiz-message retry-text';
    skipButton.hidden = true;
    onPass();
  });

  if (!Recognition) {
    recordButton.hidden = true;
    unavailable('La reconnaissance vocale n’est pas disponible dans ce navigateur. Vous pouvez continuer sans évaluation orale.');
    return;
  }

  recordButton.addEventListener('click', () => {
    const recognizer = new Recognition();
    recognizer.lang = 'fr-FR';
    recognizer.continuous = false;
    recognizer.interimResults = false;
    recordButton.disabled = true;
    message.textContent = 'Écoute en cours… Parlez clairement après le signal.';
    message.className = 'quiz-message';
    recognizer.onresult = event => {
      const spoken = event.results[0][0].transcript;
      if (transcriptionSimilarity(text, spoken) >= 0.82) {
        message.textContent = `Phrase reconnue : « ${spoken} ». L’évaluation reste approximative et porte sur la transcription.`;
        message.className = 'quiz-message success-text';
        recordButton.hidden = true;
        onPass();
      } else {
        message.textContent = `La reconnaissance a compris « ${spoken} ». La phrase attendue est « ${text} ». Écoutez-la et réessayez.`;
        message.className = 'quiz-message retry-text';
        recordButton.disabled = false;
      }
    };
    recognizer.onerror = event => {
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network'].includes(event.error)) {
        unavailable('L’évaluation vocale est indisponible (permission, micro ou service du navigateur). Vous pouvez continuer sans cette vérification.');
      } else {
        message.textContent = 'La phrase n’a pas été reconnue. Vérifiez le micro et réessayez.';
        message.className = 'quiz-message retry-text';
        recordButton.disabled = false;
      }
    };
    recognizer.onend = () => {
      if (!skipButton.hidden || recordButton.hidden) return;
      recordButton.disabled = false;
      if (message.textContent.startsWith('Écoute en cours')) {
        message.textContent = 'Aucune phrase reconnue. Touchez le bouton et parlez près du micro.';
        message.className = 'quiz-message retry-text';
      }
    };
    try {
      recognizer.start();
    } catch (error) {
      console.error('Impossible de démarrer la reconnaissance vocale :', error);
      unavailable('Impossible de démarrer la reconnaissance dans ce navigateur. Vous pouvez continuer sans cette vérification.');
    }
  });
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
        <div><div class="eyebrow">${lesson.cefr} &nbsp; / &nbsp; ${escapeHtml(levelNames[lesson.cefr])} · ${escapeHtml(lesson.category.toUpperCase())}</div><h1>${escapeHtml(lesson.title)}</h1>
          <p class="arabic lesson-title-ar" lang="ar" dir="rtl">${escapeHtml(lesson.titleAr)}</p></div></div>
      <section class="course-objectives">
        <div><span class="course-label">OBJECTIF</span><p>${escapeHtml(lesson.objective)}</p></div>
        <div><span class="course-label">GRAMMAIRE EN CONTEXTE</span><p>${escapeHtml(lesson.grammar)}</p></div>
        <div><span class="course-label">CONSEIL EXAMEN</span><p>${escapeHtml(lesson.examTip)}</p></div>
      </section>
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
          <p class="audio-note">♫ &nbsp; Écoutez les exemples autant de fois que nécessaire, puis vérifiez la phrase orale ci-dessous.</p>
        </section>
        <section class="quiz-card"><div class="content-heading"><span class="step-number">02</span><div><h2>À vous de jouer !</h2><p lang="ar" dir="rtl">حان دورك!</p></div></div>
          <p class="quiz-question">${escapeHtml(content.question)}</p>
          <p class="quiz-help arabic" lang="ar" dir="rtl">${escapeHtml(content.questionAr)}<br>اختر الإجابة الصحيحة</p>
          <div class="quiz-options">${content.options.map((option, index) => `<button class="quiz-option" data-answer="${index}"><span>${String.fromCharCode(65 + index)}</span>${escapeHtml(option)}</button>`).join('')}</div>
          <p id="quiz-message" class="quiz-message" role="status" aria-live="polite"></p>
          <button class="button button-primary full" id="finish" hidden>Terminer le niveau · إنهاء المستوى <span>→</span></button>
        </section>
      </div>
      ${oralPracticeMarkup(content.oralTarget || content.words[0][0])}`;
  let writtenPassed = false;
  let oralPassed = false;
  const finish = document.querySelector('#finish');
  const updateFinish = () => { finish.hidden = !writtenPassed || !oralPassed; };
  bindOralPractice(content.oralTarget || content.words[0][0], () => {
    oralPassed = true;
    updateFinish();
  }, () => {});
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
    writtenPassed = correct;
    updateFinish();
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
          ${oralPracticeMarkup(situation.dialogue[0].options[situation.dialogue[0].answer])}
          <button class="button button-primary full" id="finish-conversation" hidden>Terminer le niveau · إنهاء المستوى <span>→</span></button></div>`}
      </section>`;
    if (!turn) {
      const finish = document.querySelector('#finish-conversation');
      bindOralPractice(
        situation.dialogue[0].options[situation.dialogue[0].answer],
        () => { finish.hidden = false; },
        () => {}
      );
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

async function renderAssessment(cefr) {
  const backToDashboard = '<button class="back-button" id="assessment-back">← &nbsp; Retour au parcours <span lang="ar" dir="rtl">العودة إلى المسار</span></button>';
  renderHeader();
  app.innerHTML = `<div class="assessment-page page-wrap">${backToDashboard}<p class="loading">Préparation du mini-test…</p></div>`;
  document.querySelector('#assessment-back').addEventListener('click', renderDashboard);
  try {
    const result = await api('/api/assessment');
    const assessment = result.assessments[cefr];
    if (!assessment) throw new Error('Mini-test indisponible pour ce niveau.');
    let questionIndex = 0;
    const answers = [];
    let oralPassed = false;
    let writtenPassed = false;

    function finishMarkup() {
      return `<button class="button button-primary full" id="submit-assessment" ${oralPassed ? '' : 'hidden'}>Valider mon mini-test · إنهاء الاختبار <span>→</span></button>`;
    }

    function draw() {
      const current = assessment.questions[questionIndex];
      app.innerHTML = `<div class="assessment-page page-wrap">
        ${backToDashboard}
        <section class="assessment-card">
          <div class="eyebrow">MINI-TEST CECRL · ${cefr}</div>
          <h1>${escapeHtml(assessment.title)}</h1>
          <p>${escapeHtml(assessment.description)}</p>
          ${current ? `<div class="assessment-progress">Question ${questionIndex + 1} / ${assessment.questions.length}</div>
            <p class="quiz-question">${escapeHtml(current.prompt)}</p>
            <div class="quiz-options">${current.options.map((option, index) => `<button class="quiz-option" data-assessment-answer="${index}"><span>${String.fromCharCode(65 + index)}</span>${escapeHtml(option)}</button>`).join('')}</div>
            <p id="assessment-message" class="quiz-message" role="status" aria-live="polite"></p>
            <button class="button button-primary full" id="assessment-next" hidden>${questionIndex + 1 === assessment.questions.length ? 'Passer au test oral' : 'Question suivante'} <span>→</span></button>`
            : `<div class="assessment-progress">Épreuve écrite terminée · ${assessment.questions.length} / ${assessment.questions.length}</div>
              <p class="content-help">Terminez la vérification vocale pour valider le mini-test.</p>
              ${oralPracticeMarkup(assessment.oral)}
              ${finishMarkup()}`}
        </section></div>`;
      document.querySelector('#assessment-back').addEventListener('click', renderDashboard);

      if (!current) {
        const submit = document.querySelector('#submit-assessment');
        bindOralPractice(assessment.oral, () => {
          oralPassed = true;
          submit.hidden = false;
        }, () => {});
        submit.addEventListener('click', async () => {
          submit.disabled = true;
          try {
            await api('/api/assessment', { cefr, answers });
            const key = `assessment:${cefr}`;
            if (!state.completed.includes(key)) state.completed.push(key);
            renderDashboard();
            window.scrollTo(0, 0);
          } catch (error) {
            showError(document.querySelector('#oral-message'), error);
            submit.disabled = false;
          }
        });
        return;
      }

      document.querySelectorAll('[data-assessment-answer]').forEach(button => button.addEventListener('click', async () => {
        const selected = Number(button.dataset.assessmentAnswer);
        const answerButtons = [...document.querySelectorAll('[data-assessment-answer]')];
        answerButtons.forEach(option => { option.disabled = true; });
        let correct;
        try {
          const result = await api('/api/assessment/answer', {
            cefr, questionIndex, answer: selected
          });
          correct = result.correct;
        } catch (error) {
          const message = document.querySelector('#assessment-message');
          showError(message, error);
          answerButtons.forEach(option => { option.disabled = false; });
          return;
        }
        answerButtons.forEach(option => option.classList.remove('correct', 'incorrect'));
        button.classList.add(correct ? 'correct' : 'incorrect');
        const message = document.querySelector('#assessment-message');
        message.textContent = correct ? 'Bonne réponse. Continuez ! / إجابة صحيحة، تابع!' : 'Ce n’est pas encore la bonne réponse. Réessayez.';
        message.className = `quiz-message ${correct ? 'success-text' : 'retry-text'}`;
        writtenPassed = correct;
        if (correct) answers[questionIndex] = selected;
        else delete answers[questionIndex];
        answerButtons.forEach(option => { option.disabled = false; });
        document.querySelector('#assessment-next').hidden = !writtenPassed;
      }));
      document.querySelector('#assessment-next').addEventListener('click', () => {
        questionIndex += 1;
        draw();
      });
    }

    draw();
  } catch (error) {
    app.innerHTML = `<div class="assessment-page page-wrap">${backToDashboard}<p id="assessment-error" class="error" role="alert"></p></div>`;
    showError(document.querySelector('#assessment-error'), error);
    document.querySelector('#assessment-back').addEventListener('click', renderDashboard);
  }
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

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js')
    .catch(error => console.error('Impossible de préparer l’installation hors ligne :', error));
}
