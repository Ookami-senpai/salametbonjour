'use strict';

// Each situation contains useful phrases, a comprehension question and a guided dialogue.
module.exports = {
  bonjour: {
    title: 'Parler du temps et prendre des nouvelles', titleAr: 'الحديث عن الطقس والسؤال عن الأحوال',
    words: [['Comment allez-vous ?', 'كيف حالك؟', 'Pour prendre des nouvelles poliment.'], ['Je vais bien, merci.', 'أنا بخير، شكرًا.', 'Pour répondre.'], ['Il fait beau aujourd’hui.', 'الطقس جميل اليوم.', 'Pour parler du temps.'], ['Il pleut aujourd’hui.', 'الجو ممطر اليوم.', 'Quand il y a de la pluie.'], ['Vous avez passé une bonne journée ?', 'هل قضيت يومًا جيدًا؟', 'Pour demander des nouvelles.']],
    question: 'Que dire quand le temps est ensoleillé ?', questionAr: 'ماذا تقول عندما يكون الجو جميلًا؟', options: ['Il fait beau aujourd’hui.', 'Il pleut aujourd’hui.', 'Au revoir.'], answer: 0,
    scene: 'Vous croisez votre voisine dans l’immeuble.', sceneAr: 'تلتقي جارتك في المبنى.',
    dialogue: [
      { prompt: 'Bonjour ! Comment allez-vous ?', promptAr: 'مرحبًا! كيف حالك؟', options: ['Je vais bien, merci. Et vous ?', 'Un ticket, s’il vous plaît.', 'À gauche.'], answer: 0 },
      { prompt: 'Très bien, merci. Il fait beau aujourd’hui !', promptAr: 'بخير، شكرًا. الطقس جميل اليوم!', options: ['Je ne comprends pas mon nom.', 'Oui, il fait beau ! Bonne journée.', 'Je voudrais du pain.'], answer: 1 }
    ]
  },
  alphabet: {
    title: 'Épeler son nom', titleAr: 'تهجئة الاسم',
    words: [['Comment ça s’écrit ?', 'كيف تُكتب؟', 'Pour demander les lettres d’un mot.'], ['A comme ami', 'A كما في كلمة صديق', 'Pour préciser la lettre A.'], ['B comme bonjour', 'B كما في كلمة مرحبًا', 'Pour préciser la lettre B.']],
    question: 'Que demander pour connaître les lettres d’un nom ?', questionAr: 'ماذا تسأل لمعرفة حروف الاسم؟', options: ['Comment ça s’écrit ?', 'Combien ça coûte ?', 'Il pleut ?'], answer: 0,
    scene: 'À l’accueil, une personne vous demande d’épeler un nom.', sceneAr: 'في الاستقبال، يطلب منك شخص تهجئة اسم.',
    dialogue: [
      { prompt: 'Comment ça s’écrit : A, B ou C ?', promptAr: 'كيف تُكتب: A أم B أم C؟', options: ['B comme bonjour.', 'Merci pour le pain.', 'À droite.'], answer: 0 },
      { prompt: 'B comme bonjour, c’est bien ça ?', promptAr: 'B كما في كلمة bonjour، أليس كذلك؟', options: ['Non, il pleut.', 'Oui, merci.', 'Un café.'], answer: 1 }
    ]
  },
  'alphabet-suite': {
    title: 'Confirmer une lettre', titleAr: 'تأكيد حرف',
    words: [['M comme maison', 'M كما في كلمة منزل', 'Pour préciser la lettre M.'], ['N comme numéro', 'N كما في كلمة رقم', 'Pour préciser la lettre N.'], ['Je répète.', 'سأعيد.', 'Pour dire les lettres une deuxième fois.']],
    question: 'Quelle lettre commence le mot « maison » ?', questionAr: 'بأي حرف تبدأ كلمة «maison»؟', options: ['M', 'N', 'Z'], answer: 0,
    scene: 'Vous donnez une lettre à un agent d’accueil.', sceneAr: 'تعطي حرفًا لموظف الاستقبال.',
    dialogue: [
      { prompt: 'Quelle est la première lettre de maison ?', promptAr: 'ما الحرف الأول في كلمة maison؟', options: ['M comme maison.', 'B comme bonjour.', 'Deux euros.'], answer: 0 },
      { prompt: 'Pouvez-vous répéter ?', promptAr: 'هل يمكنك الإعادة؟', options: ['Je répète : M comme maison.', 'Je prends le bus.', 'Bonsoir.'], answer: 0 }
    ]
  },
  chiffres: {
    title: 'Acheter plusieurs objets', titleAr: 'شراء عدة أشياء',
    words: [['Je voudrais deux pommes.', 'أريد تفاحتين.', 'Pour demander une quantité.'], ['Trois euros, s’il vous plaît.', 'ثلاثة يوروهات، من فضلك.', 'Pour parler d’un prix.'], ['C’est tout, merci.', 'هذا كل شيء، شكرًا.', 'Pour terminer une commande.']],
    question: 'Combien de pommes dans « deux pommes » ?', questionAr: 'كم تفاحة في عبارة «deux pommes»؟', options: ['2', '3', '5'], answer: 0,
    scene: 'Vous achetez des pommes au marché.', sceneAr: 'تشتري التفاح من السوق.',
    dialogue: [
      { prompt: 'Bonjour, combien de pommes voulez-vous ?', promptAr: 'مرحبًا، كم تفاحة تريد؟', options: ['Deux pommes, s’il vous plaît.', 'Il pleut.', 'À demain.'], answer: 0 },
      { prompt: 'Voilà deux pommes. Autre chose ?', promptAr: 'تفضل تفاحتين. هل تريد شيئًا آخر؟', options: ['C’est tout, merci.', 'Je m’appelle deux.', 'À gauche.'], answer: 0 }
    ]
  },
  'chiffres-suite': {
    title: 'Comprendre un prix', titleAr: 'فهم السعر',
    words: [['Ça coûte huit euros.', 'الثمن ثمانية يوروهات.', 'Pour annoncer un prix.'], ['J’ai dix euros.', 'لدي عشرة يوروهات.', 'Pour indiquer une somme.'], ['Voici sept euros.', 'تفضل سبعة يوروهات.', 'Pour payer.']],
    question: 'Quel nombre correspond à « huit » ?', questionAr: 'ما الرقم الذي يقابل «huit»؟', options: ['6', '8', '10'], answer: 1,
    scene: 'Vous payez un article à la caisse.', sceneAr: 'تدفع ثمن غرض عند الصندوق.',
    dialogue: [
      { prompt: 'Cela coûte huit euros.', promptAr: 'الثمن ثمانية يوروهات.', options: ['Voici dix euros.', 'Je viens du Maroc.', 'Il fait beau.'], answer: 0 },
      { prompt: 'Merci. Voici deux euros de monnaie.', promptAr: 'شكرًا. إليك يوروان كالباقي.', options: ['Merci, au revoir.', 'Je prends huit bus.', 'Je suis malade.'], answer: 0 }
    ]
  },
  politesse: {
    title: 'Demander poliment', titleAr: 'الطلب بأدب',
    words: [['Excusez-moi.', 'عذرًا.', 'Pour attirer l’attention.'], ['Pourriez-vous m’aider ?', 'هل يمكنك مساعدتي؟', 'Pour demander de l’aide poliment.'], ['Merci beaucoup.', 'شكرًا جزيلًا.', 'Pour remercier chaleureusement.']],
    question: 'Quelle phrase sert à demander de l’aide poliment ?', questionAr: 'ما العبارة المناسبة لطلب المساعدة بأدب؟', options: ['Pourriez-vous m’aider ?', 'Il fait beau.', 'Je m’appelle Ali.'], answer: 0,
    scene: 'Vous demandez de l’aide à une personne.', sceneAr: 'تطلب المساعدة من شخص.',
    dialogue: [
      { prompt: 'Bonjour, vous avez besoin de quelque chose ?', promptAr: 'مرحبًا، هل تحتاج إلى شيء؟', options: ['Oui, pourriez-vous m’aider ?', 'Je suis une pharmacie.', 'Non, il fait beau.'], answer: 0 },
      { prompt: 'Bien sûr, je peux vous aider.', promptAr: 'بالتأكيد، يمكنني مساعدتك.', options: ['Merci beaucoup !', 'Combien de lettres ?', 'Il pleut.'], answer: 0 }
    ]
  },
  presentation: {
    title: 'Faire connaissance', titleAr: 'التعارف',
    words: [['Je suis nouveau dans le quartier.', 'أنا جديد في الحي.', 'Pour parler de votre arrivée.'], ['J’habite ici depuis un mois.', 'أسكن هنا منذ شهر.', 'Pour dire depuis quand vous habitez ici.'], ['Et vous ?', 'وأنت؟', 'Pour poser la même question.']],
    question: 'Comment demander la même chose à l’autre personne ?', questionAr: 'كيف تطرح السؤال نفسه على الشخص الآخر؟', options: ['Et vous ?', 'Au revoir.', 'Trois euros.'], answer: 0,
    scene: 'Vous rencontrez un voisin pour la première fois.', sceneAr: 'تلتقي جارًا للمرة الأولى.',
    dialogue: [
      { prompt: 'Bonjour, comment vous appelez-vous ?', promptAr: 'مرحبًا، ما اسمك؟', options: ['Je m’appelle Samira. Et vous ?', 'Il fait trois euros.', 'À gauche.'], answer: 0 },
      { prompt: 'Je m’appelle Paul. Vous habitez ici depuis longtemps ?', promptAr: 'اسمي بول. هل تسكن هنا منذ مدة طويلة؟', options: ['J’habite ici depuis un mois.', 'Je voudrais du pain.', 'Il pleut un ticket.'], answer: 0 }
    ]
  },
  comprendre: {
    title: 'Clarifier une information', titleAr: 'توضيح معلومة',
    words: [['Pouvez-vous parler plus lentement ?', 'هل يمكنك التحدث ببطء أكثر؟', 'Pour mieux comprendre.'], ['Pouvez-vous l’écrire ?', 'هل يمكنك كتابتها؟', 'Pour demander une information par écrit.'], ['J’ai compris, merci.', 'فهمت، شكرًا.', 'Pour confirmer que vous avez compris.']],
    question: 'Que demander pour obtenir une information par écrit ?', questionAr: 'ماذا تطلب للحصول على المعلومة مكتوبة؟', options: ['Pouvez-vous l’écrire ?', 'Où est la gare ?', 'Il fait beau ?'], answer: 0,
    scene: 'Une personne vous donne une adresse trop rapidement.', sceneAr: 'يعطيك شخص عنوانًا بسرعة كبيرة.',
    dialogue: [
      { prompt: 'Le rendez-vous est au 8 rue du Parc.', promptAr: 'الموعد في ٨ شارع الحديقة.', options: ['Pouvez-vous parler plus lentement ?', 'Deux pommes, merci.', 'Il fait beau.'], answer: 0 },
      { prompt: 'Bien sûr : 8 rue du Parc.', promptAr: 'بالتأكيد: ٨ شارع الحديقة.', options: ['Pouvez-vous l’écrire, s’il vous plaît ?', 'Je suis huit.', 'Au revoir, le bus.'], answer: 0 }
    ]
  },
  courses: {
    title: 'Au marché', titleAr: 'في السوق',
    words: [['Je voudrais un kilo de tomates.', 'أريد كيلوغرامًا من الطماطم.', 'Pour demander une quantité.'], ['Combien ça coûte ?', 'كم ثمنه؟', 'Pour demander le prix.'], ['Je paie par carte.', 'سأدفع بالبطاقة.', 'Pour choisir un moyen de paiement.']],
    question: 'Comment demander le prix ?', questionAr: 'كيف تسأل عن الثمن؟', options: ['Combien ça coûte ?', 'Comment allez-vous ?', 'Où est la gare ?'], answer: 0,
    scene: 'Vous achetez des tomates au marché.', sceneAr: 'تشتري الطماطم من السوق.',
    dialogue: [
      { prompt: 'Bonjour, qu’est-ce que vous désirez ?', promptAr: 'مرحبًا، ماذا تريد؟', options: ['Un kilo de tomates, s’il vous plaît.', 'Je prends le bus.', 'Il pleut.'], answer: 0 },
      { prompt: 'Cela fait trois euros.', promptAr: 'الثمن ثلاثة يوروهات.', options: ['Je paie par carte, merci.', 'Je m’appelle trois.', 'À gauche.'], answer: 0 }
    ]
  },
  transport: {
    title: 'Demander son chemin', titleAr: 'السؤال عن الطريق',
    words: [['Où est l’arrêt de bus ?', 'أين موقف الحافلة؟', 'Pour trouver l’arrêt.'], ['C’est loin ?', 'هل هو بعيد؟', 'Pour demander la distance.'], ['Tout droit, puis à droite.', 'مباشرةً، ثم إلى اليمين.', 'Pour indiquer un chemin.']],
    question: 'Que signifie « à droite » ?', questionAr: 'ما معنى «à droite»؟', options: ['على اليمين', 'على اليسار', 'مباشرةً'], answer: 0,
    scene: 'Vous cherchez l’arrêt de bus.', sceneAr: 'تبحث عن موقف الحافلة.',
    dialogue: [
      { prompt: 'Bonjour, je peux vous aider ?', promptAr: 'مرحبًا، هل يمكنني مساعدتك؟', options: ['Où est l’arrêt de bus ?', 'Je voudrais des pommes.', 'Je m’appelle bus.'], answer: 0 },
      { prompt: 'Tout droit, puis à droite.', promptAr: 'مباشرةً، ثم إلى اليمين.', options: ['Merci beaucoup !', 'Il fait huit euros.', 'Je suis la gare.'], answer: 0 }
    ]
  },
  sante: {
    title: 'Expliquer son besoin', titleAr: 'شرح احتياجك',
    words: [['J’ai mal à la tête.', 'أشعر بألم في الرأس.', 'Pour indiquer où vous avez mal.'], ['Depuis hier.', 'منذ الأمس.', 'Pour indiquer depuis quand.'], ['J’ai rendez-vous avec le médecin.', 'لدي موعد مع الطبيب.', 'Pour vous présenter à l’accueil.']],
    question: 'Que signifie « depuis hier » ?', questionAr: 'ما معنى «depuis hier»؟', options: ['منذ الأمس', 'غدًا', 'منذ شهر'], answer: 0,
    scene: 'À l’accueil médical, vous expliquez votre situation.', sceneAr: 'في الاستقبال الطبي، تشرح حالتك.',
    dialogue: [
      { prompt: 'Bonjour, avez-vous rendez-vous ?', promptAr: 'مرحبًا، هل لديك موعد؟', options: ['Oui, avec le médecin.', 'Un kilo de tomates.', 'À droite.'], answer: 0 },
      { prompt: 'Qu’est-ce qui ne va pas ?', promptAr: 'ما الذي يؤلمك؟', options: ['J’ai mal à la tête depuis hier.', 'Il fait beau depuis hier.', 'Un ticket de bus.'], answer: 0 }
    ]
  }
};
