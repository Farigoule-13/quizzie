# Parcours de bout en bout (Playwright, Python)

Ces scripts jouent des parties entières dans Chromium, comme un joueur : ils cliquent sur les boutons, prennent des captures dans /tmp/shots-*, vérifient l'absence d'erreur console et de défilement horizontal.

```bash
pip install playwright && python -m playwright install chromium   # ou Chrome du système
cd ..                                   # dossier qui contient quiz-party/
python3 -m http.server 8765 &           # le jeu est alors sur http://localhost:8765/quiz-party/
python3 quiz-party/tests/e2e/e2e.py            # Apéro et Prise de risque, 320 et 390 px
python3 quiz-party/tests/e2e/e2e_gp.py         # Le Grand Pari (ajouter « http://localhost:8765/quiz-party/ court » pour le seul cas express)
python3 quiz-party/tests/e2e/e2e_relais.py     # Contre-la-montre (pause, rechargement, départage)
python3 quiz-party/tests/e2e/e2e_duel.py       # Le Duel (2 joueurs express, 2 équipes)
python3 quiz-party/tests/e2e/e2e_fauteuil.py   # Le Fauteuil (4 joueurs : 1re partie puis défense ; 3 équipes)
python3 quiz-party/tests/e2e/e2e_editor.py     # Mes questions (écrire, exporter, réimporter, thème perso au vote)
python3 quiz-party/tests/e2e/e2e_banc_solo.py  # Banc de validation seul (PC au clavier, téléphone au doigt)
python3 quiz-party/tests/e2e/e2e_solo.py       # Partie à un seul joueur : Apéro, Prise de risque, Grand Pari (sans jokers)
python3 quiz-party/tests/e2e/e2e_focus.py      # Partie ciblée : sous-thèmes choisis, Apéro où chaque question est vérifiée
python3 quiz-party/tests/e2e/e2e_carte.py      # Thèmes à la carte : sélection, roue à chaque manche, questions vérifiées, Duel mélangé
python3 quiz-party/tests/e2e/e2e_mythes.py     # Mythologies et religions (rc.12) : catégories, thèmes en phrases, questions vérifiées
python3 quiz-party/tests/e2e/e2e_scolaire.py   # Scolaire (rc.19) : réglages, stock, partie, bilan, revanches, équipes, hors ligne
python3 quiz-party/tests/e2e/e2e_prepa.py      # Prépa et Scolaire Cash (rc.24) : filières, validation orale, équipes, seul, PC, hors ligne
python3 quiz-party/tests/e2e/e2e_lycee.py      # Lycée (rc.31) : spécialités, séries, année de rentrée, prépa de 2005, stock élargi, hors ligne
python3 quiz-party/tests/e2e/e2e_chrono.py     # Chrono par question (rc.25) : bouton allumé, rappel, décompte, temps écoulé, pause, cinq modes
python3 quiz-party/tests/e2e/e2e_images.py http://localhost:8765/quiz-party/ http://localhost:8799/   # Images (rc.29) : tous les modes, pupitres et Tous en scène
python3 quiz-party/tests/e2e/e2e_photos.py     # Outil de choix des photos (rc.29), réponses Wikimedia simulées
python3 quiz-party/tests/e2e/e2e_difficulte.py # Difficulté (rc.28) : cinq choix à 320 px, niveaux réellement tirés dans six modes
python3 quiz-party/tests/e2e/e2e_roulette.py   # La Roulette (rc.17) : questions par manche au choix, partie entière à 320 px
python3 quiz-party/tests/e2e/e2e_pc.py         # Affichage PC (rc.23) : bascule, colonnes, clavier, tous les modes à 900, 1366 et 1920 px
python3 quiz-party/tests/e2e/e2e_lots22.py     # Lots A1, A2 et D2 (rc.22) : trois catégories nouvelles, questions vérifiées
python3 quiz-party/tests/e2e/e2e_lots21.py     # Lots B2, C2, B3 et C3 (rc.21) : quatre catégories nouvelles, questions vérifiées
python3 quiz-party/tests/e2e/e2e_lots15.py     # Lots C, D et E (rc.15)
python3 quiz-party/tests/e2e/e2e_lots14.py     # Lots A et B (rc.14) : catégories, thèmes en phrases, questions vérifiées
python3 quiz-party/tests/e2e/e2e_turnpads.py http://localhost:8799/   # un téléphone par joueur (relais local) : Roulette, Prise de risque, Contre-la-montre
# Mise à jour sur place (service worker), serveur sur le port 8790 : DOSSIER_SERVI contient quiz-party/
python3 quiz-party/tests/e2e/e2e_maj.py DOSSIER_SERVI ANCIENNE/quiz-party NOUVELLE/quiz-party [SUIVANTE/quiz-party]
python3 quiz-party/tests/e2e/e2e_ensemble.py http://localhost:8799/   # Roulette et Duel joués en même temps, bouton « Prêt » (rc.25)
python3 quiz-party/tests/e2e/e2e_scolaire_pads.py http://localhost:8799/   # Scolaire, un téléphone par joueur
python3 quiz-party/tests/e2e/e2e_scolaire_cash_pads.py http://localhost:8799/   # Scolaire Cash, un téléphone par joueur
python3 quiz-party/tests/e2e/e2e_tv.py         # Tous en scène avec écran télé (service local wrangler dev requis)
python3 quiz-party/tests/e2e/e2e_categories.py # Catégories multiples et collections (écran 320 px, deux Apéro express filtrés)
python3 quiz-party/tests/e2e/e2e_options.py    # Réglages par mode et cartes à imprimer (nécessite pdfinfo)
python3 quiz-party/tests/e2e/e2e_a11y.py URL /chemin/axe.min.js   # Audit WCAG 2.1 AA, 2 thèmes, texte 130 % (npm install axe-core dans un dossier temporaire)
python3 quiz-party/tests/e2e/e2e_scene.py URL_DU_JEU URL_DU_SERVICE   # Tous en scène, avec « npx wrangler dev » lancé
# Relais local (rc.4) : node quiz-party/tools/relais-local/relais.mjs --port 8799 --no-open, puis
python3 quiz-party/tests/e2e/e2e_pads.py http://localhost:8799/          # Grand Pari sur PC + 3 téléphones (pupitres)
python3 quiz-party/tests/e2e/e2e_tv.py http://localhost:8799/ http://localhost:8799   # écran télé par le relais
```

Les scripts utilisent `/usr/bin/google-chrome` : adaptez `executable_path` si besoin. Ce sont des **simulations** : elles ne remplacent pas la recette sur téléphone (`tests/RECETTE.md`).

Derrière un proxy HTTP (variables `HTTPS_PROXY`…), Chrome peut envoyer les WebSocket vers l'adresse réseau du PC au proxy, qui les refuse (erreur 403) : ajoutez `--no-proxy-server` aux arguments de lancement. `e2e_pads.py` le fait déjà.
