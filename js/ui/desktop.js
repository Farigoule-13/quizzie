// Affichage PC (v1.0.0-rc.23) : bouton de bascule, mise en colonnes et raccourcis clavier.
// Tout est facultatif : sans le réglage « pc », aucun écran n'est modifié. Sous 900 px de large, la mise en page
// du téléphone revient d'elle-même (css/desktop.css), même si le réglage est actif.
import { h, btn } from './dom.js';
import { app, saveSettings } from '../app.js';
import { scoreList } from './screens/shared.js';

const wide = typeof matchMedia === 'function' ? matchMedia('(min-width: 900px)') : null;
export const isPc = () => app.settings.display === 'pc';
/** Affichage PC réellement visible : réglage actif et fenêtre assez large. */
export const pcActive = () => isPc() && !!wide?.matches;

/** Consigne de passage de main : on se passe un téléphone, on change de place devant un écran. */
export const passHint = (what = '') => (pcActive() ? 'Laissez-lui la place devant l’écran, sans regarder' : 'Passez le téléphone, sans regarder') + `${what}.`;

export async function setDisplay(v) {
  const typed = document.querySelector('.cash-input')?.value; // réponse en cours d'écriture : on la garde
  await saveSettings({ display: v });
  app.render();
  const input = document.querySelector('.cash-input');
  if (typed && input) input.value = typed;
}

/** Bouton de bascule. Masqué par la feuille de style sous 900 px de large : il n'y changerait rien. */
export function displaySwitch({ compact = false } = {}) {
  const pc = isPc();
  const name = pc ? 'Revenir à la vue téléphone' : 'Passer à la vue PC';
  return btn(compact ? (pc ? '📱' : '🖥') : (pc ? '📱 Vue téléphone' : '🖥 Vue PC'), () => setDisplay(pc ? 'phone' : 'pc'),
    { cls: (compact ? 'iconbtn' : 'btn btn-small btn-ghost') + ' pc-switch', repeat: true, 'aria-label': name, title: wide?.matches ? name : null });
}

// ---------- Mise en colonnes ----------
const is = (el, sel) => el.matches(sel);
/** Premier élément de la colonne de droite, ou -1 pour rester sur une colonne. */
function cutIndex(body) {
  const q = body.findIndex(e => is(e, '.question-text'));
  if (q >= 0) { // question : l'énoncé à gauche, de quoi répondre à droite
    let i = q + 1;
    while (i < body.length && is(body[i], '.q-context, .q-image')) i++;
    return i < body.length ? i : -1;
  }
  if (body.some(e => is(e, '.podium'))) return body.findIndex(e => is(e, 'h3'));
  const s = body.findIndex(e => is(e, '.scores')); // correction : l'explication à gauche, les scores à droite
  return s > 0 ? s : -1;
}
/** Regroupe les cartes qui se suivent (votes, modes, réglages) dans une grille. */
function groupCards(nodes, sel) {
  const out = [];
  for (const el of nodes) {
    const last = out[out.length - 1];
    if (!is(el, sel)) { out.push(el); continue; }
    if (last?.pcRun) last.pcRun.push(el); else out.push({ pcRun: [el] });
  }
  return out.map(x => (!x.pcRun ? x : x.pcRun.length === 1 ? x.pcRun[0] : h('div', { class: 'pc-grid' }, x.pcRun)));
}

/** Réorganise un écran déjà construit. Les éléments sont déplacés, jamais recréés : leurs boutons restent les mêmes. */
export function layoutForPc(view, screen = app.screen) {
  if (!isPc() || is(view, '.wide, .live, .cards-screen, .cat-screen')) return view;
  const kids = [...view.children];
  if (screen === 'home') {
    const at = kids.findIndex(e => is(e, '.spacer'));
    view.classList.add('pc-home');
    view.replaceChildren(kids[0], h('div', { class: 'pc-cols' }, h('div', { class: 'pc-left' }, kids.slice(1, at)), h('div', { class: 'pc-right' }, kids.slice(at + 1))));
    return view;
  }
  if (screen !== 'game') {
    view.replaceChildren(...groupCards(kids, '.card:not(details), .stack:has(> button.card.selectable), div:has(> button.card.selectable):not(.pc-grid)'));
    return view;
  }
  const side = view.querySelector('.scores') || app.game?.ui?.paused ? null : sideScores(); // avant de déplacer quoi que ce soit
  const head = kids.filter(e => is(e, '.gamebar')), foot = kids.filter(e => is(e, '.bottom'));
  const body = kids.filter(e => !head.includes(e) && !foot.includes(e));
  const list = body.findIndex(e => is(e, '.rl-list')); // fin de série : le score et le classement à gauche, la correction à droite
  if (list > 0) body.splice(1, 0, ...body.splice(list + 1));
  const at = list > 0 ? body.findIndex(e => is(e, 'h3')) : cutIndex(body);
  const main = at > 0
    ? [h('div', { class: 'pc-cols' }, h('div', { class: 'pc-left' }, body.slice(0, at)), h('div', { class: 'pc-right' }, body.slice(at)))]
    : groupCards(body, '.vote-row');
  const stage = h('div', { class: 'pc-stage' }, main, foot);
  view.classList.add('pc-game');
  view.replaceChildren(...head, h('div', { class: side ? 'pc-frame has-side' : 'pc-frame' }, stage, side));
  return view;
}

function sideScores() {
  let list;
  try { list = scoreList(); } catch { return null; } // étape sans classement
  return h('aside', { class: 'pc-side', 'aria-label': 'Scores' }, h('h3', {}, 'Scores'), list,
    h('p', { class: 'small muted' }, 'Clavier : 1 à 4 pour répondre, Entrée pour continuer, P pour la pause.'));
}

// ---------- Clavier ----------
/** Bouton visé par une touche dans l'écran affiché, ou null. Le choix d'aide, définitif, n'a pas de raccourci. */
export function keyTarget(root, key) {
  if (/^[1-4]$/.test(key)) {
    const num = [...root.querySelectorAll('.choices button.choice .num')].find(n => n.textContent.trim() === key);
    return num?.closest('button') ?? null;
  }
  if (key === 'Enter') return root.querySelector('.bottom .btn-primary');
  if (key.toLowerCase() === 'p') return root.querySelector('.gamebar [aria-label="Pause"]');
  return null;
}
export function initKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.altKey || e.metaKey || !pcActive() || app.screen !== 'game') return;
    if (document.querySelector('.overlay') || e.target.closest?.('input, textarea, select')) return;
    if (e.key === 'Enter' && e.target.closest?.('button, a, summary')) return; // le navigateur s'en charge
    const b = keyTarget(document.getElementById('app'), e.key);
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });
}
