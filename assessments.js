'use strict';

module.exports = {
  A1: {
    title: 'Je peux me présenter',
    description: 'Saluer, donner des informations simples et comprendre des consignes courtes.',
    questions: [
      { prompt: 'Vous arrivez le matin. Que dites-vous ?', options: ['Bonjour !', 'Bonne nuit !', 'À demain !'], answer: 0 },
      { prompt: 'Complétez : Je ___ de Rabat.', options: ['viens', 'vient', 'venons'], answer: 0 },
      { prompt: 'Quel nombre signifie « quinze » ?', options: ['5', '15', '50'], answer: 1 },
      { prompt: 'Pour demander de répéter, dites…', options: ['Pouvez-vous répéter ?', 'À quelle heure ?', 'C’est combien ?'], answer: 0 },
      { prompt: 'Quelle formule convient pour demander poliment ?', options: ['Un café, s’il vous plaît.', 'Un café, maintenant !', 'Café tu.'], answer: 0 }
    ],
    oral: 'Bonjour, je m’appelle Samira et j’habite à Lyon.'
  },
  A2: {
    title: 'Je peux gérer le quotidien',
    description: 'Raconter un événement, décrire ses habitudes et faire des projets.',
    questions: [
      { prompt: 'Hier, nous ___ au marché.', options: ['sommes allés', 'allons', 'irons'], answer: 0 },
      { prompt: 'Quel mot indique une durée qui continue ?', options: ['depuis', 'demain', 'parfois'], answer: 0 },
      { prompt: 'Choisissez un projet proche.', options: ['Je vais appeler ce soir.', 'J’appelle tous les jours.', 'J’ai appelé hier.'], answer: 0 },
      { prompt: 'Cette chambre est ___ grande que l’autre.', options: ['plus', 'beaucoup de', 'très que'], answer: 0 },
      { prompt: 'Vous refusez une invitation avec tact.', options: ['Merci, mais je ne peux pas ce soir.', 'Non. C’est tout.', 'Tu te trompes.'], answer: 0 }
    ],
    oral: 'Hier, j’ai visité le centre et je vais rentrer en bus.'
  },
  B1: {
    title: 'Je peux raconter et argumenter',
    description: 'Expliquer une expérience, donner son avis et rédiger un message clair.',
    questions: [
      { prompt: 'Quel temps décrit généralement le décor passé ?', options: ['L’imparfait', 'Le futur simple', 'L’impératif'], answer: 0 },
      { prompt: 'Quel connecteur exprime une opposition ?', options: ['cependant', 'par conséquent', 'd’abord'], answer: 0 },
      { prompt: 'Si j’avais plus de temps, je ___ davantage.', options: ['voyagerais', 'voyage', 'voyagerai'], answer: 0 },
      { prompt: 'Quelle formule convient dans un courriel professionnel ?', options: ['Pourriez-vous vérifier ce document ?', 'Vérifie ça.', 'C’est quoi ce truc ?'], answer: 0 },
      { prompt: 'Avant de résumer une information, il faut repérer…', options: ['la source et l’idée principale', 'la longueur du titre seulement', 'la couleur de la page'], answer: 0 }
    ],
    oral: 'À mon avis, les transports publics sont pratiques, même s’ils doivent être améliorés.'
  },
  B2: {
    title: 'Je peux nuancer et défendre une idée',
    description: 'Construire une argumentation, synthétiser des documents et adapter son registre.',
    questions: [
      { prompt: 'Quel mode suit « bien que » ?', options: ['Le subjonctif', 'Le futur simple', 'L’infinitif uniquement'], answer: 0 },
      { prompt: 'Pour une synthèse, il est préférable de…', options: ['organiser les idées par thèmes communs', 'résumer chaque document séparément', 'ne lire que les conclusions'], answer: 0 },
      { prompt: 'Choisissez une demande formelle.', options: ['Je souhaiterais obtenir des précisions.', 'Dis-moi vite.', 'C’est quoi le truc ?'], answer: 0 },
      { prompt: 'Quelle expression annonce une concession ?', options: ['Certes… toutefois…', 'À huit heures…', 'Parce que… donc…'], answer: 0 },
      { prompt: 'Avant un exposé, il est utile de…', options: ['annoncer une problématique et un plan', 'éviter toute transition', 'lire sans regarder le public'], answer: 0 }
    ],
    oral: 'Certes, cette mesure présente des difficultés ; toutefois, ses bénéfices justifient un essai encadré.'
  }
};
