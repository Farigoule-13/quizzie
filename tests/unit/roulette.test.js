// La Roulette (v1.0.0-rc.9) : bonus de vote, aides imposées Duo · Carré · Cash, réponse écrite, réservation.
import { test, assert } from '../harness.js';
import { apply, emptyState, rouletteCreatedEvent, scores, turnPoints } from '../../js/core/engine.js';
import { usedQuestionIds } from '../../js/core/game.js';
import { voteBonus, rouletteAid, reserveFormat } from '../../js/modes/roulette.js';
import { reserveRoulette, surpriseProposals, recentThemes } from '../../js/questions/draw.js';
import { optionsFor } from '../../js/core/options.js';
import { pickProposals } from '../../js/questions/carte.js';
import { buildBank, groupSet, themeInfo, mixKey } from '../../js/questions/bank.js';
import { parseCategories, mergeTransversal } from '../../js/questions/categories.js';
import { syntheticPack, units } from '../fixtures.js';

test('Roulette · bonus de vote : N, N−1… et 0 au dernier ; ex æquo au même rang', () => {
  assert.deepEqual(voteBonus([5, 3, 1]), [3, 2, 0], '3 équipes : +3, +2, 0');
  assert.deepEqual(voteBonus([2, 6]), [0, 2], '2 joueurs : +2 au premier');
  assert.deepEqual(voteBonus([4, 4, 1]), [3, 3, 0], 'ex æquo en tête');
  assert.deepEqual(voteBonus([4, 1, 1, 0]), [4, 3, 3, 0]);
  assert.deepEqual(voteBonus([2, 2, 2]), [0, 0, 0], 'tous à égalité : pas de bonus');
});

test('Roulette · aides selon la place dans la manche', () => {
  const meta = { plan: { format: [2, 1, 2] } };
  assert.deepEqual([0, 1, 2, 3, 4].map(t => rouletteAid(meta, t)), [2, 2, 4, 0, 0]);
});

function game(n = 3, format = [1, 1, 1], rounds = 2) {
  const bank = buildBank([syntheticPack(20)]);
  let s = emptyState();
  const push = (ev) => { const r = apply(s, ev); if (r.accepted) s = r.state; return r; };
  push(rouletteCreatedEvent({ gameId: 'g', config: 'solo', units: units(n, 'solo'), difficulty: 'melange', rounds, format, seed: 7, composition: 'c' }));
  return { bank, push, get s() { return s; } };
}

test('Roulette · une manche : Duo, Carré puis Cash pour chacun, barème 1 · 2 · 4, Cash écrit validé d’office', () => {
  const g = game(3);
  assert.equal(g.s.meta.plan.toursPerRound[0], 3);
  const res = reserveRoulette(g.bank, { seed: 7, round: 0, theme: 'films', difficulty: 'melange', format: [1, 1, 1], units: 3, excluded: new Set() });
  assert.equal(res.length, 3);
  const r = g.push({ type: 'VOTE_LOCKED', round: 0, proposals: ['films'], counts: { films: 3 }, theme: 'films', tied: [], reservation: res, ballots: [{ unit: 0, choice: 'films', weight: 1 }] });
  assert.ok(r.accepted);
  assert.deepEqual(g.s.turns.map(t => t.aid), [2, 2, 2, 4, 4, 4, 0, 0, 0]);
  assert.deepEqual(g.s.rounds[0].ballots.length, 1);
  // Chaque unité a un Duo, un Carré et un Cash.
  for (let u = 0; u < 3; u++) assert.deepEqual(g.s.turns.filter(t => t.unit === u).map(t => t.aid), [2, 4, 0]);
  const play = (correct) => {
    const turn = g.s.step.turn, t = g.s.turns[turn], q = g.bank.byId.get(t.qid);
    g.push({ type: 'READY', turn });
    assert.equal(g.s.step.name, 'question', 'pas de choix d’aide');
    if (t.aid === 0) g.push({ type: 'ORAL_DONE', turn, text: correct ? q.choix[q.solution] : 'zzz', match: correct });
    else g.push({ type: 'ANSWERED', turn, choice: correct ? q.solution : 'pass', correct });
    if (g.s.step.name === 'judge') g.push({ type: 'ORAL_JUDGED', turn, ok: false });
    g.push({ type: 'NEXT', turn });
  };
  for (let i = 0; i < 9; i++) play(i % 3 === 0 || i >= 6); // 1er Duo juste, 1er Carré juste, tous les Cash justes
  const cash = g.s.turns.filter(t => t.aid === 0);
  assert.ok(cash.every(t => t.auto && t.oralOk && typeof t.typed === 'string'), 'Cash exact validé sans arbitrage');
  assert.equal(scores(g.s).reduce((a, b) => a + b, 0), 1 + 2 + 3 * 4);
  assert.equal(g.s.step.name, 'vote');
});

test('Roulette · réponse écrite non reconnue → validation par les autres, et rectification possible', () => {
  const g = game(2, [0, 0, 1], 1);
  const res = reserveRoulette(g.bank, { seed: 7, round: 0, theme: 'sport', difficulty: 'facile', format: [0, 0, 1], units: 2, excluded: new Set() });
  g.push({ type: 'VOTE_LOCKED', round: 0, proposals: ['sport'], counts: { sport: 2 }, theme: 'sport', tied: [], reservation: res });
  const turn = g.s.step.turn;
  g.push({ type: 'READY', turn });
  g.push({ type: 'ORAL_DONE', turn, text: 'Bravoo', match: false });
  assert.equal(g.s.step.name, 'judge'); assert.equal(g.s.turns[turn].typed, 'Bravoo');
  g.push({ type: 'ORAL_JUDGED', turn, ok: true });
  assert.equal(turnPoints(g.s, g.s.turns[turn]), 4);
  g.push({ type: 'ORAL_RECTIFIED', turn, ok: false });
  assert.equal(turnPoints(g.s, g.s.turns[turn]), 0);
});

test('Roulette · le Cash ne tire que des questions à réponse libre', () => {
  const pack = syntheticPack(20);
  pack.questions.forEach((q, i) => { if (i % 2) q.oralOk = false; });
  const bank = buildBank([pack]);
  const res = reserveRoulette(bank, { seed: 1, round: 0, theme: 'films', difficulty: 'melange', format: [1, 1, 2], units: 4, excluded: new Set() });
  const cashIds = res.slice(2).flatMap(r => r.ids);
  assert.equal(cashIds.length, 8);
  assert.ok(cashIds.every(id => bank.byId.get(id).oralOk !== false));
  assert.equal(new Set(res.flatMap(r => r.ids)).size, 16, 'aucune question en double');
});

test('clés de groupe · col:, cat:, st:, mix: et thèmes surprises', () => {
  const pack = syntheticPack(20);
  pack.questions.forEach((q, i) => { q.sousTheme = i % 2 ? 'Pair' : 'Impair'; });
  const bank = buildBank([pack]);
  const cats = parseCategories({ format: 'quiz-party/categories', categories: [{ id: 'fi-a', label: 'Films A', icon: '🎬', theme: 'films', sousThemes: ['Pair'] }], collections: [] });
  const tx = pack.questions.filter(q => q.theme === 'sport').slice(0, 40).map(q => q.id);
  assert.equal(mergeTransversal(cats, { format: 'quiz-party/collections', collections: [{ id: 'tx-sport', label: 'Sport !', icon: '🏅', questions: tx }, { id: 'tx-petit', label: 'Petit', icon: '•', questions: tx.slice(0, 3) }] }), 2);
  bank.cats = cats;
  assert.equal(groupSet(bank, 'col:tx-sport').size, 40);
  assert.equal(groupSet(bank, 'cat:fi-a').size, 30);
  assert.equal(groupSet(bank, 'st:films::Impair').size, 30);
  assert.equal(groupSet(bank, mixKey(['col:tx-sport', 'cat:fi-a'])).size, 70);
  assert.equal(themeInfo(bank, 'col:tx-sport').label, 'Sport !');
  assert.equal(themeInfo(bank, 'st:films::Pair').label, 'Pair');
  const props = surpriseProposals(bank, cats, { seed: 3, round: 0, difficulty: 'melange', format: [1, 1, 1], units: 3, excluded: new Set(), played: [] });
  assert.ok(props.includes('col:tx-sport'), 'thème transversal jouable proposé');
  assert.ok(!props.includes('col:tx-petit'), 'thème trop petit écarté');
});

test('rc.11 · groupes précis et familles : rangement, et roue variée', () => {
  const pack = syntheticPack(40);
  const bank = buildBank([pack]);
  const cats = parseCategories({ format: 'quiz-party/categories', categories: [{ id: 'fi-a', label: 'Films A', icon: '🎬', theme: 'films', sousThemes: ['x'] }], collections: [] });
  const ids = pack.questions.map(q => q.id);
  const mk = (id, famille, from) => ({ id, label: id, icon: '•', famille, questions: ids.slice(from, from + 60) });
  mergeTransversal(cats, { format: 'quiz-party/collections', collections: [mk('tx-a1', 'À table !', 0), mk('tx-a2', 'À table !', 60), mk('tx-a3', 'À table !', 120), mk('tx-b1', 'Sport et jeux', 180), mk('tx-c1', 'Lieux et voyages', 0), mk('tx-d1', 'Gens et destins', 60)] });
  mergeTransversal(cats, { format: 'quiz-party/collections', collections: [{ ...mk('pr-x', '', 0), precis: true, parent: 'fi-a' }] });
  const pr = cats.colById.get('pr-x');
  assert.equal(pr.precis, true); assert.equal(pr.transversal, false); assert.equal(pr.parent, 'fi-a');
  assert.equal(cats.colById.get('tx-a1').famille, 'À table !');
  bank.cats = cats;
  for (let seed = 1; seed <= 8; seed++) {
    const props = surpriseProposals(bank, cats, { seed, round: 0, difficulty: 'melange', format: [1, 1, 1], units: 2, excluded: new Set(), played: [] });
    assert.ok(!props.includes('col:pr-x'), 'groupe précis jamais proposé par la roue');
    const fams = props.map(k => cats.colById.get(k.slice(4))?.famille);
    assert.equal(new Set(fams).size, fams.length, `familles toutes différentes (graine ${seed}) : ${fams}`);
  }
});

test('Roulette · nombre de questions libre (rc.17), conseil selon les joueurs, anciens réglages relus', () => {
  const f = (format, n) => optionsFor('roulette', format === undefined ? {} : { format }, false, n).format;
  assert.deepEqual([f(undefined, 2), f(undefined, 4), f(undefined, 8)], [[2, 2, 2], [2, 2, 1], [2, 1, 1]]);
  assert.deepEqual(f([5, 0, 3], 4), [5, 0, 3], 'choix libre, une sorte peut être absente');
  assert.deepEqual([f(0, 8), f(4, 2)], [[1, 1, 1], [3, 2, 1]], 'réglage enregistré avant la rc.17');
  for (const bad of [[0, 0, 0], [7, 1, 1], [1, 1], [1.5, 1, 1], 'x', 9]) assert.deepEqual(f(bad, 3), [2, 2, 2]);
});

test('Roulette · manche longue : la roue garde quatre thèmes, tous capables de remplir la manche', () => {
  const bank = buildBank([syntheticPack(60)]);
  const cats = parseCategories({ format: 'quiz-party/categories', categories: [{ id: 'fi-a', label: 'Films A', icon: '🎬', theme: 'films', sousThemes: ['x'] }], collections: [] });
  const args = { seed: 5, round: 0, difficulty: 'melange', format: [4, 4, 4], units: 4, excluded: new Set(), played: [] };
  const props = surpriseProposals(bank, cats, args);
  assert.equal(props.length, 4); assert.equal(new Set(props).size, 4);
  for (const theme of props) assert.equal(reserveRoulette(bank, { ...args, theme }).length, 12, theme);
});

test('Roulette · Super Cash (rc.18) : +5, −5, passe à 0, une question chacun en fin de partie ou de manche', () => {
  const o = (raw, n) => optionsFor('roulette', raw, false, n).superCash;
  assert.deepEqual([o({}, 3), o({}, 4), o({ superCash: 'non' }, 8), o({ superCash: 'x' }, 2)], ['non', 'fin', 'non', 'non']);
  const bank = buildBank([syntheticPack(60)]);
  const play = (superCash) => {
    let s = emptyState();
    const push = (ev) => { const r = apply(s, ev); assert.ok(r.accepted, `${ev.type} ${r.reason ?? ''}`); s = r.state; };
    push(rouletteCreatedEvent({ gameId: 'g', config: 'solo', units: units(3, 'solo'), difficulty: 'melange', rounds: 2, format: [1, 0, 1], superCash, seed: 7, composition: 'c' }));
    const used = new Set(), delta = {};
    for (let round = 0; round < 2; round++) {
      const res = reserveRoulette(bank, { seed: 7, round, theme: 'films', difficulty: 'melange', format: reserveFormat(s.meta, round), units: 3, excluded: used });
      res.forEach(r => r.ids.forEach(id => used.add(id)));
      push({ type: 'VOTE_LOCKED', round, proposals: ['films'], counts: { films: 3 }, theme: 'films', reservation: res });
      while (s.step.name === 'handoff') {
        const turn = s.step.turn, t = s.turns[turn];
        push({ type: 'READY', turn });
        if (t.aid === 0) {
          const text = t.superCash && t.pos === 2 ? '' : 'x';
          push({ type: 'ORAL_DONE', turn, text, match: false });
          push({ type: 'ORAL_JUDGED', turn, ok: !!t.superCash && t.pos === 0 });
          if (t.superCash) delta[t.pos] = turnPoints(s, s.turns[turn]);
        } else push({ type: 'ANSWERED', turn, choice: 'pass', correct: false });
        push({ type: 'NEXT', turn });
      }
    }
    return { s, delta };
  };
  const fin = play('fin');
  assert.deepEqual(fin.s.meta.plan.toursPerRound, [2, 3]); assert.equal(fin.s.meta.plan.questions, 15);
  assert.deepEqual(fin.delta, { 0: 5, 1: -5, 2: 0 });
  assert.deepEqual([...scores(fin.s)].sort((a, b) => a - b), [-5, 0, 5]);
  assert.deepEqual(fin.s.turns.filter(t => t.superCash).map(t => t.index), [12, 13, 14], 'les trois dernières questions');
  assert.equal(new Set(fin.s.turns.filter(t => t.superCash).map(t => t.unit)).size, 3, 'une chacun');
  assert.equal(play('manches').s.turns.filter(t => t.superCash).length, 6);
  assert.equal(play(null).s.turns.some(t => t.superCash), false);
});

/** Partie de Roulette arrêtée au premier passage de main. */
function openGame(n, format = [1, 1, 1], rounds = 1, extra = {}) {
  const bank = buildBank([syntheticPack(20)]);
  let s = emptyState();
  const push = (ev) => { const r = apply(s, ev); if (r.accepted) s = r.state; return r.accepted; };
  push(rouletteCreatedEvent({ gameId: 'g', config: 'solo', units: units(n, 'solo'), difficulty: 'melange', rounds, format, seed: 7, composition: 'c', ...extra }));
  const vote = () => push({ type: 'VOTE_LOCKED', round: s.step.round, proposals: ['films'], counts: { films: n }, theme: 'films', tied: [], reservation: reserveRoulette(bank, { seed: 7, round: s.step.round, theme: 'films', difficulty: 'melange', format, units: n, excluded: new Set() }) });
  vote();
  return { push, vote, get s() { return s; } };
}

test('Roulette ensemble (rc.25) · réponses dans n’importe quel ordre, une seule par joueur, score commun', () => {
  const g = openGame(3);
  assert.ok(g.push({ type: 'TOUR_OPENED', turn: 0 }));
  assert.deepEqual(g.s.step, { name: 'tour', turns: [0, 1, 2] });
  assert.equal(new Set(g.s.step.turns.map(i => g.s.turns[i].unit)).size, 3, 'chacun une question');
  assert.equal(new Set(g.s.step.turns.map(i => g.s.turns[i].qid)).size, 3, 'questions différentes');
  assert.equal(new Set(g.s.step.turns.map(i => g.s.turns[i].level)).size, 1, 'même niveau');
  assert.ok(!g.push({ type: 'TOUR_OPENED', turn: 0 }), 'déjà lancé');
  assert.ok(g.push({ type: 'TOUR_ANSWERED', turn: 2, choice: 1, correct: true }));
  assert.ok(!g.push({ type: 'TOUR_ANSWERED', turn: 2, choice: 0, correct: false }), 'réponse définitive');
  assert.ok(!g.push({ type: 'TOUR_ANSWERED', turn: 3, choice: 0, correct: true }), 'pas du tour');
  assert.ok(!g.push({ type: 'TOUR_NEXT', turn: 0 }), 'il manque des réponses');
  g.push({ type: 'TOUR_ANSWERED', turn: 0, choice: 'pass', correct: false, timedOut: true });
  assert.equal(g.s.step.name, 'tour');
  g.push({ type: 'TOUR_ANSWERED', turn: 1, choice: 0, correct: false });
  assert.equal(g.s.step.name, 'tour-correction');
  assert.deepEqual([0, 1, 2].map(i => turnPoints(g.s, g.s.turns[i])), [0, 0, 1]);
  assert.ok(g.push({ type: 'TOUR_NEXT', turn: 0 })); assert.ok(!g.push({ type: 'TOUR_NEXT', turn: 0 }), 'double appui');
  assert.deepEqual(g.s.step, { name: 'handoff', turn: 3 });
});

test('Roulette ensemble (rc.25) · Cash : validé d’office, jugé l’un après l’autre, rectifiable ; rien écrit = passe', () => {
  const g = openGame(3, [0, 0, 1]);
  g.push({ type: 'TOUR_OPENED', turn: 0 });
  assert.ok(!g.push({ type: 'TOUR_ANSWERED', turn: 0, choice: 1, correct: true }), 'une réponse écrite est attendue');
  g.push({ type: 'TOUR_ANSWERED', turn: 0, text: 'a', match: false });
  g.push({ type: 'TOUR_ANSWERED', turn: 1, text: 'b', match: false });
  g.push({ type: 'TOUR_ANSWERED', turn: 2, text: 'c', match: true });
  assert.equal(g.s.step.name, 'judge'); assert.equal(g.s.step.turn, 0);
  g.push({ type: 'ORAL_JUDGED', turn: 0, ok: false }); assert.equal(g.s.step.turn, 1);
  assert.ok(!g.push({ type: 'ORAL_JUDGED', turn: 0, ok: true }), 'déjà jugé');
  g.push({ type: 'ORAL_JUDGED', turn: 1, ok: true }); assert.equal(g.s.step.name, 'tour-correction');
  assert.equal(scores(g.s).reduce((a, b) => a + b, 0), 8);
  assert.ok(g.push({ type: 'ORAL_RECTIFIED', turn: 0, ok: true })); assert.equal(g.s.step.name, 'tour-correction');
  assert.equal(scores(g.s).reduce((a, b) => a + b, 0), 12);
  // Égalité à trois : le départage se joue aussi ensemble.
  g.push({ type: 'TOUR_NEXT', turn: 0 }); assert.equal(g.s.step.name, 'tiebreak-intro');
  const ids = g.s.turns.map(t => t.qid); g.push({ type: 'TB_STARTED', series: 0, units: g.s.step.units, ids });
  assert.ok(g.push({ type: 'TOUR_OPENED', turn: g.s.step.turn }));
  const [a, b, c] = g.s.step.turns;
  g.push({ type: 'TOUR_ANSWERED', turn: a, choice: 'pass', correct: false }); g.push({ type: 'TOUR_ANSWERED', turn: b, choice: 1, correct: true }); g.push({ type: 'TOUR_ANSWERED', turn: c, choice: 1, correct: false });
  g.push({ type: 'TOUR_NEXT', turn: a }); assert.equal(g.s.step.name, 'podium'); assert.deepEqual(g.s.result.winners, [g.s.turns[b].unit]);
});

test('Roulette ensemble (rc.25) · Super Cash : rien écrit = 0, erreur écrite = −5 ; tour commencé à tour de rôle, partie seul : refusé', () => {
  const bank = buildBank([syntheticPack(20)]);
  let s = emptyState(); const push = (ev) => { const r = apply(s, ev); if (r.accepted) s = r.state; return r.accepted; };
  push(rouletteCreatedEvent({ gameId: 'g', config: 'solo', units: units(2, 'solo'), difficulty: 'melange', rounds: 1, format: [1, 0, 0], superCash: 'fin', seed: 7, composition: 'c' }));
  push({ type: 'VOTE_LOCKED', round: 0, proposals: ['films'], counts: { films: 2 }, theme: 'films', tied: [], reservation: reserveRoulette(bank, { seed: 7, round: 0, theme: 'films', difficulty: 'melange', format: [1, 0, 1], units: 2, excluded: new Set() }) });
  push({ type: 'TOUR_OPENED', turn: 0 }); for (const turn of [0, 1]) push({ type: 'TOUR_ANSWERED', turn, choice: 'pass', correct: false }); push({ type: 'TOUR_NEXT', turn: 0 });
  push({ type: 'TOUR_OPENED', turn: 2 }); assert.ok(s.turns[2].superCash);
  push({ type: 'TOUR_ANSWERED', turn: 2, text: '', match: false, timedOut: true }); push({ type: 'TOUR_ANSWERED', turn: 3, text: 'zzz', match: false });
  assert.equal(s.step.turn, 3, 'rien à juger pour une passe'); push({ type: 'ORAL_JUDGED', turn: 3, ok: false });
  assert.deepEqual([2, 3].map(i => turnPoints(s, s.turns[i])), [0, -5]);
  assert.ok(!openGame(1).push({ type: 'TOUR_OPENED', turn: 0 }), 'seul');
  const h = openGame(2); h.push({ type: 'READY', turn: 0 }); assert.ok(!h.push({ type: 'TOUR_OPENED', turn: 0 }));
  h.push({ type: 'ANSWERED', turn: 0, choice: 'pass', correct: false }); h.push({ type: 'NEXT', turn: 0 }); assert.ok(!h.push({ type: 'TOUR_OPENED', turn: 1 }), 'tour déjà entamé');
});

test('Roulette ensemble (rc.26) · la même question pour tous, comptée une fois ; une partie de la rc.25 garde les siennes', () => {
  const g = openGame(3), before = g.s.turns.map(t => t.qid);
  g.push({ type: 'TOUR_OPENED', turn: 0, shared: true });
  assert.deepEqual([0, 1, 2].map(i => g.s.turns[i].qid), [before[0], before[0], before[0]]);
  assert.deepEqual(g.s.turns.slice(3).map(t => t.qid), before.slice(3), 'tours suivants intacts');
  assert.equal(usedQuestionIds(g.s).filter(id => before.slice(0, 3).includes(id)).length, 1);
  const old = openGame(3); old.push({ type: 'TOUR_OPENED', turn: 0 }); assert.deepEqual(old.s.turns.map(t => t.qid), before);
});

/** Banque et 40 thèmes surprises (4 familles), dont 8 soirées à thème. */
function wheel() {
  const pack = syntheticPack(40), bank = buildBank([pack]), ids = pack.questions.map(q => q.id);
  const mk = (i) => ({ id: `t${i}`, label: `T${i}`, icon: '•', famille: `F${i % 4}`, questions: ids.slice((i * 5) % 200, (i * 5) % 200 + 60) });
  const cats = parseCategories({ format: 'quiz-party/categories', categories: [], collections: Array.from({ length: 8 }, (_, i) => mk(i)) });
  mergeTransversal(cats, { format: 'quiz-party/collections', collections: Array.from({ length: 32 }, (_, i) => mk(i + 8)) });
  bank.cats = cats;
  return { bank, spin: (seed, log = {}, round = 0) => surpriseProposals(bank, cats, { seed, round, difficulty: 'melange', format: [1, 1, 1], units: 2, excluded: new Set(), log }) };
}

test('rc.27 · mémoire des thèmes : la moitié la plus récente, la plus ancienne en premier, jamais un thème inédit', () => {
  assert.deepEqual(recentThemes(['a', 'b', 'c', 'd', 'e'], { a: 3, b: 1, c: 2 }), ['c', 'a']);
  assert.deepEqual(recentThemes(['a', 'b', 'c', 'd', 'e'], { a: 3 }), ['a']);
  assert.deepEqual([recentThemes(['a', 'b'], { a: 1, b: 2 }), recentThemes([], {}), recentThemes(['a'], { a: 1 })], [[], [], []], 'toujours au moins un thème libre');
});

test('rc.27 · roue : aucun thème ne revient d’une partie à l’autre tant qu’il en reste, tirage relu à l’identique', () => {
  const w = wheel(); let log = {}, at = 0; const seen = [];
  for (let k = 0; k < 5; k++) { // 5 roues de 4 thèmes : la moitié des 40
    const p = w.spin(1000 + k * 77, log);
    assert.equal(p.length, 4); assert.deepEqual(w.spin(1000 + k * 77, log), p, 'même graine, même mémoire : même roue');
    assert.ok(p.every(x => !seen.includes(x)), `thème revenu à la roue ${k + 1}`);
    seen.push(...p); at++; log = { ...log, ...Object.fromEntries(p.map(x => [x, at])) };
  }
  // Tout vu récemment : la roue propose quand même quatre thèmes.
  for (let i = 0; i < 40; i++) log[`col:t${i}`] = 50 + i;
  assert.equal(w.spin(9, log).length, 4);
});

test('rc.27 · roue : les soirées à thème ne sortent pas plus souvent que les autres, une au plus par roue', () => {
  const w = wheel(), N = 400; let evenings = 0;
  for (let i = 0; i < N; i++) {
    const k = w.spin(i * 7919 + 1).filter(x => Number(x.slice(5)) < 8).length;
    assert.ok(k <= 1); evenings += k;
  }
  // Avant la rc.27 : exactement 1 à chaque roue. Ici, une part des roues n'en a aucune (8 thèmes sur 40).
  assert.ok(evenings / N > 0.45 && evenings / N < 0.9, `${evenings / N} par roue`);
});

test('rc.27 · thèmes à la carte : le hasard et le vote laissent passer les thèmes récents après les autres', () => {
  const bank = buildBank([syntheticPack(20)]), keys = ['films', 'sport', 'musique', 'insolite', 'series-tv', 'histoire-geo'];
  const args = { round: 0, difficulty: 'melange', tours: 2, units: 2, excluded: new Set(), log: { films: 5, sport: 6 } };
  const got = new Set();
  for (let seed = 0; seed < 60; seed++) {
    got.add(pickProposals(bank, { how: 'hasard', keys }, { ...args, seed })[0]);
    assert.ok(!pickProposals(bank, { how: 'vote', keys }, { ...args, seed }).some(k => k === 'films' || k === 'sport'));
  }
  assert.deepEqual([...got].sort(), ['histoire-geo', 'insolite', 'musique', 'series-tv']);
});

test('rc.27 · barème 1 · 3 · 5 par défaut ; choix enregistrés et anciennes parties inchangés', () => {
  assert.deepEqual(optionsFor('roulette').scale, [1, 3, 5]);
  assert.deepEqual([0, 1, 2].map(scale => optionsFor('roulette', { scale }).scale), [[1, 2, 4], [1, 3, 5], [1, 2, 3]]);
  for (const m of ['duel', 'fauteuil']) assert.deepEqual(optionsFor(m).scale, [1, 3, 5]);
  const total = (extra) => {
    const g = openGame(2, [1, 1, 1], 1, extra);
    for (const turn of [0, 2, 4]) { g.push({ type: 'TOUR_OPENED', turn, shared: true }); for (const t of [turn, turn + 1]) g.push(g.s.turns[t].aid === 0 ? { type: 'TOUR_ANSWERED', turn: t, text: 'a', match: true } : { type: 'TOUR_ANSWERED', turn: t, choice: 1, correct: true }); g.push({ type: 'TOUR_NEXT', turn }); }
    return scores(g.s);
  };
  assert.deepEqual(total({ scale: optionsFor('roulette').scale }), [9, 9]);
  assert.deepEqual(total({}), [7, 7], 'partie d’avant la rc.27, sans barème enregistré');
});
