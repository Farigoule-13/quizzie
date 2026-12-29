// Éléments d'écran partagés par tous les modes de jeu.
import { h, btn, dialog, unitBadge } from '../dom.js';
import { app, go, dispatch, standingsAny as standings } from '../../app.js';
import { MODES_INFO } from '../../config.js';
import { padsFor } from '../../live/pads.js';
import { displaySwitch } from '../desktop.js';
import { contextLabel } from '../../questions/context.js';

export function act(ev) { const ok = dispatch(ev); if (ok) app.render(); return ok; }

/** Catégorie précise d'une question, sous l'énoncé (rien si elle est déjà affichée ou si elle aiderait à répondre). */
export function contextLine(q, shown = '') {
  const label = contextLabel(app.categories, q, shown);
  return label ? h('p', { class: 'q-context' }, h('span', { 'aria-hidden': 'true' }, '📂 '), h('span', { class: 'sr-only' }, 'Catégorie : '), label) : null;
}

export function gameBar(extra) {
  const s = app.game.state;
  const m = MODES_INFO[s.meta.mode];
  return h('div', { class: 'gamebar' },
    h('span', { class: 'grow' }, `${m.icon} ${m.label}`, extra ? ` · ${extra}` : ''),
    s.meta.mode !== 'grandpari' && padsFor(s.meta.gameId) ? btn('📱', () => go('pads', { back: 'game' }), { cls: 'iconbtn', repeat: true, 'aria-label': 'Téléphones des joueurs (QR code)' }) : null,
    displaySwitch({ compact: true }),
    btn('⏸', () => { app.game.ui.paused = true; app.render(); }, { cls: 'iconbtn', repeat: true, 'aria-label': 'Pause' }),
    btn('⌂', async () => {
      const ok = await dialog('Quitter la partie ?', 'La partie est sauvegardée : vous pourrez la reprendre depuis l’accueil.', [{ label: 'Retour à l’accueil', value: true }, { label: 'Continuer à jouer', value: false, cls: 'btn-primary' }]);
      if (ok) go('home');
    }, { cls: 'iconbtn', repeat: true, 'aria-label': 'Accueil' }));
}


export function scoreList(highlight) {
  const s = app.game.state;
  const st = standings(s);
  return h('ol', { class: 'scores', 'aria-label': 'Classement' }, st.map(r => {
    const u = s.meta.units[r.unit];
    return h('li', { class: r.rank === 1 && r.score > 0 ? 'lead' : '' },
      h('span', { class: 'rank' }, String(r.rank)), unitBadge(u),
      highlight?.[r.unit] ? h('span', { class: 'tag' }, highlight[r.unit]) : null,
      h('span', { class: 'pts' }, String(r.score).replace('-', '−')));
  }));
}

