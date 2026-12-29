// La Roulette et Le Duel joués en même temps (v1.0.0-rc.25) : actions communes à l'écran principal et aux téléphones,
// et envoi à chaque téléphone de sa propre question. Demande le service 0.9.0 (fourni par le relais local).
import { wireText } from '../questions/images.js';
import { app, dispatch, bankOf, speakerFor, themeLabelOf } from '../app.js';
import { padSend, padAnswers, readyInfo } from './pads.js';
import { serviceAtLeast } from './session.js';
import { tourGroup } from '../core/simul.js';
import { matchAnswer } from '../questions/answer.js';
import { duelThemeInfo } from '../questions/duelThemes.js';
import { isDuel } from '../core/game.js';
import { contextNote } from '../questions/context.js';
import { aidsOf } from '../modes/registry.js';
import { SUPER_CASH, MODES_INFO } from '../config.js';
import { choiceOrder, twoChoices } from '../questions/draw.js';
import { turnPoints } from '../core/engine.js';

/** Ordre d'affichage des propositions : le même sur le téléphone et sur l'écran principal. */
export const orderOf = (s, t, q) => (t.aid === 2 ? twoChoices(s.meta.seed, q.id, q.solution) : choiceOrder(s.meta.seed, q.id));

/** Résultat d'un tour : { ok, passed, pts, text }. */
export function outcome(s, t) {
  const ok = t.aid === 0 ? t.oralOk === true : t.correct === true, pts = turnPoints(s, t);
  const passed = !ok && (t.aid === 0 ? !t.typed : t.answer === 'pass');
  return { ok, passed, pts, text: ok ? '✓ Juste !' : passed ? (t.timedOut ? '⏱ Temps écoulé' : '↷ Passe') : '✗ Raté…' };
}

/** Ce tour se joue-t-il ensemble ? Roulette ou Duel, au moins un téléphone relié, service assez récent. Sinon, chacun son tour. */
export function togetherNow(s, P) {
  return ['roulette', 'duel'].includes(s.meta.mode) && s.step.name === 'handoff' && !!P && serviceAtLeast(P.version, '0.9.0')
    && (!P.view || P.view.seats.some(x => x.taken)) && tourGroup(s, s.step.turn).length > 1;
}
/** Thème d'un tour (null au départage) : au Duel, chacun peut avoir le sien pendant la finale. */
export const tourTheme = (s, t) => (!t.theme ? null : isDuel(s) ? duelThemeInfo(app.bank, t.theme) : themeLabelOf(t.theme));
/** Aides au choix pour une question (Duel) : pas de Cash si la question ne s'y prête pas. */
export const aidChoices = (s, q) => aidsOf(s.meta).filter(a => a.id !== 0 || q?.oralOk !== false);
export const tourTimerKey = (s) => `tour${s.step.turns[0]}`;
/** Clé du « Prêt » demandé : début de manche, ou fin de tour (elle change après une rectification). */
export const readyKey = (s) => (s.step.name === 'handoff' ? `rt${s.step.turn}-${s.meta.gameId}`
  : `next${s.step.turns.map(i => `${i}${s.turns[i].oralOk === false ? 'x' : ''}`).join('.').slice(0, 40)}-${s.meta.gameId}`);

/** Même question pour tous, sauf au Super Cash : chacun la sienne, même thème et même niveau (v1.0.0-rc.27). */
export function openTour() {
  const s = app.game.state, turn = s.step.turn;
  return dispatch({ type: 'TOUR_OPENED', turn, shared: !s.turns[turn]?.superCash });
}
/** Tour suivant : on enchaîne directement, sans redemander qui est prêt, sauf avant un vote, un départage ou le podium. */
export function nextTour() {
  const s = app.game.state, tb = s.turns[s.step.turns[0]].tb;
  if (!dispatch({ type: 'TOUR_NEXT', turn: s.step.turns[0] })) return false;
  if (!tb && app.game.state.step.name === 'handoff') openTour();
  return true;
}

/** Réponse donnée : { choice: indice ou 'pass' } ou { text }. */
export function answerEvent(s, turn, a, timedOut = false) {
  const q = bankOf(s).byId.get(s.turns[turn].qid), base = { type: 'TOUR_ANSWERED', turn, ...(timedOut ? { timedOut: true } : {}) };
  if (s.turns[turn].aid !== 0) return { ...base, choice: q ? a.choice : 'pass', correct: !!q && a.choice === q.solution };
  const m = q ? matchAnswer(q, a.text ?? '') : 'vide';
  return { ...base, text: m === 'vide' ? '' : a.text.trim(), match: m === 'exact' };
}
export const answerTour = (turn, a) => dispatch(answerEvent(app.game.state, turn, a));
/** Temps écoulé : ce qui était écrit sur cet écran compte, sinon c'est une passe. */
export const missingEvent = (s, turn, text) => answerEvent(s, turn, s.turns[turn].aid === 0 ? { text: text ?? '' } : { choice: 'pass' }, true);

const pts = (n) => `${n} pt${n > 1 ? 's' : ''}`;
const ruleOf = (a) => (a.id === 0 ? `Cash · ${pts(a.points)} : écrivez votre réponse. Majuscules et accents ne comptent pas.` : `${a.label} · ${pts(a.points)}`);

/** Échanges avec les téléphones. Renvoie true si l'étape en cours est un tour joué ensemble. */
export function syncTour(s, P, rerender) {
  const st = s.step, gid = s.meta.gameId, title = `${MODES_INFO[s.meta.mode].icon} ${MODES_INFO[s.meta.mode].label}`;
  if (st.name === 'handoff') {
    if (!togetherNow(s, P)) return false;
    const t = s.turns[st.turn], th = tourGroup(s, st.turn).every(i => s.turns[i].theme === t.theme) ? tourTheme(s, t) : null, key = readyKey(s);
    padSend(P, { type: 'bq', key, n: 0, total: 0, input: 'ready', choices: [], theme: th ? `${th.icon} ${th.label}` : t.tb ? 'Départage' : title, label: 'Tout le monde joue !', text: 'Tout le monde répond en même temps. Touchez quand vous êtes prêt.' });
    if (readyInfo(P, key).all && openTour()) rerender();
    return true;
  }
  if (st.name === 'tour') {
    const key = `tq${st.turns[0]}-${gid}`;
    const parts = s.meta.units.map((u, seat) => {
      const i = st.turns.find(x => s.turns[x].unit === seat), t = s.turns[i];
      const q = t && !t.got ? bankOf(s).byId.get(t.qid) : null;
      if (!q) return null;
      const th = tourTheme(s, t) ?? themeLabelOf(q.theme), aid = aidsOf(s.meta).find(a => a.id === t.aid);
      const who = s.meta.config === 'teams' ? speakerFor(s, i) : null;
      const rule = t.aid == null ? '' : t.tb ? 'Départage' : t.superCash ? `💥 Super Cash : +${SUPER_CASH.win} si c’est juste, −${-SUPER_CASH.lose} si c’est faux. « Je ne sais pas » ne coûte rien.`
        : ruleOf(aid);
      const note = (x) => [who ? `Porte-parole : ${who}` : null, contextNote(app.categories, q, th.label), x].filter(Boolean).join(' · ');
      const shown = (a) => (a.id === 0 ? { input: 'text', choices: [] } : { input: 'choices', choices: orderOf(s, { ...t, aid: a.id }, q).map(x => q.choix[x]) });
      const base = { text: wireText(q), allowPass: true, theme: `${th.icon} ${th.label}`, label: u.name };
      if (t.aid == null) return { ...base, choices: [], note: note('Choisissez votre aide (choix définitif).'), options: aidChoices(s, q).map(a => ({ label: `${a.label} · ${pts(a.points)}`, note: note(ruleOf(a)), ...shown(a) })) };
      return { ...base, ...shown(aid ?? { id: t.aid }), note: note(rule) };
    });
    const left = app.game.ui.timer?.turn === tourTimerKey(s) ? app.game.ui.timer.remaining - (app.game.ui.timer.grace ?? 0) : s.meta.timer * 1000;
    padSend(P, { type: 'bq', key, n: 0, total: 0, final: true, theme: title, parts, ...(s.meta.timer ? { seconds: Math.max(1, Math.ceil(left / 1000)) } : {}) });
    let any = false;
    const got = padAnswers(P, key), picked = P.view?.q?.key === key ? P.view.picked ?? {} : {};
    for (const i of st.turns) {
      let t = s.turns[i];
      const q = bankOf(s).byId.get(t.qid), a = got[t.unit], k = picked[t.unit];
      if (t.got) continue;
      if (k !== undefined) { // aide choisie sur le téléphone (celle prise sur l'écran principal l'emporte)
        const id = aidChoices(s, q)[k]?.id;
        if (t.aid == null) { any = dispatch({ type: 'TOUR_AID', turn: i, aid: id }) || any; t = app.game.state.turns[i]; }
        if (t.aid !== id) continue;
      }
      if (a === undefined) continue;
      const ev = t.aid === 0 ? (typeof a?.text === 'string' ? { text: a.text } : null) : a === -1 ? { choice: 'pass' } : Number.isInteger(a) && q ? { choice: orderOf(s, t, q)[a] } : null;
      if (ev && (ev.text !== undefined || ev.choice != null)) any = answerTour(i, ev) || any;
    }
    if (any) rerender();
    return true;
  }
  if (st.name === 'tour-correction') {
    const key = readyKey(s);
    const parts = s.meta.units.map((u, seat) => {
      const i = st.turns.find(x => s.turns[x].unit === seat);
      if (i == null) return { input: 'ready', label: 'Tour terminé', theme: title, text: 'Touchez quand vous êtes prêt pour la suite.' };
      const t = s.turns[i], q = bankOf(s).byId.get(t.qid), r = outcome(s, t);
      return { input: 'ready', theme: title, label: `${r.text}${t.tb || !r.pts ? '' : ` ${r.pts > 0 ? '+' : '−'}${Math.abs(r.pts)}`}`, text: q ? `Réponse : ${q.choix[q.solution]}.` : '', note: q?.explication ?? '' };
    });
    padSend(P, { type: 'bq', key, n: 0, total: 0, input: 'ready', theme: title, parts });
    if (readyInfo(P, key).all && nextTour()) rerender();
    return true;
  }
  return false;
}
