# Quiz Party

Le jeu de culture générale des soirées entre amis, sur **un seul téléphone**, sans compte, sans installation, sans animateur.
« Le plateau, c'est chez vous. »

**Version : 1.0.0-rc.31** · Modes : **Scolaire**, **Scolaire Cash**, **La Roulette**, **Le Fauteuil** (dès 3), **Le Duel** (à deux), **Tous en scène** (un smartphone par équipe ou joueur), **Le Grand Pari**, **Apéro**, **Prise de risque** et **Contre-la-montre**, chacun pour soi (1 à 12 ; seul, sans jokers, sauf Duel et Fauteuil) ou en équipes (2 à 6 équipes de 1 à 6).

## Nouveautés de la v1.0.0-rc.31 : le lycée, et le programme de votre année

- **🎒 Lycée** : 1 950 questions de seconde, de première et de terminale, en Scolaire et en Scolaire Cash.
- **Spécialités** (programmes actuels) : tronc commun, trois spécialités au plus en première, deux en terminale, maths complémentaires ou expertes.
- **Séries S, ES, L** (jusqu'en 2018 en première, 2019 en terminale) : la série, puis une spécialité facultative. La terminale L n'a pas encore assez de questions : elle apparaîtra avec un prochain lot.
- **Année de rentrée** : choisissez l'année où vous étiez dans cette classe ; seules les questions au programme cette année-là sont posées. En prépa, on remonte à 2003, avec 600 questions de plus.
- Pas assez de questions pour une ancienne année ? Le jeu propose d'**élargir à toutes les rentrées**.
- Terminale : la philosophie, l'histoire-géographie, l'EMC, HGGSP et HLP manquent encore.

## Nouveautés de la v1.0.0-rc.30 : molécules, cartes, ciel et animations

- **⚗️ Molécules** (43) : la formule développée s'affiche, un indice aide à la nommer. Caféine, vanilline, capsaïcine, adrénaline…
- **🎒 Chimie organique de prépa** (25) : nom, fonction, mécanisme ou produit d'une réaction, en Scolaire et en Scolaire Cash.
- **🗺️ Pays sur la carte** (30), **📍 Départements sur la carte** (34), **✨ Constellations** (18) et 30 drapeaux de plus.
- **🎞️ Sciences en mouvement** (12 animations) : pendule de Newton, effet Doppler, tri à bulles… Touchez l'image pour l'agrandir et la figer. « Réduire les animations » les fige d'emblée.
- **Outil photo étendu** : 15 tableaux, 17 animaux et 14 GIF de Wikimedia Commons s'ajoutent aux 48 lieux. Chaque question s'active avec son image.

## Nouveautés de la v1.0.0-rc.29 : des questions en images

- **🖼️ Une image, une question**, dans tous les modes : drapeaux (72), pays en silhouette (44), équations célèbres (33). Touchez l'image pour l'agrandir.
- **🎒 Scolaire** : 28 figures et formules de 3e, 55 équations de prépa à reconnaître (nom, principe, grandeur). Celles de prépa se jouent aussi en Scolaire Cash.
- **📷 Où est-ce ?** : 48 questions sur des monuments et des paysages sont prêtes. Elles s'activent dès que leurs photos sont installées (voir ci-dessous).
- **Réglages → Questions** : Aucune, Quelques-unes (environ une sur dix, par défaut) ou Beaucoup (environ trois sur dix).
- **Soirée tout en images** : 🎯 Thèmes à la carte, rubrique « En images ».
- Avec un téléphone par joueur, chacun voit l'image sur le sien. Le service Cloudflare n'est pas à redéployer.

### Installer les photos, tableaux et GIF

1. Sur un ordinateur connecté à Internet, ouvrez `tools/photos/index.html` d'un double-clic (ou `…/tools/photos/` sur le site publié).
2. Gardez ou changez la photo proposée pour chaque sujet (94 en tout). Seules des images libres de Wikimedia Commons sont proposées.
3. Téléchargez le paquet, puis décompressez-le dans `quiz-party/`, en remplaçant `data/images/photos.json`.

Les auteurs et licences s'affichent à la correction et dans l'écran Crédits. Une photo absente écarte sa question, sans bloquer le jeu. **À chaque nouvelle version du jeu, remettez ce paquet** : la version livrée peut contenir un `photos.json` vide.

Pour ajouter des drapeaux, des équations ou des lieux : `tools/images/` (fiches en texte et `construire.mjs`), format dans `docs/STRUCTURE_QUESTIONS.md`.

## Nouveautés de la v1.0.0-rc.28 : un niveau « et moins »

- **Difficulté** : on joue un seul niveau (●, ●● ou ●●●), ou un niveau et ceux d'en dessous : **●● et moins** (facile et moyen, nouveau) ou **●●● et moins** (Mélangé, tous les niveaux).

## Nouveautés de la v1.0.0-rc.27 : des thèmes qui se renouvellent

- **🎡 La Roulette retient les thèmes déjà montrés**, même d'une soirée à l'autre : ils passent après les autres. Valable aussi pour les Thèmes à la carte.
- **💥 Super Cash** : avec un téléphone par joueur, chacun reçoit sa propre question, de même thème et de même niveau.
- **Barème de La Roulette** : Duo 1, Carré 3, Cash 5 par défaut.

## Nouveautés de la v1.0.0-rc.26 : la même question pour tous

- **La Roulette et Le Duel en même temps** : tous reçoivent maintenant **la même question**, pour comparer vraiment les scores. L'écran principal l'affiche, sans les propositions.
- En finale du Duel, chacun a son propre thème : les questions restent différentes, de même niveau.

## Nouveautés de la v1.0.0-rc.25 : Roulette et Duel en même temps, chrono visible

- **📱 La Roulette et Le Duel se jouent en même temps**, avec un téléphone par joueur ou par équipe. L'écran principal montre qui a répondu, puis toutes les corrections.
- **Bouton « Prêt pour la suite »** sur les téléphones, dans tous les modes à tour de rôle. Quand tous l'ont touché, on passe au tour suivant.
- **Au Duel**, la question suivante arrive même toute seule : 6 secondes après la correction, 10 s'il y a eu un Cash écrit.
- Le chrono de La Roulette s'affiche aussi sur les téléphones. À zéro, une réponse en cours d'écriture part toute seule.
- Un joueur sans téléphone répond sur l'écran principal. Avec un seul téléphone qui circule, on joue toujours l'un après l'autre.
- Le relais local est déjà à jour. Avec le service Cloudflare, redéployez-le en **0.9.0** (`cd service-live && npx wrangler deploy`) ; sinon, ces deux modes restent à tour de rôle.

- **Chrono par question** (« Quel jeu ? » → « Personnaliser ») : la durée choisie s'allume en jaune. Elle est rappelée à côté de « Personnaliser », puis avant « C'est parti ! ».
- Modes concernés : Apéro, Prise de risque et La Roulette (20 ou 30 s), Scolaire et Scolaire Cash (30, 60 ou 90 s).
- **Le Grand Pari** : le temps de réflexion et le joker choisis s'allument aussi.

## Nouveautés de la v1.0.0-rc.24 : les prépas scientifiques et Scolaire Cash

- **1 470 questions de prépa**, pour neuf filières : MPSI, PCSI, PTSI, BCPST (deux années), MP, PC, PSI et PT. Mode Scolaire → « Prépa » → votre filière → vos matières. Une question commune à plusieurs filières sert à chacune.
- **💰 Scolaire Cash** : les mêmes programmes, sans aucune proposition. On répond à voix haute, la solution s'affiche avec les réponses à accepter et à refuser, et le joueur suivant juge. 1, 2 ou 3 points selon le niveau, comme en Scolaire.
- Scolaire Cash se joue en prépa et, depuis la rc.31, au lycée. Les questions de 3e n'ont pas encore été triées pour l'oral.

## Nouveautés de la v1.0.0-rc.23 : affichage PC

- **Bouton « 🖥 Vue PC »** sur l'accueil, dans la partie (🖥 / 📱) et dans les Réglages. Il apparaît dès que la fenêtre fait 900 pixels de large. Le choix est mémorisé.
- La question est à gauche, les réponses à droite, et les scores restent toujours visibles. Les textes sont plus grands.
- **Au clavier** : 1 à 4 pour répondre, Entrée pour continuer, P pour la pause.
- Sur téléphone, rien ne change. « Tous en scène » garde son écran télé.

## Nouveautés de la v1.0.0-rc.22 : livres et mathématiques

- **540 questions de soirée** de plus (25 873), en 18 sous-thèmes et 3 catégories : Les Misérables, Molière, Alexandre Dumas, les Fables de La Fontaine, Zola, Balzac, Flaubert et Maupassant ; Le Petit Prince, Albert Camus, Orwell et les dystopies, Frankenstein et Dracula, Jane Austen et les Brontë, L’Iliade et l’Odyssée ; trigonométrie, suites, statistiques et sondages, solides, histoire des mathématiques, théorèmes et conjectures.
- Les questions de maths se jouent sans papier : objets, anecdotes, surprises et petits calculs de tête.
- Sélections « Savoirs et patrimoine » et « Sciences pointues » corrigées : les films et séries de la rc.21 n’y apparaissent plus.

## Nouveautés de la v1.0.0-rc.21 : films et séries

- **810 questions de soirée** de plus (25 333), en 24 sous-thèmes et 6 catégories : The Walking Dead, Peaky Blinders, La Casa de Papel, Prison Break, Dexter, Squid Game ; Doctor Who, X-Files, Buffy, Black Mirror ; Le Bureau des légendes, Dix pour cent ; Hitchcock, Kubrick, Tarantino, Nolan, Studio Ghibli, Le Parrain ; Louis de Funès, Le Splendid ; Avatar, Shrek, Fast and Furious, Rocky.
- Pour une soirée consacrée à une seule œuvre : « Partie ciblée », puis le nom du film ou de la série.

## Nouveautés des v1.0.0-rc.19 et rc.20 : le mode Scolaire

- **🎒 Scolaire** (accueil → « Mode Scolaire ») : choisissez la classe et les matières, puis répondez chacun votre tour à des questions du programme officiel. Plus la question est difficile, plus elle rapporte (1, 2 ou 3 points).
- **À retenir** après chaque réponse ; à la fin, **bilan par matière** et questions à revoir.
- Contenu de la rc.20 : **360 questions de 3e**, soit 60 par matière en français, mathématiques, histoire-géo et EMC, SVT, physique-chimie et technologie. Les autres classes s’activent dès que leurs questions sont ajoutées.
- **Banque à part** : aucune question scolaire dans les autres modes.
- **810 questions de soirée** de plus (24 523) : Retour vers le futur, Indiana Jones, Jurassic Park, Matrix, Alien, Pirates des Caraïbes ; Agatha Christie, Sherlock Holmes, Dune, Asimov, Hunger Games, Narnia ; How I Met Your Mother, The Big Bang Theory, The Office, Desperate Housewives, Dr House, Grey’s Anatomy ; paradoxes, nombre d’or, fractales, théorie des jeux…

### Ajouter une classe ou une matière

1. Déposez un paquet au format habituel dans `data/scolaire/` (par exemple `4e.json`). Chaque question porte en plus `classe`, `matiere`, `chapitre`, `notion` et `programme`.
2. Inscrivez-le dans `paquets` de `data/scolaire/index.json`.
3. Contrôlez : `node tools/validate-questions.mjs`. La classe s’active toute seule dans le jeu.

En prépa, chaque question porte aussi `filieres` ; au lycée, `parcours`. Les lots de l'atelier s'intègrent avec `node tools/scolaire/integrer.mjs DOSSIER_DES_LOTS`. Les questions sans choix vont dans un paquet `quiz-party/cash` : voir `docs/STRUCTURE_QUESTIONS.md`.

## Nouveautés de la v1.0.0-rc.18 : le Super Cash de La Roulette

- **💥 Super Cash** : une question de plus pour chacun, en réponse écrite. Juste : 5 points gagnés. Fausse : 5 points perdus. Passer ne coûte rien.
- Trois réglages sous la carte de La Roulette : aucun, en fin de partie, à chaque manche. Il est proposé d’office en fin de partie dès 4 joueurs ou équipes, où chacun a moins de questions.

## Nouveautés de la v1.0.0-rc.17 : La Roulette, à la longueur de votre choix

- **Questions par manche au choix** : de 0 à 6 en Duo, en Carré et en Cash, soit jusqu’à 18 questions par joueur et par manche. Quatre raccourcis (3, conseillé, 9, 12) et la durée estimée s’affichent dès que vous choisissez La Roulette.
- **Manches plus longues par défaut** : 6 questions chacun jusqu’à 3 joueurs ou équipes, 5 à 4 ou 5, 4 au-delà (au lieu de 3).
- La roue propose toujours quatre thèmes, même pour une longue manche.

## Nouveautés de la v1.0.0-rc.16 : banque corrigée

- **481 questions corrigées**, à la suite de la relecture de 4 970 questions : réponses fausses ou discutables, énoncés qui donnaient la réponse, explications inexactes, noms à franciser.
- **7 questions sur 2026** (23 713 au total) : Tour de France, Giro, Vuelta, Roland-Garros messieurs et dames, Coupe du monde de football, Eurovision.
- Aucun identifiant ni réglage ne change : les parties et les préférences enregistrées sont conservées.

## Nouveautés de la v1.0.0-rc.15 : tour du monde des mythes, stars et têtes couronnées

- **930 questions nouvelles** (23 706 au total), en 18 sous-thèmes. Les lots de rédaction prévus sont terminés.
- **4 catégories** de plus (163) : Mythes d’Afrique, d’Amérique, d’Océanie ; Mythes et fantômes d’Asie ; Anges, symboles et monastères ; Stars et têtes couronnées.
- **Mythologie slave** rejoint les mythes nordiques et celtes ; **Légendes de Bretagne** rejoint « Mythologies et légendes ».
- 260 questions de niveaux 4 et 5 se jouent avec l’option « 🎓 Questions d’expert ».

## Nouveautés de la v1.0.0-rc.14 : 1 300 questions pour rire, chanter et réfléchir

- **1 300 questions nouvelles** (22 776 au total), presque toutes à 4 propositions, plus 40 Vrai/Faux piégeux, sur trois niveaux de difficulté.
- **7 catégories** de plus (159) : Disney et Pixar ; Répliques cultes ; Tubes, duos et chansons de fête ; Présidents, politique et affaires ; Devinettes, logique et pièges ; Lois et règles absurdes ; Années 2010 et 2020.
- **Catégories trop maigres complétées** : Star Wars, Harry Potter, James Bond, super-héros, humour, chiens et animaux de compagnie, sports d’hiver, boxe, arts martiaux, architecture, Tintin, Spirou et Gaston, Lucky Luke et la BD d’humour.
- **9 thèmes en phrases** (306 au total) : « C’était mieux avant ? », « Tout le monde se trompe », « Plus c’est long, plus c’est bon », « Qui a eu cette idée folle ? », « Mon royaume pour un cheval ! », « Jeu de mains, jeu de vilains », « Rien ne va plus ! », « Le client est roi », « Jamais sans mon chien ».

## Nouveautés de la v1.0.0-rc.13 : lot 2 et relecture

- **420 questions nouvelles** (21 476 au total) en 7 sous-thèmes de 60 : Mythologie romaine, Mésopotamie et Gilgamesh, Papes et Vatican, Églises chrétiennes, Taoïsme et confucianisme, Shintoïsme, Sikhisme et jaïnisme.
- **Lot 1 relu** : 46 questions corrigées sur 780 (mauvaises propositions elles aussi défendables, énoncés ambigus, explications inexactes).
- **8 thèmes en phrases** (297 au total) : « Habemus papam ! », « Entre le Tigre et l’Euphrate », « Au pays des huit millions de dieux », « Suivez la voie ! », « Du Gange au Pendjab », « Chacun sa chapelle », « Il était une fois à Rome », « Les dieux font leur cinéma ».

## Nouveautés de la v1.0.0-rc.12 : mythologies et religions

- **780 questions nouvelles** (21 056 au total) en 13 sous-thèmes de 60 : Dieux de l’Olympe, Héros grecs, Monstres grecs et Enfers, Égypte : dieux et mythes, Dieux et sagas du Nord, Mythologie celtique, Ancien Testament, Nouveau Testament, Saints et fêtes chrétiennes, Islam, Judaïsme, Bouddhisme, Hindouisme. Chaque sous-thème compte 50 QCM (10 par niveau, de 1 à 5) et 10 Vrai/Faux.
- **6 catégories** de plus (152) : Dieux et héros de l’Antiquité, Mythes nordiques et celtes, Bible, saints et fêtes chrétiennes, Islam, Judaïsme, Bouddhisme et hindouisme. Elles se coupent d’un toucher dans 🎯 Catégories.
- **14 thèmes en phrases** (289 au total) : « À chaque saint sa chandelle », « Ménagerie divine », « Châtiment divin », « À la table des dieux », « Dieu seul sait combien »…

## Nouveautés de la v1.0.0-rc.11 : 275 thèmes transversaux et un classement précis en un clic

- **132 nouveaux thèmes en phrases** (275 au total, 15 247 questions concernées) : « Rire jaune », « Une nuit au musée », « Atomique ! », « Perrette et le pot au lait », « Souriez, le petit oiseau va sortir ! », « Une offre qu’on ne peut pas refuser », « Lever de rideau ! », « Par Toutatis ! »… Chaque question a été choisie à la lecture de son énoncé (au moins 27 QCM par thème).
- **12 familles** (« Gens et destins », « À table ! », « Écrans et scène », « Mythes, croyances et mystères »…) rangent les thèmes transversaux dans les Thèmes à la carte ; La Roulette propose quatre thèmes de familles différentes.
- **Classement précis, en un clic** : dans les Thèmes à la carte, chaque catégorie se déplie (« ▸ N plus précis ») sur ses sous-thèmes et ses **groupes précis**, choisis d’un toucher. 40 groupes découpent les grandes listes : Sites UNESCO par région et par pays, Merveilles naturelles par région, Nobel et Goncourt par époque, Oscars, Tour de France, Giro et Vuelta.

## Nouveautés de la v1.0.0-rc.10 : 60 thèmes en phrases

- **60 nouveaux thèmes dont le nom est une phrase**, dans La Roulette et les Thèmes à la carte : « Ils ont dit non ! », « Au voleur ! », « On est faits comme des rats ! », « Tout est bon dans le cochon », « Un homme à la mer ! »… Ils regroupent les questions existantes ; aucune question n’a été ajoutée ni modifiée. Total : 143 thèmes transversaux.
- **Catégorie précise sous la question** (📂), sur le téléphone, les pupitres et l’écran télé. On sait enfin de quelle série ou de quelle ville parle la question. Elle se masque quand elle aiderait à trouver la réponse.
- **Départage dans les thèmes choisis** : une partie « à la carte » reste dans sa sélection jusqu’au bout.

## Nouveautés de la v1.0.0-rc.9 : La Roulette, Thèmes à la carte, un téléphone par joueur

- **🎡 La Roulette**, nouveau mode (chacun pour soi ou en équipes). Avant chaque manche, la roue propose 4 thèmes surprises et chacun vote en secret. Les thèmes vont des cascades aux desserts à la crème, en passant par les pirates ou les découvertes par hasard.
  - **Vote pondéré** : chaque voix compte 1, plus un bonus selon la manche précédente. Le premier de la manche gagne autant de voix en plus qu’il y a de joueurs ou d’équipes, le deuxième une de moins, et ainsi de suite ; le dernier n’a rien. Avec 3 équipes : +3, +2, 0. En cas d’égalité, le thème est tiré au sort.
  - **Déroulé de chaque manche** : des questions en **Duo** (2 propositions), puis en **Carré** (4), puis en **Cash**. Au Cash, la réponse s’écrit, sans aucune aide. Majuscules, accents et articles ne comptent pas, et les variantes sont reconnues. Si le jeu ne reconnaît pas la réponse, le joueur suivant juge si la prononciation est la bonne.
  - **Réglages** : nombre de manches (2 à 4), format par manche (de 1 · 1 · 1 à 3 · 2 · 1 ou 2 · 2 · 2) et barème (1 · 3 · 5 par défaut depuis la rc.27).
- **🎯 Thèmes à la carte**, depuis l’accueil ou « Personnaliser ».
  - On choisit des thèmes précis : 83 thèmes transversaux, 42 soirées à thème, des catégories ou des sous-thèmes. Une recherche aide à les trouver, et « 🎲 Surprends-moi » en tire 6 au hasard.
  - On choisit ensuite comment les jouer : **vote à chaque manche**, **un thème au hasard à chaque manche** ou **tout mélanger**. « Tout mélanger » marche dans tous les modes.
- **83 thèmes transversaux** regroupent autrement les questions de toute la banque : cascades, fleuves, desserts à la crème, saveurs de Provence, système solaire, France des années 80, découvertes par hasard, religions du monde, dieux et héros des mythologies, pirates…
- **📱 Un téléphone par joueur ou par équipe**, dans tous les modes. Apéro, Prise de risque, La Roulette, Le Duel, Le Fauteuil et Contre-la-montre rejoignent Tous en scène et Le Grand Pari.
  - À son tour, chacun reçoit la question sur son téléphone. Elle reste masquée sur les autres.
  - Sur son téléphone, on choisit son aide, on répond ou on écrit son Cash. Le joueur suivant valide le Cash sur le sien, et le vote de la Roulette se fait en secret.
  - L’appareil principal garde tous les boutons : un téléphone absent ne bloque rien.
  - Ce mode passe par le relais local (fourni) ou par le service Cloudflare **redéployé en 0.8.0** (`cd service-live && npx wrangler deploy`, puis `/api/health` doit répondre `"version": "0.8.0"`, offre gratuite inchangée).
- **Compteur de questions plus clair** dans 🎯 Catégories, par exemple « 20 276 questions jouables : 19 126 QCM + 1 150 vrai/faux ». Les questions d’expert sont comptées à part.

## Nouveautés de la v1.0.0-rc.8 : 20 276 questions, pop culture et animaux

- **1 800 questions nouvelles** (QCM et Vrai/Faux) : sagas de jeux vidéo (Dark Souls, Final Fantasy, Zelda, GTA, The Witcher, Skyrim, Resident Evil, Assassin’s Creed, Metal Gear), mangas (One Piece, Naruto, Dragon Ball, shōnen, mangas pour connaisseurs), Tolkien (livres et films), séries cultes (Breaking Bad, Friends, Stranger Things, Les Soprano, Lost), dinosaures, ptérosaures et reptiles marins, poissons, requins et raies, mammifères, félins, primates, marsupiaux.
- 6 nouvelles catégories, 146 au total. Chaque sous-thème compte 60 questions, dont 20 « d’expert » (option 🎓) : idéal pour une **partie ciblée** 🔎.

## Nouveautés de la v1.0.0-rc.7 : la partie ciblée

- **🔎 Partie ciblée** : dans 🎯 Catégories → « Choisir des sous-thèmes », touchez un ou plusieurs des 528 sous-thèmes (Cryptographie, Rois et reines de France, Tubes des années 1990, Rap francophone…). Seules leurs questions sont tirées, dans tous les modes. Une recherche facultative aide à les trouver ; chaque sous-thème affiche son nombre de questions.
- La partie ciblée passe avant les catégories désactivées : on peut cibler un sous-thème de sciences pointues sans changer de préréglage. L'option « 🎓 Questions d'expert » s'applique toujours. Un préréglage ou une soirée à thème annule la partie ciblée.
- Le Duel propose en priorité les sous-thèmes ciblés qui ont assez de questions.
- Si le stock est trop juste, le jeu propose avant le lancement de réduire la partie, comme pour les catégories.

## Nouveautés de la v1.0.0-rc.6 : 18 476 questions, 12 catégories de sciences pointues

- **Base v1.6.0** : 1 300 questions scientifiques de plus (chimie, physiologie et maladies, microbiologie, ondes et quantique, Terre et Univers, algorithmes, web, cryptographie, Linux, biochimie, génétique, logique). 140 catégories, dont 12 de **sciences pointues**, toujours éteintes dans les préréglages ordinaires.
- 920 **questions d'expert** (niveaux 4 et 5), à activer dans 🎯 Catégories → « 🎓 Questions d'expert ».
- **Mise à jour corrigée** : une nouvelle version déposée par-dessus l'ancienne (en local ou sur GitHub Pages) s'applique au premier ou au deuxième rechargement, sans fermer tous les onglets. Si vous étiez bloqué sur une ancienne version, déposez la nouvelle version puis rechargez la page une ou deux fois : le numéro de version de l'accueil doit afficher la nouvelle version.

## Nouveautés de la v1.0.0-rc.5 : 17 176 questions, sciences pointues, jouer seul

- **Base v1.5.0** : 17 176 questions, 135 catégories, 42 collections. Nouvelles catégories (artisanat, web, justice, voyages, civilisations, faune sauvage, sports de précision…) et 7 catégories de **sciences pointues**, éteintes dans les préréglages ordinaires ; préréglage « 🎓 Sciences pointues » pour une soirée de spécialistes.
- **Questions d'expert** (niveaux 4 et 5 des fiches scientifiques) : à activer dans 🎯 Catégories → « 🎓 Questions d'expert ».
- **Un seul joueur** : Chacun pour soi → un joueur. Apéro, Prise de risque, Grand Pari, Contre-la-montre et Tous en scène se jouent seul, **sans jokers**. Le Duel et le Fauteuil demandent au moins 2 et 3 joueurs.
- **Tous en scène seul avec le service Cloudflare** : redéployez-le en 0.7.0 (`cd service-live && npx wrangler deploy`, puis `/api/health` doit répondre `"version": "0.7.0"`). Rien à faire avec le relais local, qui est fourni dans cette archive.

## Nouveautés de la v1.0.0-rc.4 : jouer sur un PC, les téléphones comme pupitres (sans Internet)

Un PC sert le jeu sur le Wi-Fi de la maison. Les joueurs scannent un QR code et répondent sur leur téléphone. **Aucun service en ligne, aucun compte, aucune connexion Internet** : tout reste sur le réseau local.

**Ce qu'il faut** : un PC Windows (ou Mac, Linux) avec **Node.js** (gratuit, version LTS : https://nodejs.org, ou `winget install OpenJS.NodeJS.LTS`), et des téléphones sur **le même Wi-Fi** que le PC.

1. Décompressez l'archive, puis **double-cliquez sur `Lancer-Quiz-Party-PC.bat`**. Une fenêtre noire s'ouvre (laissez-la ouverte pendant toute la soirée), puis le jeu s'ouvre dans le navigateur.
   - Sur Mac ou Linux : `node tools/relais-local/relais.mjs` dans le dossier du jeu.
2. **Première fois sous Windows** : une alerte du pare-feu demande l'autorisation pour « Node.js ». Cochez **Réseaux privés**, puis **Autoriser**. Le Wi-Fi doit être réglé en réseau **privé** (Paramètres → Réseau et Internet → Wi-Fi → votre réseau → Type de profil réseau : Privé). Sinon, les téléphones n'arrivent pas jusqu'au PC.
3. Dans le jeu :
   - **Tous en scène** : choisissez **📺 Écran télé** (proposé d'office sur le PC), puis *Ouvrir le salon sur cet écran*. Chaque équipe scanne le QR code et touche son nom.
   - **Le Grand Pari** : sur l'écran des règles, **📱 Sur les téléphones** est coché d'office. Après « C'est parti ! », chacun scanne le QR code. À chaque question, les téléphones affichent l'énoncé et les quatre propositions numérotées comme les doigts, plus « Passer ». La grille du lecteur se remplit toute seule ; quand tout le monde a répondu, on passe directement à la saisie, sans le signal « MONTREZ ! ». Le lecteur peut encore corriger, puis maintient pour révéler. Les téléphones affichent alors la bonne réponse. Jokers, mises et Sprint Vrai/Faux restent annoncés à voix haute et saisis sur le PC. Un joueur sans téléphone joue aux doigts : sa réponse se saisit sur la grille. Le bouton **QR** de la saisie réaffiche le QR code (téléphone qui rejoint en cours de route).
   - **Banc de validation** : bouton « Téléphones », comme avant, sans service à déployer.
4. Le QR code contient l'adresse du PC sur le réseau (par exemple `http://192.168.1.23:8787/`), jamais `localhost`. Si le PC a plusieurs cartes réseau (VPN, machine virtuelle) et que le QR code ne mène nulle part, touchez **« Le QR code ne marche pas ? Essayer une autre adresse »** sous le QR code. La fenêtre noire affiche aussi les adresses possibles.

**Bon à savoir**
- Les autres modes à tour de rôle (Apéro, Prise de risque, Duel, Fauteuil, Contre-la-montre) se jouent sur le PC lui-même, à la souris ou au doigt sur un écran tactile.
- Si la fenêtre noire se ferme, les téléphones attendent et se reconnectent seuls quand on relance le fichier : les salons sont sauvegardés sur le PC (6 heures).
- Fermer la fenêtre arrête le relais. Le port 8787 est déjà pris ? Le message l'explique ; ajoutez `--port 8788` à la fin de la ligne du fichier `.bat`.
- Les téléphones chargent le jeu depuis le PC (environ 2 Mo compressés) : le premier affichage prend quelques secondes.
- Sans le relais, rien ne change : sur GitHub Pages, Tous en scène et les pupitres passent par le service Cloudflare (version **0.6.0** pour les pupitres du Grand Pari : `npx wrangler deploy` dans `service-live`).

## Nouveautés de la v1.0.0-rc.3 : un ordinateur comme écran télé

Pour **Tous en scène**, un ordinateur branché sur la télé peut servir d'écran sans jouer. Chaque équipe joue avec son téléphone.

1. Sur l'ordinateur : Nouvelle soirée → noms des équipes → Tous en scène → **📺 Écran télé (ne joue pas)** → *Ouvrir le salon sur cet écran*.
2. Chaque équipe scanne le QR code de la télé avec l'appareil photo de son téléphone, puis touche son nom.
3. N'importe quel téléphone (ou l'ordinateur) lève le rideau, puis passe aux questions suivantes.

L'écran télé demande le **service connecté en version 0.5.0** : si vous l'aviez déployé avant, relancez `npx wrangler deploy` dans `service-live` (voir `service-live/README.md`). Le jeu vérifie la version et prévient s'il faut redéployer.

**Avec le jeu servi par l'ordinateur** (sans GitHub Pages) : depuis la rc.4, utilisez `Lancer-Quiz-Party-PC.bat` (voir plus haut). Il ne faut plus ni Internet ni service Cloudflare, et le QR code prend tout seul l'adresse réseau du PC.

## Nouveautés de la v1.0.0-rc.2 : 103 catégories, catégories multiples et soirées à thème

- **Base `quiz-party-database` v1.2.0** : les mêmes 10 000 questions, mieux classées. Les sauvegardes, le « déjà vu » et les questions contestées restent valables, et l'échantillon du banc de validation est inchangé (une session commencée se poursuit).
- **103 catégories** au lieu de 46. Sur l'écran 🎯 Catégories, chaque thème est une rubrique **repliable** (« Voir les 12 catégories ») avec ses boutons Toutes / Aucune.
- **Une question peut appartenir à plusieurs catégories** (1 725 questions) : une musique de film est aussi dans « Comédies musicales, B.O. et scène », une capitale aussi dans son continent. **Une question reste tirée tant qu'au moins une de ses catégories est active.** Les palmarès n'entrent jamais dans une catégorie grand public : « Soirée grand public » les écarte toujours.
- **🎉 Soirée à thème** : 16 collections (Noël, Paris, Années 1980, États-Unis, Japon, Animaux, À table !, En famille…). Une collection choisie restreint les tirages à ses questions, parmi les catégories actives, dans tous les modes sauf Tous en scène. « Aucune » revient au jeu complet.
- Les anciennes préférences de catégories (identifiants de la v1.1.0) sont sans effet : au premier lancement, toutes les catégories sont actives.

## Nouveautés de la v1.0.0-rc.1 : 10 000 questions, catégories et banc de validation

- **Banque de 10 000 questions** (base `quiz-party-database` v1.1.0) : 9 150 QCM et 850 Vrai/Faux, sur 8 thèmes.
- **🎯 Catégories** (accueil, et « Personnaliser » de chaque mode) : 46 catégories fines regroupées par thème (Littérature et théâtre ; Gastronomie ; Sagas, héros et SF ; Chanson française ; Football ; Géographie et pays du monde ; Bêtes curieuses…). Préréglages en un geste : *Tout le jeu*, *Soirée grand public* (sans les palmarès ni les listes pointues), *Culture pop*, *Savoirs et patrimoine* ; « Toutes / Aucune » par thème, inversion, « Tout réactiver ». Une alerte s'affiche sous 120 QCM disponibles. Le choix est mémorisé et respecté par tous les tirages, dans tous les modes.
- **🛠 Mode développeur** (lien en pied d'accueil, ou `?dev` à la fin de l'adresse) : un **banc de validation** pour tester entre collègues l'échantillon statistique de 400 questions de la base. Voir plus bas.

## Mode développeur : valider l'échantillon de questions

Le banc sert à décider si la banque est assez fiable pour être publiée. La base fournit un échantillon de **400 questions** tirées au hasard (tirage stratifié par thème, niveau et type, graine publique) dans `data/questions/echantillon-validation.json`.

1. Accueil → **🛠 Développeur** → **Banc de validation**.
2. **Seul** (depuis la rc.3) : **👤 Commencer seul**, sur un PC ou un téléphone. Touchez votre réponse (ou tapez 1 à 4, V / F pour un Vrai/Faux) : la correction s'affiche aussitôt. « 🤷 Je ne sais pas » montre la réponse sans répondre. **✅ Valider** (touche V) passe directement à la question suivante ; ⚠️ À corriger et ❌ Rejeter restent sur la question pour cocher les motifs et écrire un commentaire. Sur téléphone, les trois verdicts sont aussi sous les propositions. Comptez 2 à 3 heures pour les 400 questions, en plusieurs fois si besoin.
3. **À plusieurs** : projetez le PC sur la télévision et ajoutez les joueurs. Chacun répond :
   - **au clavier du PC** (une rangée de touches AZERTY par joueur : A Z E R, U I O P, Q S D F, J K L M, W X C V) ou à la souris ;
   - ou **sur son téléphone** : bouton « Téléphones », QR code ou lien `?banc=CODE`. Il faut alors le service connecté (voir `service-live/README.md`) et le jeu publié en HTTPS (GitHub Pages).
   Après les réponses, **Révéler**, puis donnez un verdict : ✅ Valider, ⚠️ À corriger (défaut mineur) ou ❌ Rejeter (défaut critique : fait faux, réponse discutable, énoncé ambigu, réponse donnée par l'énoncé). Cochez les motifs et ajoutez un commentaire si besoin.
4. **La session est sauvegardée après chaque action** sur l'appareil : fermez l'onglet, revenez plus tard, la session reprend à la question suivante. **Exporter** produit un fichier JSON (reprise sur un autre PC par **Importer**) et un CSV lisible dans un tableur.
5. Règle de décision, affichée en direct : la banque est **acceptée si l'échantillon compte 12 défauts critiques au plus sur 400**. La borne supérieure de Clopper-Pearson à 95 % du taux de défauts reste alors sous 5 %. Le banc annonce un **rejet anticipé** dès le 13e défaut critique.

## Nouveautés de la v0.9.0 : accessibilité et soirée

- **Thème clair** et **taille du texte** (Réglages → Confort) : Auto / Sombre / Clair ; texte A, A+, A++ (jusqu'à 130 %).
- **Audit d'accessibilité** automatisé (axe-core, WCAG 2.1 AA) sur 21 écrans dans les deux thèmes : aucune violation ; cibles tactiles de 44 px au moins ; réponses lues « Réponse 1 : … » par VoiceOver et TalkBack.
- **La soirée** (accueil et podium) : parties jouées, palmarès, série de victoires, records par mode, thèmes les plus joués.

## Réglages par mode et cartes à imprimer (v0.8.0)

- **Personnaliser** (écran « Quel jeu ? ») : longueur de la partie, durée des séries du Contre-la-montre, barème de Prise de risque, du Grand Pari, du Duel et du Fauteuil, et **thèmes autorisés**. Les valeurs des règles sont marquées ★ ; vos choix sont mémorisés et repris à la revanche. Détail : `docs/REGLES_DU_JEU.md` §2.4 bis.
- **Cartes à imprimer** pour Le Grand Pari : une planche A4 par joueur ou équipe (1 à 4, VRAI, FAUX, PASSE, carte du nom), plus une planche de jokers et de mises en option. Encre économe ; sur iPhone, Partager → Imprimer ou Enregistrer en PDF.

## Mes questions (v0.7.0)

Écrivez vos propres questions sur le téléphone (accueil → **Mes questions**) : QCM ou Vrai/Faux, dans un thème du jeu ou un **thème perso** (« Notre bande », « Le bureau »…), proposé au vote dès qu'il a une dizaine de questions. Import et export **CSV** (même format que la base de questions, lisible dans Excel ou LibreOffice) ou JSON ; un modèle CSV est téléchargeable dans l'écran. Les questions restent sur le téléphone, jamais dans le dépôt public.

## Banque rc.3 (v0.6.1)

**3 741 QCM et 675 Vrai/Faux** (base `quiz-party-database` v1.0.0-rc.3) : 521 QCM et 47 Vrai/Faux originaux (cinéma, séries, musique, jeux, expressions, vie quotidienne…), toutes les cellules thème × niveau au-dessus de 60 QCM, 591 QCM de niveau 1, 123 sous-thèmes. Toujours en recette : relecture humaine en attente.

## Le Fauteuil (v0.6.0)

Dès 3 joueurs ou équipes. Deux manches de **qualification** en Duo, Carré ou Cash ; les deux meilleurs s'affrontent dans la **finale du Duel**, et le vainqueur **s'assoit dans le Fauteuil**. À la partie suivante, le champion lit les questions et valide les Cash pendant les qualifications, puis défend sa place contre le meilleur prétendant ; il choisit les thèmes et garde le Fauteuil en cas d'égalité. Égalité pour une place en finale : barrage en Cash. Changer de joueurs ou d'équipes libère le Fauteuil. Règles : `docs/REGLES_DU_JEU.md` §9.

Aussi : le **Sprint Vrai/Faux** du Grand Pari compte désormais **15 affirmations au plus** (10 auparavant).

## Le Duel (v0.5.0)

Un face-à-face à deux. À chaque question : **Duo** (1 pt), **Carré** (3 pts) ou **Cash** (5 pts). Manche 1 en Quiz général, manche 2 sur un thème précis tiré au sort ; le vainqueur choisit les thèmes de la finale en trois parties (deux fois sur trois celui de l'adversaire). Égalité : mort subite en Cash. Historique des thèmes joués. Règles : `docs/REGLES_DU_JEU.md` §8.

## Contre-la-montre (v0.4.0)

Chacun son tour, **45 secondes pour enchaîner jusqu'à 10 questions**, la suivante apparaît dès qu'on répond. Correction à la fin de la série, 1 point par bonne réponse. En équipes, c'est un relais : le téléphone passe de main en main. Une pause fige le chrono et compte la question affichée comme passée (D6). Égalité : mini-relais de 20 s. Sur un seul téléphone, sans réseau. Règles : `docs/REGLES_DU_JEU.md` §7.

## Tous en scène (v0.3.0)

Chaque équipe (ou joueur) répond sur **son smartphone**, sans écran partagé. L'hôte ouvre un salon ; les autres le rejoignent par **QR code** ou code de 4 lettres. Vote du thème sur les téléphones, écran « Joker ? » de 10 s avec indice, manche 1 classique, manche 2 avec **bonus de rapidité** +3/+2/+1, **Loges** avant la question 12, manche 3 au **buzzer**, départage au buzzer. Règles : `docs/REGLES_DU_JEU.md` §5.

Ce mode a besoin d'Internet et d'un **petit service gratuit Cloudflare** à déployer une fois : voir **`service-live/README.md`**. Tant qu'il n'est pas configuré, la carte « Tous en scène » est grisée et les autres modes fonctionnent comme avant, hors ligne.

## Le Grand Pari (v0.2.0)

Une question pour toute la table. Le téléphone circule : un lecteur différent lit à chaque question, puis au signal « MONTREZ ! » chacun montre 1 à 4 doigts (le poing pour passer) et le lecteur saisit les choix. Trois manches à 1, 2 puis 3 points, jokers Écho, Double, Bouclier et Vol, mises en manche 3 et Sprint Vrai/Faux avec Mise royale. Règles complètes : `docs/REGLES_DU_JEU.md` §6.

## Ce que contenait la v0.1.0

- Démarrage en moins d'une minute : prénoms facultatifs (« Joueur 1… » par défaut), équipes mélangées et équilibrées, échanges d'un toucher.
- Parties de **30 questions** (arrondi pour que chacun en ait autant) en **3 manches**, avec **vote du thème** avant chaque manche (main levée ou urne secrète, tirage au sort en cas d'égalité) et **difficulté** au choix : Facile, Moyen, Difficile ou Mélangé.
- Passage de main avec question masquée, Prise de risque avec aides 1 / 2 / 4 points et validation orale par le joueur suivant, rectification possible.
- Départage des égalités, podium, revanche, changement de mode ou d'équipes sans ressaisie, victoires de la soirée par composition.
- Sauvegarde après chaque action, reprise après interruption, pause automatique, export et import de sauvegarde, effacement en deux niveaux.
- PWA installable, jouable hors ligne après un premier chargement.
- Import de paquets de questions privés (JSON) avec rapport de validation.

## Lancer en local

Les modules JavaScript exigent un petit serveur HTTP (pas d'ouverture directe du fichier) :

```bash
cd quiz-party
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/
```

Pour simuler l'adresse GitHub Pages (sous-dossier du dépôt) :

```bash
cd ..                      # dossier qui contient quiz-party/
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/quiz-party/
```

Sur un téléphone du même Wi-Fi : `python3 -m http.server 8000 --bind 0.0.0.0`, puis `http://<IP de l'ordinateur>:8000/`. Le mode hors ligne ne s'active qu'en HTTPS : testez-le sur la version publiée.

**Avec les téléphones comme pupitres** (Tous en scène, Grand Pari, banc) : `node tools/relais-local/relais.mjs` (ou `Lancer-Quiz-Party-PC.bat` sous Windows) sert le jeu **et** remplace le service connecté. Options : `--port 8788`, `--no-open` (n'ouvre pas le navigateur).

## Version de test en un seul fichier (PC sans Python)

```bash
node tools/build-standalone.mjs      # produit quiz-party-v1.0.0-rc.5-autonome.html
```

Copiez ce fichier sur le PC (clé USB, courriel, partage) et ouvrez-le par **double-clic** dans Chrome ou Edge. Pas de serveur, pas d'installation, pas de réseau. Limites : pas d'installation en application (PWA) ni de service worker, et la sauvegarde dépend du navigateur (Chrome et Edge la conservent). Version réservée aux essais : pour jouer en soirée, utilisez la version publiée sur GitHub Pages.

Tous en scène marche aussi depuis ce fichier (avec le service connecté) : les autres téléphones rejoignent alors avec le code, sans QR code.

Le fichier embarque les catégories et l'échantillon de validation : le **banc de validation en mode PC** (clavier ou souris) fonctionne sans réseau. Pour les téléphones, utilisez la version publiée sur GitHub Pages.

## Publier sur GitHub Pages

1. Créez un dépôt **public** nommé `quiz-party` (offre gratuite).
2. Décompressez l'archive et déposez **son contenu** à la racine de la branche `main` (« Add file → Upload files », ou `git push`). Vérifiez que `index.html` et `.nojekyll` sont à la racine.
3. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save.**
4. Attendez la fin du déploiement (onglet *Actions*), puis ouvrez `https://<votre-compte>.github.io/quiz-party/`.
5. Vérifiez la version affichée sur l'accueil, puis le mode hors ligne : mode avion, et rechargement.

Une mise à jour publiée s'installe en arrière-plan et s'applique au lancement suivant, jamais en pleine partie. Les sauvegardes ne sont pas touchées.

## Banque de questions livrée

**10 000 entrées : 9 150 QCM et 850 Vrai/Faux**, issues de la base `quiz-party-database` v1.2.0 (paquets « recette »), sur 8 thèmes, 103 catégories (une question peut en avoir plusieurs) et 16 collections. Les fichiers `categories.json` (classification) et `echantillon-validation.json` (400 questions du banc) viennent de la base. Sources et licences : `data/questions/CREDITS.md` et l'écran *Crédits*. Pour mettre à jour la banque, remplacez le contenu de `data/questions/` par le dossier `recette/data/questions/` d'une nouvelle version de la base, puis lancez `node tools/validate-questions.mjs`.

## Ajouter des questions

- **Banque publique** : importez une base existante avec `tools/import/import.mjs` (voir `tools/import/README.md`), puis validez avec `node tools/validate-questions.mjs`.
- **Paquet privé** (anecdotes de la bande) : dans le jeu, *Réglages → Importer un paquet de questions (JSON)*. Il reste sur le téléphone, jamais dans le dépôt. Modèle : `data/modeles/modele-import.json`. Format complet : `docs/STRUCTURE_QUESTIONS.md`.

## Tests

```bash
node tests/run.mjs            # tests automatiques (Node 18+, sans installation)
```

Service connecté : `cd service-live && npm install && npx wrangler dev --port 8787`, puis `node test/ws.test.mjs` (Tous en scène), `node test/banc.test.mjs` (banc de validation) et `node test/screen.test.mjs` (écran télé).

Relais local : `node tools/relais-local/relais.test.mjs` (fichiers, sécurité, pupitres, reprise après redémarrage). Les trois tests du service ci-dessus passent aussi contre le relais : lancez `node tools/relais-local/relais.mjs --port 8799 --no-open`, puis `node service-live/test/ws.test.mjs http://localhost:8799`.

Les mêmes tests (hors outils d'import) tournent dans le navigateur : ouvrez `tests/index.html` via le serveur local. La recette manuelle sur appareils est dans `tests/RECETTE.md`. Les parcours automatisés dans le navigateur sont dans `tests/e2e/`.

## Arborescence

```
index.html  manifest.webmanifest  sw.js  .nojekyll
css/        tokens, base, composants, écrans
js/         main.js (démarrage), app.js (état), config.js (réglages et VERSION)
  core/     moteur à journal d'événements, aléa reproductible, soirée
  modes/    apero.js, risque.js, registry.js…
  dev/      banc de validation (mode développeur), loi binomiale
  roster/   personnes et équipes
  questions/ validation, banque, tirage, type de réponse
  storage/  IndexedDB → localStorage → mémoire
  ui/       DOM et écrans ; fx/ sons synthétisés
data/       questions (index.json + paquets), modèles, schéma
tools/      import des bases existantes, validation, relais-local/ (PC + téléphones sans Internet)
Lancer-Quiz-Party-PC.bat   lanceur Windows du relais local
service-live/ service Cloudflare de Tous en scène et du banc (Worker + Durable Object), guide de déploiement
  js/live/  moteurs partagés avec le service et le relais, connexion des pupitres, session, relais local, pupitres du Grand Pari ; js/vendor/ générateur de QR code (MIT)
tests/      tests automatiques et recette
docs/       cahier des charges, règles, design system, architecture, structure des questions
```

## Licences

- **Code** : pas de licence déclarée (décision D12).
- **Questions reprises** : licence de leur source (CC BY-SA 4.0 ou CC BY 4.0), voir `data/questions/CREDITS.md` et l'écran *Crédits*.
- **Polices** : Unbounded et Atkinson Hyperlegible Next, SIL Open Font License 1.1 (`assets/fonts/`).
- **Sons et identité** : créations originales.
