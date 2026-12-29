// Plan de partie (30 questions, 3 manches), propositions de vote, réservation équitable des questions.
import { PARTY, QUIZ_GENERAL, DIFFICULTIES } from '../config.js';
import { rngFor, shuffle, pick } from '../core/rng.js';
import { pool, isSchoolKey } from './bank.js';
import { mixImages } from './images.js';

/** Nombre de tours le plus proche du total visé (à distance égale : le plus petit). */
export function planTours(unitCount, target = PARTY.targetQuestions) {
  const exact = target / unitCount;
  const lo = Math.max(1, Math.floor(exact)), hi = Math.max(1, Math.ceil(exact));
  const tours = Math.abs(lo * unitCount - target) <= Math.abs(hi * unitCount - target) ? lo : hi;
  const rounds = Math.min(PARTY.rounds, tours);
  const base = Math.floor(tours / rounds), extra = tours % rounds;
  const toursPerRound = Array.from({ length: rounds }, (_, r) => base + (r < extra ? 1 : 0));
  return { tours, rounds, toursPerRound, questions: tours * unitCount };
}

/** Niveaux joués avec une difficulté (difficulté inconnue : tous). */
export function levelsOf(difficulty) { return DIFFICULTIES.find(d => d.id === difficulty)?.levels ?? [1, 2, 3]; }
/** Niveau unique d'une difficulté, ou null si elle en mélange plusieurs. */
export function levelOf(difficulty) { const l = levelsOf(difficulty); return l.length === 1 ? l[0] : null; }

/** Peut-on réserver `tours` tours de `units` questions dans ce thème ? */
export function themeFeasible(bank, theme, difficulty, tours, units, excluded) {
  const level = levelOf(difficulty);
  if (level != null) return pool(bank, theme, level, excluded).length >= tours * units;
  const levels = levelsOf(difficulty), all = pool(bank, theme, levels, excluded);
  if (all.length < tours * units) return false;
  // En mode mélangé, chaque tour doit pouvoir être servi à un même niveau.
  const counts = { 1: 0, 2: 0, 3: 0 };
  all.forEach(q => counts[q.niveau]++);
  let capacity = 0;
  for (const l of levels) capacity += Math.floor(counts[l] / units);
  return capacity >= tours;
}

/** 4 thèmes proposés : Quiz général + 3 thèmes tirés parmi ceux qui ont assez de stock. */
export function voteProposals(bank, { seed, round, difficulty, tours, units, excluded, played }) {
  const rng = rngFor(seed, 'propositions', round);
  const eligible = bank.themes
    .filter(t => !played.includes(t.id))
    .filter(t => themeFeasible(bank, t.id, difficulty, tours, units, excluded));
  const chosen = shuffle(rng, eligible).slice(0, PARTY.voteProposals - 1).map(t => t.id);
  const general = themeFeasible(bank, QUIZ_GENERAL.id, difficulty, tours, units, excluded);
  return general ? [QUIZ_GENERAL.id, ...chosen] : chosen;
}

/** Résultat du vote : le plus de voix ; égalité → tirage reproductible. */
export function voteWinner(seed, round, proposals, counts) {
  const max = Math.max(...proposals.map(p => counts[p] ?? 0));
  const tied = proposals.filter(p => (counts[p] ?? 0) === max);
  const winner = tied.length === 1 ? tied[0] : pick(rngFor(seed, 'roue', round), tied);
  return { winner, tied, max };
}

/**
 * Réserve les questions d'une manche : `tours` tours de `units` questions, même niveau pour
 * toutes les unités d'un tour. Priorité : jamais vues dans la soirée, puis jamais vues du tout.
 * Renvoie [{ level, ids: [qid par position] }] ou null si impossible.
 */
export function reserveRound(bank, { seed, round, theme, difficulty, tours, units, excluded, seenEver = {} }) {
  const rng = rngFor(seed, 'reserve', round, theme);
  const fixed = levelOf(difficulty);
  const taken = new Set(excluded);
  const result = [];
  for (let t = 0; t < tours; t++) {
    let level = fixed;
    if (level == null) {
      const options = levelsOf(difficulty).filter(l => pool(bank, theme, l, taken).length >= units);
      if (!options.length) return null;
      level = pick(rng, options);
    }
    const candidates = pool(bank, theme, level, taken);
    if (candidates.length < units) return null;
    const ordered = mixImages(rng, rankCandidates(rng, candidates, seenEver, theme === QUIZ_GENERAL.id || isSchoolKey(theme)), bank.imageShare, seenEver);
    const ids = ordered.slice(0, units).map(q => q.id);
    ids.forEach(id => taken.add(id));
    result.push({ level, ids });
  }
  return result;
}

/**
 * La Roulette (v1.0.0-rc.9) : réserve une manche au format [Duo, Carré, Cash]. Les tours de Cash ne prennent que des
 * questions qui acceptent une réponse libre (oralOk ≠ false). Renvoie la réservation (comme reserveRound) ou null.
 */
export function reserveRoulette(bank, { seed, round, theme, difficulty, format, units, excluded, seenEver = {} }) {
  const [duo, carre, cash] = format;
  const first = duo + carre;
  const a = first ? reserveRound(bank, { seed, round, theme, difficulty, tours: first, units, excluded, seenEver }) : [];
  if (!a) return null;
  if (!cash) return a;
  bank._nonOral ??= new Set(bank.qcm.filter(q => q.oralOk === false).map(q => q.id));
  const ex = new Set(excluded);
  for (const id of bank._nonOral) ex.add(id);
  a.forEach(r => r.ids.forEach(id => ex.add(id)));
  const b = reserveRound(bank, { seed, round: `${round}c`, theme, difficulty, tours: cash, units, excluded: ex, seenEver });
  return b ? [...a, ...b] : null;
}

/**
 * Mémoire des thèmes (v1.0.0-rc.27) : parmi `keys`, la moitié proposée le plus récemment, la plus ancienne en premier.
 * `log` : clé de thème → date de la dernière proposition. Un thème jamais proposé n'est jamais « récent ». Le reste des
 * thèmes demeure tiré au sort : le tirage ne devient pas une simple rotation prévisible.
 */
export function recentThemes(keys, log = {}) {
  return keys.filter(k => log[k] > 0).sort((a, b) => log[b] - log[a]).slice(0, Math.floor((keys.length - 1) / 2)).reverse();
}

/**
 * Thèmes surprises de la Roulette : 4 thèmes tirés parmi les thèmes transversaux (et au plus un parmi les soirées à
 * thème), jamais déjà joués dans la partie, et qui peuvent remplir la manche. Chaque thème a la même chance d'être tiré ;
 * ceux que la roue a montrés récemment (`log`) ne reviennent que s'il n'y a rien d'autre.
 */
export function surpriseProposals(bank, cats, { seed, round, difficulty, format, units, excluded, played = [], log = {} }) {
  const rng = rngFor(seed, 'roulette', round);
  // Groupes précis (palmarès découpés) exclus : la roue propose des thèmes transversaux et au plus une soirée à thème.
  const cols = (cats?.collections ?? []).filter(c => !c.precis && !played.includes(`col:${c.id}`));
  const byKey = new Map(cols.map(c => [`col:${c.id}`, c])), late = recentThemes([...byKey.keys()], log), lateSet = new Set(late);
  const fresh = shuffle(rng, [...byKey.keys()].filter(k => !lateSet.has(k)));
  const out = [], families = new Set();
  let others = 0;
  // v1.0.0-rc.11 : quatre familles différentes quand c'est possible (pas deux thèmes « À table ! » dans la même roue).
  const tryAdd = (c, strict) => {
    if (out.length >= PARTY.voteProposals) return;
    if (!c.transversal && others >= 1) return;
    if (strict && c.transversal && families.has(c.famille)) return;
    const key = `col:${c.id}`;
    if (out.includes(key)) return;
    if (!reserveRoulette(bank, { seed: 'essai', round, theme: key, difficulty, format, units, excluded })) return;
    out.push(key); if (c.transversal) families.add(c.famille); else others++;
  };
  for (const list of [fresh, late]) for (const strict of [true, false]) for (const k of list) tryAdd(byKey.get(k), strict);
  // v1.0.0-rc.17 : manches longues à beaucoup de joueurs. Quand les thèmes surprises n'ont plus assez de questions, la roue
  // complète avec les grands thèmes, puis le Quiz général.
  for (const key of [...shuffle(rng, bank.themes).map(t => t.id), QUIZ_GENERAL.id]) {
    if (out.length >= PARTY.voteProposals) break;
    if (!played.includes(key) && reserveRoulette(bank, { seed: 'essai', round, theme: key, difficulty, format, units, excluded })) out.push(key);
  }
  if (!out.length && reserveRoulette(bank, { seed: 'essai', round, theme: QUIZ_GENERAL.id, difficulty, format, units, excluded })) out.push(QUIZ_GENERAL.id);
  return shuffle(rng, out);
}

/** Questions de départage : une question distincte par unité, même niveau. */
/**
 * Questions de départage. `theme` : clé de la sélection « à la carte » de la partie ; le départage y reste, quitte à
 * changer de niveau, et ne revient au Quiz général que si la sélection n'a plus assez de questions.
 */
export function reserveTiebreak(bank, { seed, series, difficulty, count, excluded, seenEver = {}, theme = QUIZ_GENERAL.id }) {
  const rng = rngFor(seed, 'departage', series);
  const fixed = levelOf(difficulty);
  // Mode Scolaire : jamais de repli sur une autre classe ou une autre matière (sinon, victoire partagée).
  for (const th of theme === QUIZ_GENERAL.id || isSchoolKey(theme) ? [theme] : [theme, QUIZ_GENERAL.id]) {
    for (const level of fixed != null ? [fixed, null] : [...[2, 1, 3].filter(l => levelsOf(difficulty).includes(l)), null]) {
      const c = pool(bank, th, level, excluded);
      if (c.length >= count) return rankCandidates(rng, c, seenEver, true).slice(0, count).map(q => q.id);
    }
  }
  return null;
}

function rankCandidates(rng, candidates, seenEver, varyThemes) {
  const mixed = shuffle(rng, candidates);
  mixed.sort((a, b) => (seenEver[a.id] ?? 0) - (seenEver[b.id] ?? 0)); // jamais vues (0) d'abord, puis les plus anciennes
  if (!varyThemes) return mixed;
  // Quiz général : alterner les thèmes pour varier.
  const byTheme = new Map();
  const groupOf = (q) => q.matiere ?? q.theme;
  mixed.forEach(q => { const k = groupOf(q); if (!byTheme.has(k)) byTheme.set(k, []); byTheme.get(k).push(q); });
  const lists = shuffle(rng, [...byTheme.values()]);
  const out = [];
  while (lists.some(l => l.length)) for (const l of lists) if (l.length) out.push(l.shift());
  return out;
}

/** Permutation d'affichage des 4 choix d'une question dans une partie. */
export function choiceOrder(seed, qid) {
  return shuffle(rngFor(seed, 'choix', qid), [0, 1, 2, 3]);
}

/** Pour « Deux choix » : la solution et un leurre tiré au sort, dans un ordre aléatoire. */
export function twoChoices(seed, qid, solution) {
  const rng = rngFor(seed, 'deux-choix', qid);
  const decoys = [0, 1, 2, 3].filter(i => i !== solution);
  return shuffle(rng, [solution, pick(rng, decoys)]);
}
