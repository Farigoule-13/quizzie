# Quiz Party — Feuille de route

**Version du document** : 3.0 · 22 décembre 2026 (v1.0.0-rc.8)
Chaque version livrée = archive `quiz-party-vX.Y.Z.zip` complète (sources, ressources, questions, tests, README, CHANGELOG, ROADMAP) + compte rendu de tests qui distingue simulations et appareils réels.

Légende : **[DEMANDE]** version ou contenu demandé · **[RECO]** jalon intermédiaire recommandé · **(Dx)** décision.

---

## Vue d'ensemble

```
v0.0  Conception ──► D1–D19 tranchées ; D4 considérée validée ; plus de décision bloquante
v0.1.0  Socle + Apéro + Prise de risque · 30 questions, vote, difficulté · ≥ 480 QCM importés        [DEMANDE]
v0.2.0  Le Grand Pari (un téléphone) · ≥ 800 QCM + 200 V/F                                           [DEMANDE, adapté]
v0.3.0  Module connecté (Cloudflare) : Tous en scène sur smartphones + vote sur smartphones          [DEMANDE]
v0.4.0  Contre-la-montre                                                                             [RECO]
v0.5.0  Le Duel (D14)                                                                                [LIVRÉ]
v0.6.0  Le Fauteuil classique (D18) · Sprint à 15 (D19)                                              [LIVRÉ]
v0.7.0  Éditeur, CSV, paquets privés, thèmes perso au vote                                           [LIVRÉ]
v0.8.0  Réglages par mode (longueur, durées, barèmes, thèmes) · cartes à imprimer                   [LIVRÉ]
v0.9.0  Thème clair, taille du texte, audit d'accessibilité, statistiques de soirée                  [LIVRÉ]
v1.0.0-rc.1  Base v1.1.0 (10 000 entrées) · 46 catégories au choix · mode développeur et banc        [LIVRÉ]
v1.0.0-rc.2  Base v1.2.0 · 103 catégories, catégories multiples, 16 collections (soirées à thème)    [LIVRÉ]
v1.0.0-rc.3  Tous en scène : écran télé · service 0.5.0 · banc de validation seul                   [LIVRÉ]
v1.0.0-rc.4  Relais local sur PC (téléphones par QR code, sans Internet) · pupitres du Grand Pari    [LIVRÉ]
v1.0.0-rc.5  Base v1.5.0 (17 176) · sciences pointues, questions d'expert · jeu à 1 joueur (J-D21)   [LIVRÉ]
v1.0.0-rc.6  Base v1.6.0 (18 476) · 12 catégories de sciences pointues, 920 questions d’expert       [LIVRÉ]
v1.0.0-rc.7  Partie ciblée : choix d’un ou plusieurs sous-thèmes (528), recherche                    [LIVRÉ]
v1.0.0-rc.8  Base v1.7.0 (20 276) · pop culture, Tolkien, séries, animaux, Vrai/Faux en fiches       [LIVRÉ]
v1.0.0-rc.9  La Roulette · Thèmes à la carte (83 thèmes transversaux) · un téléphone par joueur dans tous les modes   [LIVRÉ]
v1.0.0-rc.31 Lycée (1 950 questions), spécialités et séries · choix de l’année de rentrée · anciens programmes de prépa   [LIVRÉ]
v1.0.0-rc.30 Molécules, cartes, constellations, animations · chimie organique de prépa · GIF, tableaux et animaux        [LIVRÉ]
v1.0.0-rc.29 Questions avec image dans tous les modes · équations et figures scolaires · outil de choix des photos        [LIVRÉ]
v1.0.0-rc.28 Difficulté : un seul niveau, ou un niveau et ceux d’en dessous                                              [LIVRÉ]
v1.0.0-rc.27 La Roulette : mémoire des thèmes, Super Cash différent pour chacun, barème 1 · 3 · 5                       [LIVRÉ]
v1.0.0-rc.26 Roulette et Duel en même temps : la même question pour tous                                                  [LIVRÉ]
v1.0.0-rc.25 Roulette et Duel joués en même temps · « Prêt » sur les téléphones · chrono visible                               [LIVRÉ]
v1.0.0-rc.24 Prépas scientifiques (1 470 questions, 9 filières) · mode Scolaire Cash                                       [LIVRÉ]
v1.0.0-rc.23 Affichage PC par bouton · clavier · scores toujours visibles                                                   [LIVRÉ]
v1.0.0-rc.22 Base v1.15.0 (25 873) · 18 livres et sujets de maths · 176 catégories · lots de soirée terminés              [LIVRÉ]
v1.0.0-rc.21 Base v1.14.0 (25 333) · 24 films, cinéastes et séries · 173 catégories                                 [LIVRÉ]
v1.0.0-rc.20 Mode Scolaire : 3e complète, six matières, 360 questions                                             [LIVRÉ]
v1.0.0-rc.19 Mode Scolaire (90 questions de 3e, banque séparée) · base v1.13.0 (24 523) · 167 catégories              [LIVRÉ]
v1.0.0-rc.18 La Roulette : Super Cash, +5 ou −5                                                      [LIVRÉ]
v1.0.0-rc.17 La Roulette : nombre de questions par manche au choix (jusqu’à 6 Duo, 6 Carré, 6 Cash)                 [LIVRÉ]
v1.0.0-rc.16 Base v1.12.0 (23 713) · correction de la banque (lots 1 à 8 de la vérification) · questions 2026          [LIVRÉ]
v1.0.0-rc.15 Base v1.11.0 (23 706) · mythes du monde, croyances, stars · 163 catégories · lots de rédaction terminés   [LIVRÉ]
v1.0.0-rc.14 Base v1.10.0 (22 776) · 7 catégories nouvelles, catégories maigres complétées · 306 thèmes transversaux   [LIVRÉ]
v1.0.0-rc.13 Base v1.9.0 (21 476) · mythologies et religions, lot 2 · relecture du lot 1 · 297 thèmes transversaux   [LIVRÉ]
v1.0.0-rc.12 Base v1.8.0 (21 056) · mythologies et religions, lot 1 · 289 thèmes transversaux               [LIVRÉ]
v1.0.0-rc.11 275 thèmes transversaux en 12 familles · classement précis en un clic (sous-thèmes, 40 groupes)      [LIVRÉ]
v1.0.0-rc.10 60 thèmes en phrases (143 transversaux) · catégorie sous la question · départage dans la sélection      [LIVRÉ]
v1.0.0  Six modes · ≥ 1 500 QCM · recette complète                                                   [DEMANDE]
Après v1.0.0 : blind test, duels                                                     [DEMANDE : à envisager]
```

---

## État au 27 décembre 2026 (rc.31)

- **Livré** : seconde et première complètes ; terminale scientifique et SES ; choix du parcours et de l'année de rentrée ; anciens programmes de prépa.
- **Contenu scolaire à écrire** : terminale F3c (histoire-géographie, EMC, philosophie, HGGSP, HLP), puis FA1 (séries S, ES, L), L0b et FA2 ; 4e, 5e, 6e ; tri de la 3e pour Scolaire Cash.
- **Images** : 94 questions attendent leur photo, choisie avec `tools/photos/index.html`.
- **À faire avant la v1.0.0** : relecture des questions scolaires, corrections de la vérification (lot 8), téléphones réels, Tous en scène avec le service Cloudflare.

## État au 23 décembre 2026 (rc.18)

- **Livré** : Super Cash de La Roulette. Le reste à faire de la rc.16 est inchangé.

## État au 23 décembre 2026 (rc.17)

- **Livré** : longueur des manches de La Roulette au choix. Le reste à faire de la rc.16 est inchangé.

## État au 23 décembre 2026 (rc.16)

- **Livré** : 481 questions corrigées et 7 questions sur 2026 ajoutées.
- **À faire avant la v1.0.0** : confirmer en ligne 37 questions sur 1 351 (1314 déjà recoupées) ; contrôle des liens Wikipédia ; essai sur téléphones réels ; Tous en scène avec le service Cloudflare.

## État au 24 décembre 2026 (rc.24)

- **Livré** : prépas scientifiques, programmes actuels des neuf filières prévues (sans MP2I-MPI, TSI, TPC ni TB) ; choix de la filière ; mode Scolaire Cash.
- **Contenu scolaire à écrire** : 4e, 5e, 6e, lycée. À trier pour Scolaire Cash : la 3e (lot K3).
- **À venir avec les données** : choix d'une rentrée plus ancienne en prépa (après P0b), séries et spécialités du lycée (après L0).
- **À faire avant la v1.0.0** : corrections de la vérification (lots 1 à 8), relecture des questions de prépa, 37 questions à recouper, liens Wikipédia, téléphones réels, Tous en scène avec le service Cloudflare.

## État au 24 décembre 2026 (rc.22)

- **Livré** : lots de soirée A1, A2 et D2 (540 questions : livres et mathématiques). **Le programme de soirée est terminé** : 66 fiches, 2 160 questions depuis la rc.19.
- **Contenu scolaire à écrire** : 4e, 5e, 6e, puis 2de, 1re et Tle.
- **À faire avant la v1.0.0** : 37 questions à recouper, contrôle des liens Wikipédia, essai sur téléphones réels, Tous en scène avec le service Cloudflare.

## État au 24 décembre 2026 (rc.21)

- **Livré** : lots de soirée B2, C2, B3 et C3 (810 questions de films et séries).
- **Lots de soirée restants** : A1, A2 et D2 (540 questions : livres et mathématiques).
- **Contenu scolaire à écrire** : 4e, 5e, 6e, puis 2de, 1re et Tle.
- **À faire avant la v1.0.0** : 37 questions à recouper, contrôle des liens Wikipédia, essai sur téléphones réels, Tous en scène avec le service Cloudflare.

## État au 24 décembre 2026 (rc.19)

- **J-D24** : nouveau mode **Scolaire**, avec une banque séparée de celle de soirée.
- **Contenu scolaire à écrire** : la 3e est complète (rc.20), soit 6 couples classe-matière sur 55. Ensuite : 4e, 5e, 6e, puis 2de, 1re et Tle.
- **Pistes, sur accord** : choix du chapitre, une classe différente par joueur, réponse écrite.
- **À faire avant la v1.0.0** : 37 questions à recouper, contrôle des liens Wikipédia, essai sur téléphones réels, Tous en scène avec le service Cloudflare.

## État au 23 décembre 2026 (rc.15)

- **Livré** : derniers lots de rédaction (mythologies du monde, croyances et symboles, stars et têtes couronnées, légendes de Bretagne, religions disparues).
- **À faire avant la v1.0.0** : relecture factuelle des questions `qp-f16` à `qp-f22`, en ligne ; contrôle des liens Wikipédia ; essai sur téléphones réels ; Tous en scène avec le service Cloudflare.

## État au 23 décembre 2026 (rc.14)

- **Livré** : Disney et Pixar, répliques, tubes et chansons, politique, logique, lois absurdes, années 2010-2020 ; catégories maigres complétées ; 9 thèmes en phrases.
- **À faire** : relecture factuelle des 1 300 questions (la majorité n’a pas été vérifiée en ligne).

## État au 23 décembre 2026 (rc.12 et rc.13)

- **Lot 1 des fiches « Religions et mythologies » livré** : Grèce, Égypte, Nord, Celtes ; christianisme, islam, judaïsme, bouddhisme, hindouisme.
- **Lot 2 livré en rc.13** : mythologie romaine, Mésopotamie, papes et Vatican, Églises chrétiennes, taoïsme et confucianisme, shintoïsme, sikhisme et jaïnisme.
- **À faire, lot 3** : Aztèques et Mayas, Incas, mythes amérindiens, Afrique, Océanie, mythologie slave, mythes chinois, yōkai et kamis, symboles religieux, anges et démons, ordres et monastères.
- **À faire** : relecture du lot 2 (Rome et Églises d’abord), relecture humaine des thèmes, contrôle des liens Wikipédia ; essai réel avec plusieurs téléphones.

## État au 22 décembre 2026 (rc.10)

- 60 thèmes en phrases ajoutés à partir des questions existantes ; relecture humaine à faire.
- Deux défauts de la rc.9 corrigés : départage hors sélection, questions sans contexte.
- **À faire** : essai réel avec plusieurs téléphones, redéploiement du service 0.8.0 s’il ne l’est pas (la rc.10 n’en change pas la version).

## État au 22 décembre 2026 (rc.9)

- **J-D22** (décision du 22/12) : nouveau mode **La Roulette**.
  - Vote pondéré : 1 + bonus de la manche précédente. Le premier reçoit N, le deuxième N − 1… le dernier 0.
  - Format Duo · Carré · Cash par manche, avec un Cash écrit validé par les autres en cas de doute.
- **J-D23** : **un téléphone par joueur ou par équipe dans tous les modes**. Les modes à tour de rôle passent par le salon « banc » 0.8.0 (relais local ou service Cloudflare à redéployer).
- **Thèmes à la carte** et 83 thèmes transversaux. Ces thèmes sont trouvés par mots-clés, donc environ 1 question sur 10 peut être hors sujet : une relecture humaine est prévue (`node tools/themes-transversaux.mjs --exemples`).
- **À faire** :
  - fiches « Religions et mythologies » (celtique, nordique, égyptienne, grecque, mésopotamienne, aztèque ; christianisme, islam, judaïsme, bouddhisme, hindouisme, taoïsme, shintoïsme), à rédiger avec vérification des faits ;
  - fiches « Desserts à la crème » et « Plats provençaux » : ces thèmes transversaux n’ont qu’une quinzaine de questions et ne sortent qu’à 2 ou 3 joueurs ;
  - variantes du Duel demandées : un thème différent par joueur, ou la même question pour les deux en même temps (pupitres) ;
  - un essai réel avec plusieurs téléphones (iPhone et Android).

## État au 22 décembre 2026 (rc.5)

- Base v1.5.0 intégrée : 17 176 questions, 135 catégories, 42 collections, 400 questions d'expert (option).
- **J-D21** (décision du 22/12) : un joueur seul peut jouer en chacun pour soi, jokers bloqués. Modifie la règle « 2 à 12 joueurs » du cahier des charges. Duel et Fauteuil exclus par nature.
- Service connecté et relais 0.7.0.
- Reste pour la v1.0.0 : recette sur appareils physiques, relecture humaine des nouvelles fiches (non relues ligne à ligne).

## État au 21 décembre 2026 (rc.4)

- **Relais local** : un PC avec Node.js sert le jeu et remplace le service Cloudflare sur le Wi-Fi (`Lancer-Quiz-Party-PC.bat`). Tous en scène (écran télé), banc de validation et nouveaux **pupitres téléphones du Grand Pari** fonctionnent sans Internet.
- À faire : une soirée test réelle (PC Windows + iPhone + Android) ; vérifier le pare-feu Windows et le profil réseau Privé.
- Pistes, sur accord : pupitres pour le Sprint Vrai/Faux et le départage du Grand Pari ; jokers et mises sur les téléphones ; exécutable Windows sans Node.js (coût : taille d'environ 40 Mo et alertes antivirus possibles).

## État au 17 décembre 2026

- v0.1.0 et v0.1.1 livrées (Apéro, Prise de risque, fichier de test autonome).
- v0.2.0 livrée : Le Grand Pari. Reste du lot v0.2.0 : cartes imprimables.
- **v0.3.0 livrée : Tous en scène sur smartphones**, avec le service Cloudflare (`service-live/`). À faire de votre côté : déployer le service (10 min), puis une soirée test sur de vrais téléphones. Reporté : vote sur smartphones dans les modes à un seul téléphone.
- **v0.4.0 livrée : Contre-la-montre.**
- **v0.5.0 livrée : Le Duel** ; v0.5.1 : banque `quiz-party-database` v1.0.0-rc.2 (3 220 QCM, 628 V/F).
- **v0.6.0 livrée : Le Fauteuil classique** (D18) et Sprint à 15 affirmations (D19). Les six modes prévus pour la v1.0.0 sont jouables.
- **v0.6.1 : banque `quiz-party-database` v1.0.0-rc.3** (3 741 QCM, 675 V/F, 123 sous-thèmes). L'objectif v1.0.0 (≥ 1 500 QCM, ≥ 400 V/F) est atteint en volume ; reste la relecture humaine.
- **v0.7.0 livrée : Mes questions** (éditeur, thèmes perso proposés au vote, import et export CSV et JSON).
- **v0.8.0 livrée : réglages par mode** (longueur, durées, barèmes, thèmes autorisés) **et cartes à imprimer** du Grand Pari.
- **v0.9.0 livrée : thème clair, taille du texte, audit d'accessibilité automatisé (aucune violation WCAG 2.1 AA), statistiques de soirée.**
- **v1.0.0-rc.1 livrée : base v1.1.0 (10 000 entrées), choix parmi 46 catégories, mode développeur avec banc de validation de l'échantillon (400 questions).**
- Prochaines étapes : **validation de l'échantillon entre collègues** (banc, 12 défauts critiques au plus), relecture des entrées `connaissance-ia`, déploiement du service 0.4.0 pour les téléphones, puis **recette sur iPhone et Android réels** (`tests/RECETTE.md`) ; la v1.0.0 sera publiée après cette recette.

## v0.1.0 — Le socle

| Lot | Contenu |
|---|---|
| Coquille | `index.html`, design system, routeur, version affichée, réglages son et animations, `.nojekyll`, écran « Crédits » |
| Personnes et équipes | liste de la soirée, noms par défaut, doublons, mélange équilibré, échanges, porte-parole tournant, compositions |
| Moteur | journal idempotent, machine à étapes, rng avec graine, chrono, départage ordinaire, plan de 30 questions arrondi au nombre d'unités, 3 manches |
| Vote et difficulté | vote du thème avant chaque manche (main levée ou Urne, roue en cas d'égalité) ; Facile / Moyen / Difficile / Mélangé |
| Modes | **Apéro**, **Prise de risque** |
| Banque | import d'OpenQuizzDB et de Qulture (`tools/import/`) : ≥ 480 QCM sur 8 thèmes + Quiz général, filtres, `CREDITS.md`, bouton « Contester » |
| Sauvegarde, PWA, podium | IndexedDB, reprise, deux niveaux d'effacement (D3), export de sauvegarde, hors-ligne, revanche, victoires par composition |
| Tests | S10–S17, S22, propriétés, `tests/index.html`, `RECETTE.md` |

## v0.2.0 — Le Grand Pari

| Lot | Contenu |
|---|---|
| **Le Grand Pari** | 3 × 10 questions aux doigts (1, 2, 3 points + mise) ; jokers Écho, Double, Bouclier, Vol annoncés après la lecture (D1) ; **Sprint Vrai/Faux** avant Q22 avec paliers 3 et 5 et Mise royale ; départage commun ; correction après révélation (D2) |
| Commun | lecteur tournant, grilles, maintien pour révéler, rideau, roue, classement animé, cartes imprimables, mode Urne |
| Banque | ≥ 800 QCM et ≥ 200 Vrai/Faux |
| Tests | S1–S9, S19–S21, reprise en pleine saisie, revanche avec jokers réinitialisés |

**Critères de sortie** : partie commentée du Grand Pari rejouée à l'identique ; soirée test à 8 en 4 binômes ; iPhone et Android réels.

## v0.3.0 — Module connecté : Tous en scène

| Lot | Contenu |
|---|---|
| Service | Worker Cloudflare + Durable Object par salon (dossier `service-live/`), offre gratuite (D7) ; salon éphémère effacé en fin de partie |
| Rejoindre | QR code et code de 4 lettres, choix du siège, reconnexion au même siège, Screen Wake Lock |
| Vote sur smartphones | une voix par appareil, repli automatique à main levée |
| Tous en scène | un smartphone par unité, **sans écran partagé** (D16) ; hôte = premier pupitre ; 2 jokers de chaque type au départ (D15) ; Loges avant Q12 ; réponses secrètes sur pupitre ; **bonus de rapidité** +3 / +2 / +1 en manche 2 ; **buzzer** en manche 3 (5 s, main passée une fois) ; écran « Joker ? » de 10 s avec indice et choix secrets, Réduction à 2 propositions ; ex æquo à moins de 100 ms ; synchronisation d'horloge pour l'affichage du TOP |
| Coupures | pause pour tous si le service ou l'hôte décroche, élection d'un nouvel hôte, reprise sans perte de score ; un pupitre absent marque 0 sans bloquer la partie |
| Tests | S23–S29, double buzz, coupure et reconnexion, 4G et Wi-Fi, iPhone qui verrouille l'écran |

## v0.4.0 — Contre-la-montre [LIVRÉ]

Relais de 45 s, 10 questions au plus, question interrompue comptée comme passée (D6).

## v0.5.0 — Le Duel [LIVRÉ] · v0.6.0 — Le Fauteuil classique [LIVRÉ, D18]

Duel à deux (D14). Fauteuil dès 3 unités : qualifications en Duo / Carré / Cash, barrage en Cash, finale du Duel, champion conservé pendant la soirée (règne), qui lit et valide pendant les qualifications, choisit les thèmes et garde le Fauteuil en cas d'égalité. « La Corde » est abandonnée.

## v0.7.0 — Questions maison [LIVRÉ]

Éditeur, paquets privés et thèmes perso proposables au vote, import et export CSV (QCM et Vrai/Faux) et JSON. Reporté : calibrage des niveaux à partir des réponses (demande des statistiques de jeu).

## v0.8.0 — Finitions de soirée [LIVRÉ]

Cartes imprimables du Grand Pari (1 à 4, Vrai/Faux, passe, jokers et mises), réglages par mode (longueur, durées, barèmes, thèmes autorisés) dans « Personnaliser ». Reporté : vote sur smartphones pour les modes à un seul téléphone (attend le déploiement du service).

## v0.9.0 — Accessibilité et confort [LIVRÉ]

Thème clair, taille du texte, audit automatisé (axe-core, WCAG 2.1 AA) sans violation, statistiques de soirée. À faire sur appareils : essai réel avec VoiceOver et TalkBack (l'audit automatisé ne le remplace pas).

## v1.0.0 — Version complète

Six modes dans les deux configurations (12 combinaisons), ≥ 1 500 QCM et ≥ 400 Vrai/Faux contrôlés, thème clair, audit d'accessibilité, recette complète sur appareils réels.

## Après v1.0.0

- **Blind test** : extraits originaux ou sous licence libre, ou « fredonné par le lecteur ».
- **Duels**.

---

## Risques suivis

| Risque | Effet | Parade |
|---|---|---|
| Réseau faible pendant Tous en scène | rapidité injuste, coupures | ex æquo à moins de 100 ms, alerte de latence, pause et reprise ; sans réseau, jouer au Grand Pari |
| Erreurs dans les bases importées | contestations | filtres, relecture, bouton « Contester » |
| Licence mal respectée | retrait de contenu | écran « Crédits », mention CC BY-SA sur les fichiers (D12) |
| Partie de 45 à 50 minutes trop longue | lassitude | Partie express de 12 questions |
| 8 jokers de départ trop nombreux (D15) | parties chaotiques | réglage `jokers.start` ajustable après la soirée test |
| Effacement des données par iOS | perte des victoires | `storage.persist`, export de sauvegarde |
