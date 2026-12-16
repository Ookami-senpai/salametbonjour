'use strict';

const mp2iAnalysis = {
  c: [
    {
      title: 'La plus longue séquence positive',
      summary: 'Boucles, invariants, indices et gestion des égalités dans un tableau.',
      code: `#include <stdio.h>

int main(void) {
    int valeurs[] = {3, 0, 4, 5, 6, -2, 7, 8, 9, 0};
    int n = (int)(sizeof valeurs / sizeof valeurs[0]);
    int debut = 0, longueur = 0;
    int meilleur_debut = 0, meilleure_longueur = 0;

    for (int i = 0; i < n; i++) {
        if (valeurs[i] > 0) {
            if (longueur == 0) debut = i;
            longueur++;
            if (longueur > meilleure_longueur) {
                meilleur_debut = debut;
                meilleure_longueur = longueur;
            }
        } else {
            longueur = 0;
        }
    }

    int somme = 0;
    for (int i = meilleur_debut;
         i < meilleur_debut + meilleure_longueur; i++) {
        somme += valeurs[i];
    }
    printf("%d %d %d\\n", meilleur_debut, meilleure_longueur, somme);
    return 0;
}`,
      steps: [
        { title: 'Repérer les rôles', lines: [4, 7], question: 'Que mémorisent debut et longueur pendant le parcours ?', choices: ['Le début et la longueur de la séquence positive en cours', 'La somme et la longueur du tableau', 'Le début et la longueur de la meilleure séquence seulement'], answer: 0, hint: 'Compare ces deux variables à meilleur_debut et meilleure_longueur.', explanation: 'debut et longueur décrivent la séquence en cours ; les deux variables meilleur_* conservent la meilleure séquence rencontrée.' },
        { title: 'Suivre la première rupture', lines: [9, 19], question: 'Juste après le traitement de i = 1, que vaut longueur ?', choices: ['1', '0', '2'], answer: 1, hint: 'valeurs[1] vaut 0, donc quelle branche est exécutée ?', explanation: '0 n’est pas strictement positif : la branche else remet longueur à 0. debut n’est pas remis à zéro, mais sera réinitialisé au prochain élément positif.' },
        { title: 'Comparer les deux séquences', lines: [10, 16], question: 'Que valent meilleur_debut et meilleure_longueur à la fin de la boucle ?', choices: ['6 et 3', '2 et 3', '0 et 1'], answer: 1, hint: 'Deux séquences ont longueur 3 : observe le test strict >.', explanation: 'Les séquences [4, 5, 6] et [7, 8, 9] ont chacune longueur 3. Le test strict conserve la première, qui commence à l’indice 2.' },
        { title: 'Prédire la sortie', lines: [22, 27], question: 'Quelle est la ligne affichée ?', choices: ['2 3 15', '6 3 24', '2 3 24'], answer: 0, hint: 'Additionne les éléments aux indices 2, 3 et 4.', explanation: 'La première meilleure séquence est [4, 5, 6] : son début est 2, sa longueur 3 et sa somme 15.' },
        { title: 'Imaginer une modification', lines: [13, 16], question: 'Si > devient >= dans le test de mise à jour, que change-t-on pour cet exemple ?', choices: ['On retient la dernière séquence de longueur maximale', 'On additionne aussi les zéros', 'On crée une boucle infinie'], answer: 0, hint: 'La deuxième séquence de longueur 3 serait-elle acceptée comme ex æquo ?', explanation: 'Avec >=, une égalité remplace le meilleur résultat précédent. On retient alors [7, 8, 9], début 6, longueur 3 et somme 24.' }
      ],
      output: '2 3 15\n'
    },
    {
      title: 'Filtrer en place puis additionner récursivement',
      summary: 'Pointeurs, mutation d’un tableau, invariant de boucle et pile d’appels.',
      code: `#include <stdio.h>

int garder_pairs_doubles(int *t, int n) {
    int ecriture = 0;
    for (int lecture = 0; lecture < n; lecture++) {
        int valeur = t[lecture];
        if (valeur % 2 == 0) {
            t[ecriture] = 2 * valeur;
            ecriture++;
        }
    }
    return ecriture;
}

int somme(const int *t, int n) {
    if (n == 0) return 0;
    return t[n - 1] + somme(t, n - 1);
}

int main(void) {
    int t[] = {8, 3, 6, 3, 2, 7, 4};
    int n = (int)(sizeof t / sizeof t[0]);
    int gardes = garder_pairs_doubles(t, n);

    printf("taille=%d somme=%d\\n", gardes, somme(t, gardes));
    for (int i = 0; i < gardes; i++) {
        printf("%d%s", t[i], i + 1 == gardes ? "\\n" : " ");
    }
    return 0;
}`,
      steps: [
        { title: 'Identifier les données partagées', lines: [3, 12], question: 'Pourquoi les modifications de t restent-elles visibles dans main ?', choices: ['La fonction reçoit l’adresse des éléments du tableau', 'Le tableau est recopié automatiquement au retour', 't est une variable globale'], answer: 0, hint: 'Le paramètre t est un pointeur ; que désigne t[ecriture] ?', explanation: 'Le pointeur reçu est une copie de l’adresse du premier élément, mais les cases modifiées appartiennent toujours au tableau de main.' },
        { title: 'Comprendre l’invariant', lines: [4, 10], question: 'Au début de chaque tour, que représente ecriture ?', choices: ['Le nombre de cases déjà conservées', 'La somme des valeurs déjà lues', 'Toujours la même valeur que lecture'], answer: 0, hint: 'Cette variable n’augmente que si la valeur est paire.', explanation: 'ecriture compte les valeurs paires déjà conservées. Elle ne dépasse jamais lecture, donc l’écriture n’écrase pas une case future avant sa lecture.' },
        { title: 'Tracer les premières itérations', lines: [5, 10], question: 'Après lecture des trois premières valeurs, que contient le début utile de t ?', choices: ['16, 12', '8, 6', '16, 6, 12'], answer: 0, hint: '8 et 6 sont pairs ; 3 est ignoré.', explanation: '8 devient 16 dans t[0] ; 3 est ignoré ; 6 devient 12 dans t[1]. ecriture vaut alors 2.' },
        { title: 'Déplier la pile', lines: [15, 17], question: 'Que calcule somme(t, 3) si les trois premières cases valent 16, 12 et 4 ?', choices: ['32', '28', '20'], answer: 0, hint: 'Déplie t[2] + somme(t, 2), puis continue jusqu’à n = 0.', explanation: 'somme(t, 3) = 4 + 12 + 16 + 0 = 32. Le cas n = 0 arrête les appels.' },
        { title: 'Conclure et distinguer le reste du tableau', lines: [20, 28], question: 'Que produit le programme complet ?', choices: ['taille=4 somme=40 puis 16 12 4 8', 'taille=7 somme=40 puis toutes les cases', 'taille=4 somme=20 puis 8 6 2 4'], answer: 0, hint: 'Seules les quatre premières cases après filtrage sont affichées et additionnées.', explanation: 'Les valeurs paires sont 8, 6, 2, 4 ; doublées, elles donnent 16, 12, 4, 8, de somme 40. Les cases restantes ne font pas partie du résultat utile.' }
      ],
      output: 'taille=4 somme=40\n16 12 4 8\n'
    }
  ],
  ocaml: [
    {
      title: 'Regrouper les valeurs consécutives',
      summary: 'Filtrage, récursivité terminale, accumulateurs et choix du meilleur groupe.',
      code: `let groupes liste =
  let rec boucle courant compte resultat reste =
    match reste with
    | [] ->
        List.rev ((courant, compte) :: resultat)
    | x :: suite when x = courant ->
        boucle courant (compte + 1) resultat suite
    | x :: suite ->
        boucle x 1 ((courant, compte) :: resultat) suite
  in
  match liste with
  | [] -> []
  | x :: suite -> boucle x 1 [] suite

let meilleur groupes =
  match groupes with
  | [] -> None
  | premier :: suite ->
      Some (List.fold_left
        (fun ((_, meilleur_n) as meilleur) ((_, n) as groupe) ->
          if n > meilleur_n then groupe else meilleur)
        premier suite)

let () =
  let valeurs = [3; 3; 1; 2; 2; 2; 4; 4] in
  match meilleur (groupes valeurs) with
  | None -> print_endline "vide"
  | Some (valeur, n) -> Printf.printf "%d %d\\n" valeur n`,
      steps: [
        { title: 'Décrire les paramètres', lines: [1, 3], question: 'Que représente compte dans boucle ?', choices: ['La longueur du groupe courant', 'Le nombre total de groupes déjà terminés', 'La somme de la liste'], answer: 0, hint: 'Observe le cas où x = courant.', explanation: 'courant est la valeur du groupe en cours et compte le nombre de fois consécutives où elle a été rencontrée.' },
        { title: 'Suivre une rupture', lines: [4, 9], question: 'Quand la valeur suivante diffère de courant, que se passe-t-il ?', choices: ['Le groupe terminé est ajouté à resultat et un nouveau groupe commence', 'Toute la liste est triée', 'Le groupe précédent est supprimé'], answer: 0, hint: 'Lis les nouveaux arguments de boucle à la ligne 9.', explanation: 'On ajoute (courant, compte) devant resultat, puis on repart avec x comme courant et 1 comme compte.' },
        { title: 'Comprendre List.rev', lines: [4, 9], question: 'Pourquoi appliquer List.rev lorsque reste est vide ?', choices: ['Les groupes terminés ont été ajoutés en tête, donc dans l’ordre inverse', 'Pour supprimer les groupes de longueur 1', 'Pour inverser les éléments à l’intérieur de chaque groupe'], answer: 0, hint: 'Trace resultat après les groupes de 3 puis de 1.', explanation: 'L’ajout en tête avec :: construit la liste des groupes à l’envers ; List.rev rétablit l’ordre initial.' },
        { title: 'Tracer les groupes', lines: [11, 13], question: 'Que vaut groupes [3; 3; 1; 2; 2; 2; 4; 4] ?', choices: ['[(3,2); (1,1); (2,3); (4,2)]', '[(3,2); (1,1); (2,2); (4,2)]', '[(1,1); (2,3); (3,2); (4,2)]'], answer: 0, hint: 'Ne trie pas les valeurs : compte seulement les occurrences voisines.', explanation: 'On obtient deux 3, un 1, trois 2 et deux 4, dans l’ordre du parcours.' },
        { title: 'Analyser le choix et la sortie', lines: [15, 28], question: 'Que s’affiche et que se passe-t-il en cas d’égalité des longueurs ?', choices: ['2 3 ; le premier groupe maximal est conservé', '2 3 ; le dernier groupe maximal est conservé', '3 2 ; le premier groupe est toujours choisi'], answer: 0, hint: 'Le test de fold_left utilise >, et non >=.', explanation: 'Le groupe (2,3) est le plus long. En cas d’égalité, le test strict garde le groupe précédent : c’est donc le premier maximum.' }
      ],
      output: '2 3\n'
    },
    {
      title: 'Partition stable et somme pondérée',
      summary: 'Accumulateurs, ordre des listes, List.fold_left et analyse des cas limites.',
      code: `let partition liste =
  let rec boucle reste pairs impairs =
    match reste with
    | [] -> (List.rev pairs, List.rev impairs)
    | x :: suite ->
        if x mod 2 = 0 then
          boucle suite (x :: pairs) impairs
        else
          boucle suite pairs (x :: impairs)
  in
  boucle liste [] []

let score liste =
  let (_, somme) =
    List.fold_left
      (fun (position, total) x ->
        (position + 1, total + position * x))
      (1, 0) liste
  in
  somme

let affiche liste =
  List.iter (fun x -> Printf.printf "%d " x) liste;
  print_newline ()

let () =
  let pairs, impairs = partition [5; 2; 6; 1; 8; 3; 4] in
  affiche pairs;
  affiche impairs;
  Printf.printf "score=%d\\n" (score pairs)`,
      steps: [
        { title: 'Trouver le cas de base', lines: [1, 4], question: 'Que renvoie partition [] ?', choices: ['([], [])', '[0]', 'Une exception'], answer: 0, hint: 'La première correspondance est le motif [].', explanation: 'Les deux accumulateurs commencent vides ; inverser chacun d’eux donne le couple ([], []).' },
        { title: 'Suivre les accumulateurs', lines: [5, 11], question: 'Après avoir lu 5, 2 et 6, quels sont pairs et impairs dans boucle ?', choices: ['pairs = [6; 2] et impairs = [5]', 'pairs = [2; 6] et impairs = [5]', 'pairs = [5] et impairs = [6; 2]'], answer: 0, hint: 'Chaque nouvelle valeur est ajoutée en tête avec ::.', explanation: '2 puis 6 sont placés en tête de pairs, qui vaut [6; 2]. 5 est placé dans impairs. Ce sont les accumulateurs internes avant List.rev.' },
        { title: 'Distinguer ordre interne et résultat', lines: [2, 11], question: 'Quel est le résultat final de partition pour la liste de main ?', choices: ['([2; 6; 8; 4], [5; 1; 3])', '([4; 8; 6; 2], [3; 1; 5])', '([2; 4; 6; 8], [1; 3; 5])'], answer: 0, hint: 'List.rev intervient à la fin ; les listes ne sont pas triées.', explanation: 'Chaque accumulateur est inversé une fois à la fin : l’ordre d’apparition est conservé dans chaque groupe.' },
        { title: 'Comprendre fold_left', lines: [13, 20], question: 'Que vaut score [2; 6; 8; 4] ?', choices: ['20', '54', '40'], answer: 1, hint: 'La position commence à 1 et augmente à chaque élément.', explanation: 'Le calcul est 1×2 + 2×6 + 3×8 + 4×4 = 54. Le couple conserve la position suivante et le total courant.' },
        { title: 'Prédire la sortie', lines: [22, 30], question: 'Quelles sont les trois lignes affichées ?', choices: ['2 6 8 4 / 5 1 3 / score=54', '4 8 6 2 / 3 1 5 / score=54', '2 6 8 4 / 5 1 3 / score=20'], answer: 0, hint: 'affiche parcourt chaque liste dans son ordre ; score ne porte que sur pairs.', explanation: 'Les paires et impaires restent dans leur ordre d’origine. La somme pondérée des paires est 54. Chaque ligne de nombres comporte aussi un espace après son dernier nombre.' }
      ],
      output: '2 6 8 4 \n5 1 3 \nscore=54\n'
    }
  ]
};
