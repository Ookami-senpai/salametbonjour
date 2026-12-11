'use strict';

const questions = [
  {
    skill: 'grammar', level: 'A2',
    prompt: 'Complétez : « Nous ___ au travail en bus. »',
    options: ['allons', 'allez', 'va'], answer: 0,
    explanation: 'Avec « nous », le verbe aller se conjugue « nous allons ».'
  },
  {
    skill: 'grammar', level: 'A2',
    prompt: 'Complétez : « Hier, elle ___ une lettre. »',
    options: ['a écrit', 'écrit', 'écrira'], answer: 0,
    explanation: 'Une action terminée hier se raconte au passé composé.'
  },
  {
    skill: 'grammar', level: 'B1',
    prompt: 'Complétez : « Si j’avais le temps, je ___ davantage. »',
    options: ['lirais', 'lirai', 'lis'], answer: 0,
    explanation: 'Si + imparfait est suivi du conditionnel présent.'
  },
  {
    skill: 'reading', level: 'A2',
    prompt: 'Lisez : « Le magasin ferme à 18 h. Il est 17 h 30. » Jusqu’à quelle heure peut-on entrer ?',
    options: ['Jusqu’à 18 h', 'Jusqu’à 17 h', 'Jusqu’à demain'], answer: 0,
    explanation: 'Le magasin est encore ouvert jusqu’à 18 h.'
  },
  {
    skill: 'reading', level: 'B1',
    prompt: 'Lisez : « Le train est annulé à cause des travaux. Un car partira de la gare routière à 9 h. » Que doivent faire les voyageurs ?',
    options: ['Prendre le car à 9 h', 'Attendre le même train', 'Partir la veille'], answer: 0,
    explanation: 'Le car remplace le train et part à 9 h de la gare routière.'
  },
  {
    skill: 'reading', level: 'B2',
    prompt: 'Lisez : « La semaine de quatre jours réduit les déplacements, à condition que l’organisation du travail soit repensée. » Quelle réserve est exprimée ?',
    options: ['Le changement demande une nouvelle organisation', 'Les déplacements vont nécessairement augmenter', 'La semaine doit durer sept jours'], answer: 0,
    explanation: '« À condition que » présente une condition à respecter.'
  },
  {
    skill: 'listening', level: 'A2',
    prompt: 'Écoutez la phrase, puis répondez.',
    audio: 'Le rendez-vous est mardi à dix heures.',
    options: ['Mardi à 10 h', 'Jeudi à 12 h', 'Lundi à 2 h'], answer: 0,
    explanation: 'Le rendez-vous est annoncé mardi à dix heures.'
  },
  {
    skill: 'listening', level: 'B1',
    prompt: 'Écoutez le message, puis répondez.',
    audio: 'Le bus habituel ne circule pas aujourd’hui. Prenez la ligne 4 devant la mairie.',
    options: ['Prendre la ligne 4 devant la mairie', 'Attendre le bus habituel à la gare', 'Prendre la ligne 14 demain'], answer: 0,
    explanation: 'Le message indique la ligne 4 et l’arrêt devant la mairie.'
  },
  {
    skill: 'listening', level: 'B2',
    prompt: 'Écoutez l’annonce, puis répondez.',
    audio: 'La conférence commence à quinze heures, mais l’accès à la salle sera fermé dix minutes avant le début.',
    options: ['Entrer avant 14 h 50', 'Arriver après 15 h', 'La conférence est annulée'], answer: 0,
    explanation: 'L’accès ferme à 14 h 50, dix minutes avant le début.'
  },
  {
    skill: 'vocabulary', level: 'A2',
    prompt: 'Vous voulez acheter un billet. Quelle demande est la plus polie ?',
    options: ['Je voudrais un billet, s’il vous plaît.', 'Donne billet.', 'Billet maintenant.'], answer: 0,
    explanation: '« Je voudrais… s’il vous plaît » est une demande polie.'
  },
  {
    skill: 'vocabulary', level: 'B1',
    prompt: 'Quel connecteur annonce une conséquence ?',
    options: ['Par conséquent', 'Pourtant', 'D’abord'], answer: 0,
    explanation: '« Par conséquent » introduit le résultat d’une situation.'
  },
  {
    skill: 'vocabulary', level: 'B2',
    prompt: 'Quelle expression introduit une concession ?',
    options: ['Certes… toutefois…', 'D’abord… ensuite…', 'Parce que… puisque…'], answer: 0,
    explanation: '« Certes… toutefois… » reconnaît un point avant de nuancer.'
  }
];

function publicQuestions() {
  return questions.map(({ answer, explanation, ...question }, index) => ({ ...question, index }));
}

function evaluatePlacement(answers, writingSample) {
  if (!Array.isArray(answers) || answers.length !== questions.length
    || answers.some((answer, index) => !Number.isInteger(answer) || answer < 0 || answer >= questions[index].options.length)) {
    return null;
  }

  const skills = {};
  for (const skill of ['grammar', 'reading', 'listening', 'vocabulary']) {
    const subset = questions.filter(question => question.skill === skill);
    const score = subset.reduce((total, question, index) => {
      const questionIndex = questions.indexOf(question);
      return total + Number(answers[questionIndex] === question.answer);
    }, 0);
    skills[skill] = { score, total: subset.length };
  }

  const score = questions.reduce((total, question, index) => total + Number(answers[index] === question.answer), 0);
  const writingLength = typeof writingSample === 'string' ? writingSample.trim().length : 0;
  let level = 'A2';
  if (score >= 5) level = 'A2+';
  if (score >= 8) level = 'B1';

  return {
    score,
    total: questions.length,
    skills,
    level,
    writingSampleProvided: writingLength >= 80,
    recommendation: 'Cette estimation repose surtout sur des questions de compréhension et de langue. La qualité de l’écrit et de l’oral doit être évaluée séparément avant de confirmer un niveau B1+ ou B2.'
  };
}

module.exports = { questions, publicQuestions, evaluatePlacement };
