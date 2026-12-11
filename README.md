# Salam & Bonjour

Application progressive d’apprentissage du français avec explications en arabe, 35 cours répartis sur les niveaux A1, A2, B1 et B2, écoute des mots, mini-tests écrits et oraux, création de compte, connexion et progression enregistrée.

Chaque cours présente un objectif, une notion de grammaire et un conseil de préparation, puis trois étapes : les bases, une situation et un dialogue guidé. Un mini-test final de cinq questions est proposé à chacun des quatre niveaux. Les exercices sont originaux et s’inspirent des compétences du CECRL ; ils ne reproduisent pas de sujets officiels, ne constituent pas une certification et ne garantissent pas la réussite à un examen.

La pratique orale compare la transcription de la reconnaissance vocale du navigateur à une phrase cible. Ce contrôle approximatif peut accepter ou refuser une phrase à tort ; il ne mesure pas avec précision les phonèmes, l’accent ou la prosodie et ne remplace pas l’avis d’un professeur. Quand la reconnaissance n’est pas disponible, l’application signale cette limite et permet de continuer. Selon l’appareil, la voix peut être traitée par le service vocal du navigateur ou du fabricant ; l’application n’enregistre ni ne stocke l’audio.

## Lancer sur un ordinateur

1. Installez [Node.js version 24 ou supérieure](https://nodejs.org/) si nécessaire.
2. Ouvrez un terminal dans ce dossier.
3. Lancez `node server.js`.
4. Ouvrez [http://localhost:3000](http://localhost:3000).

Laissez le terminal ouvert pendant l'utilisation ; `Ctrl+C` arrête le serveur. Il n'y a aucune dépendance à installer. Les comptes et la progression sont enregistrés dans le fichier local `data/app.sqlite` ; ne le partagez pas et pensez à le sauvegarder. La base n'est pas synchronisée entre plusieurs ordinateurs.

Pour lancer les tests : `node --test`.

## Essayer sur un iPhone

L’application web progressive (PWA) s’ouvre sur iOS et Android dans un navigateur mobile et peut être ajoutée à l’écran d’accueil. Sur iPhone/iPad, ouvrez l’adresse HTTPS dans Safari puis **Partager → Sur l’écran d’accueil**. Sur Android, ouvrez-la dans Chrome puis choisissez **Installer l’application** ou **Ajouter à l’écran d’accueil**. L’application met en cache quelques fichiers d’interface, mais les comptes, les cours et la progression nécessitent une connexion réseau ; l’apprentissage complet hors connexion n’est pas disponible.

Pour un essai temporaire sur un réseau Wi-Fi privé et de confiance uniquement, on peut lancer le serveur avec PowerShell :

```powershell
$env:HOST = "0.0.0.0"
node server.js
```

Ouvrez `http://ADRESSE-IP-DE-L-ORDINATEUR:3000` dans Safari sur l'iPhone connecté au même réseau. L'adresse IPv4 de l'ordinateur est indiquée par `ipconfig`. Le pare-feu peut demander une autorisation. **HTTP ne chiffre pas les mots de passe : utilisez exclusivement des comptes et mots de passe de test, jamais des identifiants réels.** Ne faites pas cet essai sur un réseau public.

## Limites pédagogiques et techniques

- La reconnaissance vocale du navigateur dépend de l’appareil, du navigateur, de la permission micro, du réseau et des services du fabricant. Les évaluations sont indicatives ; l’application ne certifie pas un niveau CECRL.
- L’arabe utilisé est principalement l’arabe standard. Le contenu pédagogique et les traductions sont à faire relire par des enseignants et des locuteurs natifs avant un usage de formation officiel.
- Il n'y a pas de récupération de mot de passe, de vérification d'adresse e-mail, de compte administrateur ni de sauvegarde automatique.
- Il s'agit d'un prototype local, pas d'un service prêt à exposer publiquement. Avant une mise en ligne, prévoir notamment HTTPS, une politique de confidentialité, des sauvegardes, la protection des comptes et une revue de sécurité. Derrière un proxy HTTPS correctement configuré, démarrer avec `SECURE_COOKIES=true` pour activer l'attribut Secure des cookies. Ne jamais exposer directement le serveur HTTP sur Internet.

## Déployer sur Render

Le fichier `render.yaml` fournit un Blueprint avec un service Web Node.js et une base PostgreSQL gratuite, configurés sur la branche `dev`. Dans Render : **New > Blueprint**, sélectionnez ce dépôt, puis acceptez la création des deux ressources. La base gratuite Render expire après 30 jours ; après une période de grâce de 14 jours, Render supprime la base et ses données. Ne l'utilisez que pour un prototype temporaire et migrez vers une base payante avant d'y conserver des comptes ou une progression importante.

Render fournit automatiquement `PORT` et `DATABASE_URL`. Le déploiement utilise `0.0.0.0`, Node.js 24, les cookies sécurisés et vérifie l'application via `/health`. Pour des données locales hors Render, `DATABASE_URL` peut rester absent : SQLite reste disponible dans `data/app.sqlite`.

Pour une base PostgreSQL externe nécessitant un certificat personnalisé, ajoutez dans les variables d'environnement Render `DATABASE_CA_CERT` avec le contenu PEM du certificat (les retours à la ligne peuvent être échappés en `\n`). Pour une base PostgreSQL locale seulement, `ALLOW_INSECURE_DATABASE=true` désactive SSL.
