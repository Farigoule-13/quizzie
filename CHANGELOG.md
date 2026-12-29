# Journal des versions

## v1.0.0-rc.31 — 27 décembre 2026

### Ajouté
- **Lycée** : 1 950 questions (1 560 QCM et 390 questions sans choix) de seconde, première et terminale (lots F1a à F3b), jouables en Scolaire et en Scolaire Cash.
- **Prépa, anciens programmes** : 600 questions (lots PA1 et PA2), et 1 155 questions déjà présentes étendues aux rentrées de 2003 à 2021.
- **Choix du parcours** au lycée : spécialités actuelles (tronc commun, spécialités, options) ou séries S, ES et L avec leur spécialité.
- **Choix de l'année de rentrée**, au lycée et en prépa. Par défaut : le programme en vigueur, qui suit la date (changement en septembre).
- « Élargir à toutes les rentrées » quand le stock est trop faible.
- Matières : SNT, HGGSP, HLP, sciences de l'ingénieur (lycée), enseignement scientifique.

### Modifié
- Une question commune à plusieurs classes sert à chacune, selon son champ `parcours`.
- Une matière qui a moins de 10 questions pour le choix fait n'est pas proposée (lycée et prépa).
- Trois explications de prépa raccourcies.

### Corrigé
- Dix QCM de 3e marqués à tort jouables sans leurs choix (`oralOk`). Sans effet visible : la 3e n'est pas dans Scolaire Cash.
- Éditeur : le champ `parcours` d'une question importée est conservé.
- Deux tests de pupitres échouaient au hasard sur une question avec image (défaut des tests depuis la rc.29).

### Technique
- Clés scolaires : `sc:Tle~Tle-S+Tle-S-spe-svt@2014-2019/svt`. Celles de la rc.30 gardent leur sens : une partie en cours reprend après la mise à jour.
- `periodsOf`, `inPlace`, `currentRentree` (`js/questions/bank.js`) ; `placeOf`, `rentreesOf`, `placeLabel` (`js/questions/school.js`).
- `tools/scolaire/integrer.mjs` : intégration des lots, relançable sans effet de bord. Validateur : contrôle de `parcours`.

### Tests
- 191 tests unitaires (+6) ; parcours `e2e_lycee.py`.

## v1.0.0-rc.30 — 25 décembre 2026

### Ajouté
- 167 questions de soirée jouables tout de suite : 43 molécules, 34 départements, 30 pays sur la carte, 30 drapeaux, 18 constellations, 12 animations originales.
- 25 questions de chimie organique de prépa (PCSI, BCPST, PC selon les items).
- 46 questions en attente de leur image : 15 tableaux, 17 animaux, 14 GIF.
- GIF acceptés, avec une première image fixe pour « Réduire les animations ». Bouton Figer / Animer dans l'image agrandie.
- Sept thèmes « En images » de plus, trois catégories. Total : 26 283 questions de soirée.

### Technique
- `data/images/vecteurs.json` : fonds communs (`fonds`), repris par « @@nom@@ ».
- `tools/images/` : `fiches-extension.mjs`, `animations.mjs`, `molecules.py` (RDKit).

### Tests
- 185 tests unitaires ; `e2e_images.py` et `e2e_photos.py` étendus.

## v1.0.0-rc.29 — 25 décembre 2026

### Ajouté
- **Questions avec image dans tous les modes** (demande de Laurent) : un appareil, pupitres, écran télé et Tous en scène. Image agrandie au toucher, rappelée en vignette à la correction.
- **149 questions de soirée** jouables : 72 drapeaux, 44 silhouettes de pays, 33 équations célèbres. Total : 26 070 questions de soirée, dont 48 en attente de leur photo.
- **83 questions scolaires** : 28 en 3e (maths, physique-chimie), 55 en prépa, rattachées aux items et filières existants.
- **48 questions « Où est-ce ? »** et l'outil `tools/photos/index.html`, qui choisit et prépare les photos de Wikimedia Commons avec auteur et licence.
- Réglage « Questions avec image » (Aucune, Quelques-unes, Beaucoup) ; cinq thèmes « En images » au plus, selon les images installées ; deux catégories.

### Modifié
- Grand Pari : le lecteur est invité à montrer l'image à toute la table.
- Validateur : deux questions au même énoncé mais aux images différentes ne sont plus signalées comme doublons.
- Version autonome : dessins et photos installées inclus.

### Technique
- `js/questions/images.js`, `js/ui/image.js`, `data/images/`. L'énoncé envoyé aux téléphones se termine par « ⟦identifiant⟧ » : service connecté 0.9.0 inchangé.
- Photos gardées hors ligne dans un cache à part, conservé d'une version à l'autre.

### Tests
- 184 tests unitaires (+9) ; parcours `e2e_images.py` et `e2e_photos.py`.

## v1.0.0-rc.28 — 25 décembre 2026

### Ajouté
- **Difficulté « ●● et moins » (Facile et moyen)** : niveaux 1 et 2 mélangés, sans question difficile (demande de Laurent). Dans tous les modes, Scolaire et Tous en scène compris.

### Modifié
- **Choix de la difficulté plus clair**, en deux rangées : « Un seul niveau » (●, ●●, ●●●) et « Un niveau et ceux d'en dessous » (●● et moins, ●●● et moins). « Mélangé » n'a pas changé : c'est « ●●● et moins ».

### Inchangé
- Facile, Moyen et Difficile ne tirent que leur niveau, comme avant. Réglages enregistrés et parties en cours conservés. Service connecté 0.9.0.

### Tests
- 175 tests unitaires (+2) ; parcours `e2e_difficulte.py`.

## v1.0.0-rc.27 — 24 décembre 2026

### Corrigé
- **La Roulette : les mêmes thèmes revenaient d'une partie à l'autre** (signalé par Laurent, « Ça se passe en Russie » deux fois en deux parties). Le hasard lui-même était correct, mais le jeu ne retenait pas les thèmes déjà montrés. Sur 400 paires de parties simulées (3 joueurs, 3 manches), 35 % voyaient au moins un thème revenir dans la seconde ; 0 % maintenant.
- Un thème proposé mais non choisi pouvait aussi revenir à une manche suivante de la même partie (12 % des parties) ; 0 % maintenant.
- Les 42 soirées à thème sortaient environ trois fois plus que les autres thèmes : il y en avait une à chaque roue. Elles ont désormais la même chance que les autres, toujours une au plus par roue.

### Ajouté
- **Mémoire des thèmes**, gardée sur l'appareil d'une soirée à l'autre : la moitié des thèmes proposés le plus récemment passe après les autres. Incluse dans la sauvegarde exportée, effacée par « Tout effacer ». À la mise à jour, les thèmes joués pendant la soirée en cours comptent déjà.
- Même mémoire pour les Thèmes à la carte (« hasard » et « vote »). Matières scolaires et grands thèmes d'Apéro ou de Prise de risque : inchangés.

### Modifié
- **Super Cash avec un téléphone par joueur : une question différente pour chacun**, de même thème et de même niveau. Les autres questions restent communes.
- **La Roulette : barème 1 · 3 · 5 par défaut** (Duo · Carré · Cash), comme Le Duel et Le Fauteuil. Un barème choisi dans « Personnaliser » est conservé.

### Inchangé
- Prise de risque : 1 · 2 · 4. Super Cash : +5 ou −5. Banque de questions, service connecté 0.9.0. Une partie commencée en rc.26 garde ses points et ses questions.

### Tests
- 173 tests unitaires (+5).

## v1.0.0-rc.26 — 24 décembre 2026

### Modifié
- **La Roulette et Le Duel joués en même temps : la même question pour tous** (demande de Laurent), départages compris. En finale du Duel, chacun a son thème : questions différentes, de même niveau.
- L'écran principal affiche la question commune, sans les propositions, puis une seule correction et le résultat de chacun.
- Une question commune ne compte qu'une fois dans les questions vues ; celles réservées et non posées restent disponibles.

### Inchangé
- Un seul téléphone : chacun son tour, chacun sa question. Le Fauteuil : à tour de rôle. Service connecté : 0.9.0, comme en rc.25. Une partie commencée en rc.25 se reprend.

### Tests
- 168 tests unitaires (+2).

## v1.0.0-rc.25 — 24 décembre 2026

### Corrigé
- **Chrono par question** : l'appui était pris en compte, mais le bouton choisi restait blanc comme les autres. Il s'allume maintenant en jaune. Cause : la rangée n'était pas déclarée comme un groupe de choix, condition du style depuis la rc.4.
- Même défaut, même correction pour « Réflexion avant le signal » et le choix du joker (Le Grand Pari).
- Une durée choisie en Scolaire (60 ou 90 s) restait active en Apéro sans qu'aucun bouton ne l'indique, et inversement. Le jeu prend désormais la durée proposée la plus proche, et l'affiche.

### Ajouté
- **La Roulette et Le Duel joués en même temps** avec un téléphone par joueur : une question par joueur, même niveau, réponses dans n'importe quel ordre, corrections groupées. Au Duel, chacun choisit d'abord son aide ; les propositions n'arrivent qu'ensuite.
- **« Prêt pour la suite » sur les téléphones**, dans tous les modes à tour de rôle : quand tous les téléphones reliés l'ont touché, on passe au tour suivant. Au Duel, passage automatique après 6 s (10 s avec un Cash écrit).
- Chrono de La Roulette sur les téléphones ; une réponse en cours d'écriture part à zéro.
- Service connecté et relais local **0.9.0** : une question par siège (`parts`), aide au choix (`options`), chrono. Avec un service 0.8.0, La Roulette et Le Duel restent à tour de rôle.
- `js/core/simul.js`, `js/live/tour.js`, `js/ui/screens/tour.js` ; parcours `e2e_ensemble.py`.
- Rappel du chrono dans le résumé de « Personnaliser » et sur l'écran des règles, avant de jouer.
- Parcours `e2e_chrono.py`.

### Inchangé
- Barèmes, questions, sauvegardes ; règles avec un seul téléphone. Sans réglage, il n'y a toujours pas de chrono.

### Tests
- 166 tests unitaires (+7).

## v1.0.0-rc.24 — 24 décembre 2026

### Ajouté
- **Prépas scientifiques : 1 470 questions** (lots P1 à P5) sur les programmes de 2021 (rentrées 2021 et 2022) : 1 170 QCM et 300 questions sans choix, en mathématiques, physique-chimie, informatique, sciences de l'ingénieur et SVT.
- **Choix de la filière** dans le mode Scolaire : MPSI, PCSI, PTSI, BCPST 1re et 2e années, MP, PC, PSI, PT. Seules les matières et les questions de la filière sont proposées.
- **Mode Scolaire Cash** : réponse à voix haute, sans proposition, validée par le joueur suivant (par soi-même en solo). 1 449 questions : les 300 questions sans choix et 1 149 QCM jouables sans leurs choix. Affiche les réponses à accepter, à refuser et le critère. Bouton « Je ne sais pas ». Compatible avec un téléphone par joueur.
- Matières « Informatique » et « Sciences de l'ingénieur ».
- `js/modes/scolaireCash.js` ; format de paquet `quiz-party/cash` ; parcours `e2e_prepa.py` et `e2e_scolaire_cash_pads.py`.

### Modifié
- La classe, la filière, les matières et le déroulé sont communs aux deux modes scolaires. Une question vue dans l'un compte comme vue dans l'autre.
- Sur les téléphones, une réponse écrite de Scolaire Cash n'est validée d'office que si elle est identique, signes et unités compris : « 1/2 » n'est pas « 12 », « mHz » n'est pas « MHz ». Sinon, l'adversaire juge.
- Moteur : l'aide du départage peut être fixée par le mode. Les anciennes parties se relisent à l'identique.

### Corrigé
- Éditeur « Mes questions » : modifier une question scolaire importée effaçait sa classe et la faisait passer en soirée.
- Accessibilité : le nom vocal des boutons de classe reprend le texte affiché (défaut de la rc.19).

### Inchangé
- Banque de soirée (25 873 questions), règles des autres modes, 3e (360 questions).

### Tests
- 159 tests unitaires (+5).

## v1.0.0-rc.23 — 24 décembre 2026

### Ajouté
- **Affichage PC**, choisi par un bouton (accueil, partie, Réglages) à partir de 900 px de large : question et réponses côte à côte, scores toujours visibles, cartes en grille, textes agrandis. Réglage mémorisé, bascule possible en pleine partie. L'affichage téléphone reste celui par défaut.
- Raccourcis clavier en affichage PC : 1 à 4, Entrée, P. Le choix d'aide, définitif, n'a pas de raccourci.
- `js/ui/desktop.js` et `css/desktop.css`, séparés du reste. Aucune règle de jeu ni question modifiée.

### Tests
- Nouveau parcours `e2e_pc.py` ; 154 tests unitaires (+1).

## v1.0.0-rc.22 — 24 décembre 2026

### Ajouté
- **Base v1.15.0 : 540 questions de soirée** (25 873 au total), en 18 sous-thèmes de 30 et 3 catégories nouvelles (176) :
  - Classiques français : Les Misérables, Molière et ses pièces, Alexandre Dumas, Fables de La Fontaine, Zola et les Rougon-Macquart, Balzac, Flaubert, Maupassant.
  - Grands romans du monde : Le Petit Prince, Albert Camus, Orwell et les dystopies, Frankenstein et Dracula, Jane Austen et les Brontë, L’Iliade et l’Odyssée.
  - Maths : outils et histoire : Trigonométrie, Suites et récurrences, Statistiques et sondages, Solides et polyèdres, Histoire des mathématiques, Théorèmes et conjectures.

### Modifié
- Six thèmes transversaux enrichis : grands écrivains, monstres et frissons, dieux et héros des mythologies, Grecs et Romains, penseurs et savants, nombres et chiffres.

### Corrigé
- Sélections « Savoirs et patrimoine » et « Sciences pointues » : les six catégories de films et séries de la rc.21 y restaient actives. Elles y sont maintenant coupées, comme les autres. Une sélection personnelle déjà enregistrée n’est pas modifiée.

### Tests
- 153 tests unitaires (+2). Nouveau parcours `e2e_lots22.py`.

## v1.0.0-rc.21 — 24 décembre 2026

### Ajouté
- **Base v1.14.0 : 810 questions de soirée** (25 333 au total), en 24 sous-thèmes et 6 catégories nouvelles (173) :
  - Suspense et séries à frissons : The Walking Dead, Peaky Blinders, La Casa de Papel, Prison Break, Dexter, Squid Game.
  - Voyages dans l’étrange : Doctor Who, X-Files, Buffy contre les vampires, Black Mirror.
  - Séries françaises phares : Le Bureau des légendes, Dix pour cent.
  - Grands cinéastes et chefs-d’œuvre : Alfred Hitchcock, Stanley Kubrick, Quentin Tarantino, Christopher Nolan, Studio Ghibli, Le Parrain.
  - De Funès et le Splendid : Louis de Funès, Le Splendid.
  - Avatar, Shrek, Rocky et bolides : Avatar et James Cameron, Shrek et DreamWorks, Fast and Furious, Rocky et Creed.
- The Walking Dead, Doctor Who et Studio Ghibli comptent 60 questions, dont 20 d’expert et 10 Vrai/Faux.

### Modifié
- Sept thèmes transversaux enrichis : séries cultes, sagas et blockbusters, espions et enquêtes, monstres et frissons, BD, mangas et animés, contes, âge d’or du cinéma.

### Tests
- 151 tests unitaires (+1). Nouveau parcours `e2e_lots21.py`.

## v1.0.0-rc.20 — 24 décembre 2026

### Ajouté
- **Mode Scolaire : la 3e est complète**, avec 360 questions (90 auparavant), soit 60 par matière et 20 par niveau. Français, physique-chimie et technologie arrivent ; mathématiques, histoire-géo et EMC, SVT couvrent maintenant tout le programme.

### Tests
- 150 tests unitaires. `e2e_scolaire.py` et `e2e_scolaire_pads.py` adaptés aux six matières.

## v1.0.0-rc.19 — 24 décembre 2026

### Ajouté
- **🎒 Mode Scolaire**, chacun pour soi (1 à 12) ou en équipes : questions des programmes officiels, à quatre choix et à tour de rôle.
  - Choix de la classe et des matières, puis du déroulé : matières mélangées, une matière au hasard par manche, ou vote.
  - 10, 20 ou 30 questions ; 1, 2 ou 3 points selon le niveau (ou 1 point partout) ; chrono de 30, 60 ou 90 s en option.
  - Après chaque réponse, « À retenir » et la notion du programme. À la fin, bilan par matière et par joueur, et liste des questions à revoir.
  - Un téléphone par joueur, reprise après interruption, revanche. Quand la banque d’une classe est épuisée, la revanche reprend les questions déjà vues.
  - Accès direct depuis l’accueil.
- **Banque scolaire séparée** (`data/scolaire/`) : 90 questions de 3e (mathématiques, histoire-géo et EMC, SVT). Les sept autres classes sont affichées « bientôt ». Une question scolaire ne sort jamais dans un autre mode, même importée dans un paquet privé.
- **Base v1.13.0 : 810 questions de soirée** (24 523 au total), en 24 sous-thèmes et 4 catégories nouvelles (167) : Sagas cultes, film par film ; Univers de romans ; Séries phares des années 2000 ; Maths curieuses.

### Modifié
- Thèmes transversaux : les 24 nouveaux sous-thèmes n’y entrent que par choix explicite (`horsMots`), jamais par mot-clé, pour éviter qu’Hercule Poirot rejoigne les héros grecs. Six thèmes sont enrichis (enquêtes, sagas, pirates, dinosaures, fantasy, grands écrivains).
- `tools/validate-questions.mjs` contrôle aussi la banque scolaire.

### Tests
- 150 tests unitaires (+9). Nouveaux parcours `e2e_scolaire.py` et `e2e_scolaire_pads.py`.

## v1.0.0-rc.18 — 23 décembre 2026

### Ajouté
- **La Roulette : 💥 Super Cash**, une question par joueur ou équipe en réponse écrite, à +5 si elle est juste et −5 si elle est fausse. Une passe (rien d’écrit) vaut 0. Réglage : aucun, en fin de partie, à chaque manche. Par défaut : en fin de partie dès 4 joueurs ou équipes, aucun en dessous.
- Affichage des scores négatifs. Le Super Cash se joue aussi avec un téléphone par joueur.

### Tests
- 141 tests unitaires (+1). `e2e_roulette.py` et `e2e_turnpads.py` jouent des Super Cash.

## v1.0.0-rc.17 — 23 décembre 2026

### Ajouté
- **La Roulette : nombre de questions par manche au choix**, directement sous la carte du mode : 0 à 6 questions en Duo, en Carré et en Cash, raccourcis, total et durée en direct. Ce réglage quitte « Personnaliser ».

### Modifié
- Longueur conseillée : 2 · 2 · 2 jusqu’à 3 joueurs ou équipes, 2 · 2 · 1 à 4 ou 5, 2 · 1 · 1 au-delà (1 · 1 · 1 auparavant). Un réglage déjà enregistré est conservé.
- Manche longue : quand les thèmes surprises n’ont pas assez de questions, la roue complète avec les grands thèmes pour garder quatre propositions.

### Tests
- 140 tests unitaires (+2). Nouveau parcours `e2e_roulette.py`.

## v1.0.0-rc.16 — 23 décembre 2026

### Corrigé
- **Base v1.12.0 : 481 questions corrigées** après relecture de 4 970 questions (lots 1 à 8 de la vérification). Identifiants inchangés.
  - Deux réponses de la banque étaient fausses : Les Trois Frères (`qp-oqh-250-3`, 3 millions de francs) et la francophonie (`qp-red-cul-933`, question reformulée).
  - Énoncés qui donnaient la réponse, mauvais choix défendables, dates et chaînes inexactes, explications fautives.
  - Nobel de la paix : « le prix Nobel de la paix 1913 » au lieu de « en 1913 » dans les 107 questions, noms d’organisations en français.
  - Eurovision et football : article devant le nom du pays (« Les Pays-Bas ont remporté… »).
  - Badminton : la question porte sur le format en 15 points, en vigueur à partir de janvier 2027.
  - Recoupement en ligne de 1314 questions relues de mémoire : 28 erreurs de date ou de détail corrigées, et une bonne réponse changée (la locomotive Rocket : Robert Stephenson, `qp-f13-sciences-nature-niches-03-4`).
  - Six doublons différenciés. Les questions `qp-oqh-59-24`, `qp-oqh-9-24`, `qp-f14-musique-rap-fr-04-9` et `qp-f14-sciences-nature-sx-biochimie-01-9` changent de sujet ou d’angle.

### Ajouté
- **7 questions sur 2026** (23 713 au total) : Tour de France, Giro, Vuelta, Roland-Garros messieurs et dames, Coupe du monde, Eurovision.

### Modifié
- Totaux des catégories, thèmes transversaux (306) et groupes précis (40) recalculés. Six rapprochements hors sujet écartés par `retirer`.

### Tests
- 138 tests unitaires (+1).

## v1.0.0-rc.15 — 23 décembre 2026

### Ajouté
- **Base v1.11.0 : 23 706 questions** (contre 22 776), étiquette `a-relire`. 800 QCM et 130 Vrai/Faux. Les questions antérieures sont inchangées.
  - Lot C (`qp-f20-…`) : mythes aztèques et mayas, des Incas et des Andes, d’Amérique du Nord, d’Afrique, d’Océanie, slaves.
  - Lot D (`qp-f21-…`) : mythes chinois, yōkai, symboles religieux, anges et démons, ordres et monastères.
  - Lot E (`qp-f22-…`) : vrais noms, couples, familles de stars, tapis rouge, têtes couronnées, légendes de Bretagne, religions disparues.
  - 13 sous-thèmes de 60 (50 QCM, dont 20 `expert`, et 10 Vrai/Faux) et 5 sous-thèmes de 30 QCM.
- **4 catégories** (163) : `cg-myth-monde`, `cg-myth-asie`, `cg-croyances`, `cg-stars`. Les trois premières sont désactivées dans « Culture pop » et « Sciences pointues » ; `cg-stars` l’est dans « Savoirs et patrimoine » et « Sciences pointues ».
- 8 soirées à thème enrichies, hors expert. « Dieux et héros des mythologies » et « Religions du monde » reçoivent les nouveaux sous-thèmes en entier.

### Modifié
- « Mythes nordiques et celtes » devient « Mythes nordiques, celtes et slaves ». L’identifiant ne change pas : les réglages enregistrés sont conservés.

### Tests
- 137 tests unitaires (+1). Nouveau parcours `e2e_lots15.py`.

## v1.0.0-rc.14 — 23 décembre 2026

### Ajouté
- **Base v1.10.0 : 22 776 questions** (contre 21 476), étiquette `a-relire`. Lot A : 27 sous-thèmes, 780 QCM et 40 Vrai/Faux (`qp-f18-…`). Lot B : 16 sous-thèmes, 480 QCM (`qp-f19-…`).
- **7 catégories** (159) : `fi-disney`, `fi-repliques`, `mu-paroles`, `hg-politique`, `cg-logique`, `in-lois`, `cg-annees-2010`. Désactivées dans « Sciences pointues » ; `hg-politique` l’est aussi dans « Culture pop », les catégories de divertissement dans « Savoirs et patrimoine ».
- 10 catégories existantes complétées ; 6 soirées à thème enrichies (Disney, sagas, BD, chats et chiens, animaux, crimes).
- **9 thèmes transversaux en phrases** (`tx-e-…`, 306 au total).

### Corrigé
- Combat Ali-Foreman de Kinshasa (1974) : la réponse attendue était « Le combat du siècle », surnom d’Ali-Frazier (1971). C’est désormais « Le combat dans la jungle » (`qp-f13-histoire-geo-villes-10-64`). « Rumble in the Jungle » est accepté à l’oral.
- Rapprochements absurdes des thèmes à mots-clés écartés par `retirer` pour les nouvelles questions.

### Tests
- 136 tests unitaires (+1). Nouveau parcours `e2e_lots14.py`.

## v1.0.0-rc.13 — 23 décembre 2026

### Ajouté
- **Base v1.9.0 : 21 476 questions** (contre 21 056). Lot 2 des religions et mythologies : 7 sous-thèmes de 60 (50 QCM, 10 Vrai/Faux), identifiants `qp-f17-…`, étiquette `a-relire`. Ils rejoignent trois catégories de la rc.12 ; Rome compte aussi dans « Grèce et Rome antiques », la Mésopotamie dans « Civilisations et peuples anciens ».
- **8 thèmes transversaux en phrases** (`tx-d-…`, 297 au total). Douze thèmes de la rc.12 sont enrichis ; « Dieu seul sait combien » passe de 27 à 35 questions.

### Corrigé
- **Relecture du lot 1** : 46 entrées sur 780. Aucune bonne réponse n’a changé. Une question Vrai/Faux sur Cerbère est remplacée.

### Modifié
- « Bible, saints et fêtes chrétiennes » devient « Bible, saints, papes et Églises » ; « Bouddhisme et hindouisme » devient « Spiritualités d’Asie ». Les identifiants ne changent pas : les réglages enregistrés sont conservés.

## v1.0.0-rc.12 — 23 décembre 2026

### Ajouté
- **Base v1.8.0 : 21 056 questions** (contre 20 276), 152 catégories (contre 146). 780 questions nouvelles en 13 sous-thèmes de mythologie et de religion : 50 QCM (10 par niveau, de 1 à 5) et 10 Vrai/Faux chacun, identifiants `qp-f16-…`, étiquette `a-relire`. Les niveaux 4 et 5 (260 QCM) sont marqués `expert`. Les 20 276 questions antérieures sont inchangées.
- **6 catégories** : `cg-myth-antiques`, `cg-myth-nord`, `cg-christianisme`, `cg-islam`, `cg-judaisme`, `cg-spiritualites-asie`. Désactivées dans « Culture pop » et « Sciences pointues », comme « Mythologies et légendes ». Le sous-thème égyptien compte aussi dans « Égypte ancienne » (catégorie secondaire).
- **Soirées à thème** : « Antiquité et mythes » et « Magie, mythes et légendes » reçoivent les nouvelles questions de mythologie, hors expert.
- **14 thèmes transversaux en phrases** (`tx-c-…`, 289 au total), questions choisies à la lecture, 27 QCM non expert au moins.

### Modifié
- **Thèmes transversaux par mots-clés** : les nouveaux sous-thèmes entrent en entier dans « Religions du monde » et « Dieux et héros des mythologies ». Les rapprochements absurdes (Apollon chez les astronautes, le Messie au football, Hermès dans le luxe) sont écartés par `retirer`.

### Tests
- 135 tests unitaires (+1 : banque de mythologie et religion). Nouveau parcours `e2e_mythes.py`.

## v1.0.0-rc.11 — 22 décembre 2026

### Ajouté
- **132 thèmes transversaux en phrases** (275 au total), rédigés par deux agents à partir de la banque, sans toucher aux questions : questions choisies à la lecture, au moins 27 QCM non expert par thème, réponses trahies par l’intitulé et questions dépendantes de leur sous-thème écartées.
  - 8 propositions retirées parce qu’elles recoupaient trop un thème existant (Champions de vitesse, Sssssserpents !, Licornes…, Cordes sensibles, Go West !, Un duo de choc, Tiré par les cheveux !, Sans tambour ni trompette) ; 8 questions retirées faute de contexte (« dans la saison 3 »).
- **Familles** (`famille` dans `tools/themes-transversaux.spec.json`, 12 rubriques contrôlées par le générateur) : sections des Thèmes à la carte ; `surpriseProposals` évite deux thèmes de la même famille dans une roue.
- **Groupes précis** (`tools/groupes-precis.mjs` → `data/questions/groupes-precis.json`, `precis: true`, `parent` = catégorie) : 40 groupes de 28 à 310 QCM qui découpent les grands palmarès (UNESCO par région et par pays, Nobel et Goncourt par époque, Oscars, grands tours cyclistes). Règles déterministes (pays → région, année de l’énoncé, nom de la course).
- **Thèmes à la carte** : chaque catégorie se déplie d’un clic sur ses sous-thèmes et ses groupes précis (bouton « ▸ N plus précis », `aria-expanded`) ; la recherche trouve aussi les sous-thèmes et les groupes, à leur place sous la catégorie (la liste séparée « Sous-thèmes » disparaît).

### Tests
- 134 tests unitaires (+1 : groupes précis, familles et roue variée). `e2e_carte` étendu (groupe précis choisi après dépliage, questions vérifiées).


## v1.0.0-rc.10 — 22 décembre 2026

### Ajouté
- **60 thèmes transversaux en phrases** (143 au total), dans La Roulette et les Thèmes à la carte.
  - Listes d’identifiants (`ids`) dans `tools/themes-transversaux.spec.json` ; le générateur accepte aussi `retirer`.
  - Aucune question ajoutée, modifiée ou retirée de la banque. Les 83 thèmes de la rc.9 sont inchangés.
  - Les questions dont la réponse est donnée par le nom du thème sont laissées de côté (« Trois » dans « Jamais deux sans trois »).
- **Catégorie précise sous la question** (`js/questions/context.js`) : sous-thème, sinon catégorie plus large, sinon rien.
  - Écrans : Apéro, Prise de risque, Roulette, Duel, Fauteuil, Contre-la-montre, Grand Pari, pupitres, Tous en scène.
  - Masquée si un de ses mots se retrouve dans une proposition ou une variante acceptée, ou si elle est déjà affichée en tête.

### Corrigé
- **Départage hors sélection** : dans une partie « à la carte » (vote ou hasard), les questions de départage venaient de toute la banque. Elles viennent maintenant de la sélection (`reserveTiebreak`, option `theme`), quitte à changer de niveau, et du Quiz général seulement si la sélection est épuisée. Anomalie présente en rc.9 ; `e2e_carte.py` échouait au hasard.
- **Questions sans contexte** (« dans la saison 2 », « la saga », « la ville ») : voir la catégorie sous la question.
- **Tous en scène** : l’indice donné avant la question envoyait le sous-thème brut, qui pouvait contenir la réponse. Il suit la même règle.

### Tests
- **Unitaires (+4, 133 au total)** : `tests/unit/contexte.test.js` (catégorie affichée ou masquée, départage dans la sélection).
- **Parcours e2e** : tous les modes locaux, les pupitres par le relais local et l’audit WCAG, sans erreur. `e2e_carte.py` réussi 8 fois de suite, alors qu’il échouait au hasard en rc.9.

## v1.0.0-rc.9 — 22 décembre 2026

### Ajouté
- **🎡 La Roulette** (`js/modes/roulette.js`, `js/ui/screens/roulette.js`), mode à tour de rôle, chacun pour soi ou en équipes.
  - **Avant chaque manche** : 4 thèmes surprises, tirés parmi les thèmes transversaux et au plus une soirée à thème. Ils n’ont jamais été joués dans la partie et peuvent remplir la manche.
  - **Vote secret pondéré**, au choix : téléphone qui circule (les moins bien classés votent d’abord), à main levée sur l’écran, ou sur les pupitres.
  - **Poids d’un vote** = 1 + bonus de la manche précédente. Le premier reçoit N (nombre d’unités), le deuxième N − 1, etc. ; les derniers, ex æquo compris, n’ont rien (`voteBonus`). Égalité de voix : tirage reproductible. Les bulletins sont enregistrés dans `VOTE_LOCKED.ballots`.
  - **Format par manche et par unité** : Duo (2 propositions), Carré (4), Cash. L’aide est imposée par la place du tour dans la manche (`aidFor`), et chacun a le même nombre de questions de chaque sorte.
  - **Options** : manches 2 · 3 · 4 ; format 1·1·1, 2·1·1, 2·2·1, 2·2·2, 3·2·1 ; barème 1·2·4, 1·3·5, 1·2·3.
  - **Cash écrit** (`js/questions/answer.js`), comparé sans majuscules, accents, ponctuation ni articles, avec les variantes acceptées à l’oral.
    - Une réponse exacte est validée d’office (`ORAL_DONE.match`, tour `auto`).
    - Sinon, le joueur suivant juge, avec une indication « très proche » pour une faute de frappe ou un nom seul. Rectification possible.
    - Le Cash ne tire que des questions qui acceptent une réponse libre (`reserveRoulette`).
- **🎯 Thèmes à la carte** (`js/ui/screens/carte.js`, `js/questions/carte.js`), ouverts depuis l’accueil, depuis « Personnaliser » et depuis 🎯 Catégories.
  - **Sélection** jusqu’à 40 thèmes : thèmes transversaux, soirées à thème, catégories, et sous-thèmes trouvés par la recherche. Bouton « 🎲 Surprends-moi ».
  - **Trois façons de jouer** :
    - vote à chaque manche, parmi 4 thèmes de la sélection ;
    - un thème tiré au sort à chaque manche, avec la roue ;
    - tout mélanger.
  - Vote et hasard concernent Apéro, Prise de risque, La Roulette, Contre-la-montre et Le Grand Pari. Le Duel, le Fauteuil et Tous en scène jouent la sélection mélangée, via `themesOff`.
  - La sélection est enregistrée dans `GAME_CREATED.pick`. Pendant la partie, elle remplace les catégories désactivées ; l’option expert reste valable.
- **Thèmes transversaux** : 83 thèmes (`data/questions/themes-transversaux.json`) produits par `tools/themes-transversaux.mjs` à partir des règles de `tools/themes-transversaux.spec.json`.
  - **Règles** : sous-thèmes pris en entier, mots-clés sur l’énoncé et la bonne réponse, exclusions.
  - **Exclus des mots-clés** : les questions de palmarès et celles du Code géographique.
  - **Affichage** : ces thèmes ne s’ajoutent pas à la liste des soirées à thème de 🎯 Catégories.
- **Clés de thème généralisées** (`js/questions/bank.js`) : une manche, un vote ou un tour peut porter sur `col:<id>`, `cat:<id>`, `st:<thème>::<sous-thème>` ou `mix:<clé>|<clé>…`. Les ensembles sont indexés en un passage. Plusieurs `col:` dans `themesOff` désignent leur union.
- **📱 Un téléphone par joueur ou par équipe dans les modes à tour de rôle** (`js/live/turnpads.js`) : Apéro, Prise de risque, La Roulette, Le Duel, Le Fauteuil, Contre-la-montre.
  - **Sur le téléphone du joueur actif** : « Je suis prêt », choix de l’aide, réponse ou Cash écrit. Les questions du Contre-la-montre défilent sur son téléphone.
  - **Autres téléphones** : la question y est masquée (« À X de jouer »). Le téléphone du joueur suivant sert à valider le Cash.
  - **Après chaque question** : correction résumée sur tous les téléphones.
  - **Appareil principal** : il garde tous les boutons. Bouton 📱 dans la barre de jeu pour revenir au QR code.
- **Service connecté et relais local 0.8.0** (`js/live/banc-engine.js`) : question à tour de rôle (`seat`), réponse écrite (`input: 'text'`), bouton prêt (`input: 'ready'`), note, message d’attente (`lobby.text`), correction par texte. Compatible avec les pupitres du Grand Pari.
- **Compteur de 🎯 Catégories** : « X questions jouables : N QCM + M vrai/faux », questions d’expert comptées à part.

### Corrigé
- Le compteur de 🎯 Catégories ne comptait que les QCM, sous l’intitulé « questions à choix ». Il semblait donc faux face au total de la base, par exemple 19 126 contre 20 276. Il est identique dans l’archive et dans la version autonome.

### Tests
- **Unitaires (+10, 129 au total)** :
  - `tests/unit/pads.test.js` : salon 0.8.0, réponse écrite, tolérance ;
  - `tests/unit/roulette.test.js` : bonus de vote, aides, une manche complète, Cash écrit, réservation du Cash, clés de groupe, thèmes surprises.
- **Parcours e2e** :
  - `tests/e2e/e2e_carte.py` : sélection, roue à chaque manche, questions toutes dans la sélection, Duel mélangé ;
  - `tests/e2e/e2e_turnpads.py`, par le relais local : Roulette à 3 avec 2 téléphones, Prise de risque et Contre-la-montre à 2 téléphones.


## v1.0.0-rc.8 — 22 décembre 2026

### Ajouté
- **Base `quiz-party-database` v1.7.0 : 20 276 questions** (contre 18 476), 146 catégories (contre 140). **1 800 questions nouvelles** (1 500 QCM et 300 Vrai/Faux) en 30 sous-thèmes de 60 questions : 50 QCM (10 par niveau, de 1 à 5) et 10 Vrai/Faux (niveaux 1 à 3). 600 nouvelles questions d’expert (1 520 au total).
  - ⛩️ **Sagas de jeux vidéo japonaises** : Dark Souls et FromSoftware, Final Fantasy, The Legend of Zelda, Resident Evil, Metal Gear.
  - 🛣️ **Sagas de jeux vidéo occidentales** : Grand Theft Auto, The Witcher, The Elder Scrolls, Assassin’s Creed.
  - 🍥 **Mangas** : One Piece, Naruto, Dragon Ball, Shōnen incontournables, Mangas pour connaisseurs.
  - 💍 **Univers de Tolkien** : Tolkien et la Terre du Milieu (les livres), Tolkien au cinéma, et le sous-thème existant Le Seigneur des anneaux (déplacé depuis Grandes sagas et aventure).
  - 📺 **Séries cultes** : Univers Breaking Bad, Friends, Stranger Things, Les Soprano, Lost.
  - 🐾 **Mammifères** : Mammifères du monde, Marsupiaux et monotrèmes, et les sous-thèmes existants Félins sauvages et Primates (déplacés depuis Nature sauvage, complétés de 50 QCM et 10 Vrai/Faux chacun).
  - Dinosaures et Préhistoire : + Dinosaures carnivores, Dinosaures herbivores, Ptérosaures et reptiles marins. Océans et vie marine : + Poissons des mers, Requins et raies.
  - Les nouvelles catégories suivent les préréglages de leurs voisines (Jeux vidéo, Grandes sagas, Dessins animés et jeunesse, Drames, Animaux sauvages).
- Les fiches acceptent désormais des **Vrai/Faux** (`VF|niveau|VRAI ou FAUX|affirmation|explication|page|étiquettes`).
- Icônes distinctes pour Physiologie et maladies (🩺).

### Méthode et contrôles
- 30 fiches rédigées avec vérification des faits sur le web (Wikipédia FR et EN, sites officiels, wikis reconnus) ; 18 par des agents de rédaction, 12 par la session principale après l’arrêt de plusieurs agents (limite d’utilisation).
- `verif.py` (format, fuites, doublons internes) : 0 anomalie, hors faux positifs « PROCHE » examinés. `verif_base.py` contre les 18 476 questions : une quarantaine de doublons réels remplacés pendant la rédaction ; restent des faux positifs (même réponse, fait différent).
- Comparaison des 1 800 questions entre lots : aucun doublon de fait.
- Toutes les questions portent l’étiquette `a-relire`.

## v1.0.0-rc.7 — 22 décembre 2026

### Ajouté
- **🔎 Partie ciblée** : on choisit un ou plusieurs sous-thèmes (528 dans la base v1.6.0) et seules leurs questions sont tirées, dans tous les modes (vote de thème, Quiz général, Duel, Fauteuil, Grand Pari, Contre-la-montre, Tous en scène).
  - Écran « 🔎 Partie ciblée » (`focus`), ouvert depuis 🎯 Catégories : sous-thèmes rangés par thème puis par catégorie, avec leur nombre de questions, recherche facultative (sans accents, porte aussi sur la catégorie et le thème), barre du bas avec le stock et une alerte sous 30 questions.
  - Encart dans 🎯 Catégories : sous-thèmes choisis (✕ pour en retirer un), « Modifier », « Annuler la partie ciblée ». Le résumé avant la partie indique « 🔎 Partie ciblée : … ».
  - Réglage : clés `st:<thème>::<sous-thème>` dans `themesOff`, enregistrées comme le reste dans les parties, sauvegardes et revanches, sans changer les moteurs. La partie ciblée passe avant les catégories désactivées et la collection ; les thèmes entiers exclus et l'option « Questions d'expert » s'appliquent toujours. Choisir un préréglage ou une collection l'annule.
- Tests : unitaire « partie ciblée » (119 tests), parcours `tests/e2e/e2e_focus.py` (recherche, choix, préréglage qui annule, Apéro à un joueur dont les 30 questions sont toutes vérifiées), écrans Catégories et Partie ciblée ajoutés à `e2e_a11y.py`.

### Corrigé
- Contraste : compteurs et descriptions des boutons jaunes enfoncés (préréglage actif, catégorie active) illisibles (1,25:1). Ils prennent la couleur du bouton.

## v1.0.0-rc.6 — 22 décembre 2026

### Ajouté
- **Base `quiz-party-database` v1.6.0 intégrée : 18 476 questions** (contre 17 176), 140 catégories (contre 135). Les 1 300 nouvelles questions viennent des 26 dernières fiches « sciences pointues » (lots S3 électromagnétisme, S5 à S10) : 50 QCM par sous-thème, 10 par niveau de 1 à 5.
  - Catégories existantes complétées : Programmation et données (+ Algorithmes et complexité, Web : HTML, CSS, JavaScript), Matériel et systèmes (+ Binaire et logique numérique, Linux et systèmes), Réseaux, crypto et histoire de l’informatique (+ Cryptographie), Biologie moléculaire et biochimie (+ Génétique et génomique, Biochimie et métabolisme), Physique de l’ingénieur (+ Électromagnétisme), Mathématiques avancées (+ Logique et ensembles).
  - 5 nouvelles catégories : 🧫 Microbiologie, 🫀 Physiologie et maladies, ⚛️ Ondes, atomes et quantique, ⚗️ Chimie, 🔭 Terre, Univers et écologie. Comme les autres `sx-*`, elles sont éteintes dans les préréglages Grand public, Culture pop et Savoirs, et allumées dans « 🎓 Sciences pointues ».
  - Questions d’expert : 920 (contre 400), toujours tirées seulement avec l’option « 🎓 Questions d’expert ».
  - Les questions existantes ne changent pas (0 modifiée, 0 retirée). Les sciences pointues restent hors des collections.

### Corrigé (mise à jour du jeu installé)
- **Une version déposée par-dessus une ancienne ne s'appliquait pas** (jeu servi en local ou sur GitHub Pages ; le fichier autonome n'était pas concerné). L'ancien service worker gardait le code en cache, et la nouvelle version attendait la fermeture de tous les onglets : un simple rechargement laissait l'ancien code tourner avec les nouvelles questions. Après le dépôt de la rc.5, on pouvait donc avoir les questions de la rc.5 sans le jeu à un joueur ni l'option « Questions d'expert ».
  - `sw.js` : la nouvelle version s'active dès qu'elle est installée (`skipWaiting`). Une page déjà ouverte garde son code en mémoire, puisque tous les modules sont importés au démarrage. Les fichiers sont téléchargés sans passer par le cache HTTP du navigateur (`cache: 'reload'`), et les fichiers chargés plus tard sont revalidés.
  - `js/main.js` : quand la nouvelle version prend la main, la page se recharge, mais seulement à l'accueil, dans les réglages, les règles ou les statistiques. Pendant une partie, le rechargement attend le retour à l'accueil. Les sauvegardes ne sont jamais touchées.
  - Nouveau parcours `tests/e2e/e2e_maj.py` : rc.3 installée → rc.6 déposée dans le même dossier → version suivante à l'accueil → mise à jour reçue hors de l'accueil.

### Corrigé (fiches, avant intégration)
- Trois questions des fiches doublonnaient des fiches du fil A ; elles sont remplacées au même niveau : AlphaFold (Biochimie, déjà en Intelligence artificielle) → effet Warburg ; courbe de Keeling (Écologie scientifique, déjà en Écologie et recyclage) → Raymond Lindeman ; microplastiques (Polymères, déjà en Écologie et recyclage) → le pétrole, matière première des plastiques.

## v1.0.0-rc.5 — 22 décembre 2026

### Ajouté
- **Base `quiz-party-database` v1.5.0 intégrée : 17 176 questions** (contre 14 106), 135 catégories (contre 119), 42 collections. Les 3 070 nouvelles questions viennent des fiches de la base complète du 21 décembre (lots v1.4.0-A, v1.4.0-B et sciences) : 89 nouveaux sous-thèmes, dont 1 000 questions scientifiques.
  - 16 nouvelles catégories : Artisanat et design, Web et réseaux sociaux, Divertissement (humoristes, radio, télé-crochets), Justice, police et secours, Voyages, Société (argent, langues, mariage), Civilisations anciennes, Faune sauvage, Sports de précision, et 7 catégories de **sciences pointues** (programmation, matériel informatique, réseaux, cellule, biologie moléculaire, physique, mathématiques).
  - Nouveau préréglage « 🎓 Sciences pointues » (seulement ces 7 catégories). Les préréglages Grand public, Culture pop et Savoirs les laissent éteintes : une soirée ordinaire ne tombe pas sur une question de biologie moléculaire sans l'avoir choisi.
  - Les questions existantes ne changent pas (0 modifiée, 0 retirée).
- **Questions d'expert** : les fiches scientifiques ont 5 niveaux, le jeu en a 3. Les niveaux 4 et 5 (400 questions) sont rangés au niveau 3 avec la mention `expert` et ne sortent que si l'on active « 🎓 Questions d'expert » dans 🎯 Catégories (désactivé par défaut). Pendant la partie, elles portent l'étiquette 🎓.
- **Partie à un seul joueur** (décision J-D21) : « Chacun pour soi » accepte désormais **1 joueur** pour Apéro, Prise de risque, Le Grand Pari, Contre-la-montre et Tous en scène.
  - Les **jokers sont bloqués** : main vide, pas d'écran Jokers, pas de joker de palier au Sprint, pas de Loges dans Tous en scène. Les mises (dont la Mise royale) restent.
  - Prise de risque : le joueur juge lui-même sa réponse orale.
  - Le Duel (2 unités) et Le Fauteuil (3 ou plus) restent impossibles seul, par nature ; l'écran « Quel jeu ? » l'explique. « En équipes » est grisé avec une seule personne.
  - Tous en scène seul demande le **service connecté 0.7.0** (ou le relais local de cette version) : le jeu vérifie la version et explique comment redéployer.
- **Service connecté et relais local 0.7.0** : un salon d'une seule unité est accepté ; pas de phase Joker ni de Loges dans ce cas.
- Tests : 6 tests unitaires (questions d'expert, choix à symboles, 1 joueur dans chaque moteur) ; `service-live/test/solo.test.mjs` ; parcours `tests/e2e/e2e_solo.py` (Apéro, Prise de risque et Grand Pari à 1 joueur, 390 px).

### Modifié
- Validateur : deux propositions ne sont plus déclarées identiques quand elles ne diffèrent que par un signe ou un symbole (−70 mV et +70 mV, C++ et C#, lettres grecques). Casse, accents et ponctuation de bord restent ignorés.
- `tests/e2e/e2e_categories.py` et `e2e_options.py` lisent le nombre de catégories dans `categories.json` (ils attendaient 103) ; `e2e_gp.py` laisse 0,4 s à la sauvegarde avant de recharger (le test rechargeait plus vite que l'écriture IndexedDB) ; `e2e_a11y_pads.py` contourne la politique de sécurité du relais pour injecter axe-core et vise le centre du bouton à maintenir.

## v1.0.0-rc.4 — 21 décembre 2026

### Ajouté
- **Relais local** (`tools/relais-local/relais.mjs`, lanceur Windows `Lancer-Quiz-Party-PC.bat`) : sur un PC avec Node.js 18 ou plus, sans rien installer d'autre, un seul programme sert les fichiers du jeu sur le réseau local **et** remplace le service Cloudflare (mêmes routes, mêmes messages, mêmes moteurs `js/live/*-engine.js`). Les téléphones du même Wi-Fi rejoignent le PC par QR code, sans Internet ni service en ligne.
  - Serveur WebSocket intégré (RFC 6455), sans dépendance ; compression gzip des fichiers ; aucun fichier caché ni hors du dossier du jeu n'est servi.
  - Adresse réseau du PC choisie automatiquement (Wi-Fi ou Ethernet de la box avant les cartes virtuelles, WSL, VPN) et affichée dans la fenêtre ; « Essayer une autre adresse » sous le QR code si le PC en a plusieurs.
  - Salons sauvegardés dans un fichier temporaire : un relais relancé reprend les parties en cours (6 h), les téléphones se reconnectent seuls.
  - Messages en français dans la fenêtre : adresses, pare-feu Windows (réseaux privés), port déjà utilisé, Node.js absent ou trop ancien.
- **Détection du relais par le jeu** (`js/live/local.js`) : le relais marque la page qu'il sert ; le jeu interroge alors `/api/health` et prend le PC comme service. Ailleurs (GitHub Pages, simple serveur), aucune requête supplémentaire. Les QR codes de Tous en scène, du banc et des pupitres contiennent l'adresse réseau du PC, jamais `localhost`.
- **Tous en scène** : sur le PC du relais, « 📺 Écran télé » est proposé d'office ; les textes parlent de Wi-Fi au lieu d'Internet.
- **Pupitres téléphones du Grand Pari** (`js/live/pads.js`, écran `js/ui/screens/pads.js`) : option « 📱 Sur les téléphones » ou « ✋ Aux doigts » sur l'écran des règles (téléphones d'office sur le PC du relais ; proposée aussi avec le service Cloudflare). Chaque joueur ou équipe répond en secret sur son téléphone (1 à 4 comme les doigts, ou Passer, modifiable jusqu'à la correction). Les réponses préremplissent la grille, qui reste corrigeable. Quand tout le monde a répondu, on passe directement à la saisie, sans signal. Les téléphones affichent la correction. Un joueur sans téléphone joue aux doigts. Bouton « QR » pendant la saisie. Le PC rechargé en pleine question retrouve les réponses. Jokers, mises, Sprint et départage restent saisis sur le PC. Rien n'entre dans le journal de la partie.
- Moteur du salon « banc » : titre du salon et passe autorisée par question (réponse −1). **Service connecté 0.6.0** (`service-live`) : nécessaire seulement pour les pupitres du Grand Pari via Cloudflare (`npx wrangler deploy`).
- Tests : `tools/relais-local/relais.test.mjs` (fichiers, politique de sécurité, gzip, chemins interdits, choix de l'adresse, pupitres, reprise après redémarrage) ; parcours `tests/e2e/e2e_pads.py` (PC 1280 px + 3 téléphones, un joueur aux doigts, rechargement du PC en pleine question).

### Modifié
- Service worker : les requêtes `/api/` ne passent jamais par le cache (sinon le PC du relais aurait pu lire un ancien état de salon).
- `service-live/test/screen.test.mjs` : version attendue 0.6.0 ; attente explicite de la vue des pupitres (l'ordre d'arrivée entre deux connexions n'est pas garanti).

### Corrigé
- Grille de saisie du Grand Pari, mises et départage : le choix coché ne se voyait que dans la ligne de résumé. Il est maintenant surligné comme les autres boutons à bascule.

## v1.0.0-rc.3 — 18 décembre 2026

### Ajouté
- **Tous en scène : écran télé.** Avant d'ouvrir le salon, l'hôte choisit le rôle de son appareil : « 📺 Écran télé (ne joue pas) » ou « 📱 Pupitre de l'hôte (joue) ». L'écran télé est proposé par défaut sur un grand écran avec souris (ordinateur).
  - L'écran ne prend aucun pupitre : chaque équipe (ou joueur) rejoint avec son téléphone, par le QR code affiché en grand.
  - Il affiche pour toute la salle, en paysage : le salon (QR code, code, équipes prêtes), le vote, la phase des jokers, la question et ses quatre propositions numérotées comme sur les téléphones, le chrono, qui a répondu (jamais quoi), le buzzer (TOP, main, propositions barrées), la correction avec la bonne réponse et l'explication, les Loges, le départage et le podium.
  - Il fait la régie : il tire les thèmes et les questions dans sa banque et selon ses catégories. **N'importe quel téléphone** (ou l'écran) lève le rideau et passe à la question suivante.
  - Si l'écran se ferme ou perd le réseau, la partie se met en pause sur tous les téléphones ; elle reprend toute seule, avec le temps qui restait, dès que l'écran revient (Accueil → Revenir au salon).
  - Il faut le **service connecté 0.5.0** : le jeu vérifie sa version avant d'ouvrir un salon avec écran télé et explique comment le redéployer.
- **Banc de validation seul** (🛠 Développeur → 👤 Commencer seul), sur PC ou téléphone : la réponse touchée (ou tapée : 1 à 4, V / F) affiche aussitôt la correction ; « Je ne sais pas » la montre sans répondre ; « Valider » enchaîne sur la question suivante (← pour revenir) ; verdicts rapides sous les propositions sur petit écran. La règle de décision (12 défauts critiques au plus sur 400) ne change pas. Le banc à plusieurs est inchangé.
- Service connecté **0.5.0** (`service-live`) : jeton de l'hôte reconnu comme écran télé, vue d'écran, pause et reprise automatiques. Le mode sans écran est inchangé.
- Tests : 4 tests unitaires du moteur (écran télé) ; test d'intégration `service-live/test/screen.test.mjs` ; parcours `tests/e2e/e2e_tv.py` (ordinateur 1280 × 720 + 3 téléphones, coupure et retour de l'écran) et `tests/e2e/e2e_banc_solo.py` (banc seul à 1280 et 390 px, sauvegarde et reprise).

### Modifié
- Après une coupure réseau, la régie (pupitre de l'hôte ou écran télé) renvoie les thèmes ou les questions qui ont pu se perdre.

## v1.0.0-rc.2 — 18 décembre 2026

### Ajouté
- **Base `quiz-party-database` v1.2.0** dans `data/questions/` : mêmes 10 000 questions (identifiants et textes inchangés), **103 catégories**, **catégories multiples** (1 725 questions dans deux ou trois catégories) et **16 collections**. Échantillon du banc inchangé (mêmes 400 questions, même ordre).
- **Catégories multiples** (`js/questions/categories.js`) : `categoriesOf()` renvoie la catégorie principale puis les secondaires du champ `secondaires`. Règle de tirage : une question est exclue seulement si **toutes** ses catégories sont désactivées (ou si son thème entier l'est). Les questions des paquets privés ne sont jamais exclues par une catégorie.
- **Soirée à thème** : choix d'une collection sur l'écran 🎯 Catégories, noté `col:<id>` dans `themesOff`. Il passe donc, comme les catégories, dans l'événement de création de la partie, les sauvegardes, la revanche et tous les tirages (vote, Quiz général, Duel, Fauteuil, départages, Sprint). Les préréglages, « Inverser » et « Tout réactiver » gardent la collection choisie. Le résumé (accueil, Personnaliser) affiche la collection.
- Écran 🎯 Catégories : rubriques de thème **repliables** (ouverture mémorisée pendant la visite), stock affiché par catégorie en comptant les secondaires et la collection choisie, note sur les catégories multiples.
- Tests : 2 tests unitaires (catégories multiples, collections, fichier de la v1.1.0 encore lu) ; parcours `tests/e2e/e2e_categories.py` (écran à 320 px, Apéro express avec la collection Animaux, Apéro avec une seule catégorie qui reçoit des questions d'un autre thème).

### Corrigé
- Boutons « Toutes / Aucune » de l'écran 🎯 Catégories : le nom lu par les lecteurs d'écran contient maintenant le texte affiché (« Aucune catégorie en Films (tout désactiver) »). axe-core signalait 8 violations `label-content-name-mismatch` ; il n'en signale plus, en thème sombre comme en thème clair.
- Parcours `tests/e2e/e2e_options.py` : il cherchait encore les boutons « Thèmes autorisés », remplacés par l'écran 🎯 Catégories depuis la v1.0.0-rc.1, et échouait. Il règle désormais le Sport seul depuis cet écran.

### Modifié
- Service connecté : adresse `https://quiz-party-live.lolo-quizz.workers.dev` inscrite dans `js/config.js` (`LIVE.url`), pour que Tous en scène et le banc sur téléphones fonctionnent sans réglage.
- Un fichier `categories.json` de la v1.1.0 reste lu (catégorie principale seule, sans collection).
- Les préférences de catégories enregistrées avec les identifiants de la v1.1.0 (par exemple `cat:cg-litterature`) n'ont plus d'effet.

## v1.0.0-rc.1 — 17 décembre 2026

Version présentée entre collègues avant la recette sur appareils réels.

### Ajouté
- **Banque `quiz-party-database` v1.1.0 : 10 000 entrées** (9 150 QCM, 850 Vrai/Faux), contre 7 508 avec la v1.0.1. Les identifiants et contenus des 7 508 entrées précédentes sont inchangés : sauvegardes, « déjà vu » et questions contestées restent valables.
- **Choix des catégories** (`js/ui/screens/categories.js`, `data/questions/categories.json`) : 46 catégories fines regroupées par thème, accessibles depuis l'accueil (🎯 Catégories) et depuis « Personnaliser » ; préréglages *Tout le jeu*, *Soirée grand public*, *Culture pop*, *Savoirs et patrimoine* ; Toutes / Aucune par thème, inversion, « Tout réactiver » ; alerte sous 120 QCM. Les catégories exclues sont enregistrées dans `themesOff` (`cat:<id>`) et respectées par tous les tirages (vote, Quiz général, Duel, Fauteuil, départages, Sprint). Nouvelle catégorie « Langue, presse et médias » 📰.
- **Mode développeur** (`?dev` ou lien en pied d'accueil) et **banc de validation** (`js/dev/banc.js`, `js/dev/binom.js`, `js/ui/screens/dev.js`) :
  - échantillon de 400 questions tiré par la base (stratifié thème × niveau × type, allocation de Hamilton, tirage systématique, graine `quiz-party-1.1.0-validation`) ;
  - 2 joueurs ou plus, au clavier ou à la souris du PC (une rangée AZERTY par joueur), ou sur téléphone par QR code (`?banc=CODE`, salon « banc » du service connecté) ;
  - révélation, verdict Valider / À corriger / Rejeter, motifs à cocher, commentaire ;
  - sauvegarde automatique (IndexedDB) après chaque verdict, reprise, liste et statistiques, export JSON et CSV, import d'une session ;
  - règle de décision : acceptation si 12 défauts critiques au plus sur 400 (borne de Clopper-Pearson unilatérale à 95 % ≤ 4,82 %), rejet anticipé au 13e.
- **Service connecté 0.4.0** : salon « banc » (`js/live/banc-engine.js`) à côté de Tous en scène, tests `service-live/test/banc.test.mjs`.
- Le fichier de test autonome embarque `categories.json` et l'échantillon.
- Tests : `tests/unit/categories.test.js` (classification, préréglages, tirages filtrés, loi binomiale et sessions du banc).

### Corrigé
- Fichier de test autonome : l’écran 🎯 Catégories ne s’ouvrait pas (« Oups… »). `tools/build-standalone.mjs` gère désormais les imports circulaires (`setup.js` ↔ `categories.js`) en déclarant les fonctions exportées en tête de module, comme les modules ES.

### Modifié
- Dans « Personnaliser », le résumé des réglages indique le nombre de catégories actives, et la rubrique « Catégories » remplace la liste des thèmes autorisés quand la classification est disponible.

## v0.9.0 — 15 décembre 2026

### Ajouté
- **Thème clair « Plateau de jour »** : Réglages → Confort → Apparence (Auto, qui suit le téléphone ; Sombre ; Clair). Jetons dédiés, couleur de barre du navigateur adaptée, contour des emblèmes d'équipe en clair.
- **Taille du texte** : A (100 %), A+ (115 %), A++ (130 %).
- **Écran « La soirée »** (accueil et podium) : nombre de parties et de questions, parties par mode, palmarès (victoires / parties), plus longue série de victoires, record par mode, thèmes les plus joués (`js/core/stats.js`). Chaque fin de partie enregistre désormais les noms, scores et thèmes ; les parties plus anciennes comptent dans les totaux et les victoires.
- **Audit d'accessibilité automatisé** `tests/e2e/e2e_a11y.py` (axe-core 4.14, WCAG 2.1 A et AA) : 21 écrans en thème sombre et 21 en thème clair, à 320 px ; cibles tactiles ; texte à 130 % sans défilement horizontal sur 8 écrans.
- Tests : 2 tests des statistiques. 102 tests automatiques au total.

### Corrigé (audit)
- Boutons de réponse : le nom lu par les lecteurs d'écran contient désormais le texte affiché (« Réponse 1 : … » en texte masqué, emoji des doigts en décor CSS).
- Boutons de taille du texte : nom accessible cohérent avec « A+ », « A++ ».
- En-têtes repliables (« Personnaliser », « Options », « Format CSV ») et liens des Crédits : 48 px de haut au moins ; cases à cocher qui ne rétrécissent plus.
- Retour de l'écran des cartes : « Personnaliser » reste ouvert.

## v0.8.0 — 15 décembre 2026

### Ajouté
- **Réglages par mode** dans « Personnaliser » (`js/core/options.js`), valeurs des règles marquées ★ :
  - longueur : Apéro et Prise de risque 12 / 20 / 30 / 40 questions ; Grand Pari 4 / 7 / 10 par manche ; Contre-la-montre 1 / 2 / 3 manches ; Duel et Fauteuil 3 / 4 / 6 par manche ;
  - durée des séries du Contre-la-montre : 30 / 45 / 60 s ;
  - barèmes : Prise de risque 1·2·4, 1·3·5 ou 1·2·3 ; manches du Grand Pari 1·2·3, 1·1·1 ou 1·2·4 ; Duel et Fauteuil 1·3·5 ou 1·2·4 ;
  - **thèmes autorisés** : un thème exclu disparaît de tous les tirages (vote, Quiz général, thèmes du Duel, départages, Sprint) ; au moins un thème reste autorisé ;
  - résumé des réglages modifiés à côté de « Personnaliser » ; choix mémorisés par mode ; la revanche reprend les réglages de la partie ;
  - les écrans (aides, bouton « Accordé », explications avant la partie, barre du Grand Pari) affichent le barème choisi.
- **Cartes à imprimer** du Grand Pari (`js/ui/screens/cards.js`, `css/print.css`) : planche A4 de 8 cartes par unité (1 à 4, VRAI, FAUX, PASSE, nom), planche jokers et mises en option ; accessibles depuis « Personnaliser » et l'écran d'explication.
- Tests : 5 tests des réglages (défauts, longueurs, barèmes, anciennes parties) ; parcours `tests/e2e/e2e_options.py` (Prise de risque 12 questions, barème 1·3·5, Sport seul, revanche, mémorisation ; cartes en PDF : 3 et 6 pages). 100 tests automatiques au total.

### Modifié
- Les réglages sont enregistrés dans l'événement de création de la partie : une partie sauvegardée avant la v0.8.0 se reprend avec les valeurs d'origine.
- L'interrupteur « Partie express » est remplacé par le choix de la longueur (il reste pour Tous en scène) ; « Apéro express » de l'accueil choisit 12 questions. Les parcours Playwright ont été adaptés.

## v0.7.0 — 15 décembre 2026

### Ajouté
- **Éditeur « Mes questions »** (accueil et Réglages) :
  - paquets privés sur le téléphone : créer, renommer, supprimer, chercher une question ;
  - écrire, modifier et supprimer des **QCM** (bonne réponse + 3 mauvaises, mélangées à l'affichage) et des **Vrai/Faux**, avec thème, niveau, explication, sous-thème, réponses acceptées à l'oral et réponse libre autorisée ou non ;
  - messages d'erreur en clair, avertissement si un énoncé identique existe déjà dans la banque, bouton « Ajouter et écrire la suivante » ;
  - **thèmes perso** (« Notre bande »…) avec leur libellé, **proposés au vote** comme les autres dès qu'ils ont assez de questions pour une manche ; le nombre de questions et l'état « proposé au vote » s'affichent.
- **Import et export CSV** (`js/questions/csv.js`) au format du `questions.csv` de la base (« ; », BOM, bonne réponse en clair puis 3 leurres, `VRAI`/`FAUX`, variantes séparées par « | ») + colonnes facultatives `type_reponse` et `oral_ok`. Lecture tolérante (séparateur « , » ou tabulation, en-têtes accentués, thèmes par libellé, niveaux en mots, identifiants créés) ; chaque ligne refusée est signalée avec son numéro. Le fichier `questions.csv` complet de la base (4 416 lignes) se relit sans erreur, et l'aller-retour export → import est identique.
- Import d'un fichier **CSV ou JSON** depuis l'éditeur ou les Réglages ; réimporter un paquet déjà présent le **remplace** après confirmation (ses propres identifiants ne sont plus signalés comme doublons). Export **JSON** d'un paquet. Modèle CSV téléchargeable.
- Tests : 6 tests CSV (lecture, format de la base, saisie « maison », erreurs par ligne, aller-retour, thème perso au vote) ; parcours navigateur `tests/e2e/e2e_editor.py`. 95 tests automatiques au total.

### Modifié
- La banque affiche le libellé des thèmes perso (déclaré par `paquet.themes`) au lieu de leur identifiant.
- Réglages : l'ancien bouton « Importer un paquet (JSON) » est remplacé par l'accès à Mes questions et par un import CSV ou JSON.
- Les zones de texte utilisent la police du jeu.

## v0.6.1 — 15 décembre 2026

### Modifié
- **Banque de questions : base `quiz-party-database` v1.0.0-rc.3** (paquets de recette, empreintes SHA-256 vérifiées) : **3 741 QCM et 675 Vrai/Faux** (contre 3 220 et 628), validée par le jeu : 4 416 questions, 0 erreur.
  - Nouveau lot original `quiz-party/` (521 QCM, 47 V/F, CC BY-SA 4.0) : Disney et Pixar, James Bond, comédies françaises, séries, rap et variété, jeux de société, expressions, marques, vie quotidienne…
  - Toutes les cellules thème × niveau dépassent 60 QCM ; niveau 1 : 591 QCM (contre 390) ; 142 V/F de niveau 1 (contre 109).
  - 123 sous-thèmes, dont 69 d'au moins 12 QCM (Duel) et 28 d'au moins 24 (manche 2 du Fauteuil à 4 prétendants).
  - `typeReponse` sur tous les QCM ; variantes orales enrichies (nom de famille seul, etc.).
  - Continuité : les 3 848 identifiants de la rc.2 sont conservés, aucune bonne réponse modifiée (31 énoncés reformulés). Les sauvegardes, l'historique « déjà vu » et les questions contestées restent valables.
- Aucune modification du code du jeu en dehors du numéro de version.

## v0.6.0 — 15 décembre 2026

### Ajouté
- **Le Fauteuil classique** (D18, validée le 15/12), dès 3 joueurs ou équipes, sur un seul téléphone, en individuel et en équipes :
  - **qualifications** en deux manches (Quiz général, puis thème précis tiré au sort, même niveau question par question pour tous), Duo 1 / Carré 3 / Cash 5 ; 6 questions par prétendant et par manche jusqu'à 4 prétendants, 3 de 5 à 8, 2 au-delà (express : 3, puis 2) ;
  - sans champion : les **deux meilleurs** vont en finale, le premier choisit les thèmes (égalité entre eux : chifoumi) ;
  - avec un champion : il ne joue pas les qualifications, **lit les questions et valide les Cash** ; le meilleur prétendant devient challenger ; le champion choisit les thèmes et **garde le Fauteuil en cas d'égalité** ;
  - **barrage en Cash** pour une place en finale (ceux qui trouvent passent, trop nombreux : eux seuls rejouent ; tirage au sort reproductible après 10 séries ou faute de questions) ;
  - **finale du Duel** (3 parties, choix des thèmes, mort subite sans champion) ;
  - **règne** : le vainqueur s'assoit dans le Fauteuil ; nombre de défenses réussies affiché ; bouton « Partie suivante (défense du Fauteuil) » ; changer de joueurs ou d'équipes, ou « Libérer le Fauteuil », le libère ; champion conservé dans la sauvegarde de la soirée ;
  - les finales du Fauteuil rejoignent l'historique des thèmes (marquées 👑).
- Tests : 7 tests du Fauteuil (nombre de questions, qualification et barrage, champion qui garde ou perd le Fauteuil, trop de gagnants au barrage, chifoumi, tirage au sort, réservation pour 5 joueurs) et 1 test du Sprint à 15 ; parcours navigateur `tests/e2e/e2e_fauteuil.py`. 89 tests automatiques au total.

### Modifié
- **Sprint Vrai/Faux du Grand Pari : 15 affirmations au plus** (D19 du 15/12, 10 auparavant). Les parties sauvegardées avec un Sprint de 10 se reprennent sans changement.
- Moteur du Duel généralisé à plus de deux unités (`js/core/duel.js`) : le Duel se comporte exactement comme avant (mêmes tests). `reserveDuel` réserve pour 2 à 12 joueurs.
- Le Duel : les trois interprétations sont confirmées (D14) ; la mention « à confirmer » est retirée des règles.
- Règles (`docs/REGLES_DU_JEU.md` 2.5) : §6.4 Sprint à 15, §8.4 confirmé, §9 Fauteuil classique réécrit ; décisions D14, D18, D19 et convention « D11 (jeu) / D11 (base) » dans le cahier des charges.

## v0.5.1 — 15 décembre 2026

### Modifié
- **Banque de questions : base `quiz-party-database` v1.0.0-rc.2** (paquets de recette) : **3 220 QCM et 628 Vrai/Faux** (contre 790 et 125), 8 sources (Insee, Met, Nobel, OpenQuizzDB, Qulture, UNESCO patrimoine immatériel et mondial, Wikipédia), 103 sous-thèmes dont 33 d'au moins 12 questions pour le Duel. Validée par le jeu : 3 848 questions, 0 erreur. Relecture humaine toujours en attente côté base. Licences par paquet : `data/questions/CREDITS.md`.
- Les parcours Playwright sont désormais livrés dans `tests/e2e/`.

## v0.5.0 — 15 décembre 2026

### Ajouté
- **Le Duel** (D14 du 15/12), face-à-face à 2 joueurs ou 2 équipes, sur un seul téléphone :
  - à chaque question, après lecture : **Duo** (2 propositions) 1 pt, **Carré** (4) 3 pts, **Cash** (réponse libre validée par l'adversaire) 5 pts ;
  - manche 1 en Quiz général, manche 2 sur un **thème précis tiré au sort** (sous-thème), même niveau question par question ; 6 questions chacun (3 en express) ;
  - le vainqueur des manches 1 et 2 devient **maître des thèmes** ; égalité de manches : **chifoumi** ;
  - **finale en 3 parties** : 4 thèmes proposés à chaque partie, le maître impose le thème de l'adversaire puis prend le sien (parties 1 et 2), puis chacun choisit le sien (partie 3) ; les thèmes non choisis sont retirés ;
  - victoire au total de la finale ; égalité : **mort subite en Cash** ;
  - **historique des duels** (accueil et podium) : thèmes joués, scores, vainqueurs ; les thèmes les moins joués sont proposés en premier ; inclus dans la sauvegarde manuelle.
- Moteur `js/core/duel.js`, thèmes précis `js/questions/duelThemes.js`, écrans `js/ui/screens/duel.js` ; les écrans de question de Prise de risque sont réutilisés.
- Tests : 5 tests du Duel (barème, choix des thèmes et retraits, chifoumi, mort subite, thèmes proposés et repli) ; parcours navigateur 2 joueurs (320 px, express) et 2 équipes (390 px), avec rechargement en pleine finale. 81 tests automatiques au total.

### Modifié
- Validation orale : le bouton « Accordé » affiche les points du mode (+4 en Prise de risque, +5 en Duel).
- Règles §8 (Le Duel) et §9 (proposition du **Fauteuil classique**, D18, à valider) ; « La Corde » est abandonnée.

## v0.4.0 — 15 décembre 2026

### Ajouté
- **Contre-la-montre** (relais), téléphone partagé, en individuel et en équipes :
  - 3 manches votées (1 en express) ; à chaque manche, une série par unité : **45 s, 10 questions au plus**, question suivante dès la réponse, « Passer » possible ;
  - **correction en fin de série** (question, bonne réponse, réponse donnée, bouton Contester), 1 point par bonne réponse ;
  - même thème et même suite de niveaux pour toutes les unités ; ordre de passage qui tourne d'une manche à l'autre ;
  - en équipes, **relais** : l'écran indique le coéquipier qui doit répondre ;
  - **pause (D6)** : chrono figé, question affichée comptée comme passée, écran « Série en pause » ; après un rechargement brutal, reprise avec le temps sauvegardé chaque seconde ;
  - égalité en tête : **mini-relais de 20 s** (5 questions), trois au plus, puis victoire partagée ;
  - seules les questions affichées sont marquées comme vues.
- Moteur `js/core/relais.js` (journal d'événements, branché sur la façade `js/core/game.js`) ; écrans `js/ui/screens/relais.js`.
- Tests : 5 tests du moteur (séries, rotation, refus des doubles appuis, pause D6, départages, partie express) ; parcours navigateur à 390 px (4 binômes, pause, rechargement, série jusqu'au gong) et 320 px (3 joueurs, égalité à 0 et départage). 76 tests automatiques au total.

### Modifié
- Règles §7 détaillées (déroulé, pause, départage, questions consommées).
- Écran « Quel jeu ? » : carte Contre-la-montre ; « Partie express » vaut 1 manche pour ce mode.

## v0.3.0 — 14 décembre 2026

### Ajouté
- **Tous en scène**, un smartphone par unité (2 à 12 pupitres), sans écran partagé (D16), en individuel et en équipes :
  - salon à code de 4 lettres et **QR code** (le lien transmet l'adresse du service), choix du pupitre, l'hôte lance la partie ;
  - **vote du thème sur les téléphones** (une voix par pupitre, modifiable, tirage au sort en cas d'égalité, clôture à 30 s) ;
  - écran **« Joker ? »** de 10 s avant chaque question avec l'indice (thème, sous-thème, niveau, type de réponse), choix secret, fermeture anticipée quand tous ont choisi ; **2 jokers de chaque type** (D15) : Réduction (2 propositions dont la bonne), Double, Blocage (premier annoncé, les suivants rendus), Vol (rien si la cible ne gagne rien) ;
  - manche 1 à 1 point (15 s) ; manche 2 à 2 points + **bonus de rapidité +3/+2/+1** selon l'ordre de réception, ex æquo sous 100 ms (D13) ;
  - **Les Loges** avant la question 12 : unités + 3 loges, la dernière au classement choisit en premier, une loge « Rappel » à deux jokers ;
  - manche 3 au **buzzer** : TOP après 1 s, faux départ = 1 s de pénalité, 5 s pour répondre, 3 points, proposition fausse barrée, main passée une seule fois, buzzer rouvert 5 s si personne d'autre n'avait buzzé, buzz simultanés (< 100 ms) = question à tous pour 1 point ;
  - départage au buzzer entre les ex æquo (3 questions, puis victoire partagée) ; podium ; victoire enregistrée dans la soirée du téléphone hôte ;
  - **coupures** : un pupitre absent marque 0 sans bloquer la partie et retrouve son siège ; si l'hôte décroche, pause pour tous, nouvel hôte élu, reprise du chrono où il s'était arrêté ; « Revenir au salon » sur l'accueil ; écran maintenu allumé (Screen Wake Lock) ;
  - Réglages → Tous en scène : adresse du service et test de connexion.
- **Service connecté** `service-live/` (Cloudflare Workers + Durable Objects SQLite, offre gratuite, D7) : serveur faisant foi, horodatage à la réception, alarmes pour les chronos, WebSocket en hibernation, salon effacé 6 h après la dernière action, guide de déploiement.
- Moteur pur `js/live/scene-engine.js`, partagé tel quel par le service et les tests (horloge injectée).
- Tests : 14 tests du moteur (jokers et leurs interactions, rapidité, Loges, buzzer, faux départ, simultanés, réouverture, pause de l'hôte, départages), test d'intégration WebSocket du service, parcours à 3 navigateurs. 71 tests automatiques au total.

### Modifié
- `index.html` : la directive `connect-src` autorise `*.workers.dev` (et `localhost` pour les essais).
- Accueil : bouton « Rejoindre un salon » ; écran Crédits : générateur de QR code (MIT).

### Non livré
- Vote sur smartphones pour les modes à un seul téléphone (Apéro, Prise de risque, Grand Pari) : reporté.
- Restent du lot v0.2.0 : cartes imprimables, banque de 800 QCM et 200 Vrai/Faux.

## v0.2.0 — 14 décembre 2026

### Ajouté
- **Le Grand Pari**, mode à questions communes sur un seul téléphone, en individuel et en équipes :
  - 30 questions en 3 manches votées (1, 2 puis 3 points + mise) ; partie express 4/4/4 ;
  - lecteur tournant parmi toutes les personnes, porte-parole tournant ; réflexion de 15 s ou temps libre, signal « MONTREZ ! » (visuel, son et vibration facultatifs) ;
  - grille de saisie des doigts montrés, **maintien d'une seconde pour révéler** (confirmation au clavier) ;
  - jokers **Écho, Double, Bouclier, Vol**, annoncés après la lecture dans un ordre qui tourne (D1) ; main de départ Écho + Double ;
  - **mises** en manche 3 (0 à 2, plafonnées au score) ;
  - **Sprint Vrai/Faux** après la 1re question de la manche 3 : 10 affirmations au plus, palier 3 = joker surprise, palier 5 = joker au choix + **Mise royale** (mises jusqu'à 3) ;
  - correction d'une saisie après révélation jusqu'à la question suivante, affichée à toute la table (D2) ;
  - départage commun aux ex æquo (3 questions au plus, puis victoire partagée), lecteur conseillé hors des unités à égalité ;
  - détail des effets à chaque correction (joker, mise, vol subi), classement en fin de manche.
- Moteur `js/core/common.js` (journal d'événements) et façade `js/core/game.js` ; écrans `js/ui/screens/gp.js` et `shared.js`.
- Tests : la **partie commentée des règles (§6.6) est rejouée à l'identique** (8/7/7/5 → 21/23/20/17 → 38/36/35/33 → 35/40/40/33, Verts au départage) ; jokers, Écho sans chaîne, mises, correction D2, Sprint ; 200 parties aléatoires. 57 tests au total.

### Non livré dans cette version (prévu au plan v0.2.0)
- Cartes de réponse imprimables.
- Banque cible de 800 QCM et 200 Vrai/Faux : la base v0.0.2 en fournit 790 et 125.

## v0.1.1 — 14 décembre 2026

### Ajouté
- `tools/build-standalone.mjs` : construit une **version de test en un seul fichier HTML** (`quiz-party-v0.1.1-autonome.html`), ouvrable par double-clic sur un PC sans Python ni serveur, et sans réseau. Le fichier intègre le code, les styles, les polices et les 915 questions.
- L'accueil affiche « fichier de test » dans cette version.

### Modifié
- `js/app.js` : la banque peut être lue depuis le fichier lui-même (version autonome) ; aucun changement pour la version publiée.

## v0.1.0 — 14 décembre 2026

### Ajouté
- Modes **Apéro** et **Prise de risque**, en individuel (2 à 12) et en équipes (2 à 6 × 1 à 6).
- Partie standard de **30 questions** en **3 manches** ; le nombre de tours est arrondi pour que chaque unité ait autant de questions (28 pour 4 unités, 32 pour 8, 24 pour 12) ; option « Partie express » (12 questions).
- **Vote du thème** avant chaque manche : 4 thèmes proposés dont Quiz général, une voix par personne, main levée ou urne secrète, roue de tirage au sort en cas d'égalité (résultat reproductible après rechargement).
- **Difficulté** : Facile, Moyen, Difficile, Mélangé (même niveau pour toutes les unités d'un tour).
- Liste de personnes de la soirée, noms par défaut, doublons signalés, équipes mélangées et équilibrées, échanges, renommage, porte-parole tournant.
- Moteur à **journal d'événements** : refus des doubles appuis, relecture identique après rechargement, aucun double crédit.
- Départage ordinaire (questions distinctes, 3 séries, puis victoire partagée), podium avec ex æquo, victoires par composition.
- Prise de risque : aides 1 / 2 / 4, réponse orale validée par le joueur suivant, rectification avant la question suivante.
- Chrono facultatif (20 ou 30 s), pause automatique quand la page devient invisible.
- Sauvegarde IndexedDB (repli localStorage puis mémoire avec avertissement), export et import de sauvegarde, « Effacer la soirée » (garde les paquets privés) et « Tout effacer ».
- Import de paquets privés JSON avec rapport de validation ; bouton « Contester » qui retire une question de ce téléphone.
- PWA (manifeste, service worker, hors ligne), identité « Plateau de nuit », sons synthétisés (coupés par défaut), réduction des animations.
- Outils : `tools/import/import.mjs` (bases existantes), `tools/validate-questions.mjs`.
- 47 tests automatiques, dont 300 parties aléatoires de contrôle.

### Banque de questions
- Intégration des paquets « recette » de la base **quiz-party-database v0.0.2** (produite séparément) : 790 QCM et 125 Vrai/Faux, sources Insee COG (Etalab 2.0), Nobel Prize Outreach (CC0), OpenQuizzDB (CC BY-SA 4.0), Qulture (CC BY 4.0). Crédits complets dans `data/questions/CREDITS.md`.
- **Statut éditorial : relecture humaine en attente** (indiqué par la base elle-même). Les Vrai/Faux sont chargés mais ne servent qu'à partir du Grand Pari (v0.2.0).

### Limites connues
- Seuls Histoire et géographie, Culture générale et Sciences et nature ont assez de questions pour être proposés au vote ; Films, Séries TV, Musique, Sport et Insolite (9 à 10 QCM chacun) ne le sont pas encore. Quiz général est toujours disponible.
- Peu de questions de niveau 1 (72) : la difficulté « Facile » ne permet pas une partie de 30 questions à 8 joueurs (le jeu le signale et propose une alternative).
- Pas encore testé sur iPhone ni Android réels (voir `tests/RECETTE.md`).
