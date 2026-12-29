// Pupitres pour les modes à tour de rôle (v1.0.0-rc.9) : Apéro, Prise de risque, La Roulette, Le Duel, Le Fauteuil,
// Contre-la-montre, Scolaire.
// Le jeu reste sur l'appareil principal (téléphone posé au milieu, tablette, PC sur la télé) ; quand c'est son tour,
// chaque joueur (ou équipe) reçoit la question sur son téléphone, choisit son aide, répond (ou écrit sa réponse de
// Cash), et le joueur qui valide un Cash le fait sur le sien. Les autres téléphones n'affichent que « À X de jouer ».
// Les réponses reçues produisent exactement les mêmes événements que les boutons de l'appareil principal, qui
// restent utilisables : un téléphone absent ou déchargé ne bloque jamais la partie.
import { wireText } from '../questions/images.js';
import { app, dispatch, validatorFor, speakerFor, bankOf, questionTheme } from '../app.js';
import { isCommon, isRelais } from '../core/game.js';
import { padsFor, padSend, padLobby, padAnswers, readyInfo } from './pads.js';
import { syncTour } from './tour.js';
import { choiceOrder, twoChoices } from '../questions/draw.js';
import { themeInfo } from '../questions/bank.js';
import { contextNote } from '../questions/context.js';
import { matchAnswer, matchExact, acceptedAnswers } from '../questions/answer.js';
import { aidsOf } from '../modes/registry.js';
import { turnPoints } from '../core/engine.js';
import { MODES_INFO, SUPER_CASH } from '../config.js';

const LOBBY_STEPS = {
  vote: 'Vote du thème sur l’écran principal…',
  'tiebreak-intro': 'Égalité ! Départage sur l’écran principal…',
  podium: '🏆 Partie terminée : regardez le podium !',
};

/** Appelé après chaque affichage de l'appareil principal (et à chaque nouvelle vue des pupitres). */
export function syncTurnPads() {
  const g = app.game;
  const s = g?.state;
  if (!s?.meta || app.screen !== 'game' || isCommon(s)) return;
  const P = padsFor(s.meta.gameId);
  if (!P) return;
  const st = s.step;
  if (g.ui.paused) return padLobby(P, '⏸ Partie en pause');
  if (isRelais(s)) return syncRelais(s, P);
  if (st.name === 'vote' && s.meta.mode === 'roulette' && !s.meta.pick) return; // vote sur les pupitres : écran de la Roulette
  if (syncTour(s, P, () => queueMicrotask(() => app.render()))) return; // Roulette : tout le monde en même temps (rc.25)
  if (st.turn == null) return padLobby(P, LOBBY_STEPS[st.name] ?? 'Suite sur l’écran principal…');
  const turn = st.turn, t = s.turns[turn];
  const u = s.meta.units[t.unit];
  const q = bankOf(s).byId.get(t.qid);
  const who = speakerFor(s, turn) || u.name;
  const theme = q?.classe ? questionTheme(q) : q ? themeInfo(app.bank, t.theme && !String(t.theme).includes('::') ? t.theme : q.theme) : { icon: '', label: '' };
  const base = { type: 'bq', n: 0, total: 0, theme: `${theme.icon} ${theme.label}`.trim(), label: `${MODES_INFO[s.meta.mode]?.icon ?? ''} ${u.name}`.trim() };
  const got = (key) => padAnswers(P, key);
  const ctx = noteFor(q, theme.label);

  if (st.name === 'handoff') {
    const key = `r${turn}-${s.meta.gameId}`;
    padSend(P, { ...base, key, seat: t.unit, input: 'ready', text: `${s.meta.config === 'teams' ? `Porte-parole : ${who}. ` : ''}Touchez quand vous êtes prêt${s.meta.config === 'teams' ? 's' : ''}.`, choices: [] });
    if (got(key)[t.unit] !== undefined) fire(P, key, { type: 'READY', turn });
    return;
  }
  if (!q) return padLobby(P, 'Question introuvable : suite sur l’écran principal.');
  if (st.name === 'aid') {
    const key = `a${turn}-${s.meta.gameId}`;
    const aids = aidsOf(s.meta).filter(a => a.id !== 0 || q.oralOk !== false);
    padSend(P, { ...base, key, seat: t.unit, input: 'choices', text: wireText(q), choices: aids.map(a => `${a.label} · ${a.points} pt${a.points > 1 ? 's' : ''}`), note: withContext(ctx, 'Choisissez votre aide (choix définitif).') });
    const a = got(key)[t.unit];
    if (Number.isInteger(a) && aids[a]) fire(P, key, { type: 'AID_CHOSEN', turn, aid: aids[a].id });
    return;
  }
  if (st.name === 'question') {
    const key = `q${turn}-${s.meta.gameId}`;
    if (t.aid === 0) {
      padSend(P, { ...base, key, seat: t.unit, input: 'text', text: wireText(q), choices: [], note: withContext(ctx, t.superCash ? `💥 Super Cash : +${SUPER_CASH.win} si c’est juste, −${-SUPER_CASH.lose} si c’est faux. « Je ne sais pas » ne coûte rien.` : `Cash${s.meta.mode === 'roulette' ? ` · ${aidsOf(s.meta).find(a => a.id === 0).points} pts` : ''} : écrivez votre réponse, sans aide. Majuscules et accents ne comptent pas.`) });
      const a = got(key)[t.unit];
      if (a && typeof a.text === 'string') {
        // Scolaire Cash : « 1/2 » n'est pas « 12 », « −2 » n'est pas « 2 ». Sans égalité stricte, le joueur suivant juge.
        const m = s.meta.mode === 'scolaire-cash' ? matchExact(q, a.text) : matchAnswer(q, a.text);
        if (m === 'vide') fire(P, key, { type: 'ORAL_DONE', turn, text: '', match: false }, { type: 'ORAL_JUDGED', turn, ok: false, ...(s.meta.mode === 'scolaire-cash' ? { passed: true } : {}) });
        else fire(P, key, { type: 'ORAL_DONE', turn, text: a.text, match: m === 'exact' });
      }
      return;
    }
    const order = t.aid === 2 ? twoChoices(s.meta.seed, q.id, q.solution) : choiceOrder(s.meta.seed, q.id);
    const aid = s.meta.mode === 'roulette' ? aidsOf(s.meta).find(a => a.id === t.aid) : null;
    padSend(P, { ...base, key, seat: t.unit, input: 'choices', text: wireText(q), choices: order.map(i => q.choix[i]), allowPass: true, note: withContext(ctx, aid ? `${aid.label} · ${aid.points} pt${aid.points > 1 ? 's' : ''}` : '') });
    const a = got(key)[t.unit];
    if (a === -1) fire(P, key, { type: 'ANSWERED', turn, choice: 'pass', correct: false });
    else if (Number.isInteger(a) && order[a] != null) fire(P, key, { type: 'ANSWERED', turn, choice: order[a], correct: order[a] === q.solution });
    return;
  }
  if (st.name === 'judge') {
    const key = `j${turn}-${s.meta.gameId}`;
    const judge = s.meta.units.indexOf(validatorFor(s, turn));
    const typed = t.typed != null ? (t.typed ? `« ${t.typed} »` : '(rien)') : 'annoncée à voix haute';
    padSend(P, { ...base, key, seat: judge, input: 'choices', text: `${who} : réponse ${typed}. Était-elle juste ?`, choices: ['✓ Accordé', '✗ Refusé'],
      note: `Solution : ${acceptedAnswers(q).join(' / ')}. ${s.meta.mode === 'scolaire-cash' ? `Signe, valeur, unité et mot précis comptent.${judgeHints(q)}` : 'Une orthographe approximative s’accepte si la prononciation est bonne.'}` });
    const a = got(key)[judge];
    if (a === 0 || a === 1) fire(P, key, { type: 'ORAL_JUDGED', turn, ok: a === 0 });
    return;
  }
  if (st.name === 'correction') {
    const ok = t.aid === 0 ? t.oralOk : t.correct;
    const pts = turnPoints(s, t);
    const res = `${u.name} : ${ok ? `✓ Juste !${pts ? ` +${pts}` : ''}` : pts < 0 ? `✗ Raté ! −${-pts}` : t.superCash || t.passed || t.answer === 'pass' ? '↷ Passe' : '✗ Raté'}`;
    return syncNext(P, `next${turn}${ok ? '' : 'x'}-${s.meta.gameId}`, res, `Réponse : ${q.choix[q.solution]}. ${q.explication ?? ''}`, { type: 'NEXT', turn }, true);
  }
  padLobby(P, 'Suite sur l’écran principal…');
}

/** Scolaire Cash : réponses à refuser et critère, pour celui qui juge. */
const judgeHints = (q) => `${q.refus?.length ? ` À refuser : ${q.refus.join(' / ')}.` : ''}${q.critere ? ` ${q.critere}` : ''}`;
/** Catégorie précise de la question, jointe à la note du pupitre (voir js/questions/context.js). */
const noteFor = (q, shown) => contextNote(app.categories, q, shown);
const withContext = (ctx, note) => [ctx, note].filter(Boolean).join(' · ');

/** Contre-la-montre : « prêt », puis chaque question de la série sur le téléphone de l'équipe ou du joueur qui joue. */
function syncRelais(s, P) {
  const st = s.step, g = app.game;
  if (st.s == null) return padLobby(P, LOBBY_STEPS[st.name] ?? 'Suite sur l’écran principal…');
  const x = s.series[st.s], u = s.meta.units[x.unit];
  if (st.name === 'handoff') {
    const key = `rr${x.index}-${s.meta.gameId}`;
    padSend(P, { type: 'bq', key, n: 0, total: 0, seat: x.unit, input: 'ready', text: `${Math.ceil(x.totalMs / 1000)} secondes, ${x.ids.length} questions au plus. Le chrono part dès que vous touchez le bouton !`, choices: [], theme: '⏱ Contre-la-montre', label: u.name });
    if (padAnswers(P, key)[x.unit] !== undefined) fire(P, key, { type: 'READY', s: x.index });
    return;
  }
  if (st.name === 'series') {
    const k = x.answers.length, q = app.bank.byId.get(x.ids[k]);
    if (!q) return padLobby(P, 'Question introuvable : suite sur l’écran principal.');
    const key = `rs${x.index}-${k}-${s.meta.gameId}`;
    const order = choiceOrder(s.meta.seed, q.id);
    padSend(P, { type: 'bq', key, n: k + 1, total: x.ids.length, seat: x.unit, input: 'choices', text: wireText(q), choices: order.map(i => q.choix[i]), allowPass: true, theme: '⏱ Contre-la-montre', label: u.name, note: noteFor(q) });
    const a = padAnswers(P, key)[x.unit];
    if (a === undefined) return;
    const rl = g.ui.rl;
    const remainingMs = Math.max(0, Math.round(rl?.deadline ? rl.deadline - Date.now() : x.remainingMs));
    if (rl) rl.remaining = remainingMs;
    const choice = a === -1 ? 'pass' : order[a];
    if (choice == null) return;
    fire(P, key, { type: 'RL_ANSWER', s: x.index, k, choice, correct: choice !== 'pass' && choice === q.solution, remainingMs });
    return;
  }
  if (st.name === 'series-end') {
    const right = x.answers.filter(a => a.correct).length;
    return syncNext(P, `nextS${x.index}-${s.meta.gameId}`, `${u.name} : ${right} bonne${right > 1 ? 's' : ''} réponse${right > 1 ? 's' : ''} sur ${x.answers.length}`, 'La correction est sur l’écran principal.', { type: 'RL_NEXT', s: x.index });
  }
  if (st.name === 'series-paused') return padLobby(P, '⏸ Série en pause');
  padLobby(P, 'Suite sur l’écran principal…');
}

/**
 * Fin de tour (rc.25) : le résultat et un bouton « Prêt pour la suite » sur chaque téléphone relié. Quand tous l'ont
 * touché, on passe au tour suivant ; le joueur suivant vient de se dire prêt, on ne le lui redemande pas (`chain`).
 */
function syncNext(P, key, label, text, ev, chain = false) {
  padSend(P, { type: 'bq', key, n: 0, total: 0, input: 'ready', choices: [], theme: P.title, label, text });
  if (!readyInfo(P, key).all || P.done === key) return;
  fire(P, key, ev);
  const s = app.game.state;
  if (chain && s.step.name === 'handoff' && P.view.seats[s.turns[s.step.turn].unit]?.taken) dispatch({ type: 'READY', turn: s.step.turn });
}

/** Applique les événements d'une réponse de pupitre, une seule fois par question. */
function fire(P, key, ...events) {
  if (P.done === key) return;
  P.done = key;
  let ok = false;
  for (const ev of events) ok = dispatch(ev) || ok;
  if (ok) queueMicrotask(() => app.render());
}

export const turnPadsMode = (mode) => ['apero', 'risque', 'roulette', 'duel', 'fauteuil', 'relais', 'scolaire', 'scolaire-cash'].includes(mode);
