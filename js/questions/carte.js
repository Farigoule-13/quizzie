// Thèmes à la carte (v1.0.0-rc.9) : une sélection de thèmes (transversaux, soirées à thème, catégories, sous-thèmes,
// thèmes entiers) et une façon de la jouer :
//   « vote »    à chaque manche, la table vote parmi (au plus) 4 thèmes de la sélection ;
//   « hasard »  à chaque manche, un thème de la sélection est tiré au sort ;
//   « mix »     toutes les questions de la sélection sont mélangées (marche dans tous les modes).
// Le choix est noté dans le brouillon (d.pick) puis dans GAME_CREATED (pick), sans rien changer aux anciennes parties.
import { EXPERT_KEY, expertOn, stKey } from './categories.js';
import { themeFeasible, recentThemes } from './draw.js';
import { rngFor, shuffle, pick as pickOne } from '../core/rng.js';
import { PARTY, QUIZ_GENERAL } from '../config.js';
import { mixKey, isSchoolKey } from './bank.js';

export const PICK_HOWS = [
  { id: 'vote', icon: '🗳', label: 'Vote à chaque manche', hint: 'La table choisit parmi 4 thèmes de votre sélection.' },
  { id: 'hasard', icon: '🎲', label: 'Un thème au hasard à chaque manche', hint: 'La roue tire un thème de votre sélection.' },
  { id: 'mix', icon: '🎯', label: 'Tout mélanger', hint: 'Toutes les questions de la sélection, dans tous les modes.' },
];
export const MODES_WITH_ROUNDS = ['apero', 'risque', 'roulette', 'relais', 'grandpari'];

/** Sélection exploitable (au moins un thème) ; sinon null. */
export function activePick(pick) {
  return pick && Array.isArray(pick.keys) && pick.keys.length ? { how: PICK_HOWS.some(h => h.id === pick.how) ? pick.how : 'vote', keys: [...new Set(pick.keys)] } : null;
}

/** Clés « themesOff » équivalentes à la sélection, pour « tout mélanger » : collections et sous-thèmes. */
export function pickToThemesOff(cats, bank, keys) {
  const out = new Set();
  for (const k of keys) {
    if (k.startsWith('col:') || k.startsWith('st:')) out.add(k);
    else if (k.startsWith('cat:')) { const c = cats?.byId?.get(k.slice(4)); c?.sousThemes.forEach(s => out.add(stKey(c.theme, s))); }
    else for (const q of bank.byId.values()) if (q.theme === k && q.sousTheme) out.add(stKey(k, q.sousTheme)); // thème entier
  }
  return [...out];
}

/**
 * Réglage de thèmes d'une partie lancée avec une sélection : « mix » → la sélection (et l'option expert) ; « vote » et
 * « hasard » → seulement l'option expert, les catégories désactivées par ailleurs ne doivent pas vider un thème choisi.
 */
export function pickedThemesOff(cats, bank, pick, themesOff = []) {
  const p = activePick(pick);
  if (!p) return themesOff;
  const expert = expertOn(themesOff) ? [EXPERT_KEY] : [];
  return p.how === 'mix' ? [...pickToThemesOff(cats, bank, p.keys), ...expert] : expert;
}

/** Thèmes de la sélection jouables pour une manche (assez de questions), les non joués d'abord. */
export function feasiblePicks(bank, p, { difficulty, tours, units, excluded, played = [], feasible = null }) {
  const ok = p.keys.filter(k => feasible ? feasible(k) : themeFeasible(bank, k, difficulty, tours, units, excluded));
  const fresh = ok.filter(k => !played.includes(k));
  return fresh.length ? fresh : ok;
}

/** Propositions d'une manche selon la sélection : 4 au plus (vote), un thème tiré (hasard), l'union (mix). */
export function pickProposals(bank, pick, { seed, round, difficulty, tours, units, excluded, played = [], feasible = null, log = {} }) {
  const p = activePick(pick);
  if (p.how === 'mix' && p.keys.every(isSchoolKey)) return [p.keys.length > 1 ? mixKey(p.keys) : p.keys[0]]; // mode Scolaire : seulement ces matières
  if (p.how === 'mix') return [QUIZ_GENERAL.id]; // le réglage de thèmes de la partie restreint déjà le tirage
  // Scolaire : peu de matières, elles restent toutes au vote, même déjà jouées (sinon le dernier vote n'aurait qu'un choix).
  const again = p.how === 'vote' && p.keys.every(isSchoolKey);
  const ok = feasiblePicks(bank, p, { difficulty, tours, units, excluded, played: again ? [] : played, feasible });
  if (!ok.length) return [];
  const rng = rngFor(seed, 'carte', round);
  // Les thèmes sortis récemment (parties précédentes comprises) passent après les autres (v1.0.0-rc.27).
  const late = recentThemes(ok, log), fresh = ok.filter(k => !late.includes(k));
  if (p.how === 'hasard') return [pickOne(rng, fresh)];
  return shuffle(rng, [...shuffle(rng, fresh), ...late].slice(0, PARTY.voteProposals));
}

export { mixKey };
