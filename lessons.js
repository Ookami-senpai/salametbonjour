'use strict';

const situations = require('./situations');
const curriculum = require('./curriculum');

const foundations = [
  {
    id: 'bonjour', category: 'Premiers mots', categoryAr: 'الكلمات الأولى', icon: '👋',
    title: 'Dire bonjour', titleAr: 'إلقاء التحية', description: 'Les premiers mots pour entrer en contact.',
    words: [
      ['Bonjour', 'مرحبًا', 'Pour saluer une personne.'],
      ['Bonsoir', 'مساء الخير', 'Pour saluer en soirée.'],
      ['Au revoir', 'إلى اللقاء', 'Pour prendre congé.'],
      ['Merci', 'شكرًا', 'Pour remercier.']
    ],
    question: 'Comment dit-on « شكرًا » en français ?', questionAr: 'كيف نقول «شكرًا» بالفرنسية؟', options: ['Bonjour', 'Merci', 'Au revoir'], answer: 1
  },
  {
    id: 'alphabet', category: 'Les bases', categoryAr: 'الأساسيات', icon: '🔤',
    title: 'L’alphabet : A à E', titleAr: 'الأبجدية: من A إلى E', description: 'Découvrir les premières lettres latines.',
    words: [['A', 'الحرف A', 'Comme dans « ami ».'], ['B', 'الحرف B', 'Comme dans « bonjour ».'], ['C', 'الحرف C', 'Comme dans « café ».'], ['D', 'الحرف D', 'Comme dans « dimanche ».'], ['E', 'الحرف E', 'Comme dans « merci ».']],
    question: 'Quelle lettre vient après B ?', questionAr: 'ما الحرف الذي يأتي بعد B؟', options: ['A', 'C', 'E'], answer: 1
  },
  {
    id: 'alphabet-suite', category: 'Les bases', categoryAr: 'الأساسيات', icon: '✏️',
    title: 'L’alphabet : F à Z', titleAr: 'الأبجدية: من F إلى Z', description: 'Continuer à découvrir les lettres.',
    words: [['F, G, H, I, J', 'الحروف من F إلى J', 'Écoutez et répétez.'], ['K, L, M, N, O', 'الحروف من K إلى O', 'Écoutez et répétez.'], ['P, Q, R, S, T', 'الحروف من P إلى T', 'Écoutez et répétez.'], ['U, V, W, X, Y, Z', 'الحروف من U إلى Z', 'Écoutez et répétez.']],
    question: 'Quelle lettre vient après M ?', questionAr: 'ما الحرف الذي يأتي بعد M؟', options: ['N', 'P', 'L'], answer: 0
  },
  {
    id: 'chiffres', category: 'Les bases', categoryAr: 'الأساسيات', icon: '🔢',
    title: 'Compter de 0 à 5', titleAr: 'العد من ٠ إلى ٥', description: 'Apprendre les premiers chiffres.',
    words: [['Zéro', 'صفر — ٠', '0'], ['Un', 'واحد — ١', '1'], ['Deux', 'اثنان — ٢', '2'], ['Trois', 'ثلاثة — ٣', '3'], ['Quatre', 'أربعة — ٤', '4'], ['Cinq', 'خمسة — ٥', '5']],
    question: 'Comment dit-on « ٣ » en français ?', questionAr: 'كيف نقول «٣» بالفرنسية؟', options: ['Un', 'Cinq', 'Trois'], answer: 2
  },
  {
    id: 'chiffres-suite', category: 'Les bases', categoryAr: 'الأساسيات', icon: '🖐️',
    title: 'Compter de 6 à 10', titleAr: 'العد من ٦ إلى ١٠', description: 'Continuer à compter au quotidien.',
    words: [['Six', 'ستة — ٦', '6'], ['Sept', 'سبعة — ٧', '7'], ['Huit', 'ثمانية — ٨', '8'], ['Neuf', 'تسعة — ٩', '9'], ['Dix', 'عشرة — ١٠', '10']],
    question: 'Comment dit-on « ٨ » en français ?', questionAr: 'كيف نقول «٨» بالفرنسية؟', options: ['Huit', 'Six', 'Dix'], answer: 0
  },
  {
    id: 'politesse', category: 'Premiers mots', categoryAr: 'الكلمات الأولى', icon: '💬',
    title: 'Les mots de politesse', titleAr: 'كلمات المجاملة', description: 'Quelques mots utiles chaque jour.',
    words: [['S’il vous plaît', 'من فضلك', 'Pour demander poliment.'], ['Pardon', 'عذرًا', 'Pour s’excuser ou attirer l’attention.'], ['Oui', 'نعم', 'Pour répondre positivement.'], ['Non', 'لا', 'Pour répondre négativement.']],
    question: 'Comment dit-on « من فضلك » ?', questionAr: 'كيف نقول «من فضلك» بالفرنسية؟', options: ['Pardon', 'S’il vous plaît', 'Non'], answer: 1
  },
  {
    id: 'presentation', category: 'Vie quotidienne', categoryAr: 'الحياة اليومية', icon: '🤝',
    title: 'Se présenter', titleAr: 'التعريف بالنفس', description: 'Dire son nom et rencontrer quelqu’un.',
    words: [['Je m’appelle Samira', 'اسمي سميرة', 'Remplacez Samira par votre prénom.'], ['Comment vous appelez-vous ?', 'ما اسمك؟', 'Pour demander le nom d’une personne.'], ['Je viens du Maroc', 'أنا من المغرب', 'Remplacez le pays par le vôtre.'], ['Enchanté', 'تشرفت بمعرفتك', 'Pour une première rencontre.']],
    question: 'Pour dire votre nom, vous dites…', questionAr: 'لتقول اسمك، تقول...', options: ['Je m’appelle…', 'Au revoir', 'Combien ça coûte ?'], answer: 0
  },
  {
    id: 'comprendre', category: 'Vie quotidienne', categoryAr: 'الحياة اليومية', icon: '👂',
    title: 'Demander de l’aide', titleAr: 'طلب المساعدة', description: 'Dire que l’on ne comprend pas encore.',
    words: [['Je ne comprends pas', 'أنا لا أفهم', 'Une phrase importante à connaître.'], ['Parlez lentement, s’il vous plaît', 'تحدث ببطء، من فضلك', 'Pour demander de parler moins vite.'], ['Pouvez-vous répéter ?', 'هل يمكنك الإعادة؟', 'Pour écouter une deuxième fois.'], ['J’ai besoin d’aide', 'أحتاج إلى مساعدة', 'Pour demander de l’aide.']],
    question: 'Que dire pour entendre une deuxième fois ?', questionAr: 'ماذا تقول لتطلب من شخص أن يعيد كلامه؟', options: ['Au revoir', 'Pouvez-vous répéter ?', 'Je m’appelle…'], answer: 1
  },
  {
    id: 'courses', category: 'Vie quotidienne', categoryAr: 'الحياة اليومية', icon: '🛒',
    title: 'Faire les courses', titleAr: 'التسوق', description: 'Des mots pratiques au magasin.',
    words: [['Combien ça coûte ?', 'كم ثمنه؟', 'Pour demander un prix.'], ['Je voudrais du pain', 'أريد خبزًا', 'Pour demander du pain poliment.'], ['De l’eau', 'ماء', 'Une chose essentielle.'], ['Je paie par carte', 'سأدفع بالبطاقة', 'Pour payer par carte bancaire.']],
    question: 'Quelle phrase permet de demander un prix ?', questionAr: 'ما العبارة التي تستخدمها للسؤال عن الثمن؟', options: ['Combien ça coûte ?', 'Je ne comprends pas', 'Bonsoir'], answer: 0
  },
  {
    id: 'transport', category: 'Vie quotidienne', categoryAr: 'الحياة اليومية', icon: '🚌',
    title: 'Se déplacer', titleAr: 'التنقل', description: 'Trouver son chemin et prendre les transports.',
    words: [['Où est la gare ?', 'أين محطة القطار؟', 'Pour trouver la gare.'], ['Un ticket, s’il vous plaît', 'تذكرة واحدة، من فضلك', 'Pour acheter un ticket.'], ['Le bus', 'الحافلة', 'Un moyen de transport.'], ['À droite', 'على اليمين', 'Une direction.'], ['À gauche', 'على اليسار', 'Une direction.']],
    question: 'Comment dit-on « الحافلة » ?', questionAr: 'كيف نقول «الحافلة» بالفرنسية؟', options: ['La gare', 'Le bus', 'Le pain'], answer: 1
  },
  {
    id: 'sante', category: 'Vie quotidienne', categoryAr: 'الحياة اليومية', icon: '🩺',
    title: 'Chez le médecin', titleAr: 'عند الطبيب', description: 'Exprimer un besoin de santé.',
    words: [['J’ai rendez-vous', 'لدي موعد', 'Pour annoncer votre rendez-vous.'], ['Je suis malade', 'أنا مريض أو مريضة', 'Pour expliquer que vous êtes malade.'], ['J’ai mal', 'أشعر بألم', 'Pour signaler une douleur.'], ['La pharmacie', 'الصيدلية', 'Pour acheter des médicaments.']],
    question: 'Que dire pour signaler une douleur ?', questionAr: 'ماذا تقول عندما تشعر بألم؟', options: ['J’ai mal', 'Je paie par carte', 'Bonjour'], answer: 0
  }
].map(lesson => ({
  ...lesson,
  cefr: 'A1',
  objective: lesson.description,
  grammar: 'Les bases : vocabulaire concret, phrases affirmatives et questions simples.',
  examTip: 'Comprenez la consigne et repérez les mots clés avant de choisir une réponse.',
  situation: situations[lesson.id]
}));

module.exports = [...foundations, ...curriculum];
