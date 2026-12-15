'use strict';

const mp2iAdvancedQuiz = [
  {
    topic: 'Divisions et conversions',
    question: 'Que produit ce programme C17 ?',
    code: '#include <stdio.h>\nint main(void) {\n    int a = -7, b = 3;\n    printf("%d %d %.1f\\n", a / b, a % b, (double)a / b);\n    return 0;\n}',
    choices: ['-2 -1 -2.3', '-3 2 -2.3', '-2 1 -2.0'], answer: 0,
    explanation: 'La division entière tronque vers zéro : -7 / 3 vaut -2. Le reste vaut -1 car -7 = (-2 × 3) + (-1). La division flottante est arrondie à un chiffre après la virgule.'
  },
  {
    topic: 'Conditions et court-circuit',
    question: 'Que produit ce programme ?',
    code: '#include <stdio.h>\nint main(void) {\n    int x = 0;\n    if (x != 0 && 10 / x > 2) x = 7;\n    printf("%d\\n", x);\n    return 0;\n}',
    choices: ['Une division par zéro est forcément exécutée', '0', '7'], answer: 1,
    explanation: 'Le premier opérande de && est faux : le second n’est pas évalué, donc il n’y a pas de division par zéro et x reste 0.'
  },
  {
    topic: 'Boucles imbriquées',
    question: 'Quelle valeur est affichée ?',
    code: '#include <stdio.h>\nint main(void) {\n    int total = 0;\n    for (int i = 1; i <= 4; i++)\n        for (int j = 0; j < i; j++) total += j;\n    printf("%d\\n", total);\n    return 0;\n}',
    choices: ['6', '15', '10'], answer: 2,
    explanation: 'Les sommes internes valent successivement 0, 1, 3 et 6 : leur total est 10.'
  },
  {
    topic: 'Portée et masquage',
    question: 'Que produit ce programme ?',
    code: '#include <stdio.h>\nint main(void) {\n    int x = 4;\n    { int x = 9; x += 2; printf("%d ", x); }\n    printf("%d\\n", x);\n    return 0;\n}',
    choices: ['11 4', '11 11', '4 11'], answer: 0,
    explanation: 'Le x du bloc masque celui de main : il devient 11. Le x extérieur conserve la valeur 4.'
  },
  {
    topic: 'Passage par valeur',
    question: 'Que produit ce programme ?',
    code: '#include <stdio.h>\nvoid modifier(int *p) {\n    int autre = 8;\n    p = &autre;\n    *p = 12;\n}\nint main(void) {\n    int n = 3;\n    modifier(&n);\n    printf("%d\\n", n);\n    return 0;\n}',
    choices: ['8', '3', '12'], answer: 1,
    explanation: 'Le paramètre p est une copie de l’adresse. Le réorienter ne modifie pas n ; *p = 12 modifie seulement autre pendant l’appel.'
  },
  {
    topic: 'Pointeurs et précédence',
    question: 'Que produit ce programme ?',
    code: '#include <stdio.h>\nint main(void) {\n    int t[] = {2, 4, 6};\n    int *p = t;\n    int a = *p++;\n    int b = ++*p;\n    printf("%d %d %d\\n", a, b, t[1]);\n    return 0;\n}',
    choices: ['3 4 4', '2 5 4', '2 5 5'], answer: 2,
    explanation: '*p++ lit t[0] puis avance p ; ++*p incrémente ensuite l’entier t[1] et vaut 5. Les deux opérations sont dans des instructions distinctes.'
  },
  {
    topic: 'Tableaux et fonctions',
    question: 'Dans une fonction déclarée void f(int t[10]), que désigne sizeof t ?',
    code: 'void f(int t[10]) {\n    /* Que mesure sizeof t ici ? */\n}',
    choices: ['La taille du pointeur int *', 'Toujours la taille de 10 int', 'Le nombre d’éléments transmis'], answer: 0,
    explanation: 'Dans un paramètre de fonction, int t[10] est ajusté en int *t : sizeof t mesure la taille du pointeur, pas celle du tableau d’origine.'
  },
  {
    topic: 'Durée de vie',
    question: 'Quelle affirmation est correcte en C17 ?',
    code: 'int *adresse(void) {\n    int local = 42;\n    return &local;\n}',
    choices: ['Le pointeur reste utilisable car local vaut 42', 'Utiliser le pointeur pour accéder à local après le retour entraîne un comportement indéfini', 'local devient automatiquement une variable globale'], answer: 1,
    explanation: 'La durée de vie de local se termine au retour de la fonction ; la mémoire ne peut plus être accédée par ce pointeur.'
  },
  {
    topic: 'Récursion et pile',
    question: 'Que produit ce programme ?',
    code: '#include <stdio.h>\nint f(int n) {\n    if (n == 0) return 1;\n    return n + f(n - 1);\n}\nint main(void) {\n    printf("%d\\n", f(3));\n    return 0;\n}',
    choices: ['6', '7', '3'], answer: 1,
    explanation: 'Les appels attendent leur résultat : f(3) = 3 + 2 + 1 + f(0) = 7.'
  },
  {
    topic: 'Évaluation non définie',
    question: 'Quelle conclusion la norme C17 permet-elle pour cette instruction ?',
    code: 'int i = 1;\ni = i++ + 1;',
    choices: ['i vaut forcément 2', 'i vaut forcément 3', 'Le comportement est indéfini'], answer: 2,
    explanation: 'La modification par i++ et celle de l’affectation ne sont pas séquencées l’une par rapport à l’autre : le comportement est indéfini. Il faut séparer les opérations.'
  }
];

const mp2iLessons = [
  {
    title: '1. Lire un programme C',
    explanation: 'Un programme commence généralement par main. Les instructions se terminent par un point-virgule ; printf affiche du texte grâce à stdio.h.',
    code: '#include <stdio.h>\n\nint main(void) {\n    printf("Bonjour !\\n");\n    return 0;\n}',
    question: 'Quel est le rôle de printf dans cet exemple ?',
    choices: ['Afficher du texte', 'Déclarer un entier', 'Répéter une instruction'],
    answer: 0,
    feedback: 'printf écrit sur la sortie standard. \\n représente un retour à la ligne.',
    challenge: 'Modifie le programme pour afficher ton prénom sur une ligne.',
    solution: '#include <stdio.h>\nint main(void) {\n    printf("Lina\\n");\n    return 0;\n}'
  },
  {
    title: '2. Types et expressions',
    explanation: 'int représente des entiers, double des nombres à virgule et char un caractère. En C, 7 / 2 vaut 3 car les deux opérandes sont entiers ; 7.0 / 2 vaut 3.5.',
    code: '#include <stdio.h>\n\nint main(void) {\n    int a = 7;\n    int b = 2;\n    printf("%d\\n", a / b);\n    printf("%.1f\\n", (double)a / b);\n    return 0;\n}',
    question: 'Quelle est la valeur de 7 / 2 en C ?',
    choices: ['3', '3.5', '4'],
    answer: 0,
    feedback: 'La division entière tronque vers zéro. Convertir un opérande en double permet une division flottante.',
    challenge: 'Change les valeurs de a et b, puis compare les deux divisions. Ne divise pas par zéro.',
    solution: 'Avec a = 9 et b = 4, a / b vaut 2 tandis que (double)a / b vaut 2.25.'
  },
  {
    title: '3. Conditions',
    explanation: 'if exécute un bloc si une expression est vraie (non nulle). else traite les autres cas. == compare deux valeurs ; = est une affectation.',
    code: '#include <stdio.h>\n\nint main(void) {\n    int note = 12;\n    if (note >= 10) {\n        printf("Admis\\n");\n    } else {\n        printf("À revoir\\n");\n    }\n    return 0;\n}',
    question: 'Quel opérateur teste l’égalité entre deux entiers ?',
    choices: ['=', '==', '>='],
    answer: 1,
    feedback: '== compare ; = affecte une valeur. Une affectation dans une condition est autorisée en C, mais peut être une erreur.',
    challenge: 'Ajoute une branche else if pour afficher « Très bien » à partir de 16.',
    solution: 'if (note >= 16) {\n    printf("Très bien\\n");\n} else if (note >= 10) {\n    printf("Admis\\n");\n} else {\n    printf("À revoir\\n");\n}'
  },
  {
    title: '4. Boucles',
    explanation: 'Une boucle for regroupe initialisation, condition et mise à jour. Une boucle while répète tant que sa condition est vraie. Vérifie que la condition peut devenir fausse.',
    code: '#include <stdio.h>\n\nint main(void) {\n    int somme = 0;\n    for (int i = 1; i <= 4; i++) {\n        somme += i;\n    }\n    printf("%d\\n", somme);\n    return 0;\n}',
    question: 'Quelle valeur est affichée par le programme ?',
    choices: ['4', '10', '15'],
    answer: 1,
    feedback: 'La boucle additionne 1 + 2 + 3 + 4, soit 10. i prend successivement les valeurs 1 à 4.',
    challenge: 'Calcule la somme des entiers de 1 à 10, puis réécris la boucle avec while.',
    solution: 'int somme = 0;\nint i = 1;\nwhile (i <= 10) {\n    somme += i;\n    i++;\n}\nprintf("%d\\n", somme); /* Affiche 55. */'
  },
  {
    title: '5. Fonctions et pile d’appels',
    explanation: 'Un appel de fonction possède ses propres paramètres et variables locales. Dans le modèle courant de pile d’appels, son cadre est retiré au retour ; les détails de mémoire dépendent de l’implémentation.',
    code: '#include <stdio.h>\n\nint double_valeur(int x) {\n    int resultat = 2 * x;\n    return resultat;\n}\n\nint main(void) {\n    int nombre = 3;\n    printf("%d\\n", double_valeur(nombre));\n    return 0;\n}',
    question: 'Que devient la variable locale resultat au retour de double_valeur ?',
    choices: ['Elle reste accessible par son nom dans main', 'Sa durée de vie se termine', 'Elle devient automatiquement globale'],
    answer: 1,
    feedback: 'resultat est une variable locale automatique : sa durée de vie se termine au retour. La valeur renvoyée est copiée.',
    challenge: 'Ajoute une fonction carre qui reçoit un entier et renvoie son carré.',
    solution: 'int carre(int x) {\n    return x * x;\n}\n\n/* Par exemple : printf("%d\\n", carre(3)); affiche 9. */'
  },
  {
    title: '6. Adresses et pointeurs',
    explanation: '&nombre donne l’adresse de nombre ; un pointeur int * peut la conserver. *p permet de lire ou modifier l’entier pointé, tant que le pointeur est valide.',
    code: '#include <stdio.h>\n\nvoid incrementer(int *p) {\n    *p = *p + 1;\n}\n\nint main(void) {\n    int nombre = 3;\n    incrementer(&nombre);\n    printf("%d\\n", nombre);\n    return 0;\n}',
    question: 'Que vaut nombre après l’appel à incrementer ?',
    choices: ['3', '4', 'Une adresse'],
    answer: 1,
    feedback: 'La fonction reçoit une copie de l’adresse ; *p désigne le nombre de main, qui passe de 3 à 4.',
    challenge: 'Écris une fonction qui ajoute 5 à l’entier reçu par adresse. N’utilise jamais un pointeur non initialisé.',
    solution: 'void ajouter_cinq(int *p) {\n    *p += 5;\n}\n\n/* Exemple : int n = 3; ajouter_cinq(&n); n vaut alors 8. */'
  }
];

const mp2iCurriculum = [
  {
    synthesis: [
      ['Structure', 'Un fichier .c contient des directives, des déclarations et des fonctions. Dans les exemples de ce parcours, l’exécution commence dans int main(void), qui renvoie un code au système.'],
      ['Compilation', 'Le compilateur vérifie la syntaxe et les types puis produit du code exécutable. Une erreur de compilation empêche la création du programme ; une erreur d’exécution ou de logique apparaît plus tard.'],
      ['Instructions et blocs', 'Une instruction simple se termine généralement par ;. Les accolades délimitent un bloc. L’indentation facilite la lecture, mais ne remplace pas les accolades.'],
      ['Affichage', 'Avec #include <stdio.h>, printf affiche sur la sortie standard : %d pour un entier int, %c pour un caractère et %f pour un double. Dans une chaîne C, \\n produit un retour à la ligne.'],
      ['Méthode', 'Lire chaque instruction dans l’ordre, prévoir la sortie, puis compiler. Les messages du compilateur indiquent souvent la ligne proche du problème ; corriger la première erreur et recommencer.']
    ],
    exercises: [
      ['q', 'Que désigne main dans nos programmes ?', ['La fonction de départ', 'Un type entier', 'Un commentaire'], 0, 'main est la fonction de départ du programme dans cet environnement.'],
      ['q', 'Quelle directive donne accès à la déclaration de printf ?', ['#include <stdio.h>', '#include <math.h>', '#define printf'], 0, 'stdio.h déclare les fonctions d’entrée et sortie standard.'],
      ['q', 'Quel signe termine généralement une instruction simple ?', [':', ';', ','], 1, 'Le point-virgule termine une instruction comme printf("Bonjour");.'],
      ['q', 'Que produit \\n dans une chaîne passée à printf ?', ['Un retour à la ligne', 'Le chiffre 0', 'Une tabulation'], 0, '\\n est une séquence d’échappement pour un saut de ligne.'],
      ['q', 'Que se passe-t-il si le code contient une erreur de syntaxe ?', ['Le compilateur peut refuser le programme', 'Le programme se corrige seul', 'Le résultat est toujours zéro'], 0, 'Une erreur de syntaxe est diagnostiquée à la compilation.'],
      ['q', 'Que signifie return 0; à la fin de main ?', ['Le programme indique une fin réussie', 'Il affiche 0', 'Il recommence main'], 0, 'return 0 indique normalement une terminaison réussie, sans affichage.'],
      ['code', 'Afficher deux lignes', 'Écris un programme complet qui affiche Bonjour puis MP2I sur la ligne suivante.', '#include <stdio.h>\nint main(void) {\n    printf("Bonjour\\nMP2I\\n");\n    return 0;\n}'],
      ['code', 'Afficher un entier', 'Déclare un entier n valant 12 et affiche-le avec printf.', '#include <stdio.h>\nint main(void) {\n    int n = 12;\n    printf("%d\\n", n);\n    return 0;\n}'],
      ['code', 'Corriger la syntaxe', 'Corrige ce code : int main(void) { int x = 4 printf("%d", x); return 0; }', '#include <stdio.h>\nint main(void) {\n    int x = 4;\n    printf("%d\\n", x);\n    return 0;\n}'],
      ['code', 'Lire puis afficher', 'Lis un entier entre -1000 et 1000 avec scanf, vérifie la lecture et les bornes, puis affiche son double.', '#include <stdio.h>\nint main(void) {\n    int n;\n    if (scanf("%d", &n) == 1 && n >= -1000 && n <= 1000)\n        printf("%d\\n", 2 * n);\n    return 0;\n}', '3\n']
    ]
  },
  {
    synthesis: [
      ['Variables et types', 'Une déclaration associe un nom à un type : int n = 3; double x = 2.5; char c = \'A\';. Une variable locale non initialisée ne doit pas être lue.'],
      ['Expressions', 'Les opérateurs +, -, *, / et % calculent des valeurs. % s’applique aux entiers ; la division par zéro est interdite. Respecter les parenthèses et les priorités.'],
      ['Division', 'Lorsque les deux opérandes sont entiers, la division tronque vers zéro : 7 / 2 vaut 3 et -7 / 2 vaut -3. Convertir avant de diviser, par exemple (double)7 / 2.'],
      ['Conversions et limites', 'L’affectation convertit vers le type de destination : int n = 3.9 donne 3. Les nombres flottants sont approximatifs ; un dépassement d’entier signé a un comportement indéfini.'],
      ['Affichage', 'Pour printf, utiliser %d avec int, %c avec un caractère et %f ou %.2f avec double. Pour scanf, %d attend l’adresse d’un int et %lf celle d’un double.']
    ],
    exercises: [
      ['q', 'Quel type convient à un nombre avec une partie fractionnaire ?', ['int', 'double', 'char'], 1, 'double est un type flottant, contrairement à int.'],
      ['q', 'Quelle est la valeur de 17 % 5 ?', ['2', '3', '3.4'], 0, '17 = 3 × 5 + 2 : le reste est 2.'],
      ['q', 'Que vaut -7 / 2 pour des opérandes int ?', ['-4', '-3', '-3.5'], 1, 'La division entière tronque vers zéro.'],
      ['q', 'Que vaut 3 + 4 * 2 ?', ['14', '11', '10'], 1, 'La multiplication est prioritaire : 3 + 8 = 11.'],
      ['q', 'Quelle expression calcule 7 divisé par 2 en flottant ?', ['(double)(7 / 2)', '(double)7 / 2', '7 / 2'], 1, 'Il faut convertir avant la division ; après, le résultat entier 3 est déjà obtenu.'],
      ['q', 'Quel format convient à un double pour scanf ?', ['%d', '%f', '%lf'], 2, 'scanf("%lf", &x) attend l’adresse d’un double.'],
      ['code', 'Périmètre', 'Pour un rectangle entier de largeur 4 et longueur 7, affiche son périmètre.', '#include <stdio.h>\nint main(void) {\n    int largeur = 4, longueur = 7;\n    printf("%d\\n", 2 * (largeur + longueur));\n    return 0;\n}'],
      ['code', 'Quotient et reste', 'Avec deux entiers a = 23 et b = 5, affiche le quotient entier et le reste.', '#include <stdio.h>\nint main(void) {\n    int a = 23, b = 5;\n    printf("%d %d\\n", a / b, a % b);\n    return 0;\n}'],
      ['code', 'Moyenne exacte', 'Calcule et affiche la moyenne flottante des entiers 5 et 8.', '#include <stdio.h>\nint main(void) {\n    int a = 5, b = 8;\n    printf("%.1f\\n", (a + b) / 2.0);\n    return 0;\n}'],
      ['code', 'Conversion de durée', 'Lis un nombre de secondes positif puis affiche les minutes entières et les secondes restantes.', '#include <stdio.h>\nint main(void) {\n    int secondes;\n    if (scanf("%d", &secondes) == 1 && secondes >= 0)\n        printf("%d min %d s\\n", secondes / 60, secondes % 60);\n    return 0;\n}', '125\n']
    ]
  },
  {
    synthesis: [
      ['Tester', 'if (condition) exécute un bloc si la condition est non nulle ; else exécute l’autre bloc. else if permet d’enchaîner les cas.'],
      ['Comparer', '== et != testent égalité et différence ; <, <=, >, >= comparent des valeurs. Ne pas confondre == avec =, qui affecte.'],
      ['Combiner', '&& signifie « et », || « ou », ! « non ». Ces opérateurs évaluent leur opérande droit seulement si nécessaire : cela permet de protéger une division par zéro.'],
      ['Intervalles', 'En C, 0 <= x && x <= 10 teste correctement un intervalle. Écrire 0 <= x <= 10 ne vérifie pas l’intervalle attendu.'],
      ['Stratégie', 'Lister les cas, tester les bornes et vérifier que chaque branche est atteignable. Ordonner les tests du plus spécifique au plus général.']
    ],
    exercises: [
      ['q', 'Que vaut 5 > 3 ?', ['0', '1', '5'], 1, 'Une comparaison vraie produit la valeur entière 1.'],
      ['q', 'Quel opérateur compare deux valeurs ?', ['=', '==', '+='], 1, '== compare ; = affecte.'],
      ['q', 'Quelle condition teste 0 ≤ x ≤ 10 ?', ['0 <= x <= 10', '0 <= x && x <= 10', 'x == 0 || 10'], 1, 'Il faut comparer x séparément aux deux bornes.'],
      ['q', 'Que vaut !(4 == 4) ?', ['0', '1', '4'], 0, '4 == 4 vaut 1 ; sa négation vaut 0.'],
      ['q', 'Dans b != 0 && a / b > 2, que se passe-t-il si b vaut 0 ?', ['La division est évaluée', 'Le second terme n’est pas évalué', 'La condition vaut 1'], 1, '&& court-circuite : la division est évitée.'],
      ['q', 'Pour distinguer les notes ≥ 16 de celles ≥ 10, quel test placer en premier ?', ['note >= 10', 'note >= 16', 'note >= 0'], 1, 'Tester la borne la plus haute d’abord évite de masquer le cas ≥ 16.'],
      ['code', 'Pair ou impair', 'Lis un entier et affiche pair ou impair.', '#include <stdio.h>\nint main(void) {\n    int n;\n    if (scanf("%d", &n) == 1)\n        printf(n % 2 == 0 ? "pair\\n" : "impair\\n");\n    return 0;\n}', '7\n'],
      ['code', 'Signe', 'Lis un entier et indique s’il est négatif, nul ou positif.', '#include <stdio.h>\nint main(void) {\n    int n;\n    if (scanf("%d", &n) != 1) return 1;\n    if (n < 0) printf("negatif\\n");\n    else if (n == 0) printf("nul\\n");\n    else printf("positif\\n");\n    return 0;\n}', '0\n'],
      ['code', 'Maximum de trois', 'Lis trois entiers et affiche le plus grand.', '#include <stdio.h>\nint main(void) {\n    int a, b, c;\n    if (scanf("%d%d%d", &a, &b, &c) != 3) return 1;\n    int max = a;\n    if (b > max) max = b;\n    if (c > max) max = c;\n    printf("%d\\n", max);\n    return 0;\n}', '5 9 2\n'],
      ['code', 'Année bissextile', 'Lis une année positive : elle est bissextile si divisible par 400, ou par 4 mais pas par 100.', '#include <stdio.h>\nint main(void) {\n    int annee;\n    if (scanf("%d", &annee) != 1 || annee <= 0) return 1;\n    if (annee % 400 == 0 || (annee % 4 == 0 && annee % 100 != 0))\n        printf("bissextile\\n");\n    else printf("ordinaire\\n");\n    return 0;\n}', '2000\n']
    ]
  },
  {
    synthesis: [
      ['for et while', 'for (initialisation; condition; mise à jour) répète un bloc tant que la condition est vraie. while (condition) teste avant chaque passage.'],
      ['do while', 'do { ... } while (condition); teste après le bloc : le corps s’exécute au moins une fois.'],
      ['Bornes', 'Pour parcourir 0 à n-1, écrire for (int i = 0; i < n; i++). Vérifier premier passage, dernier passage et nombre de tours.'],
      ['Accumuler', 'Initialiser somme à 0 pour additionner, produit à 1 pour multiplier. Un accumulateur garde le résultat partiel entre les tours.'],
      ['Terminaison', 'Une boucle doit progresser vers une condition fausse. Un invariant décrit une propriété vraie avant et après chaque tour ; il aide à justifier le résultat.']
    ],
    exercises: [
      ['q', 'Combien de passages : for (int i=0; i<3; i++) ?', ['2', '3', '4'], 1, 'i vaut 0, 1 puis 2 : trois passages.'],
      ['q', 'Combien de passages si while reçoit dès le départ une condition fausse ?', ['0', '1', 'Toujours 2'], 0, 'while teste avant le corps.'],
      ['q', 'Quelle boucle exécute son corps au moins une fois ?', ['while', 'do while', 'for'], 1, 'do while teste la condition après le corps.'],
      ['q', 'Quel est le résultat de somme=0; for(i=1;i<=3;i++) somme+=i; ?', ['3', '6', '10'], 1, 'On additionne 1 + 2 + 3 = 6.'],
      ['q', 'Dans for(i=0;i<5;i++), quelle est la dernière valeur de i dans le corps ?', ['3', '4', '5'], 1, 'La condition i < 5 exclut 5.'],
      ['q', 'Pourquoi while (i < 10) { i--; } ne termine-t-elle pas normalement si i vaut 0 ?', ['i se rapproche de 10', 'i s’éloigne de 10', 'La condition est fausse dès le départ'], 1, 'i décroît ; sans dépassement, elle ne devient pas supérieure ou égale à 10.'],
      ['code', 'Compter', 'Affiche les entiers de 1 à 5 avec une boucle for.', '#include <stdio.h>\nint main(void) {\n    for (int i = 1; i <= 5; i++) printf("%d\\n", i);\n    return 0;\n}'],
      ['code', 'Somme', 'Lis n entre 0 et 1000, puis affiche la somme de 1 à n avec while.', '#include <stdio.h>\nint main(void) {\n    int n, i = 1, somme = 0;\n    if (scanf("%d", &n) != 1 || n < 0 || n > 1000) return 1;\n    while (i <= n) { somme += i; i++; }\n    printf("%d\\n", somme);\n    return 0;\n}', '10\n'],
      ['code', 'Factorielle', 'Lis n entre 0 et 10 et calcule n! avec une boucle.', '#include <stdio.h>\nint main(void) {\n    int n, produit = 1;\n    if (scanf("%d", &n) != 1 || n < 0 || n > 10) return 1;\n    for (int i = 2; i <= n; i++) produit *= i;\n    printf("%d\\n", produit);\n    return 0;\n}', '5\n'],
      ['code', 'Compter les diviseurs', 'Lis un entier de 1 à 10000 et compte ses diviseurs positifs.', '#include <stdio.h>\nint main(void) {\n    int n, count = 0;\n    if (scanf("%d", &n) != 1 || n < 1 || n > 10000) return 1;\n    for (int i = 1; i <= n; i++) if (n % i == 0) count++;\n    printf("%d\\n", count);\n    return 0;\n}', '12\n']
    ]
  },
  {
    synthesis: [
      ['Définition', 'Une fonction possède un type de retour, un nom et des paramètres : int carre(int x) { return x * x; }. Son prototype informe le compilateur de sa signature.'],
      ['Appel et retour', 'Un appel évalue les arguments, transmet leurs valeurs aux paramètres et poursuit après le retour. En C, les arguments sont passés par valeur, y compris les pointeurs.'],
      ['Portée et durée de vie', 'Une variable locale automatique est accessible dans son bloc et sa durée de vie se termine en quittant ce bloc. Deux appels récursifs ont des variables locales distinctes.'],
      ['Pile d’appels', 'Dans le modèle courant, chaque appel suspend le précédent et crée un cadre d’appel. Au retour, le cadre courant disparaît ; le langage C ne garantit pas une organisation physique précise.'],
      ['Récursivité', 'Une fonction récursive s’appelle elle-même. Définir un cas de base et une progression vers celui-ci ; trop d’appels peuvent épuiser la mémoire de pile.']
    ],
    exercises: [
      ['q', 'Quel mot-clé renvoie une valeur depuis une fonction ?', ['return', 'break', 'include'], 0, 'return termine la fonction et transmet sa valeur de retour.'],
      ['q', 'Une modification de paramètre int modifie-t-elle directement la variable de l’appelant ?', ['Oui', 'Non', 'Seulement si elle vaut 0'], 1, 'Le paramètre reçoit une copie de la valeur.'],
      ['q', 'Que vaut carre(4) si carre(x) renvoie x*x ?', ['8', '16', '4'], 1, '4 × 4 vaut 16.'],
      ['q', 'Après le retour, une variable locale automatique existe-t-elle encore ?', ['Oui, toujours', 'Non, sa durée de vie est terminée', 'Elle devient globale'], 1, 'Sa durée de vie se termine à la sortie de son bloc.'],
      ['q', 'À quoi sert le cas de base d’une fonction récursive ?', ['À arrêter les appels récursifs', 'À afficher une erreur', 'À déclarer un pointeur'], 0, 'Il fournit une réponse sans nouvel appel récursif.'],
      ['q', 'Dans f(3) = 3 + f(2), f(2) = 2 + f(1) et f(1) = 1, combien vaut f(3) ?', ['3', '5', '6'], 2, 'On dépile : f(1)=1, f(2)=3, puis f(3)=6.'],
      ['code', 'Carré', 'Écris une fonction carre puis affiche carre(6).', '#include <stdio.h>\nint carre(int x) { return x * x; }\nint main(void) { printf("%d\\n", carre(6)); return 0; }'],
      ['code', 'Maximum', 'Écris une fonction max2 qui renvoie le maximum de deux entiers.', '#include <stdio.h>\nint max2(int a, int b) { return a > b ? a : b; }\nint main(void) { printf("%d\\n", max2(4, 9)); return 0; }'],
      ['code', 'Passage par valeur', 'Écris une fonction qui ajoute 1 à son paramètre local ; montre que la variable de main reste inchangée.', '#include <stdio.h>\nvoid ajouter(int x) { x++; printf("%d\\n", x); }\nint main(void) { int n = 3; ajouter(n); printf("%d\\n", n); return 0; }'],
      ['code', 'Somme récursive', 'Écris une fonction récursive somme(n), pour n entre 0 et 100, qui renvoie 1 + … + n.', '#include <stdio.h>\nint somme(int n) { if (n == 0) return 0; return n + somme(n - 1); }\nint main(void) {\n    int n;\n    if (scanf("%d", &n) != 1 || n < 0 || n > 100) return 1;\n    printf("%d\\n", somme(n));\n    return 0;\n}', '5\n']
    ]
  },
  {
    synthesis: [
      ['Adresse et valeur', 'Si int n = 3;, &n est l’adresse de n. La déclaration int *p = &n crée un pointeur vers cet entier.'],
      ['Déréférencement', '*p désigne l’entier pointé si p est valide : *p = 4 modifie n. Dans une déclaration, * indique un type pointeur ; dans une expression, il déréférence.'],
      ['Passage à une fonction', 'Un argument pointeur est copié, mais il contient l’adresse du même objet : une fonction peut modifier cet objet via *p.'],
      ['Validité', 'Ne jamais déréférencer NULL, une adresse invalide ou un pointeur non initialisé. Ne pas retourner l’adresse d’une variable locale automatique dont la durée de vie se termine.'],
      ['Tableaux', 'Un tableau fournit souvent un pointeur vers son premier élément. Pour int t[3], t[i] et *(t+i) désignent le même élément pour i entre 0 et 2. Ne pas dépasser les bornes.']
    ],
    exercises: [
      ['q', 'Que produit &n si n est une variable int ?', ['Son adresse', 'Son double', 'Le caractère n'], 0, '&n produit un pointeur vers n.'],
      ['q', 'Si int n=3; int *p=&n;, que vaut *p ?', ['3', 'Une adresse', '0'], 0, '*p lit la valeur de n.'],
      ['q', 'Si p pointe sur n, quel effet a *p = 8; ?', ['n devient 8', 'p devient 8', 'n est supprimé'], 0, 'L’affectation modifie l’objet pointé.'],
      ['q', 'Peut-on déréférencer NULL ?', ['Oui, pour obtenir 0', 'Non', 'Seulement dans printf'], 1, 'Déréférencer NULL produit un comportement indéfini.'],
      ['q', 'Pourquoi ne faut-il pas retourner &x si x est une variable locale automatique ?', ['Sa durée de vie se termine au retour', 'x vaut toujours 0', 'Une fonction ne peut jamais renvoyer de pointeur'], 0, 'Le pointeur serait invalide une fois la fonction terminée.'],
      ['q', 'Pour int t[3]={4,5,6}, quelle expression désigne le deuxième élément ?', ['*(t+1)', '*(t+3)', '*t+1'], 0, 't+1 pointe sur t[1], dont la valeur est 5. *t+1 vaut aussi 5 ici, mais calcule 4+1 sans désigner cet élément.'],
      ['code', 'Modifier par adresse', 'Écris une fonction qui double un entier reçu par adresse.', '#include <stdio.h>\nvoid doubler(int *p) { *p *= 2; }\nint main(void) { int n = 4; doubler(&n); printf("%d\\n", n); return 0; }'],
      ['code', 'Échanger deux entiers', 'Écris une fonction echanger qui échange les valeurs de deux entiers via leurs adresses.', '#include <stdio.h>\nvoid echanger(int *a, int *b) { int tmp = *a; *a = *b; *b = tmp; }\nint main(void) { int x = 2, y = 7; echanger(&x, &y); printf("%d %d\\n", x, y); return 0; }'],
      ['code', 'Somme d’un tableau', 'Calcule la somme des éléments du tableau {2, 4, 6} avec un pointeur et une boucle.', '#include <stdio.h>\nint main(void) {\n    int t[] = {2, 4, 6}, somme = 0;\n    int *p = t;\n    for (int i = 0; i < 3; i++) somme += *(p + i);\n    printf("%d\\n", somme);\n    return 0;\n}'],
      ['code', 'Deux résultats', 'Écris une fonction qui reçoit deux entiers et place leur somme et leur différence dans deux variables de l’appelant.', '#include <stdio.h>\nvoid calculer(int a, int b, int *somme, int *difference) {\n    *somme = a + b;\n    *difference = a - b;\n}\nint main(void) {\n    int s, d;\n    calculer(8, 3, &s, &d);\n    printf("%d %d\\n", s, d);\n    return 0;\n}']
    ]
  }
];
