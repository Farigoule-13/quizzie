// La Roulette (v1.0.0-rc.9) : vote pondéré du thème (secret, téléphone qui circule ou pupitres), et écrans de manche
// des Thèmes à la carte (« un thème au hasard », « tout mélanger »).
import { isSchoolMode } from '../../questions/school.js';
import { passHint } from '../desktop.js';
import { h, btn, toast, announce, unitBadge } from '../dom.js';
import { app, persistGame, currentProposals, lockVote, voteWeights, themeLabelOf } from '../../app.js';
import { activePick } from '../../questions/carte.js';
import { voteWinner } from '../../questions/draw.js';
import { sfx } from '../../fx/audio.js';
import { gameBar, scoreList } from './shared.js';
import { padsFor, padVote, padVoteAnswers } from '../../live/pads.js';
import { formatOf, superIn } from '../../modes/roulette.js';
import { ROULETTE_AIDS, SUPER_CASH } from '../../config.js';

const roundLabel = (s, r) => `Manche ${r + 1}/${s.meta.plan.rounds}`;

/** Ligne « 1 Duo · 1 Carré · 1 Cash » d'une manche de Roulette (`round` : avec le Super Cash de cette manche). */
export function formatLine(meta, round = null) {
  const f = formatOf(meta);
  const parts = ROULETTE_AIDS.map((a, i) => f[i] ? `${f[i]} ${a.label}` : null).filter(Boolean);
  if (round == null ? meta.plan?.superCash === 'manches' : superIn(meta.plan, round)) parts.push(`💥 1 ${SUPER_CASH.label}`);
  return parts.join(' · ');
}

/** Carte d'un thème proposé. */
function themeCard(key, i, extra) {
  const th = themeLabelOf(key);
  return h('div', { class: 'card roulette-theme' },
    h('div', { class: 'row', style: { flexWrap: 'nowrap' } },
      h('span', { class: 'roulette-num', 'aria-hidden': 'true' }, String(i + 1)),
      h('span', { class: 'roulette-icon', 'aria-hidden': 'true' }, th.icon),
      h('span', { class: 'grow' }, h('strong', {}, th.label), th.description ? h('span', { class: 'small muted', style: { display: 'block' } }, th.description) : null),
      extra ?? null));
}

// ---------- Vote pondéré ----------
export function rouletteVoteScreen(noStock) {
  const g = app.game, s = g.state, round = s.step.round;
  const proposals = currentProposals();
  if (!proposals.length) return noStock();
  const weights = voteWeights(s, round);
  const units = s.meta.units;
  // Ordre de vote : les moins bien classés d'abord (petit poids), le meneur vote en dernier.
  const order = units.map((_, i) => i).sort((a, b) => weights[a] - weights[b] || a - b);
  const v = g.ui.rv?.round === round ? g.ui.rv : (g.ui.rv = { round, proposals, ballots: {}, idx: 0, hidden: true, phase: 'intro' });
  const P = padsFor(s.meta.gameId);
  if (P) {
    padVote(P, { key: `v-${s.meta.gameId}-${round}`, proposals: v.proposals.map(p => themeLabelOf(p)), label: roundLabel(s, round) });
    const got = padVoteAnswers(P, `v-${s.meta.gameId}-${round}`);
    for (const [seat, k] of Object.entries(got)) if (v.proposals[k] != null && v.ballots[seat] == null) { v.ballots[seat] = v.proposals[k]; persistGame(); }
  }
  const done = order.filter(u => v.ballots[u] != null).length;
  const head = [
    gameBar(roundLabel(s, round)),
    round > 0 ? h('section', { class: 'stack' }, h('h3', {}, `Fin de la manche ${round}`), scoreList()) : null,
    h('h2', {}, `🎡 ${roundLabel(s, round)} · La roue a parlé !`),
  ];
  const weightsBlock = h('section', { class: 'card stack' },
    h('h3', {}, '⚖️ Poids des votes'),
    round === 0 ? h('p', { class: 'small muted' }, 'Première manche : une voix chacun. Ensuite, le premier de la manche pèse le plus lourd.') : null,
    h('ul', { class: 'list-plain roulette-weights' }, order.slice().reverse().map(u => h('li', { class: 'row' }, unitBadge(units[u]), h('span', { class: 'grow' }),
      h('strong', {}, `× ${weights[u]}`), weights[u] > 1 ? h('span', { class: 'small muted' }, ` (bonus +${weights[u] - 1})`) : null,
      v.phase !== 'intro' ? h('span', { class: 'small', style: { marginLeft: '8px' } }, v.ballots[u] != null ? '✓ a voté' : '…') : null))));
  const tally = () => Object.fromEntries(v.proposals.map(p => [p, order.reduce((a, u) => a + (v.ballots[u] === p ? weights[u] : 0), 0)]));
  const count = () => {
    const counts = tally();
    const ballots = order.filter(u => v.ballots[u] != null).map(u => ({ unit: u, choice: v.ballots[u], weight: weights[u] }));
    const r = lockVote(v.proposals, counts, ballots);
    if (!r.ok) { toast('Impossible de réserver les questions de ce thème. Choisissez-en un autre.'); return; }
    delete g.ui.rv; persistGame();
    const th = themeLabelOf(r.winner);
    reveal(counts, r);
    announce(`Thème choisi : ${th.label}`);
  };

  if (v.phase === 'intro') {
    return h('main', { class: 'screen' }, ...head,
      h('p', {}, `Quatre thèmes surprises. Chacun vote en secret ; égalité : tirage au sort. Au programme de la manche : ${formatLine(s.meta, round)}.`),
      h('div', { class: 'stack' }, v.proposals.map((p, i) => themeCard(p, i))),
      weightsBlock,
      h('div', { class: 'bottom' },
        btn(P ? '📱 Voter sur les téléphones' : '🗳 Voter en secret', () => { v.phase = P ? 'pads' : 'pass'; persistGame(); app.render(); }, { cls: 'btn btn-primary', repeat: true }),
        units.length > 1 && !P ? btn('Vote à main levée (sur cet écran)', () => { v.phase = 'open'; persistGame(); app.render(); }, { cls: 'btn btn-block btn-ghost', repeat: true }) : null));
  }
  if (v.phase === 'open' || v.phase === 'pads') {
    // Une ligne par joueur ou équipe : choix sur cet écran (à main levée), ou reçu de son pupitre.
    return h('main', { class: 'screen' }, ...head,
      h('div', { class: 'stack' }, v.proposals.map((p, i) => themeCard(p, i))),
      h('p', {}, v.phase === 'pads' ? 'Chacun vote sur son téléphone. Un téléphone absent ? Saisissez son vote ici.' : 'Chacun annonce son numéro ; touchez-le sur sa ligne.'),
      h('div', { class: 'stack' }, order.map(u => h('div', { class: 'card stack', style: { gap: '6px' } },
        h('div', { class: 'row' }, unitBadge(units[u]), h('span', { class: 'grow' }), h('span', { class: 'small muted' }, `× ${weights[u]}`)),
        h('div', { class: 'row', role: 'group', 'aria-label': `Vote de ${units[u].name}` }, v.proposals.map((p, i) => {
          const th = themeLabelOf(p);
          const on = v.ballots[u] === p;
          return btn(h('span', {}, `${i + 1}`, h('span', { 'aria-hidden': 'true' }, ` ${th.icon}`)), () => { v.ballots[u] = on ? null : p; persistGame(); app.render(); }, { cls: 'btn btn-small' + (on ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(on), 'aria-label': `${i + 1} : ${th.label}, vote de ${units[u].name}` });
        }))))),
      h('div', { class: 'bottom' }, btn(done === units.length ? 'Dépouiller le vote' : `Dépouiller (${done}/${units.length} votes)`, count, { cls: 'btn btn-primary', repeat: true, disabled: !done })));
  }
  // Téléphone qui circule : vote secret, un joueur (ou une équipe) après l'autre.
  if (v.idx >= order.length) {
    return h('main', { class: 'screen' }, gameBar('Urne'), h('h2', {}, 'Tout le monde a voté'),
      h('div', { class: 'bottom' }, btn('Dépouiller le vote', count, { cls: 'btn btn-primary' })));
  }
  const who = units[order[v.idx]];
  if (v.hidden) {
    return h('main', { class: 'screen' }, gameBar(`Urne · ${v.idx + 1}/${order.length}`),
      h('div', { class: 'spotlight' }, h('p', { class: 'muted' }, 'Vote secret'), h('p', { class: 'big' }, `À ${who.name} de voter`),
        h('p', {}, `Votre voix compte `, h('strong', {}, `× ${weights[order[v.idx]]}`)), h('p', { class: 'muted' }, passHint())),
      h('div', { class: 'bottom' }, btn(`Je suis ${who.name}`, () => { v.hidden = false; persistGame(); app.render(); }, { cls: 'btn btn-primary' })));
  }
  return h('main', { class: 'screen' }, gameBar(`Urne · ${v.idx + 1}/${order.length}`),
    h('h2', {}, `${who.name}, votre thème ?`),
    h('div', { class: 'choices' }, v.proposals.map((p, i) => {
      const th = themeLabelOf(p);
      return btn(h('span', {}, h('span', { class: 'num' }, String(i + 1)), ` ${th.icon} ${th.label}`), () => { v.ballots[order[v.idx]] = p; v.idx++; v.hidden = true; persistGame(); toast('Vote enregistré ✓'); app.render(); }, { cls: 'btn choice' });
    })));
}

/** Dépouillement : voix pondérées de chaque thème, puis le gagnant (roue en cas d'égalité). */
function reveal(counts, r) {
  const keys = Object.keys(counts);
  const max = Math.max(...keys.map(k => counts[k]));
  const box = h('div', { class: 'stack' }, keys.map(k => {
    const th = themeLabelOf(k);
    return h('div', { class: 'row roulette-tally' + (k === r.winner ? ' win' : '') }, h('span', { class: 'grow' }, `${th.icon} ${th.label}`), h('strong', {}, `${counts[k]} voix`));
  }));
  const wheelBox = h('p', { class: 'big center', 'aria-live': 'polite' }, '');
  const overlay = h('div', { class: 'overlay' }, h('div', { class: 'dialog stack' }, h('h2', {}, r.tied.length > 1 ? 'ÉGALITÉ ! Tirage au sort…' : 'Dépouillement'), box, wheelBox));
  document.body.append(overlay);
  const reduce = app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const win = themeLabelOf(r.winner);
  let steps = r.tied.length > 1 && !reduce ? 12 : 0, i = 0;
  const tick = () => {
    if (steps-- > 0) { const l = themeLabelOf(r.tied[i++ % r.tied.length]); wheelBox.textContent = `${l.icon} ${l.label}`; sfx.tick(); setTimeout(tick, 60 + (12 - steps) * 10); return; }
    wheelBox.textContent = `${win.icon} ${win.label}`;
    sfx.reveal();
    setTimeout(() => { overlay.remove(); app.render(); }, reduce ? 900 : 1800);
  };
  void max;
  tick();
}

// ---------- Thèmes à la carte : manche au hasard ou mélangée ----------
export function pickRoundScreen(noStock) {
  const g = app.game, s = g.state, round = s.step.round;
  const p = activePick(s.meta.pick);
  const school = isSchoolMode(s.meta.mode), noun = school ? 'matière' : 'thème';
  const proposals = currentProposals();
  if (!proposals.length) return noStock();
  const go = () => {
    const r = lockVote(proposals, { [proposals[0]]: 1 });
    if (!r.ok) { toast('Impossible de réserver les questions de cette manche.'); return; }
    persistGame();
    if (p.how === 'hasard') {
      const pool = p.keys.length > 1 ? p.keys : proposals;
      reveal(Object.fromEntries([[r.winner, 1]]), { winner: r.winner, tied: pool.length > 1 ? [...pool.filter(k => k !== r.winner).slice(0, 7), r.winner] : [] });
    } else app.render();
  };
  return h('main', { class: 'screen' },
    gameBar(roundLabel(s, round)),
    round > 0 ? h('section', { class: 'stack' }, h('h3', {}, `Fin de la manche ${round}`), scoreList()) : null,
    h('h2', {}, p.how === 'hasard' ? `🎲 ${roundLabel(s, round)} · La roue tourne` : school ? `🎒 ${roundLabel(s, round)}` : `🎯 ${roundLabel(s, round)} · Ma sélection`),
    h('p', {}, p.how === 'hasard' ? `${school ? 'Une matière tirée' : 'Un thème tiré'} au sort parmi vos ${p.keys.length} ${noun}s${s.rounds.length ? ` (les ${noun}s déjà ${school ? 'jouées' : 'joués'} passent après les autres)` : ''}.` : school ? (p.keys.length > 1 ? 'Les matières sont mélangées.' : 'Une seule matière, à fond.') : `Toutes les questions de vos ${p.keys.length} thème${p.keys.length > 1 ? 's' : ''}, mélangées.`),
    h('div', { class: 'cat-chips' }, p.keys.slice(0, 24).map(k => { const th = themeLabelOf(k); return h('span', { class: 'tag' }, `${th.icon} ${th.label}`); }), p.keys.length > 24 ? h('span', { class: 'tag' }, `+${p.keys.length - 24}`) : null),
    h('div', { class: 'bottom' }, btn(p.how === 'hasard' ? '🎲 Lancer la roue' : 'C’est parti !', go, { cls: 'btn btn-primary' })));
}
