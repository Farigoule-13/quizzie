// Point d'entrée : démarrage, routage des écrans, pause automatique, service worker.
import { app, boot, persistGame } from './app.js';
import { homeScreen, playersScreen, teamsScreen, modeScreen, explainScreen } from './ui/screens/setup.js';
import { gameScreen, stopTimer } from './ui/screens/play.js';
import { settingsScreen, creditsScreen, rulesScreen } from './ui/screens/misc.js';
import { joinScreen, liveScreen, stopLiveTimers } from './ui/screens/live.js';
import { duelHistoryScreen } from './ui/screens/duel.js';
import { questionsScreen, packScreen, qeditScreen } from './ui/screens/editor.js';
import { cardsScreen } from './ui/screens/cards.js';
import { statsScreen } from './ui/screens/stats.js';
import { categoriesScreen, focusScreen } from './ui/screens/categories.js';
import { devScreen, bancScreen, bancListScreen, bancStatsScreen, bancJoinScreen } from './ui/screens/dev.js';
import { h } from './ui/dom.js';
import { closeZoom, warmPhotos } from './ui/image.js';
import { layoutForPc, initKeyboard } from './ui/desktop.js';
import { detectLocal } from './live/local.js';
import { loadPadsSaved } from './live/pads.js';
import { padsScreen } from './ui/screens/pads.js';
import { syncTurnPads } from './live/turnpads.js';
import { carteScreen } from './ui/screens/carte.js';

const SCREENS = {
  home: homeScreen, players: playersScreen, teams: teamsScreen, mode: modeScreen, explain: explainScreen,
  game: gameScreen, join: joinScreen, live: liveScreen, duelHistory: duelHistoryScreen, settings: settingsScreen, credits: creditsScreen, rules: rulesScreen,
  questions: questionsScreen, pack: packScreen, qedit: qeditScreen, cards: cardsScreen, stats: statsScreen,
  categories: categoriesScreen, focus: focusScreen, dev: devScreen, banc: bancScreen, bancList: bancListScreen, bancStats: bancStatsScreen, bancJoin: bancJoinScreen, pads: padsScreen, carte: carteScreen,
};

function render() {
  closeZoom();
  stopTimer();
  stopLiveTimers();
  const root = document.getElementById('app');
  const make = SCREENS[app.screen] ?? homeScreen;
  let view;
  try { view = layoutForPc(make()); }
  catch (e) {
    console.error(e);
    view = h('main', { class: 'screen' }, h('h2', {}, 'Oups…'), h('p', {}, 'Un écran n’a pas pu s’afficher. La partie est sauvegardée.'),
      h('button', { class: 'btn btn-primary', type: 'button', onclick: () => { app.screen = 'home'; render(); } }, 'Retour à l’accueil'));
  }
  root.replaceChildren(view);
  if (updateReady) reloadIfUpdated();
  try { syncTurnPads(); } catch (e) { console.error(e); } // pupitres des modes à tour de rôle (v1.0.0-rc.9)
  const focusTarget = root.querySelector('[data-autofocus]') ?? root.querySelector('h1, h2, .big, .question-text');
  if (focusTarget) { focusTarget.setAttribute('tabindex', '-1'); focusTarget.focus({ preventScroll: true }); }
}
app.render = render;
initKeyboard();

// Pause automatique quand la page devient invisible (appel, verrouillage, autre application).
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && app.game && app.screen === 'game' && app.game.state.step.name !== 'podium') {
    app.game.ui.paused = true;
    persistGame();
    render();
  }
});

// Le relais local (PC) se détecte pendant le chargement de la banque.
Promise.all([boot().then(loadPadsSaved), detectLocal()]).then(() => {
  document.getElementById('boot')?.remove();
  // Lien ou QR code d'un salon Tous en scène : ?salon=ABCD
  const code = new URLSearchParams(location.search).get('salon');
  if (code && /^[A-Za-z]{4}$/.test(code)) { app.screen = 'join'; app.params = { code: code.toUpperCase(), auto: true }; }
  // Lien ou QR code du banc de validation (mode développeur) : ?banc=ABCD
  const banc = new URLSearchParams(location.search).get('banc');
  if (banc && /^[A-Za-z]{4}$/.test(banc)) { app.screen = 'bancJoin'; app.params = { code: banc.toUpperCase() }; }
  // Accès direct au mode développeur : ?dev
  if (new URLSearchParams(location.search).has('dev')) { app.screen = 'dev'; app.params = {}; }
  render();
}).catch((e) => {
  console.error(e);
  document.getElementById('app').textContent = 'Quiz Party n’a pas pu démarrer : ' + e.message;
});

// Mise à jour du jeu (v1.0.0-rc.6) : quand une nouvelle version du service worker prend la main, on recharge la page
// pour exécuter le nouveau code, mais seulement hors partie (accueil, réglages, règles…). Sinon, le rechargement
// attend le prochain retour à l'accueil. La partie en cours, sauvegardée dans IndexedDB, n'est jamais perdue.
const SAFE_RELOAD = new Set(['home', 'settings', 'credits', 'rules', 'stats', 'duelHistory']); // pas « categories » ni « focus » : on y revient vers une partie
let updateReady = false;
function reloadIfUpdated() {
  if (updateReady && (!document.getElementById('boot') ? SAFE_RELOAD.has(app.screen) : true)) location.reload();
}
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const hadController = !!navigator.serviceWorker.controller; // false à la toute première visite : rien à recharger
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || updateReady) return;
    updateReady = true;
    reloadIfUpdated();
  });
  navigator.serviceWorker.register('./sw.js').then(() => setTimeout(() => warmPhotos().catch(() => {}), 4000)).catch(() => {});
}
