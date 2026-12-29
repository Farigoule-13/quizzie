// La Roulette et Le Duel joués en même temps (v1.0.0-rc.25), un téléphone par joueur : écrans de l'appareil principal.
// Les questions s'affichent sur les téléphones ; cet écran montre qui a répondu, puis toutes les corrections.
// Un joueur sans téléphone répond ici.
import { qImage } from '../image.js';
import { h, btn, dialog, toast, announce, unitBadge, signed } from '../dom.js';
import { app, dispatch, persistGame, speakerFor, contestQuestion, bankOf, isDuel } from '../../app.js';
import { act, gameBar, scoreList, contextLine } from './shared.js';
import { padsFor, readyInfo } from '../../live/pads.js';
import { openTour, nextTour, answerTour, tourTimerKey, readyKey, missingEvent, orderOf, outcome, tourTheme, aidChoices } from '../../live/tour.js';
import { aidsOf } from '../../modes/registry.js';
import { duelBlockLabel } from './duel.js';
import { perOfRound } from '../../core/duel.js';
import { tourGroup, isShared } from '../../core/simul.js';
import { sfx, vibrate } from '../../fx/audio.js';

const DOTS = { 1: '●', 2: '●●', 3: '●●●' };
const first = (s) => s.turns[s.step.turns[0]];
const barLabel = (s, t) => (t.tb ? `Départage · série ${t.tb.series + 1}` : isDuel(s) ? `${duelBlockLabel(s, t.round, t.part)} · Q${t.tour + 1}/${perOfRound(s, t.round)}` : `Manche ${t.round + 1}/${s.meta.plan.rounds} · Tour ${t.tour + 1}/${s.meta.plan.tours}`);
/** Thème du tour, s'il est le même pour tous ; sinon il est rappelé à côté de chaque nom. */
const sameTheme = (s, turns) => turns.every(i => s.turns[i].theme === s.turns[turns[0]].theme);
const themeTag = (s, turns) => { const t = s.turns[turns[0]], th = sameTheme(s, turns) ? tourTheme(s, t) : null; return th ? h('p', { class: 'tag center' }, `${th.icon} ${th.label} · ${DOTS[t.level] ?? ''}`) : null; };

/** Début de manche : chacun touche « Je suis prêt » sur son téléphone, puis tout part ensemble. */
export function tourHandoffScreen(P, aidTag) {
  const s = app.game.state, turn = s.step.turn, t = s.turns[turn];
  const r = readyInfo(P, readyKey(s));
  return h('main', { class: 'screen' }, gameBar(barLabel(s, t)),
    h('div', { class: 'spotlight' }, h('p', { class: 'big' }, 'Tout le monde joue !'), h('p', {}, 'Chacun répond sur son téléphone, en même temps.'), themeTag(s, tourGroup(s, turn)), aidLine(s, t, aidTag)),
    readyRows(s, P, r),
    h('div', { class: 'bottom' }, btn('Lancer les questions', () => { sfx.tap(); if (openTour()) app.render(); }, { cls: 'btn btn-primary' })));
}

const aidLine = (s, t, aidTag) => (t.tb || t.aid == null || isDuel(s) ? null : aidTag(s, t));
function readyRows(s, P, r) {
  return h('div', { class: 'stack', 'aria-live': 'polite' }, s.meta.units.map((u, i) => h('div', { class: 'card row' }, unitBadge(u), h('span', { class: 'grow' }),
    h('span', { class: 'small' + (r.ready[i] ? '' : ' muted') }, r.ready[i] ? '✓ prêt' : P?.view?.seats?.[i]?.taken ? '… attendu' : 'sans téléphone'))));
}

/** Questions en cours : état de chacun, chrono commun. */
export function tourScreen(timerBlock, aidTag) {
  const g = app.game, s = g.state, turns = s.step.turns, P = padsFor(s.meta.gameId);
  const here = turns.includes(g.ui.tourHere) && !s.turns[g.ui.tourHere].got ? g.ui.tourHere : null;
  let input = null;
  const timer = timerBlock(tourTimerKey(s), () => {
    for (const i of turns) if (!app.game.state.turns[i].got) dispatch(missingEvent(app.game.state, i, i === here ? input?.value : ''));
    app.render();
  }, P ? 1500 : 0); // délai de grâce : la réponse écrite part toute seule des téléphones à zéro
  const t0 = first(s);
  if (here != null) {
    const t = s.turns[here], q = bankOf().byId.get(t.qid);
    const give = (a) => { g.ui.tourHere = null; if (answerTour(here, a)) app.render(); };
    if (t.aid == null) {
      return h('main', { class: 'screen' }, gameBar(barLabel(s, t)), h('div', { class: 'row' }, unitBadge(s.meta.units[t.unit])),
        h('p', { class: 'question-text' }, q?.question ?? 'Question introuvable.'), qImage(q), q ? contextLine(q) : null, h('h3', {}, 'Quelle aide prenez-vous ?'),
        h('div', { class: 'stack' }, aidChoices(s, q).map(a => btn(`${a.label} · ${a.points} pt${a.points > 1 ? 's' : ''}`, () => { if (dispatch({ type: 'TOUR_AID', turn: here, aid: a.id })) app.render(); }, { cls: 'btn choice' }))),
        h('p', { class: 'muted small center' }, 'Choix définitif.'), h('div', { class: 'center' }, btn('Retour', () => { g.ui.tourHere = null; app.render(); }, { cls: 'btn btn-ghost', repeat: true })));
    }
    if (t.aid === 0) input = h('input', { class: 'input cash-input', type: 'text', maxlength: 80, autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Votre réponse', placeholder: 'Votre réponse…', 'data-autofocus': '' });
    return h('main', { class: 'screen' }, gameBar(barLabel(s, t)), h('div', { class: 'row' }, unitBadge(s.meta.units[t.unit])), timer,
      h('p', { class: 'question-text', id: 'q-text' }, q?.question ?? 'Question introuvable.'), qImage(q), q ? contextLine(q) : null, aidLine(s, t, aidTag),
      input ? h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); give({ text: input.value }); } }, input, btn('Valider ma réponse', () => give({ text: input.value }), { cls: 'btn btn-primary' }))
        : q ? h('div', { class: 'choices', role: 'group', 'aria-labelledby': 'q-text' }, orderOf(s, t, q).map((idx, i) => btn(h('span', { class: 'row', style: { flexWrap: 'nowrap' } }, h('span', { class: 'num', 'aria-hidden': 'true' }, String(i + 1)), h('span', {}, q.choix[idx])), () => give({ choice: idx }), { cls: 'btn choice' }))) : null,
      h('div', { class: 'row', style: { justifyContent: 'center' } },
        btn('↷ Passer (0)', () => give(t.aid === 0 ? { text: '' } : { choice: 'pass' }), { cls: 'btn btn-ghost' }),
        btn('Retour', () => { g.ui.tourHere = null; app.render(); }, { cls: 'btn btn-ghost', repeat: true })));
  }
  const left = turns.filter(i => !s.turns[i].got).length;
  const common = isShared(s, turns) ? bankOf().byId.get(t0.qid) : null; // question commune : toute la salle peut la lire
  return h('main', { class: 'screen' }, gameBar(barLabel(s, t0)), timer,
    common ? h('p', { class: 'question-text' }, common.question) : null, qImage(common),
    h('div', { class: 'spotlight' }, common ? null : h('p', { class: 'big' }, 'À vos téléphones !'), h('p', { 'aria-live': 'polite' }, left > 1 ? `${left} réponses attendues` : 'Une réponse attendue'), themeTag(s, turns), aidLine(s, t0, aidTag)),
    h('div', { class: 'stack' }, turns.map(i => {
      const t = s.turns[i], u = s.meta.units[t.unit], taken = P?.view?.seats?.[t.unit]?.taken, who = s.meta.config === 'teams' ? speakerFor(s, i) : null;
      const th = sameTheme(s, turns) ? null : tourTheme(s, t);
      return h('div', { class: 'card row' }, unitBadge(u, th ? h('span', { class: 'small muted' }, ` · ${th.icon} ${th.label}`) : who ? h('span', { class: 'small muted' }, ` · ${who}`) : null), h('span', { class: 'grow' }),
        t.got ? h('span', { class: 'small' }, '✓ a répondu')
          : btn(taken ? 'Répondre ici' : '👉 Répondre ici', () => { g.ui.tourHere = i; persistGame(); app.render(); }, { cls: 'btn btn-small' + (taken ? ' btn-ghost' : ''), repeat: true, 'aria-label': `${u.name} : répondre sur cet écran` }));
    })));
}

/**
 * Duel : le temps de lire la correction, puis question suivante sans rien toucher (« Prêt » ou « Au suivant » vont plus vite).
 * Le décompte se fige en pause ou quand une boîte de dialogue est ouverte, et repart après une rectification.
 */
function autoNext(s, seconds) {
  const g = app.game, key = readyKey(s);
  if (g.ui.auto?.key !== key) g.ui.auto = { key, left: seconds * 1000 };
  const a = g.ui.auto, el = h('p', { class: 'center small muted' }, `Suite dans ${Math.ceil(a.left / 1000)} s`);
  let last = performance.now(), seen = false;
  const id = setInterval(() => {
    if (el.isConnected) seen = true; else { if (seen || app.game !== g) clearInterval(id); return; }
    const now = performance.now(), dt = now - last; last = now;
    if (document.querySelector('.overlay')) return;
    a.left -= dt;
    el.textContent = `Suite dans ${Math.max(0, Math.ceil(a.left / 1000))} s`;
    if (a.left <= 0) { clearInterval(id); if (readyStill(key) && nextTour()) app.render(); }
  }, 250);
  return el;
}
const readyStill = (key) => app.game?.state.step.name === 'tour-correction' && readyKey(app.game.state) === key;

const solution = (q) => [h('p', { class: 'muted small' }, q.question), qImage(q, { small: true }), h('p', {}, h('strong', {}, `Réponse : ${q.choix[q.solution]}`)), q.explication ? h('p', { class: 'small' }, q.explication) : null];
const contest = (q) => btn('⚑ Contester', async () => {
  const yes = await dialog('Contester cette question ?', 'Elle ne sera plus jamais posée sur ce téléphone et sera signalée dans le rapport exportable (Réglages). Les points de ce tour restent acquis.', [{ label: 'Oui, la retirer', value: true, cls: 'btn-danger' }, { label: 'Annuler', value: false }]);
  if (yes) { await contestQuestion(q.id); toast('Question retirée de ce téléphone'); }
}, { cls: 'btn btn-small btn-ghost', repeat: true });

/** Toutes les corrections du tour, le classement, et l'attente des « Prêt » des téléphones. */
export function tourCorrectionScreen() {
  const g = app.game, s = g.state, turns = s.step.turns, t0 = first(s), P = padsFor(s.meta.gameId);
  const res = turns.map(i => ({ i, t: s.turns[i], q: bankOf().byId.get(s.turns[i].qid), ...outcome(s, s.turns[i]) }));
  if (!g.ui.announced?.[`t${t0.index}`]) {
    (g.ui.announced ??= {})[`t${t0.index}`] = true;
    if (res.some(r => r.ok)) { sfx.ok(); vibrate(30); } else sfx.ko();
    announce(res.map(r => `${s.meta.units[r.t.unit].name} : ${r.text}`).join(' '));
  }
  const info = readyInfo(P, readyKey(s)), shared = isShared(s, turns) && !!res[0].q;
  const auto = isDuel(s) ? autoNext(s, res.some(r => r.t.aid === 0 && r.t.typed) ? 10 : 6) : null;
  return h('main', { class: 'screen' }, gameBar(barLabel(s, t0)),
    shared ? h('section', { class: 'card stack tour-question' }, solution(res[0].q), h('div', { class: 'row' }, contest(res[0].q))) : null,
    res.map(({ i, t, q, ok, passed, pts, text }) => h('section', { class: 'card stack tour-result', 'aria-label': s.meta.units[t.unit].name },
      h('div', { class: 'row' }, unitBadge(s.meta.units[t.unit], isDuel(s) && !t.tb ? h('span', { class: 'small muted' }, ` · ${aidsOf(s.meta).find(a => a.id === t.aid)?.label ?? ''}`) : null), h('span', { class: 'grow' }), h('strong', { class: `tour-${ok ? 'ok' : passed ? 'pass' : 'ko'}` }, `${text}${t.tb ? '' : ` ${signed(pts)}`}`)),
      q && !shared ? solution(q) : null,
      q && t.aid === 0 && t.typed ? h('p', { class: 'small muted' }, `Réponse écrite : « ${t.typed} »${t.auto ? ' · validée d’office' : ''}`) : q && t.aid !== 0 && !ok && !passed ? h('p', { class: 'small muted' }, `Réponse donnée : ${q.choix[t.answer]}`) : null,
      (t.aid === 0 && t.typed) || (q && !shared) ? h('div', { class: 'row' },
        t.aid === 0 && t.typed ? btn('↺ Rectifier', () => act({ type: 'ORAL_RECTIFIED', turn: i, ok: !t.oralOk }), { cls: 'btn btn-small', repeat: true, 'aria-label': `Rectifier l’arbitrage de ${s.meta.units[t.unit].name}` }) : null,
        q && !shared ? contest(q) : null) : null)),
    t0.tb ? null : scoreList(Object.fromEntries(res.filter(r => r.pts).map(r => [r.t.unit, signed(r.pts)]))),
    h('div', { class: 'bottom' }, auto,
      info.total ? h('p', { class: 'center small', 'aria-live': 'polite' }, `📱 ${info.done}/${info.total} prêt${info.done > 1 ? 's' : ''} sur les téléphones`) : null,
      btn('Au suivant', () => { if (nextTour()) app.render(); }, { cls: 'btn btn-primary' })));
}
