'use strict';

const mp2iOcamlAdvancedQuiz = [
  {
    topic: 'Portée lexicale',
    question: 'Que produit ce programme OCaml ?',
    code: 'let x = 2\nlet f y = x + y\nlet x = 10\nlet () = Printf.printf "%d\\n" (f 3)',
    choices: ['13', '5', 'Une erreur de type'], answer: 1,
    explanation: 'f capture la première liaison de x, qui vaut 2. La seconde liaison masque le nom ensuite, sans modifier la fermeture.'
  },
  {
    topic: 'Inférence de types',
    question: 'Quel est le type le plus général de cette fonction ?',
    code: 'let appliquer f x = f (f x)',
    choices: ["('a -> 'b) -> 'a -> 'b", "'a -> 'a", "('a -> 'a) -> 'a -> 'a"], answer: 2,
    explanation: 'Le résultat de f x est redonné à f : entrée et sortie de f doivent avoir le même type.'
  },
  {
    topic: 'Application partielle',
    question: 'Que produit ce programme ?',
    code: 'let soustraire a b = a - b\nlet retirer_de_10 = soustraire 10\nlet () = Printf.printf "%d\\n" (retirer_de_10 3)',
    choices: ['7', '-7', '13'], answer: 0,
    explanation: 'soustraire 10 fixe le premier argument : retirer_de_10 3 calcule 10 - 3.'
  },
  {
    topic: 'Récursion et pile',
    question: 'Quelle valeur est affichée ?',
    code: 'let rec f n =\n  if n = 0 then 1 else n * f (n - 1) + 1\nlet () = Printf.printf "%d\\n" (f 3)',
    choices: ['10', '13', '16'], answer: 2,
    explanation: 'f 0 = 1, f 1 = 2, f 2 = 5, puis f 3 = 16. Chaque appel attend le résultat suivant avant de terminer son calcul.'
  },
  {
    topic: 'Filtrage de listes',
    question: 'Que produit ce programme ?',
    code: 'let rec f l = match l with\n  | [] -> 0\n  | [_] -> 1\n  | _ :: _ :: suite -> 1 + f suite\nlet () = Printf.printf "%d\\n" (f [1; 2; 3; 4; 5])',
    choices: ['3', '2', '5'], answer: 0,
    explanation: 'Chaque appel non terminal retire deux éléments. Il reste successivement 5, 3 puis 1 élément : le résultat est 1 + 1 + 1.'
  },
  {
    topic: 'Listes et types',
    question: 'Que se passe-t-il lors du typage de cette expression ?',
    code: '[1; 2] :: [3; 4]',
    choices: ['Elle vaut [1; 2; 3; 4]', 'Elle est refusée car les types ne correspondent pas', 'Elle vaut [[1; 2]; [3; 4]]'], answer: 1,
    explanation: ':: attend une tête de type α et une queue de type α list. Ici la tête est int list mais les éléments de la queue sont int. Pour concaténer, utilise @.'
  },
  {
    topic: 'Références et alias',
    question: 'Quelle valeur est affichée ?',
    code: 'let a = ref 2\nlet b = a\nlet () = b := !b + 3; Printf.printf "%d\\n" !a',
    choices: ['2', '3', '5'], answer: 2,
    explanation: 'a et b désignent la même référence : modifier son contenu via b le rend visible via a.'
  },
  {
    topic: 'List.fold_left',
    question: 'Que produit cette expression ?',
    code: 'let resultat = List.fold_left (fun acc x -> acc - x) 10 [1; 2; 3]\nlet () = Printf.printf "%d\\n" resultat',
    choices: ['4', '8', '-4'], answer: 0,
    explanation: 'fold_left accumule de gauche à droite : ((10 - 1) - 2) - 3 = 4.'
  },
  {
    topic: 'Cas limites et exceptions',
    question: 'Quelle affirmation est correcte pour cet appel ?',
    code: 'let premier = function x :: _ -> x\nlet () = Printf.printf "%d\\n" (premier [])',
    choices: ['Il affiche 0', 'Le filtrage non exhaustif provoque une exception à l’exécution', 'Le compilateur complète automatiquement le cas []'], answer: 1,
    explanation: 'Le motif ne couvre pas [] : le compilateur peut émettre un avertissement et l’appel lève Match_failure à l’exécution.'
  },
  {
    topic: 'Récursion terminale',
    question: 'Quel appel est en position terminale dans cette fonction ?',
    code: 'let somme n =\n  let rec boucle i acc =\n    if i = 0 then acc else boucle (i - 1) (acc + i)\n  in boucle n 0',
    choices: ['acc + i', 'i - 1', 'boucle (i - 1) (acc + i)'], answer: 2,
    explanation: 'Après le retour de cet appel récursif, il ne reste aucun calcul à effectuer dans la branche ; les arguments sont évalués avant l’appel.'
  }
];

const mp2iOcamlLessons = [
  {
    title: '1. Premières expressions',
    explanation: 'En OCaml, une expression produit une valeur. Une liaison let donne un nom à une valeur ; print_endline affiche une chaîne.',
    code: 'let message = "Bonjour MP2I"\nlet () = print_endline message',
    question: 'Que fait let message = "Bonjour" ?',
    choices: ['Il associe un nom à une valeur', 'Il répète une instruction', 'Il lit une entrée'], answer: 0,
    feedback: 'let associe ici le nom message à une chaîne.',
    challenge: 'Affiche ton prénom sur une ligne.',
    solution: 'let () = print_endline "Lina"'
  },
  {
    title: '2. Types et opérateurs',
    explanation: 'OCaml déduit les types statiquement. Les opérations sur les entiers (+, /) et les flottants (+., /.) utilisent des opérateurs distincts.',
    code: 'let quotient = 7 / 2\nlet reel = 7.0 /. 2.0\nlet () = Printf.printf "%d et %.1f\\n" quotient reel',
    question: 'Quelle est la valeur de 7 / 2 ?', choices: ['3', '3.5', '4'], answer: 0,
    feedback: 'La division entre entiers tronque vers zéro ; /. s’utilise avec des flottants.',
    challenge: 'Calcule le quotient entier et flottant de 9 par 4.',
    solution: 'let () = Printf.printf "%d %.2f\\n" (9 / 4) (9.0 /. 4.0)'
  },
  {
    title: '3. Conditions et fonctions',
    explanation: 'if ... then ... else est une expression. Une fonction se définit avec let nom paramètre = expression ; les branches doivent avoir des types compatibles.',
    code: 'let appreciation note =\n  if note >= 10 then "Admis" else "À revoir"\n\nlet () = print_endline (appreciation 12)',
    question: 'Quel est le type du résultat de appreciation ?', choices: ['int', 'string', 'bool'], answer: 1,
    feedback: 'Les deux branches produisent une chaîne : la fonction renvoie donc une string.',
    challenge: 'Ajoute une appréciation « Très bien » à partir de 16.',
    solution: 'let appreciation note =\n  if note >= 16 then "Très bien"\n  else if note >= 10 then "Admis"\n  else "À revoir"\nlet () = print_endline (appreciation 17)'
  },
  {
    title: '4. Récursivité et pile d’appels',
    explanation: 'Une fonction récursive se définit avec let rec. Elle doit disposer d’un cas de base et progresser vers lui ; chaque appel non terminal attend le résultat de l’appel suivant.',
    code: 'let rec somme n =\n  if n <= 0 then 0 else n + somme (n - 1)\n\nlet () = Printf.printf "%d\\n" (somme 4)',
    question: 'Quel est le cas de base de somme ?', choices: ['n <= 0', 'n + somme (n - 1)', 'somme 4'], answer: 0,
    feedback: 'Lorsque n <= 0, la fonction renvoie 0 sans nouvel appel.',
    challenge: 'Écris une fonction récursive factorielle pour les entiers naturels.',
    solution: 'let rec factorielle n =\n  if n <= 1 then 1 else n * factorielle (n - 1)\nlet () = Printf.printf "%d\\n" (factorielle 5)'
  },
  {
    title: '5. Listes et filtrage',
    explanation: 'Une liste contient des éléments de même type. Le filtrage avec match distingue notamment la liste vide [] et une tête suivie d’une queue avec x :: xs.',
    code: 'let rec somme liste =\n  match liste with\n  | [] -> 0\n  | x :: suite -> x + somme suite\n\nlet () = Printf.printf "%d\\n" (somme [1; 2; 3])',
    question: 'Dans x :: suite, que représente x ?', choices: ['La tête de la liste', 'La longueur', 'La liste vide'], answer: 0,
    feedback: 'x est le premier élément et suite est la liste des éléments restants.',
    challenge: 'Calcule récursivement la longueur d’une liste.',
    solution: 'let rec longueur liste =\n  match liste with\n  | [] -> 0\n  | _ :: suite -> 1 + longueur suite\nlet () = Printf.printf "%d\\n" (longueur [2; 4; 6])'
  },
  {
    title: '6. Boucles, références et tableaux',
    explanation: 'OCaml permet aussi une programmation impérative : for et while répètent des actions, ref contient une valeur mutable et un tableau se modifie avec <-.',
    code: 'let somme = ref 0\nlet () =\n  for i = 1 to 4 do\n    somme := !somme + i\n  done;\n  Printf.printf "%d\\n" !somme',
    question: 'Que signifie !somme ?', choices: ['Lire la valeur de la référence', 'Créer une liste', 'Arrêter la boucle'], answer: 0,
    feedback: '! lit une référence ; := modifie son contenu.',
    challenge: 'Calcule la somme de 1 à 10 avec une boucle for.',
    solution: 'let somme = ref 0\nlet () =\n  for i = 1 to 10 do somme := !somme + i done;\n  Printf.printf "%d\\n" !somme'
  }
];

const mp2iOcamlCurriculum = [
  {
    synthesis: [
      ['Expression', 'Une expression est évaluée pour obtenir une valeur. Les parenthèses rendent l’ordre de calcul explicite.'],
      ['Liaisons', 'let nom = expression associe un nom à une valeur. Une nouvelle liaison de même nom masque l’ancienne sans la modifier.'],
      ['Affichage', 'print_endline affiche une chaîne suivie d’un saut de ligne. Printf.printf permet un affichage formaté.'],
      ['Programme et toplevel', 'Un fichier peut contenir plusieurs définitions. Le toplevel affiche aussi les types et valeurs qu’il déduit.'],
      ['Méthode', 'Prévois le résultat avant l’exécution et lis le premier message d’erreur si le programme ne fonctionne pas.']
    ],
    exercises: [
      ['q', 'Que vaut 2 + 3 * 4 ?', ['14', '20', '24'], 0, 'La multiplication est prioritaire : 2 + 12 = 14.'],
      ['q', 'Quelle instruction affiche une chaîne ?', ['print_endline "Salut"', 'print_endline 3', 'let print ='], 0, 'print_endline attend une string.'],
      ['q', 'Que fait let x = 5 ?', ['Associe x à 5', 'Lit cinq nombres', 'Répète cinq fois'], 0, 'x désigne la valeur entière 5.'],
      ['q', 'Quel est le type de "MP2I" ?', ['string', 'int', 'bool'], 0, 'Les guillemets délimitent une chaîne.'],
      ['q', 'Que vaut (2 + 3) * 4 ?', ['14', '20', '9'], 1, 'Les parenthèses imposent 5 * 4.'],
      ['q', 'Avec let x = 1 puis let x = 2, que vaut le dernier x ?', ['1', '2', '3'], 1, 'La seconde liaison masque la première.'],
      ['code', 'Dire bonjour', 'Affiche Bonjour puis MP2I sur deux lignes.', 'let () =\n  print_endline "Bonjour";\n  print_endline "MP2I"'],
      ['code', 'Une liaison', 'Associe 12 à n et affiche sa valeur.', 'let n = 12\nlet () = Printf.printf "%d\\n" n'],
      ['code', 'Calcul parenthésé', 'Affiche le résultat de (4 + 5) * 2.', 'let () = Printf.printf "%d\\n" ((4 + 5) * 2)'],
      ['code', 'Lire un prénom', 'Lis une ligne puis affiche Bonjour suivi du prénom.', 'let () =\n  let nom = read_line () in\n  print_endline ("Bonjour " ^ nom)', 'Lina\n']
    ]
  },
  {
    synthesis: [
      ['Types de base', 'int désigne les entiers, float les flottants, bool les booléens, char les caractères et string les chaînes.'],
      ['Inférence', 'Le compilateur déduit les types à partir des usages et signale les opérations incompatibles.'],
      ['Opérateurs', '+, -, * et / opèrent sur des entiers ; +., -., *. et /. opèrent sur des flottants.'],
      ['Conversions', 'float_of_int convertit un entier en flottant ; int_of_float tronque vers zéro.'],
      ['Comparaison et logique', '= compare des valeurs ; <> signifie différent ; &&, || et not combinent des booléens.']
    ],
    exercises: [
      ['q', 'Quel type a true ?', ['bool', 'int', 'string'], 0, 'true est un booléen.'],
      ['q', 'Que vaut 7 / 2 ?', ['3', '3.5', '4'], 0, 'La division entière tronque vers zéro.'],
      ['q', 'Quel opérateur additionne des flottants ?', ['+.', '+', '^'], 0, '+. prend deux flottants.'],
      ['q', 'Quel est le type de \'a\' ?', ['char', 'string', 'bool'], 0, 'Les apostrophes délimitent un caractère.'],
      ['q', 'Que vaut 3 <> 4 ?', ['true', 'false', '7'], 0, '<> teste la différence.'],
      ['q', 'Pourquoi 1 + 2.0 échoue-t-il ?', ['Types incompatibles', 'Il manque une boucle', '1 est une chaîne'], 0, '+ attend deux int.'],
      ['code', 'Reste', 'Affiche le reste de 17 divisé par 5.', 'let () = Printf.printf "%d\\n" (17 mod 5)'],
      ['code', 'Moyenne', 'Affiche la moyenne flottante de 12 et 15.', 'let moyenne = (12.0 +. 15.0) /. 2.0\nlet () = Printf.printf "%.1f\\n" moyenne'],
      ['code', 'Conversion', 'Convertis 7 en flottant et divise-le par 2.0.', 'let resultat = float_of_int 7 /. 2.0\nlet () = Printf.printf "%.1f\\n" resultat'],
      ['code', 'Intervalle', 'Affiche si 12 est compris entre 10 et 20 inclus.', 'let n = 12\nlet () = Printf.printf "%b\\n" (n >= 10 && n <= 20)']
    ]
  },
  {
    synthesis: [
      ['Définition', 'let carre x = x * x définit une fonction. Son application s’écrit carre 3, sans virgule.'],
      ['Condition', 'if condition then valeur1 else valeur2 produit une valeur ; les deux branches doivent être de même type.'],
      ['Portée', 'let x = valeur in expression crée une liaison locale disponible dans expression.'],
      ['Plusieurs paramètres', 'let addition a b = a + b définit une fonction de deux arguments, appliquée par addition 2 3.'],
      ['Tests', 'Teste les cas limites : égalité au seuil, valeurs négatives et zéro si nécessaire.']
    ],
    exercises: [
      ['q', 'Comment appelle-t-on carre avec 3 ?', ['carre 3', 'carre, 3', 'carre = 3'], 0, 'L’application s’écrit par juxtaposition.'],
      ['q', 'Que vaut if 4 > 3 then 1 else 0 ?', ['1', '0', 'true'], 0, 'La condition est vraie, donc la première branche est choisie.'],
      ['q', 'Quel type doit avoir la condition de if ?', ['bool', 'int', 'string'], 0, 'La condition doit être un booléen.'],
      ['q', 'Que vaut let x = 3 in x + 2 ?', ['5', '3', '2'], 0, 'x vaut 3 dans l’expression après in.'],
      ['q', 'Que renvoie let double x = 2 * x pour double 4 ?', ['8', '6', '16'], 0, '2 * 4 = 8.'],
      ['q', 'Pourquoi if true then 1 else "non" est-il refusé ?', ['Branches de types différents', 'Condition entière', 'Nom absent'], 0, 'Les deux branches doivent avoir le même type.'],
      ['code', 'Carré', 'Définis carre et affiche le carré de 6.', 'let carre x = x * x\nlet () = Printf.printf "%d\\n" (carre 6)'],
      ['code', 'Pair ou impair', 'Affiche Pair si 8 est pair, sinon Impair.', 'let parite n = if n mod 2 = 0 then "Pair" else "Impair"\nlet () = print_endline (parite 8)'],
      ['code', 'Maximum', 'Définis une fonction maximum de deux entiers et teste-la avec 3 et 7.', 'let maximum a b = if a >= b then a else b\nlet () = Printf.printf "%d\\n" (maximum 3 7)'],
      ['code', 'Trois mentions', 'Affiche Très bien dès 16, Admis dès 10 et À revoir sinon ; teste avec 16.', 'let mention n =\n  if n >= 16 then "Très bien" else if n >= 10 then "Admis" else "À revoir"\nlet () = print_endline (mention 16)']
    ]
  },
  {
    synthesis: [
      ['Définition récursive', 'let rec permet à une fonction de s’appeler elle-même.'],
      ['Cas de base', 'Il fournit une réponse sans nouvel appel et garantit l’arrêt lorsque chaque étape s’en rapproche.'],
      ['Pile', 'Dans n + somme (n - 1), chaque appel attend le retour du suivant avant d’additionner.'],
      ['Domaine', 'Précise les entrées acceptées, par exemple n entier naturel pour une factorielle.'],
      ['Accumulateur', 'Une fonction auxiliaire peut conserver un résultat partiel et effectuer son appel récursif en dernière opération.']
    ],
    exercises: [
      ['q', 'Quel mot permet une définition récursive ?', ['rec', 'while', 'match'], 0, 'On écrit let rec nom ....'],
      ['q', 'Que vaut somme 3 si somme n = 0 pour n <= 0, sinon n + somme (n-1) ?', ['6', '3', '9'], 0, '3 + 2 + 1 + 0 = 6.'],
      ['q', 'À quoi sert le cas de base ?', ['Arrêter les appels', 'Afficher toujours 0', 'Créer un tableau'], 0, 'Il fournit une réponse sans nouvel appel.'],
      ['q', 'Que vaut 0! ?', ['1', '0', 'Indéfini'], 0, 'Par convention 0! vaut 1.'],
      ['q', 'Dans f n = f n, que se passe-t-il pour f 1 ?', ['Les appels ne progressent pas', 'Le résultat est 1', 'Le résultat est 0'], 0, 'Sans progression ni base, la récursion ne termine pas normalement.'],
      ['q', 'Que garde un appel non terminal dans le modèle de pile ?', ['Son travail à finir', 'Tous les fichiers', 'Uniquement le code source'], 0, 'Il attend le résultat de l’appel suivant pour finir son calcul.'],
      ['code', 'Compte à rebours', 'Affiche les entiers de 3 à 1 avec une fonction récursive.', 'let rec compte n =\n  if n > 0 then (Printf.printf "%d\\n" n; compte (n - 1))\nlet () = compte 3'],
      ['code', 'Somme', 'Calcule récursivement la somme des entiers de 1 à 5.', 'let rec somme n = if n <= 0 then 0 else n + somme (n - 1)\nlet () = Printf.printf "%d\\n" (somme 5)'],
      ['code', 'Factorielle', 'Calcule récursivement 5! pour n naturel.', 'let rec fact n = if n <= 1 then 1 else n * fact (n - 1)\nlet () = Printf.printf "%d\\n" (fact 5)'],
      ['code', 'Somme avec accumulateur', 'Calcule la somme de 1 à 10 avec un accumulateur récursif.', 'let somme n =\n  let rec boucle i acc =\n    if i <= 0 then acc else boucle (i - 1) (acc + i)\n  in boucle n 0\nlet () = Printf.printf "%d\\n" (somme 10)']
    ]
  },
  {
    synthesis: [
      ['Listes', '[1; 2; 3] est une liste d’entiers ; [] est la liste vide et :: ajoute un élément en tête.'],
      ['Types', 'Tous les éléments d’une liste ont le même type ; une liste est immuable.'],
      ['Filtrage', 'match l with | [] -> ... | x :: xs -> ... distingue les cas vide et non vide.'],
      ['Récursion', 'On traite la tête puis on rappelle la fonction sur la queue, jusqu’à la liste vide.'],
      ['Bibliothèque', 'List.map transforme les éléments ; List.length calcule la longueur.']
    ],
    exercises: [
      ['q', 'Quelle notation représente une liste vide ?', ['[]', '()', '{}'], 0, '[] est la liste vide.'],
      ['q', 'Que vaut 1 :: [2; 3] ?', ['[1; 2; 3]', '[2; 3; 1]', '[1; [2; 3]]'], 0, ':: ajoute un élément en tête.'],
      ['q', 'Quelle est la tête de [4; 5] ?', ['4', '5', '[]'], 0, 'La tête est le premier élément.'],
      ['q', 'Quelle est la queue de [4; 5] ?', ['[5]', '5', '[4]'], 0, 'La queue est elle-même une liste.'],
      ['q', 'Quel mot commence un filtrage ?', ['match', 'for', 'ref'], 0, 'match compare une valeur à des motifs.'],
      ['q', 'Pourquoi traiter [] dans une récursion sur liste ?', ['Pour terminer au cas vide', 'Pour modifier la liste', 'Pour lire une entrée'], 0, 'Le cas vide est le cas de base.'],
      ['code', 'Longueur', 'Calcule récursivement la longueur de [1; 2; 3].', 'let rec longueur l = match l with [] -> 0 | _ :: suite -> 1 + longueur suite\nlet () = Printf.printf "%d\\n" (longueur [1; 2; 3])'],
      ['code', 'Somme des éléments', 'Calcule la somme des éléments de [2; 4; 6].', 'let rec somme l = match l with [] -> 0 | x :: suite -> x + somme suite\nlet () = Printf.printf "%d\\n" (somme [2; 4; 6])'],
      ['code', 'Doubler', 'Avec List.map, double chaque élément de [1; 2; 3] et affiche-les.', 'let doubles = List.map (fun x -> 2 * x) [1; 2; 3]\nlet () = List.iter (Printf.printf "%d\\n") doubles'],
      ['code', 'Présence', 'Écris une fonction récursive qui cherche une valeur dans une liste et teste 3 dans [1; 2].', 'let rec contient n l =\n  match l with [] -> false | x :: suite -> x = n || contient n suite\nlet () = Printf.printf "%b\\n" (contient 3 [1; 2])']
    ]
  },
  {
    synthesis: [
      ['Références', 'ref 0 crée une référence contenant 0 ; !r lit son contenu et r := valeur le remplace.'],
      ['Boucle for', 'for i = a to b do ... done parcourt les bornes incluses si a <= b.'],
      ['Boucle while', 'while condition do ... done répète tant que la condition est vraie ; prévois une modification qui permet l’arrêt.'],
      ['Tableaux', '[|1; 2|] crée un tableau mutable ; t.(0) lit son premier élément et t.(0) <- 5 le modifie.'],
      ['Attention', 'Un indice de tableau commence à 0 ; un accès hors limites provoque une exception.']
    ],
    exercises: [
      ['q', 'Comment lire une référence r ?', ['!r', 'r :=', 'r.(0)'], 0, '!r lit le contenu.'],
      ['q', 'Comment modifier une référence r ?', ['r := 2', 'r = 2', '!r = 2'], 0, ':= affecte une nouvelle valeur.'],
      ['q', 'Combien de fois for i = 1 to 3 s’exécute-t-il ?', ['3', '2', '4'], 0, 'Les bornes 1 et 3 sont incluses.'],
      ['q', 'Quel est le premier indice d’un tableau ?', ['0', '1', '-1'], 0, 'Les indices commencent à zéro.'],
      ['q', 'Comment modifier le premier élément du tableau t ?', ['t.(0) <- 5', 't.(0) = 5', 't := 5'], 0, '<- modifie une case de tableau.'],
      ['q', 'Pourquoi une boucle while peut-elle ne pas terminer ?', ['Sa condition reste vraie', 'Elle contient done', 'Elle utilise un booléen'], 0, 'Il faut que l’état évolue vers une condition fausse.'],
      ['code', 'Compter', 'Affiche les nombres de 1 à 4 avec for.', 'let () = for i = 1 to 4 do Printf.printf "%d\\n" i done'],
      ['code', 'Somme impérative', 'Additionne les entiers de 1 à 5 avec une référence.', 'let somme = ref 0\nlet () =\n  for i = 1 to 5 do somme := !somme + i done;\n  Printf.printf "%d\\n" !somme'],
      ['code', 'Boucle while', 'Affiche 3, 2 et 1 avec while.', 'let i = ref 3\nlet () =\n  while !i > 0 do\n    Printf.printf "%d\\n" !i;\n    i := !i - 1\n  done'],
      ['code', 'Tableau', 'Remplace la deuxième case de [|2; 4; 6|] par 9 et affiche les cases.', 'let t = [|2; 4; 6|]\nlet () =\n  t.(1) <- 9;\n  Array.iter (Printf.printf "%d\\n") t']
    ]
  }
];
