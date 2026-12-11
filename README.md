# Salam & Bonjour

Première version de test pour apprendre le français depuis zéro avec des explications en arabe : 11 leçons, écoute des mots, petits quiz, création de compte, connexion et progression enregistrée.

Chaque leçon propose trois niveaux accessibles à tout moment : les bases, des phrases en situation, puis un dialogue guidé à choix de réponses. La progression est sauvegardée séparément pour chaque niveau ; les leçons déjà terminées avant cette mise à jour restent comptées comme niveau 1 terminé. Le dialogue est préparé à l'avance : ce n'est pas une conversation libre ni une interaction avec une personne ou une IA. La météo et les nouvelles personnelles sont des exemples de conversation, pas des informations d'actualité en direct.

## Lancer sur un ordinateur

1. Installez [Node.js version 24 ou supérieure](https://nodejs.org/) si nécessaire.
2. Ouvrez un terminal dans ce dossier.
3. Lancez `node server.js`.
4. Ouvrez [http://localhost:3000](http://localhost:3000).

Laissez le terminal ouvert pendant l'utilisation ; `Ctrl+C` arrête le serveur. Il n'y a aucune dépendance à installer. Les comptes et la progression sont enregistrés dans le fichier local `data/app.sqlite` ; ne le partagez pas et pensez à le sauvegarder. La base n'est pas synchronisée entre plusieurs ordinateurs.

Pour lancer les tests : `node --test`.

## Essayer sur un iPhone

Pour une utilisation réelle et sûre, l'application doit être hébergée sur un serveur accessible en **HTTPS**. Une fois l'adresse HTTPS ouverte dans Safari sur l'iPhone : **Partager → Sur l'écran d'accueil**. Le serveur et sa base doivent rester disponibles ; ce prototype ne fonctionne pas hors connexion.

Pour un essai temporaire sur un réseau Wi-Fi privé et de confiance uniquement, on peut lancer le serveur avec PowerShell :

```powershell
$env:HOST = "0.0.0.0"
node server.js
```

Ouvrez `http://ADRESSE-IP-DE-L-ORDINATEUR:3000` dans Safari sur l'iPhone connecté au même réseau. L'adresse IPv4 de l'ordinateur est indiquée par `ipconfig`. Le pare-feu peut demander une autorisation. **HTTP ne chiffre pas les mots de passe : utilisez exclusivement des comptes et mots de passe de test, jamais des identifiants réels.** Ne faites pas cet essai sur un réseau public.

## Limites de cette première version

- L'écoute utilise la voix française de l'appareil et dépend du navigateur et des voix installées. L'application ne corrige pas la prononciation et n'enregistre pas la voix.
- L'arabe utilisé est principalement l'arabe standard. Le contenu est un premier brouillon pédagogique à faire relire et tester.
- Il n'y a pas de récupération de mot de passe, de vérification d'adresse e-mail, de compte administrateur ni de sauvegarde automatique.
- Il s'agit d'un prototype local, pas d'un service prêt à exposer publiquement. Avant une mise en ligne, prévoir notamment HTTPS, une politique de confidentialité, des sauvegardes, la protection des comptes et une revue de sécurité. Derrière un proxy HTTPS correctement configuré, démarrer avec `SECURE_COOKIES=true` pour activer l'attribut Secure des cookies. Ne jamais exposer directement le serveur HTTP sur Internet.

## Déployer sur Render

Le fichier `render.yaml` fournit un Blueprint avec un service Web Node.js et une base PostgreSQL gratuite, configurés sur la branche `dev`. Dans Render : **New > Blueprint**, sélectionnez ce dépôt, puis acceptez la création des deux ressources. La base gratuite Render expire après 30 jours ; après une période de grâce de 14 jours, Render supprime la base et ses données. Ne l'utilisez que pour un prototype temporaire et migrez vers une base payante avant d'y conserver des comptes ou une progression importante.

Render fournit automatiquement `PORT` et `DATABASE_URL`. Le déploiement utilise `0.0.0.0`, Node.js 24, les cookies sécurisés et vérifie l'application via `/health`. Pour des données locales hors Render, `DATABASE_URL` peut rester absent : SQLite reste disponible dans `data/app.sqlite`.

Pour une base PostgreSQL externe nécessitant un certificat personnalisé, ajoutez dans les variables d'environnement Render `DATABASE_CA_CERT` avec le contenu PEM du certificat (les retours à la ligne peuvent être échappés en `\n`). Pour une base PostgreSQL locale seulement, `ALLOW_INSECURE_DATABASE=true` désactive SSL.
