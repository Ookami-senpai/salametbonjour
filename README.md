# Français+

Français+ est une application progressive d’apprentissage du français destinée aux personnes non francophones. Le parcours s’organise autour des niveaux A2, A2+, B1, B1+ et B2, d’objectifs quotidiens et d’un suivi personnel. L’application est responsive et peut être installée comme PWA sur iOS et Android.

## Fonctionnalités actuelles

- Création de compte, connexion et progression isolée par utilisateur.
- Bilan initial avec questions de grammaire, lecture, écoute et vocabulaire, plus une courte production écrite.
- Estimation prudente jusqu’au niveau B1 ; le bilan n’attribue pas automatiquement B1+ ou B2 à partir de QCM. Il ne remplace pas une évaluation humaine des quatre compétences.
- Tableau de bord avec niveau actuel/cible, temps d’étude choisi, activités, régularité, difficultés détectées et révisions à faire.
- Parcours et cours originaux organisés par niveau, avec exemples audio via synthèse vocale et exercices corrigés.
- Exercices enregistrés et révisions espacées : une réponse incorrecte fait revenir la notion plus tôt.
- Activité de compréhension orale avec synthèse vocale et texte de secours.
- Expression écrite avec un retour de démonstration limité ou une correction par IA si un fournisseur est configuré.
- Professeur conversationnel avec plusieurs modes. Sans service IA, un secours pédagogique reconnaît quelques erreurs ciblées et annonce clairement ses limites.
- Historique du professeur supprimable dans les paramètres.
- Rubrique Informatique MP2I : deux parcours C et OCaml, chacun avec six chapitres, des synthèses, dix exercices progressifs corrigés par chapitre, un défi avancé et deux ateliers interactifs de lecture de code, avec exécution locale dans le navigateur.

Les contenus s’inspirent du CECRL sans reprendre de sujets officiels. Ils ne constituent pas une certification. La reconnaissance de la prononciation n’est pas évaluée dans cette version.

## Lancer en local

1. Installez Node.js version 24 ou supérieure.
2. Ouvrez un terminal dans ce dossier.
3. Lancez `node server.js`.
4. Ouvrez <http://localhost:3000>.

Installez les dépendances avec `npm ci` avant le premier démarrage. Les comptes sont stockés dans `data/app.sqlite`. Pour exécuter les tests : `npm test`.

La rubrique MP2I utilise un compilateur C/WebAssembly téléchargé à la demande (environ 95 Mo la première fois) et un interpréteur OCaml dans un worker isolé (environ 5 Mo, plus les bibliothèques nécessaires). Le code et l’entrée restent dans le navigateur ; ils ne sont ni envoyés au serveur ni enregistrés. Le chargement est limité à 120 secondes et l’exécution à 8 secondes. L’environnement WASI pour C et le toplevel OCaml dans le navigateur ne reproduisent pas toutes les fonctionnalités d’un ordinateur natif. Le toplevel OCaml affiche aussi les types et valeurs des définitions ; il utilise OCaml 5.5.1. Les exercices et leur progression ne sont pas sauvegardés et n’alimentent pas les statistiques de français. L’interpréteur est fourni par `@live-codes/ocaml` ; ses licences et mentions tierces se trouvent dans ce paquet.

Dans chaque langage, l’atelier « Décortiquer du code » propose deux programmes et cinq étapes guidées par programme. Les lignes surlignées sont des repères pédagogiques, pas une exécution pas à pas. L’élève peut ouvrir un programme dans l’éditeur pour le modifier et l’exécuter ; les réponses et le code ne sont pas sauvegardés.

Les nouvelles tables du profil et de la mémoire pédagogique sont créées de façon additive au démarrage. Les tables `users`, `sessions` et `progress` existantes ne sont ni supprimées ni réinitialisées.

## Professeur IA facultatif

Sans clé IA, aucun texte n’est transmis à un fournisseur externe : l’application utilise les réponses pédagogiques prédéfinies et limitées.

Gemini est le fournisseur recommandé. La clé reste côté serveur et l’API Gemini renvoie une correction structurée qui est validée avant d’être affichée. Dans les paramètres du service Render, ajoutez :

- `GEMINI_API_KEY` : clé créée dans Google AI Studio.
- `GEMINI_MODEL` : modèle facultatif ; par défaut `gemini-3.8-flash`.

Si `GEMINI_API_KEY` est définie, Gemini est prioritaire. L’application n’appelle aucun fournisseur payant en solution de repli quand Gemini échoue ou atteint son quota : elle affiche une erreur explicite. Le niveau gratuit est indiqué pour ce modèle par la [fiche Gemini 3.8 Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash), mais les quotas dépendent du modèle et peuvent changer ; vérifiez-les dans Google AI Studio. La [tarification Gemini](https://ai.google.dev/gemini-api/docs/pricing) indique également que les données du niveau gratuit peuvent être utilisées pour améliorer les produits Google. N’envoyez donc pas de données personnelles ou sensibles et vérifiez les conditions en vigueur avant activation.

Dans le professeur, la dictée utilise d’abord la reconnaissance vocale du navigateur lorsqu’elle est disponible. Si elle ne l’est pas, un enregistrement de secours (60 secondes maximum, 5 Mo maximum) est envoyé à Gemini uniquement après consentement explicite ; l’audio est traité en mémoire et n’est pas enregistré par l’application. La reconnaissance du navigateur peut appliquer ses propres conditions de traitement. La transcription n’évalue pas la prononciation et n’attribue aucune note phonétique.

Pour tester OpenAI, créez une clé API OpenAI et ajoutez ces variables au service Render :

- `AI_API_KEY` : clé secrète OpenAI.
- `AI_PROVIDER` : définissez `openai-compatible` pour choisir OpenAI même si `GEMINI_API_KEY` est aussi définie.
- `AI_MODEL` : modèle facultatif (par défaut `gpt-4o-mini`).
- `AI_API_URL` : URL facultative (par défaut `https://api.openai.com/v1/chat/completions`).

Sans `AI_PROVIDER`, Gemini reste prioritaire si sa clé est configurée ; sinon, l’application utilise le fournisseur compatible OpenAI si `AI_API_KEY` est définie. Les deux fournisseurs renvoient les corrections structurées utilisées par l’application. La dictée de secours par enregistrement continue d’utiliser Gemini, même lorsque le professeur utilise OpenAI ; elle n’est disponible que si `GEMINI_API_KEY` est aussi configurée.

Les journaux Render contiennent des événements `ai.upstream.*` indiquant le fournisseur, le modèle, le statut HTTP, la durée, l’identifiant de requête et les limites/quota renvoyés par le fournisseur. Les détails d’erreur sont limités au type, au code et au paramètre ; les clés, les messages de l’apprenant et les réponses du modèle ne sont pas journalisés.

Ne placez jamais ces valeurs dans le code JavaScript public ni dans Git. Lorsqu’un fournisseur IA est configuré, la conversation ou le texte soumis à la correction lui est transmis ; l’interface l’indique à l’utilisateur. Les clés doivent être définies dans l’environnement serveur Render, jamais dans les fichiers publics. Les résultats d’écriture continuent d’être enregistrés dans l’historique pédagogique lié au compte.

## Installer sur téléphone

Le site doit être servi en HTTPS pour l’installation PWA. Sur iPhone/iPad, ouvrez le site avec Safari puis **Partager → Sur l’écran d’accueil**. Sur Android, ouvrez-le avec Chrome puis choisissez **Installer l’application** ou **Ajouter à l’écran d’accueil**.

Quelques fichiers d’interface sont mis en cache. Les comptes, cours, activités et évaluations nécessitent une connexion réseau. La lecture audio utilise la synthèse vocale disponible sur l’appareil ; elle peut être absente ou proposer des voix différentes.

## Déploiement Render

`render.yaml` configure le service Node.js, la branche `dev`, le contrôle `/health` et la base PostgreSQL. Render fournit `PORT` et `DATABASE_URL`. Les cookies sécurisés sont activés via `SECURE_COOKIES=true`.

Les nouvelles tables sont ajoutées au schéma existant sans effacer les comptes ni la progression. Avant un déploiement sur une base contenant des données importantes, effectuez une sauvegarde et vérifiez que le service démarre correctement. La base Render gratuite a des limites et une durée de vie ; ne l’utilisez pas pour des données importantes sans plan de sauvegarde approprié.

## Limites à connaître

- Le positionnement est indicatif, essentiellement fondé sur des questions et une production écrite non certifiée.
- Les données de conversation, de production écrite et de progression sont enregistrées dans la base liée au compte ; l’historique du professeur peut être supprimé depuis les paramètres.
- La version de démonstration du professeur ne remplace pas une IA conversationnelle ni un enseignant.
- La dictée est disponible selon le navigateur ; son enregistrement de secours nécessite Gemini et le consentement de l’utilisateur. L’évaluation spécialisée de la prononciation n’est pas encore disponible ; aucune note phonétique n’est simulée.
- Les exercices, les retours de correction et les statistiques doivent être enrichis et relus par des enseignants avant un usage de formation officiel.
- L’application ne possède pas de compte administrateur, de récupération de mot de passe ni de vérification d’adresse e-mail.
