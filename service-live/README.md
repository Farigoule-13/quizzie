# Service connecté de Quiz Party — « Tous en scène » et banc de validation

Petit service **Cloudflare Workers + Durable Objects** qui relie les smartphones d'une partie de *Tous en scène* et, depuis la version 0.4.0, ceux du **banc de validation** du mode développeur (salon « banc »).
Il fait foi pour l'ordre d'arrivée des réponses et des buzz, les chronos, les jokers et le score.
Les autres modes du jeu n'en ont pas besoin et restent 100 % hors ligne.

- **Coût** : offre gratuite de Cloudflare Workers (D7), Durable Objects adossés à SQLite inclus. Vérifiez les conditions en vigueur lors de la création du compte.
- **Données** : noms d'unités saisis par l'hôte, jetons aléatoires des pupitres, réponses de la partie. Aucun compte,
  aucune adresse, aucun cookie. Le salon et ses données sont **effacés automatiquement 6 h après la dernière action**.
- **Code** : `src/worker.js` (routes, salon, WebSocket) et le moteur partagé avec le jeu `../js/live/scene-engine.js`
  (le même fichier est testé dans `../tests/unit/scene.test.js`).

## Version 0.9.0 : une question par siège, au même moment

La Roulette et Le Duel se jouent en même temps (v1.0.0-rc.25). Une question « bq » accepte `parts` (un contenu par siège, `null` pour un siège qui attend), `options` (aide à choisir avant de recevoir les propositions), `final` (première réponse définitive) et `seconds` (chrono). Chaque téléphone ne reçoit que sa question. Redéployez (`npx wrangler deploy`) pour en profiter depuis GitHub Pages ; `GET /api/health` doit répondre `"version": "0.9.0"`. Avec un service 0.8.0, ces deux modes restent à tour de rôle. Inutile avec le relais local. Aucun coût supplémentaire.

## Version 0.8.0 : un téléphone par joueur dans tous les modes

Le salon « banc » accepte des questions **à tour de rôle** (`seat` : seul ce siège voit la question et y répond, les autres voient « À X de jouer »), des **réponses écrites** (`input: 'text'`, Cash), un bouton **« Je suis prêt »** (`input: 'ready'`), une note et un message d'attente (`lobby.text`). C'est ce qui permet de jouer Apéro, Prise de risque, La Roulette, Le Duel, Le Fauteuil et Contre-la-montre avec un téléphone par joueur ou par équipe (v1.0.0-rc.9). Redéployez (`npx wrangler deploy`) pour en profiter depuis GitHub Pages ; `GET /api/health` doit répondre `"version": "0.8.0"`. Inutile avec le relais local, déjà en 0.8.0. Les pupitres du Grand Pari et Tous en scène marchent aussi avec un service plus ancien. Aucun coût : l'offre gratuite de Cloudflare suffit, comme avant.

## Version 0.7.0 : un seul joueur

Un salon d'**une seule unité** est accepté (Tous en scène en solitaire, depuis la rc.5) ; il n'a ni phase Joker ni Loges. Redéployez (`npx wrangler deploy`) pour jouer seul à Tous en scène depuis GitHub Pages ; `GET /api/health` doit répondre `"version": "0.7.0"`. Inutile avec le relais local, déjà en 0.7.0. Les parties à plusieurs marchent aussi avec un service 0.6.0.

## Version 0.6.0 : pupitres du Grand Pari

Le salon « banc » sert aussi de pupitres au **Grand Pari** joué sur un PC ou une tablette : titre du salon (`settings.title`), passe autorisée par question (`allowPass`, réponse `-1`). Rien d'autre ne change.

**Pas besoin de redéployer** si vous jouez avec le **relais local** (`tools/relais-local/`, nouveauté de la rc.4) : il remplace ce service sur le Wi-Fi d'un PC, sans Internet. Redéployez (`npx wrangler deploy`) seulement pour utiliser les pupitres du Grand Pari depuis GitHub Pages. `GET /api/health` doit alors répondre `"version": "0.6.0"`. Les autres fonctions marchent aussi avec un service 0.5.0.

## Version 0.5.0 : écran télé

Un salon *Tous en scène* peut être ouvert par un **écran télé** (`settings.screen = true`) : l'appareil qui le crée (jeton de l'hôte) ne prend aucun pupitre. Il reçoit une vue d'écran (`isScreen`), fournit les thèmes et les questions, et peut enchaîner ; tous les pupitres peuvent aussi lancer et enchaîner. Sa déconnexion met la partie en pause (`paused.reason = "ecran"`) ; son retour la reprend avec le temps restant. Test : `node test/screen.test.mjs`.

**Pour activer l'écran télé, redéployez une fois** (l'adresse ne change pas) :

```bash
cd service-live
npm install
npx wrangler deploy
```

`GET /api/health` doit alors répondre `"version": "0.5.0"`.

## Version 0.4.0 : salon « banc »

Le banc de validation crée un salon avec `settings.kind = "banc"` (une unité suffit). Chaque téléphone affiche la question, envoie sa réponse, puis voit la correction et le verdict choisi sur le PC. Le moteur est `../js/live/banc-engine.js`, testé par `test/banc.test.mjs`.

**Si vous aviez déployé une version précédente**, redéployez une fois pour activer le banc :

```bash
cd service-live
npm install
npx wrangler deploy
```

L'adresse ne change pas. `GET /api/health` doit répondre `"version": "0.4.0"`.

## Déployer (une seule fois, 10 minutes)

Il vous faut un ordinateur avec **Node.js 18 ou plus** et un compte Cloudflare gratuit (https://dash.cloudflare.com/sign-up).

```bash
cd service-live
npm install                 # installe l'outil wrangler (une fois)
npx wrangler login          # ouvre le navigateur pour autoriser votre compte Cloudflare
npx wrangler deploy         # publie le service
```

La dernière commande affiche l'adresse du service, par exemple `https://quiz-party-live.<votre-compte>.workers.dev`.

Ensuite, au choix :

1. **Pour tout le monde (recommandé)** : collez cette adresse dans `js/config.js`, ligne `LIVE.url`, puis republiez le jeu
   sur GitHub Pages. Tous les téléphones l'utiliseront.
2. **Sans republier** : dans le jeu, *Réglages → Tous en scène*, collez l'adresse et touchez « Enregistrer et tester ».
   Seul l'hôte en a besoin : le QR code du salon transmet l'adresse aux autres téléphones.

### Restreindre l'accès (facultatif)

Dans `wrangler.toml`, remplacez `ALLOWED_ORIGINS = "*"` par l'adresse de votre jeu, par exemple
`ALLOWED_ORIGINS = "https://votre-compte.github.io"`, puis relancez `npx wrangler deploy`. Seule cette page pourra
alors créer des salons. (Laissez `*` si vous utilisez aussi le fichier de test autonome.)

### Adresse personnalisée

Une adresse en `*.workers.dev` fonctionne telle quelle. Pour un autre nom de domaine, ajoutez-le aussi à la directive
`connect-src` de `index.html` (en `https://` et `wss://`).

## Essayer en local (sans compte)

```bash
cd service-live
npm install
npx wrangler dev --port 8787           # service local sur http://localhost:8787
node test/ws.test.mjs                  # test d'intégration : salon, sièges, jokers, coupure de l'hôte, alarme
node test/banc.test.mjs                # test d'intégration du salon « banc »
node test/screen.test.mjs              # test d'intégration de l'écran télé (0.5.0)
node test/solo.test.mjs                # salon d'un seul joueur (0.7.0)
```

Puis ouvrez le jeu servi en local avec `?service=http://localhost:8787` à la fin de l'adresse, par exemple
`http://localhost:8000/?service=http://localhost:8787`. Pour plusieurs téléphones du même Wi-Fi, lancez
`npx wrangler dev --ip 0.0.0.0 --port 8787` et utilisez l'adresse IP de l'ordinateur.

## Limites de l'offre gratuite (à titre indicatif, à vérifier sur la page tarifs de Cloudflare)

Une partie de 30 questions à 6 pupitres représente quelques centaines de messages : très en dessous des quotas
quotidiens de l'offre gratuite. Si un quota était atteint, la création de salon échouerait et le jeu proposerait de
jouer au Grand Pari, qui fonctionne sans réseau.

## Routes

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/api/health` | état et version du service |
| POST | `/api/salons` | crée un salon `{ units, settings, hostToken }` → `{ code }` ; `settings.kind = "banc"` pour le banc de validation |
| GET | `/api/salons/ABCD` | résumé public : unités, sièges pris, étape |
| GET (WebSocket) | `/api/salons/ABCD/ws?token=…` | pupitre : messages `join`, `start`, `vote`, `joker`, `answer`, `buzz`, `pick`, `next`, `resume`… ; reçoit sa `view` |

Chaque pupitre ne reçoit que ce qu'il doit voir : jamais la solution avant la correction, jamais les jokers ni les
réponses des autres avant la révélation.
