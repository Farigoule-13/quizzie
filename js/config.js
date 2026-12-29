// Réglages centralisés de Quiz Party. Le numéro de version est affiché dans l'application.
export const VERSION = '1.0.0-rc.31';
export const SCHEMA = 1; // version du format de sauvegarde

export const LIMITS = {
  soloMin: 1, soloMax: 12, // un joueur seul depuis la v1.0.0-rc.5 (jokers bloqués ; Duel et Fauteuil exclus)
  teamsMin: 2, teamsMax: 6,
  teamSizeMin: 1, teamSizeMax: 6,
  nameMax: 20,
  sceneMax: 12, // pupitres de Tous en scène
};

export const PARTY = {
  targetQuestions: 30,   // partie standard
  rounds: 3,             // manches
  expressQuestions: 12,  // partie express (option)
  voteProposals: 4,
  alwaysProposed: 'quiz-general',
  tiebreakSeries: 3,
};

/** `levels` : niveaux tirés, à parts égales. `upTo` : un niveau et tous ceux d'en dessous (v1.0.0-rc.28). */
export const DIFFICULTIES = [
  { id: 'facile', label: 'Facile', levels: [1], dots: '●' },
  { id: 'moyen', label: 'Moyen', levels: [2], dots: '●●' },
  { id: 'difficile', label: 'Difficile', levels: [3], dots: '●●●' },
  { id: 'facile-moyen', label: 'Facile et moyen', levels: [1, 2], dots: '●●', upTo: true },
  { id: 'melange', label: 'Mélangé', levels: [1, 2, 3], dots: '●●●', upTo: true },
];

export const THEMES = [
  { id: 'films', label: 'Films', icon: '🎬' },
  { id: 'series-tv', label: 'Séries TV', icon: '📺' },
  { id: 'musique', label: 'Musique', icon: '🎵' },
  { id: 'sport', label: 'Sport', icon: '🏅' },
  { id: 'histoire-geo', label: 'Histoire et géographie', icon: '🌍' },
  { id: 'sciences-nature', label: 'Sciences et nature', icon: '🔬' },
  { id: 'culture-generale', label: 'Culture générale', icon: '🧠' },
  { id: 'insolite', label: 'Insolite', icon: '🦄' },
];
export const QUIZ_GENERAL = { id: 'quiz-general', label: 'Quiz général', icon: '🎲' };

export const TEAM_PRESETS = [
  { name: 'Bleus', emblem: '★', color: '#4FA8FF' },
  { name: 'Oranges', emblem: '▲', color: '#FF8F40' },
  { name: 'Verts', emblem: '◆', color: '#9BE15D' },
  { name: 'Roses', emblem: '♥', color: '#FF7EB6' },
  { name: 'Jaunes', emblem: '●', color: '#FFE066' },
  { name: 'Violets', emblem: '✦', color: '#B79BFF' },
];
export const AVATAR_ICONS = ['🎤', '⭐', '⚡', '🚀', '🎩', '🍀', '🔥', '🌙', '🎯', '🦊', '🐙', '🎲'];
export const PLAYER_COLORS = ['#4FA8FF', '#FF8F40', '#9BE15D', '#FF7EB6', '#FFE066', '#B79BFF',
  '#5EE0D0', '#FFB3A1', '#C7F27A', '#F5A3FF', '#FFD08A', '#9EC5FF'];

export const RISK_AIDS = [
  { id: 2, label: 'Deux choix', points: 1 },
  { id: 4, label: 'Quatre choix', points: 2 },
  { id: 0, label: 'Sans indice', points: 4 },
];

/**
 * La Roulette (v1.0.0-rc.9) : aides imposées par la place de la question dans la manche. Depuis la rc.27, le barème
 * (1 · 3 · 5 par défaut, js/core/options.js) est toujours écrit dans la partie. Les `points` ci-dessous sont ceux d'avant :
 * ils ne servent qu'à relire une partie plus ancienne, sans barème enregistré. Ne pas les changer.
 */
export const ROULETTE_AIDS = [
  { id: 2, label: 'Duo', hint: '2 propositions', points: 1 },
  { id: 4, label: 'Carré', hint: '4 propositions', points: 2 },
  { id: 0, label: 'Cash', hint: 'réponse écrite, sans aide', points: 4 },
];

/** Super Cash (v1.0.0-rc.18) : une question en réponse écrite, à quitte ou double. Passer ne coûte rien. */
export const SUPER_CASH = { label: 'Super Cash', win: 5, lose: -5 };

export const SCHOOL_TIMER_OPTIONS = [0, 30, 60, 90]; // calculs à poser : plus de temps
export const TIMER_OPTIONS = [0, 20, 30]; // 0 = pas de chrono (par défaut)
export const THINK_OPTIONS = [15, 0];     // Grand Pari : 15 s de réflexion ou temps libre

// Tous en scène : service connecté (Cloudflare Workers, offre gratuite). Laisser vide tant qu'il n'est pas déployé ;
// l'adresse peut aussi être saisie dans Réglages → Tous en scène, ou passée dans le lien (?service=).
// Pour une adresse hors *.workers.dev, l'ajouter aussi à la directive connect-src de index.html.
export const LIVE = {
  url: 'https://quiz-party-live.lolo-quizz.workers.dev',
  perRound: [10, 10, 10], expressPerRound: [4, 4, 4],
};

export const MODES_INFO = {
  scene: {
    label: 'Tous en scène', icon: '🎭',
    pitch: 'Un smartphone par équipe ou par joueur. Tout le monde reçoit la même question. Manche 1 : 1 point. Manche 2 : 2 points et un bonus pour les plus rapides. Manche 3 : au buzzer ! Des jokers à placer avant chaque question.',
    secPerQuestion: 40,
  },
  duel: {
    label: 'Le Duel', icon: '⚔️',
    pitch: 'Un face-à-face à deux (joueurs ou équipes). À chaque question : Duo (2 propositions, 1 pt), Carré (4, 3 pts) ou Cash (réponse libre, 5 pts). Manche 1 en Quiz général, manche 2 sur un thème précis tiré au sort ; leur vainqueur choisit les thèmes de la finale en trois parties.',
    secPerQuestion: 35,
  },
  fauteuil: {
    label: 'Le Fauteuil', icon: '👑',
    pitch: 'Qui s’assiéra dans le Fauteuil ? Deux manches de qualification en Duo, Carré ou Cash : les deux meilleurs s’affrontent en finale sur des thèmes choisis. Le vainqueur devient champion et défend sa place à la partie suivante contre le meilleur prétendant.',
    secPerQuestion: 35,
  },
  relais: {
    label: 'Contre-la-montre', icon: '⏱',
    pitch: 'Chacun son tour, 45 secondes pour enchaîner jusqu’à 10 questions. Une réponse, et la suivante arrive aussitôt. Correction à la fin de la série : 1 point par bonne réponse. En équipe, le téléphone passe de main en main !',
    secPerSeries: 90,
  },
  grandpari: {
    label: 'Le Grand Pari', icon: '🎰',
    pitch: 'Une question pour toute la table. Au signal, montrez votre réponse avec vos doigts. Trois manches à 1, 2 puis 3 points, des jokers, un Sprint Vrai/Faux et des paris. Ici, la vitesse ne compte pas : seul le flair compte.',
    secPerQuestion: 70,
  },
  roulette: {
    label: 'La Roulette', icon: '🎡',
    pitch: 'Avant chaque manche, la roue propose quatre thèmes surprises (cascades, desserts à la crème, pirates…) et chacun vote. Le gagnant de la manche précédente pèse plus lourd dans le vote ! Chaque manche : des questions en Duo (2 propositions), puis en Carré (4), puis en Cash : la réponse s’écrit, sans aucune aide. Et parfois un Super Cash : 5 points à gagner… ou à perdre.',
    secPerQuestion: 45,
  },
  apero: {
    label: 'Apéro', icon: '🥂',
    pitch: 'Chacun son tour, une question à quatre choix. Une bonne réponse = 1 point. Le meilleur total gagne.',
    secPerQuestion: 45,
  },
  scolaire: {
    label: 'Scolaire', icon: '🎒',
    pitch: 'Retour en classe ! Des questions du programme officiel, à quatre choix, chacun son tour. Plus c’est difficile, plus ça rapporte.',
    secPerQuestion: 45,
  },
  'scolaire-cash': {
    label: 'Scolaire Cash', icon: '💰',
    pitch: 'Le grand oral ! Les questions du programme, sans aucune proposition. Répondez à voix haute ; la solution s’affiche et le joueur suivant juge.',
    secPerQuestion: 55,
  },
  risque: {
    label: 'Prise de risque', icon: '🎲',
    pitch: 'Lisez la question, puis choisissez votre aide : deux choix = 1 pt, quatre choix = 2 pts, sans indice = 4 pts. Le choix est définitif.',
    secPerQuestion: 55,
  },
};
