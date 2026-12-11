'use strict';

const courses = [
  {
    cefr: 'A2', id: 'a2-routines', title: 'Raconter sa journée', titleAr: 'الحديث عن يومك',
    category: 'Vie quotidienne', icon: '🕰️', description: 'Décrire ses habitudes et situer les actions dans la journée.',
    objective: 'Parler de ses habitudes, de ses horaires et de ses activités quotidiennes.',
    grammar: 'Présent des verbes fréquents, verbes pronominaux et marqueurs de fréquence : souvent, parfois, tous les jours.',
    examTip: 'À l’oral, organisez votre réponse avec « d’abord », « ensuite » et « enfin ».',
    words: [['Je me réveille à sept heures.', 'أستيقظ في الساعة السابعة.', 'Dire à quelle heure la journée commence.'], ['Je prends le petit-déjeuner.', 'أتناول الفطور.', 'Décrire une habitude du matin.'], ['Je vais au travail en bus.', 'أذهب إلى العمل بالحافلة.', 'Parler de son trajet habituel.'], ['Le soir, je lis un peu.', 'في المساء أقرأ قليلًا.', 'Situer une activité dans la journée.']],
    question: 'Quelle expression indique une habitude ?', questionAr: 'أي تعبير يدل على عادة؟', options: ['Tous les jours', 'Hier soir', 'La semaine prochaine'], answer: 0,
    scene: 'Vous racontez votre journée à une nouvelle collègue.', sceneAr: 'تحكي يومك لزميلة جديدة.',
    prompts: [['À quelle heure commencez-vous votre journée ?', 'في أي ساعة يبدأ يومك؟', 0], ['Que faites-vous le soir ?', 'ماذا تفعل في المساء؟', 3]]
  },
  {
    cefr: 'A2', id: 'a2-passe-compose', title: 'Raconter un événement passé', titleAr: 'رواية حدث في الماضي',
    category: 'Grammaire', icon: '📖', description: 'Construire un récit simple au passé composé.',
    objective: 'Raconter une expérience récente et parler d’actions terminées.',
    grammar: 'Passé composé avec avoir ou être ; accord du participe passé avec être.',
    examTip: 'Pour raconter, précisez quand, où et avec qui l’action s’est passée.',
    words: [['J’ai visité le musée.', 'زرت المتحف.', 'Action terminée avec avoir.'], ['Nous sommes partis tôt.', 'غادرنا مبكرًا.', 'Déplacement conjugué avec être.'], ['Elle a pris le train.', 'استقلت القطار.', 'Participe passé irrégulier de prendre.'], ['Ils sont arrivés à midi.', 'وصلوا عند الظهر.', 'Accord avec le sujet au pluriel.']],
    question: 'Complétez : Hier, nous ___ au musée.', questionAr: 'أكمل: بالأمس، نحن ___ إلى المتحف.', options: ['sommes allés', 'allons', 'irons'], answer: 0,
    scene: 'Vous partagez une sortie du week-end dernier.', sceneAr: 'تتحدث عن نزهة نهاية الأسبوع الماضي.',
    prompts: [['Qu’avez-vous fait samedi ?', 'ماذا فعلت يوم السبت؟', 0], ['Comment êtes-vous rentré ?', 'كيف عدت؟', 1]]
  },
  {
    cefr: 'A2', id: 'a2-futur', title: 'Parler de ses projets', titleAr: 'الحديث عن الخطط',
    category: 'Grammaire', icon: '🗓️', description: 'Présenter des intentions et des projets proches.',
    objective: 'Annoncer un projet, proposer une activité et préciser le moment.',
    grammar: 'Futur proche : aller au présent + infinitif ; expressions de temps comme demain et bientôt.',
    examTip: 'Distinguez un projet prévu (« je vais… ») d’une habitude au présent.',
    words: [['Je vais chercher un appartement.', 'سأبحث عن شقة.', 'Projet proche.'], ['Nous allons dîner dehors.', 'سنتناول العشاء في الخارج.', 'Projet partagé.'], ['Tu vas visiter la ville ?', 'هل ستزور المدينة؟', 'Question sur une intention.'], ['Elles vont commencer lundi.', 'سيبدأن يوم الاثنين.', 'Futur proche avec elles.']],
    question: 'Quelle phrase exprime un projet proche ?', questionAr: 'أي جملة تعبّر عن خطة قريبة؟', options: ['Je vais appeler demain.', 'J’appelle tous les jours.', 'J’ai appelé hier.'], answer: 0,
    scene: 'Vous organisez votre prochain week-end.', sceneAr: 'تنظم عطلة نهاية الأسبوع القادمة.',
    prompts: [['Qu’allez-vous faire samedi ?', 'ماذا ستفعل يوم السبت؟', 0], ['À quelle heure allez-vous partir ?', 'في أي ساعة ستغادر؟', 3]]
  },
  {
    cefr: 'A2', id: 'a2-description', title: 'Décrire une personne et un lieu', titleAr: 'وصف شخص ومكان',
    category: 'Vocabulaire', icon: '🏡', description: 'Donner des détails utiles sur son entourage et son logement.',
    objective: 'Décrire l’apparence, le caractère et les pièces d’un logement.',
    grammar: 'Adjectifs qualificatifs et accords ; il y a, c’est et les prépositions de lieu.',
    examTip: 'Ajoutez deux détails précis plutôt que de répéter des adjectifs généraux.',
    words: [['Mon appartement est lumineux.', 'شقتي مضيئة.', 'Décrire un logement.'], ['La cuisine est à gauche.', 'المطبخ على اليسار.', 'Indiquer un emplacement.'], ['Ma voisine est très serviable.', 'جارتي متعاونة جدًا.', 'Décrire le caractère.'], ['Il y a deux chambres.', 'هناك غرفتا نوم.', 'Présenter une quantité.']],
    question: 'Quelle phrase indique un emplacement ?', questionAr: 'أي جملة تشير إلى مكان؟', options: ['La cuisine est à gauche.', 'Elle est serviable.', 'Il y a deux chambres.'], answer: 0,
    scene: 'Vous décrivez votre nouveau logement à un ami.', sceneAr: 'تصف منزلك الجديد لصديق.',
    prompts: [['Comment est votre appartement ?', 'كيف هي شقتك؟', 0], ['Où se trouve la cuisine ?', 'أين يوجد المطبخ؟', 1]]
  },
  {
    cefr: 'A2', id: 'a2-achats', title: 'Acheter et comparer', titleAr: 'الشراء والمقارنة',
    category: 'Vie quotidienne', icon: '🛍️', description: 'Demander un prix, une quantité ou une autre taille.',
    objective: 'Faire un achat simple, comparer des produits et comprendre une quantité.',
    grammar: 'Articles partitifs, quantités, comparatif : plus… que, moins… que, aussi… que.',
    examTip: 'Dans une interaction, commencez par saluer et formulez une demande polie.',
    words: [['Je voudrais un demi-kilo de pommes.', 'أريد نصف كيلو من التفاح.', 'Demander une quantité.'], ['Cette veste est moins chère.', 'هذا المعطف أقل ثمنًا.', 'Comparer deux prix.'], ['Avez-vous une taille au-dessus ?', 'هل لديكم مقاس أكبر؟', 'Demander une autre taille.'], ['Je paie sans contact.', 'سأدفع دون تلامس.', 'Préciser le moyen de paiement.']],
    question: 'Quel mot permet de comparer un prix inférieur ?', questionAr: 'أي كلمة تُستخدم لمقارنة سعر أقل؟', options: ['moins chère', 'la semaine dernière', 'tout droit'], answer: 0,
    scene: 'Vous cherchez un vêtement dans une boutique.', sceneAr: 'تبحث عن ملابس في متجر.',
    prompts: [['Puis-je vous aider ?', 'هل يمكنني مساعدتك؟', 0], ['Quelle taille souhaitez-vous ?', 'ما المقاس الذي تريده؟', 2]]
  },
  {
    cefr: 'A2', id: 'a2-sante', title: 'Prendre rendez-vous', titleAr: 'حجز موعد',
    category: 'Vie quotidienne', icon: '🩺', description: 'Expliquer un symptôme et organiser une consultation.',
    objective: 'Décrire brièvement un problème de santé et demander un rendez-vous.',
    grammar: 'Avoir mal à, depuis + durée ; futur proche pour les disponibilités.',
    examTip: 'Donnez le symptôme, sa durée et votre disponibilité de façon claire.',
    words: [['J’ai mal à la gorge depuis deux jours.', 'أشعر بألم في الحلق منذ يومين.', 'Symptôme et durée.'], ['Est-ce possible demain matin ?', 'هل هذا ممكن صباح الغد؟', 'Demander une disponibilité.'], ['Je prends déjà un médicament.', 'أستعمل دواءً بالفعل.', 'Préciser un traitement en cours.'], ['Je suis allergique à la pénicilline.', 'لدي حساسية من البنسلين.', 'Signaler une allergie importante.']],
    question: 'Quel mot introduit une durée qui continue ?', questionAr: 'أي كلمة تُستخدم لمدة مستمرة؟', options: ['depuis', 'pendant', 'demain'], answer: 0,
    scene: 'Vous appelez un cabinet médical pour un rendez-vous.', sceneAr: 'تتصل بعيادة طبية لحجز موعد.',
    prompts: [['Quel est le motif de votre appel ?', 'ما سبب اتصالك؟', 0], ['Depuis quand avez-vous mal ?', 'منذ متى تشعر بالألم؟', 0]]
  },
  {
    cefr: 'A2', id: 'a2-invitations', title: 'Inviter et répondre', titleAr: 'الدعوة والرد عليها',
    category: 'Interaction', icon: '☕', description: 'Proposer une sortie, accepter ou refuser avec tact.',
    objective: 'Inviter quelqu’un, fixer un moment et répondre poliment.',
    grammar: 'Est-ce que ça te dit ?, pouvoir au conditionnel de politesse, connecteurs parce que et mais.',
    examTip: 'En cas de refus, remerciez puis proposez une autre date.',
    words: [['Ça te dit d’aller au cinéma ?', 'ما رأيك في الذهاب إلى السينما؟', 'Proposer une activité.'], ['Avec plaisir !', 'بكل سرور!', 'Accepter chaleureusement.'], ['Je ne peux pas ce soir.', 'لا أستطيع هذا المساء.', 'Refuser simplement.'], ['On peut remettre à samedi ?', 'هل يمكننا تأجيل ذلك إلى السبت؟', 'Proposer une autre date.']],
    question: 'Quelle réponse propose une autre date ?', questionAr: 'أي رد يقترح موعدًا آخر؟', options: ['On peut remettre à samedi ?', 'Avec plaisir !', 'Je ne peux pas.'], answer: 0,
    scene: 'Vous proposez une sortie à une amie.', sceneAr: 'تقترح نزهة على صديقة.',
    prompts: [['Tu es libre vendredi soir ?', 'هل أنت متفرغة مساء الجمعة؟', 0], ['Et si nous choisissions un autre jour ?', 'ما رأيك أن نختار يومًا آخر؟', 3]]
  },
  {
    cefr: 'A2', id: 'a2-logement', title: 'Chercher un logement', titleAr: 'البحث عن سكن',
    category: 'Vie quotidienne', icon: '🔑', description: 'Comprendre une annonce et poser des questions pratiques.',
    objective: 'Décrire un logement recherché et demander les conditions principales.',
    grammar: 'Pronoms y et en (initiation), adjectifs démonstratifs et questions avec combien.',
    examTip: 'Préparez vos questions sur le loyer, les charges et les transports.',
    words: [['Je cherche un studio meublé.', 'أبحث عن استوديو مفروش.', 'Présenter sa recherche.'], ['Les charges sont comprises ?', 'هل المصاريف مشمولة؟', 'Demander le prix total.'], ['Il est près des transports.', 'إنه قريب من وسائل النقل.', 'Parler de l’emplacement.'], ['Quand peut-on le visiter ?', 'متى يمكن زيارته؟', 'Demander une visite.']],
    question: 'Que demande-t-on pour connaître le prix total ?', questionAr: 'ماذا تسأل لمعرفة السعر الإجمالي؟', options: ['Les charges sont comprises ?', 'Quand peut-on le visiter ?', 'Il est meublé ?'], answer: 0,
    scene: 'Vous téléphonez après avoir vu une annonce.', sceneAr: 'تتصل بعد رؤية إعلان.',
    prompts: [['Quel type de logement recherchez-vous ?', 'ما نوع السكن الذي تبحث عنه؟', 0], ['Le logement est-il proche du métro ?', 'هل السكن قريب من المترو؟', 2]]
  },
  {
    cefr: 'B1', id: 'b1-recit', title: 'Raconter et expliquer un souvenir', titleAr: 'رواية ذكرى وشرحها',
    category: 'Récit', icon: '🧭', description: 'Structurer un récit et distinguer le cadre de l’événement.',
    objective: 'Raconter une expérience passée avec une chronologie compréhensible.',
    grammar: 'Alternance passé composé / imparfait, pendant que, tout à coup, finalement.',
    examTip: 'Utilisez l’imparfait pour le décor et le passé composé pour les événements.',
    words: [['Il faisait déjà nuit quand nous sommes arrivés.', 'كان الليل قد حل عندما وصلنا.', 'Cadre à l’imparfait, événement au passé composé.'], ['Pendant que je cherchais la rue, il pleuvait.', 'بينما كنت أبحث عن الشارع، كان المطر يهطل.', 'Actions en cours dans le passé.'], ['Tout à coup, le train s’est arrêté.', 'فجأة، توقف القطار.', 'Événement ponctuel.'], ['Finalement, un voisin nous a aidés.', 'في النهاية، ساعدنا أحد الجيران.', 'Conclusion d’un récit.']],
    question: 'Quel temps sert généralement à décrire le décor passé ?', questionAr: 'أي زمن يُستخدم عادة لوصف خلفية حدث في الماضي؟', options: ['L’imparfait', 'Le futur simple', 'L’impératif'], answer: 0,
    scene: 'Vous racontez un imprévu pendant un voyage.', sceneAr: 'تحكي عن أمر غير متوقع أثناء رحلة.',
    prompts: [['Que s’est-il passé pendant votre voyage ?', 'ماذا حدث أثناء رحلتك؟', 0], ['Comment l’histoire s’est-elle terminée ?', 'كيف انتهت القصة؟', 3]]
  },
  {
    cefr: 'B1', id: 'b1-opinion', title: 'Exprimer et justifier une opinion', titleAr: 'التعبير عن الرأي وتبريره',
    category: 'Argumentation', icon: '💡', description: 'Présenter un point de vue avec des raisons et des exemples.',
    objective: 'Donner son avis, le justifier et reconnaître un point de vue différent.',
    grammar: 'À mon avis, puisque, cependant, par exemple ; indicatif après parce que.',
    examTip: 'Annoncez votre opinion, donnez deux arguments, puis illustrez-en un.',
    words: [['À mon avis, les transports en commun sont pratiques.', 'في رأيي، وسائل النقل العام عملية.', 'Introduire un avis.'], ['Cela permet de réduire la pollution.', 'هذا يساعد على تقليل التلوث.', 'Présenter un avantage.'], ['Cependant, il faut améliorer la fréquence.', 'ومع ذلك، يجب تحسين عدد الرحلات.', 'Introduire une réserve.'], ['Par exemple, le bus passe toutes les dix minutes.', 'على سبيل المثال، تمر الحافلة كل عشر دقائق.', 'Illustrer un argument.']],
    question: 'Quel connecteur introduit une opposition nuancée ?', questionAr: 'أي رابط لغوي يقدم تعارضًا؟', options: ['cependant', 'par exemple', 'd’abord'], answer: 0,
    scene: 'Vous échangez sur les transports de votre ville.', sceneAr: 'تتناقش حول وسائل النقل في مدينتك.',
    prompts: [['Que pensez-vous des transports publics ?', 'ما رأيك في النقل العام؟', 0], ['Voyez-vous aussi une limite ?', 'هل ترى جانبًا سلبيًا أيضًا؟', 2]]
  },
  {
    cefr: 'B1', id: 'b1-projets', title: 'Faire des hypothèses et des projets', titleAr: 'طرح الفرضيات والخطط',
    category: 'Grammaire', icon: '🌱', description: 'Parler de conséquences possibles et de souhaits réalistes.',
    objective: 'Imaginer une situation possible et proposer une conséquence.',
    grammar: 'Si + présent, futur ; si + imparfait, conditionnel présent ; vouloir / pouvoir au conditionnel.',
    examTip: 'Ne mettez pas le conditionnel juste après si : « si j’avais…, je ferais… ».',
    words: [['Si j’ai le temps, je visiterai le centre.', 'إذا كان لدي وقت، سأزور وسط المدينة.', 'Hypothèse réalisable.'], ['Si nous habitions près d’ici, nous viendrions à pied.', 'لو كنا نسكن بالقرب، لأتينا سيرًا.', 'Hypothèse imaginaire.'], ['Je pourrais vous aider demain.', 'يمكنني مساعدتك غدًا.', 'Possibilité formulée poliment.'], ['J’aimerais suivre une formation.', 'أود متابعة تدريب.', 'Exprimer un souhait.']],
    question: 'Complétez : Si elle avait une voiture, elle ___ plus souvent.', questionAr: 'أكمل: لو كانت لديها سيارة، ___ أكثر.',
    options: ['sortirait', 'sort', 'sortira'], answer: 0,
    scene: 'Vous imaginez un projet professionnel possible.', sceneAr: 'تتخيل مشروعًا مهنيًا ممكنًا.',
    prompts: [['Que feriez-vous avec une journée libre ?', 'ماذا ستفعل لو كان لديك يوم حر؟', 1], ['Quel projet aimeriez-vous réaliser ?', 'ما المشروع الذي تود تحقيقه؟', 3]]
  },
  {
    cefr: 'B1', id: 'b1-courriel', title: 'Écrire un courriel clair', titleAr: 'كتابة بريد إلكتروني واضح',
    category: 'Écrit', icon: '✉️', description: 'Organiser une demande ou une réclamation avec un ton adapté.',
    objective: 'Rédiger un message avec objet, contexte, demande et formule de fin.',
    grammar: 'Connecteurs d’organisation, pronoms de reprise et formules de politesse.',
    examTip: 'Répondez à chaque point de la consigne et vérifiez le registre demandé.',
    words: [['Je vous contacte au sujet de ma facture.', 'أتواصل معكم بخصوص فاتورتي.', 'Présenter le motif.'], ['Pourriez-vous vérifier le montant ?', 'هل يمكنكم التحقق من المبلغ؟', 'Formuler une demande polie.'], ['Vous trouverez le document en pièce jointe.', 'ستجدون المستند مرفقًا.', 'Signaler une pièce jointe.'], ['Dans l’attente de votre réponse, merci.', 'شكرًا، وفي انتظار ردكم.', 'Conclure poliment.']],
    question: 'Quelle formule convient pour demander une vérification ?', questionAr: 'أي عبارة مناسبة لطلب التحقق؟', options: ['Pourriez-vous vérifier le montant ?', 'Vérifie ça tout de suite.', 'C’est nul.'], answer: 0,
    scene: 'Vous écrivez au service client à propos d’une facture.', sceneAr: 'تكتب إلى خدمة العملاء بخصوص فاتورة.',
    prompts: [['Quel est l’objet de votre message ?', 'ما موضوع رسالتك؟', 0], ['Quelle solution demandez-vous ?', 'ما الحل الذي تطلبه؟', 1]]
  },
  {
    cefr: 'B1', id: 'b1-media', title: 'Comprendre une information et la résumer', titleAr: 'فهم معلومة وتلخيصها',
    category: 'Compréhension', icon: '📰', description: 'Repérer l’essentiel, la source et le point de vue.',
    objective: 'Résumer une information courte sans confondre fait et commentaire.',
    grammar: 'Discours rapporté simple, selon, d’après, tandis que ; présent de narration.',
    examTip: 'Repérez qui parle, de quoi et dans quel but avant de résumer.',
    words: [['Selon le journal, le projet commencera en juin.', 'بحسب الصحيفة، سيبدأ المشروع في يونيو.', 'Attribuer une information à sa source.'], ['L’article explique que le quartier change.', 'يوضح المقال أن الحي يتغير.', 'Résumer une idée.'], ['En revanche, certains habitants s’inquiètent.', 'في المقابل، يشعر بعض السكان بالقلق.', 'Signaler un point de vue différent.'], ['L’information n’a pas encore été confirmée.', 'لم يتم تأكيد المعلومة بعد.', 'Distinguer fait établi et incertitude.']],
    question: 'Quelle expression attribue une information à sa source ?', questionAr: 'أي تعبير ينسب المعلومة إلى مصدرها؟', options: ['Selon le journal', 'À mon avis', 'Tout à coup'], answer: 0,
    scene: 'Vous résumez un court article à un camarade.', sceneAr: 'تلخص مقالًا قصيرًا لزميل.',
    prompts: [['Quelle est l’idée principale de l’article ?', 'ما الفكرة الرئيسية للمقال؟', 1], ['L’information est-elle confirmée ?', 'هل تم تأكيد المعلومة؟', 3]]
  },
  {
    cefr: 'B1', id: 'b1-travail', title: 'Présenter son expérience professionnelle', titleAr: 'عرض الخبرة المهنية',
    category: 'Travail', icon: '💼', description: 'Parler de son parcours, de ses compétences et de ses objectifs.',
    objective: 'Présenter une expérience en lien avec un poste ou une formation.',
    grammar: 'Depuis / pendant, relatifs qui et que, passé composé pour les expériences.',
    examTip: 'Reliez chaque expérience à une compétence utile pour le poste.',
    words: [['J’ai travaillé dans l’accueil pendant deux ans.', 'عملت في الاستقبال لمدة عامين.', 'Présenter une expérience terminée.'], ['Je m’occupe du suivi des dossiers.', 'أتولى متابعة الملفات.', 'Décrire une responsabilité.'], ['Cette expérience m’a appris à organiser mon travail.', 'علمتني هذه التجربة تنظيم عملي.', 'Relier expérience et compétence.'], ['Je souhaite évoluer vers un poste de coordination.', 'أرغب في التطور نحو وظيفة تنسيق.', 'Présenter un objectif.']],
    question: 'Quelle phrase décrit une responsabilité actuelle ?', questionAr: 'أي جملة تصف مسؤولية حالية؟', options: ['Je m’occupe du suivi des dossiers.', 'J’ai travaillé deux ans.', 'J’évoluerai peut-être.'], answer: 0,
    scene: 'Vous présentez votre parcours pendant un entretien.', sceneAr: 'تعرض مسارك خلال مقابلة.',
    prompts: [['Pouvez-vous résumer votre expérience ?', 'هل يمكنك تلخيص خبرتك؟', 0], ['Quelle compétence avez-vous développée ?', 'ما المهارة التي طورتها؟', 2]]
  },
  {
    cefr: 'B1', id: 'b1-probleme', title: 'Expliquer un problème et négocier une solution', titleAr: 'شرح مشكلة والتفاوض على حل',
    category: 'Interaction', icon: '🧩', description: 'Décrire un incident et chercher une solution raisonnable.',
    objective: 'Exposer des faits, demander une action et négocier un délai.',
    grammar: 'Il faudrait, est-ce qu’il serait possible de…, d’abord / ensuite / finalement.',
    examTip: 'Restez factuel : décrivez l’incident avant de proposer une solution.',
    words: [['La réservation n’apparaît pas dans le système.', 'الحجز غير ظاهر في النظام.', 'Décrire le problème.'], ['J’ai pourtant reçu une confirmation.', 'لكنني تلقيت تأكيدًا.', 'Ajouter un élément de preuve.'], ['Pourrions-nous trouver une autre chambre ?', 'هل يمكننا إيجاد غرفة أخرى؟', 'Proposer une solution.'], ['Je peux attendre jusqu’à dix-huit heures.', 'يمكنني الانتظار حتى السادسة مساءً.', 'Négocier un délai.']],
    question: 'Quelle phrase propose une solution avec tact ?', questionAr: 'أي جملة تقترح حلًا بأدب؟', options: ['Pourrions-nous trouver une autre chambre ?', 'Vous devez régler ça !', 'Ce n’est pas mon problème.'], answer: 0,
    scene: 'Votre réservation est introuvable à la réception.', sceneAr: 'الحجز غير موجود عند مكتب الاستقبال.',
    prompts: [['Quel est le problème avec votre réservation ?', 'ما المشكلة في حجزك؟', 0], ['Quelle solution proposeriez-vous ?', 'ما الحل الذي تقترحه؟', 2]]
  },
  {
    cefr: 'B1', id: 'b1-environnement', title: 'Parler d’environnement et de solutions', titleAr: 'الحديث عن البيئة والحلول',
    category: 'Société', icon: '🌍', description: 'Décrire une difficulté collective et présenter des actions concrètes.',
    objective: 'Expliquer une cause, une conséquence et une solution possible.',
    grammar: 'Parce que / donc / afin de ; devoir et pouvoir pour proposer une action.',
    examTip: 'Faites le lien entre le problème et chaque solution proposée.',
    words: [['Les déchets augmentent dans le quartier.', 'تزداد النفايات في الحي.', 'Présenter un constat.'], ['Cela peut polluer la rivière.', 'قد يؤدي ذلك إلى تلوث النهر.', 'Exprimer une conséquence possible.'], ['La mairie devrait installer plus de poubelles.', 'ينبغي للبلدية وضع مزيد من سلال المهملات.', 'Proposer une action.'], ['Afin de réduire les déchets, trions davantage.', 'لتقليل النفايات، لنفرزها أكثر.', 'Exprimer un objectif.']],
    question: 'Quel connecteur introduit un objectif ?', questionAr: 'أي رابط لغوي يقدم هدفًا؟', options: ['afin de', 'pourtant', 'hier'], answer: 0,
    scene: 'Vous participez à une réunion de quartier.', sceneAr: 'تشارك في اجتماع للحي.',
    prompts: [['Quel problème avez-vous observé ?', 'ما المشكلة التي لاحظتها؟', 0], ['Que pourrait faire le quartier ?', 'ماذا يمكن للحي أن يفعل؟', 2]]
  },
  {
    cefr: 'B1', id: 'b1-comparaison', title: 'Comparer des options et décider', titleAr: 'مقارنة الخيارات واتخاذ قرار',
    category: 'Argumentation', icon: '⚖️', description: 'Évaluer des choix selon des critères explicites.',
    objective: 'Comparer deux solutions et justifier une décision.',
    grammar: 'Comparatifs et superlatifs ; tandis que, alors que, le plus / le moins.',
    examTip: 'Choisissez des critères concrets : coût, durée, accessibilité et impact.',
    words: [['Le train est plus rapide que le car.', 'القطار أسرع من الحافلة.', 'Comparer la durée.'], ['Le covoiturage coûte moins cher.', 'تقاسم السيارة أقل تكلفة.', 'Comparer un coût.'], ['Cette solution est la plus pratique.', 'هذا الحل هو الأكثر ملاءمة.', 'Exprimer un superlatif.'], ['Je choisirais le train, car il est direct.', 'سأختار القطار لأنه مباشر.', 'Justifier une préférence.']],
    question: 'Quelle expression compare deux options ?', questionAr: 'أي تعبير يقارن بين خيارين؟', options: ['plus rapide que', 'tout à coup', 'afin de'], answer: 0,
    scene: 'Vous choisissez un moyen de transport pour un déplacement.', sceneAr: 'تختار وسيلة نقل لرحلة.',
    prompts: [['Quels moyens de transport comparez-vous ?', 'ما وسائل النقل التي تقارن بينها؟', 0], ['Quelle option choisiriez-vous et pourquoi ?', 'أي خيار ستختار ولماذا؟', 3]]
  },
  {
    cefr: 'B2', id: 'b2-argumentation', title: 'Construire une argumentation nuancée', titleAr: 'بناء حجة متوازنة',
    category: 'Argumentation', icon: '🎙️', description: 'Défendre une thèse, hiérarchiser les arguments et concéder une objection.',
    objective: 'Construire une argumentation cohérente avec thèse, preuves et nuance.',
    grammar: 'Certes… toutefois, bien que + subjonctif, en effet, par conséquent.',
    examTip: 'Une concession crédible renforce votre argumentation ; réfutez ensuite avec un argument précis.',
    words: [['Certes, cette mesure est coûteuse.', 'صحيح أن هذا الإجراء مكلف.', 'Introduire une concession.'], ['Toutefois, elle réduirait les dépenses à long terme.', 'لكنها ستقلل النفقات على المدى الطويل.', 'Nuancer puis défendre une thèse.'], ['Bien que le délai soit court, le projet reste réalisable.', 'رغم قصر المهلة، يبقى المشروع قابلًا للتنفيذ.', 'Subjonctif après bien que.'], ['Par conséquent, un essai limité serait pertinent.', 'وبالتالي، ستكون تجربة محدودة مناسبة.', 'Tirer une conséquence.']],
    question: 'Quel mode suit « bien que » dans une formulation standard ?', questionAr: 'أي صيغة تأتي بعد «bien que»؟', options: ['Le subjonctif', 'L’infinitif uniquement', 'Le futur antérieur'], answer: 0,
    scene: 'Vous défendez une proposition lors d’un débat.', sceneAr: 'تدافع عن اقتراح خلال نقاش.',
    prompts: [['Quelle est votre position sur cette proposition ?', 'ما موقفك من هذا الاقتراح؟', 1], ['Quelle objection faut-il prendre en compte ?', 'ما الاعتراض الذي ينبغي أخذه بعين الاعتبار؟', 0]]
  },
  {
    cefr: 'B2', id: 'b2-essai', title: 'Rédiger un texte argumentatif', titleAr: 'كتابة نص حجاجي',
    category: 'Écrit', icon: '📝', description: 'Planifier, développer et relier les idées dans un texte formel.',
    objective: 'Rédiger une introduction, des paragraphes argumentés et une conclusion.',
    grammar: 'Connecteurs logiques, nominalisation, pronoms relatifs composés et reprise lexicale.',
    examTip: 'Faites un plan avant de rédiger et gardez une idée principale par paragraphe.',
    words: [['La question mérite d’être examinée.', 'تستحق المسألة الدراسة.', 'Introduire un sujet avec neutralité.'], ['Un premier argument tient à son accessibilité.', 'تتمثل الحجة الأولى في سهولة الوصول إليه.', 'Annoncer un argument.'], ['Cette analyse doit néanmoins être nuancée.', 'مع ذلك ينبغي توخي الدقة في هذا التحليل.', 'Introduire une réserve formelle.'], ['En définitive, un équilibre semble préférable.', 'في نهاية المطاف، يبدو التوازن أفضل.', 'Conclure une argumentation.']],
    question: 'Que faut-il faire avant de rédiger un texte argumentatif ?', questionAr: 'ماذا ينبغي أن تفعل قبل كتابة نص حجاجي؟', options: ['Établir un plan', 'Répéter la conclusion', 'Ignorer la consigne'], answer: 0,
    scene: 'Vous préparez une réponse argumentée à une consigne d’examen.', sceneAr: 'تحضر إجابة حجاجية لمهمة امتحان.',
    prompts: [['Quelle thèse souhaitez-vous défendre ?', 'ما الفكرة التي تريد الدفاع عنها؟', 1], ['Comment organiserez-vous vos arguments ?', 'كيف ستنظم حججك؟', 0]]
  },
  {
    cefr: 'B2', id: 'b2-synthese', title: 'Faire la synthèse de plusieurs documents', titleAr: 'تلخيص عدة وثائق',
    category: 'Compréhension', icon: '📚', description: 'Croiser des sources sans juxtaposer ni déformer leurs idées.',
    objective: 'Identifier convergences, divergences et idées communes entre plusieurs textes.',
    grammar: 'Alors que, tandis que, contrairement à, les deux documents soulignent que.',
    examTip: 'Organisez la synthèse par thèmes communs, et non document par document.',
    words: [['Les deux textes soulignent l’importance du sujet.', 'يشير النصان إلى أهمية الموضوع.', 'Mettre en évidence un point commun.'], ['Le premier insiste sur les coûts.', 'يركز النص الأول على التكاليف.', 'Attribuer une idée à une source.'], ['À l’inverse, le second privilégie les bénéfices.', 'على العكس، يعطي الثاني الأولوية للفوائد.', 'Présenter une divergence.'], ['Ensemble, ils mettent en lumière un compromis.', 'يكشفان معًا عن حل وسط.', 'Dégager une conclusion transversale.']],
    question: 'Comment éviter une synthèse organisée en deux résumés séparés ?', questionAr: 'كيف تتجنب تلخيص كل وثيقة على حدة؟', options: ['Organiser par thèmes communs', 'Copier chaque introduction', 'Ne citer qu’un texte'], answer: 0,
    scene: 'Vous comparez deux documents sur le travail à distance.', sceneAr: 'تقارن وثيقتين حول العمل عن بعد.',
    prompts: [['Quel point commun avez-vous repéré ?', 'ما النقطة المشتركة التي وجدتها؟', 0], ['Sur quel point les documents divergent-ils ?', 'في أي نقطة تختلف الوثيقتان؟', 2]]
  },
  {
    cefr: 'B2', id: 'b2-registres', title: 'Adapter son registre et reformuler', titleAr: 'تكييف الأسلوب وإعادة الصياغة',
    category: 'Expression', icon: '🎚️', description: 'Choisir une formulation adaptée au destinataire et à la situation.',
    objective: 'Reformuler une idée en registre courant, professionnel ou formel.',
    grammar: 'Conditionnel de politesse, tournures impersonnelles, nominalisations et atténuation.',
    examTip: 'Évitez les expressions familières dans une lettre ou un échange professionnel.',
    words: [['Je souhaiterais obtenir des précisions.', 'أود الحصول على توضيحات.', 'Demande formelle et atténuée.'], ['Pourriez-vous m’indiquer la marche à suivre ?', 'هل يمكنكم إرشادي إلى الخطوات؟', 'Demander une procédure poliment.'], ['Je vous serais reconnaissant de votre retour.', 'أكون شاكرًا لردكم.', 'Formule soutenue.'], ['Merci de me répondre rapidement.', 'يرجى الرد علي سريعًا.', 'Demande plus directe.']],
    question: 'Quelle formulation convient le mieux à une demande formelle ?', questionAr: 'أي صياغة تناسب طلبًا رسميًا؟', options: ['Je souhaiterais obtenir des précisions.', 'Dis-moi vite.', 'C’est quoi le truc ?'], answer: 0,
    scene: 'Vous écrivez à une administration au sujet d’un dossier.', sceneAr: 'تكتب إلى إدارة بشأن ملف.',
    prompts: [['Que souhaitez-vous demander à l’administration ?', 'ماذا تريد أن تطلب من الإدارة؟', 0], ['Comment allez-vous formuler votre demande ?', 'كيف ستصوغ طلبك؟', 1]]
  },
  {
    cefr: 'B2', id: 'b2-oral', title: 'Présenter un exposé et répondre aux questions', titleAr: 'تقديم عرض والإجابة عن الأسئلة',
    category: 'Expression orale', icon: '🗣️', description: 'Organiser un exposé et défendre ses choix pendant l’échange.',
    objective: 'Présenter une problématique, annoncer un plan et répondre avec nuance.',
    grammar: 'Discours structuré, reformulation, subjonctif et expressions d’hypothèse.',
    examTip: 'Annoncez votre plan, marquez les transitions et reformulez la question si nécessaire.',
    words: [['Je commencerai par présenter le contexte.', 'سأبدأ بعرض السياق.', 'Annoncer la première partie.'], ['Je passerai ensuite aux conséquences.', 'سأنتقل بعد ذلك إلى النتائج.', 'Signaler une transition.'], ['Si je comprends bien votre question…', 'إذا فهمت سؤالك جيدًا...', 'Reformuler une question.'], ['Cette interprétation est possible, bien qu’elle ne soit pas la seule.', 'هذا التفسير ممكن رغم أنه ليس الوحيد.', 'Nuancer une réponse.']],
    question: 'Quelle phrase aide à organiser un exposé oral ?', questionAr: 'أي جملة تساعد على تنظيم عرض شفهي؟', options: ['Je commencerai par présenter le contexte.', 'Je ne sais plus de quoi parler.', 'Bref, voilà.'], answer: 0,
    scene: 'Vous présentez une idée puis répondez à une question du jury.', sceneAr: 'تعرض فكرة ثم تجيب عن سؤال اللجنة.',
    prompts: [['Pouvez-vous présenter votre sujet ?', 'هل يمكنك عرض موضوعك؟', 0], ['Comment nuanceriez-vous cette conclusion ?', 'كيف ستوضح حدود هذه الخلاصة؟', 3]]
  },
  {
    cefr: 'B2', id: 'b2-grammaire', title: 'Exprimer la cause, la conséquence et le but', titleAr: 'التعبير عن السبب والنتيجة والهدف',
    category: 'Grammaire', icon: '🔗', description: 'Relier des idées complexes sans ambiguïté.',
    objective: 'Choisir le connecteur qui exprime précisément le lien logique voulu.',
    grammar: 'Bien que + subjonctif, si bien que + indicatif, afin que + subjonctif.',
    examTip: 'Vérifiez le mode exigé par le connecteur avant de conjuguer le verbe.',
    words: [['Bien qu’il soit tard, la réunion continue.', 'رغم أن الوقت متأخر، يستمر الاجتماع.', 'Concession avec le subjonctif.'], ['Il a plu, si bien que le match a été reporté.', 'أمطرت، ولذلك تم تأجيل المباراة.', 'Conséquence observée.'], ['Nous expliquons les étapes afin que chacun comprenne.', 'نشرح الخطوات لكي يفهم الجميع.', 'But suivi du subjonctif.'], ['Comme le dossier est incomplet, la réponse sera retardée.', 'بما أن الملف غير مكتمل، سيتأخر الرد.', 'Cause avec comme.']],
    question: 'Quel mode utilise-t-on après « afin que » ?', questionAr: 'أي صيغة نستخدم بعد «afin que»؟', options: ['Le subjonctif', 'Le passé simple', 'L’infinitif passé'], answer: 0,
    scene: 'Vous expliquez les conséquences d’un changement d’organisation.', sceneAr: 'تشرح نتائج تغيير تنظيمي.',
    prompts: [['Quelle est la cause de ce changement ?', 'ما سبب هذا التغيير؟', 3], ['Quelle mesure permettra d’atteindre le but ?', 'ما الإجراء الذي سيساعد على تحقيق الهدف؟', 2]]
  },
  {
    cefr: 'B2', id: 'b2-examen', title: 'S’entraîner à une épreuve de français', titleAr: 'التدرب على اختبار اللغة الفرنسية',
    category: 'Préparation examens', icon: '🏅', description: 'Combiner compréhension, argumentation et interaction dans une simulation originale.',
    objective: 'Gérer le temps, répondre à la consigne et relire sa production.',
    grammar: 'Révision intégrée : temps du récit, connecteurs, accords, hypothèses et registres.',
    examTip: 'Exercices originaux inspirés de compétences CECRL ; ce cours ne reproduit aucun sujet officiel.',
    words: [['Repérez le thème et le destinataire de la consigne.', 'حدد موضوع المهمة ومتلقيها.', 'Première étape de lecture.'], ['Relevez les arguments et les exemples.', 'استخرج الحجج والأمثلة.', 'Préparer un plan.'], ['Organisez votre réponse en parties cohérentes.', 'نظم إجابتك في أجزاء مترابطة.', 'Structurer le propos.'], ['Gardez quelques minutes pour vous relire.', 'احتفظ ببضع دقائق للمراجعة.', 'Vérifier la production.']],
    question: 'Que vérifier en premier dans une consigne d’examen ?', questionAr: 'ما أول ما ينبغي التحقق منه في تعليمات الامتحان؟', options: ['Le thème et le destinataire', 'La couleur du document', 'Le nombre de pages seulement'], answer: 0,
    scene: 'Vous vous préparez à une tâche intégrée de compréhension et d’expression.', sceneAr: 'تستعد لمهمة تجمع الفهم والتعبير.',
    prompts: [['Comment allez-vous organiser votre temps ?', 'كيف ستنظم وقتك؟', 2], ['Que ferez-vous avant de rendre votre réponse ?', 'ماذا ستفعل قبل تسليم إجابتك؟', 3]]
  }
];

function makeSituation(course) {
  const [first, second] = course.prompts;
  const distractor = 'Je ne sais pas de quoi vous parlez.';
  return {
    title: `Pratiquer : ${course.title.toLocaleLowerCase('fr-FR')}`,
    titleAr: course.titleAr,
    words: course.words.slice(0, 3),
    question: first[0],
    questionAr: first[1],
    options: [course.words[first[2]][0], course.words[(first[2] + 1) % course.words.length][0], distractor],
    answer: 0,
    scene: course.scene,
    sceneAr: course.sceneAr,
    dialogue: [
      { prompt: second[0], promptAr: second[1], options: [course.words[second[2]][0], course.words[(second[2] + 1) % course.words.length][0], distractor], answer: 0 },
      { prompt: first[0], promptAr: first[1], options: [course.words[first[2]][0], course.words[(first[2] + 1) % course.words.length][0], distractor], answer: 0 }
    ]
  };
}

module.exports = courses.map(course => ({
  ...course,
  categoryAr: 'اللغة والتواصل',
  situation: makeSituation(course)
}));
