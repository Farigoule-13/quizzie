// La Roulette (v1.0.0-rc.9) : thème voté parmi des thèmes surprises, vote pondéré par le classement de la manche
// précédente, et dans chaque manche des questions en Duo, puis en Carré, puis en Cash (réponse écrite).
import { ROULETTE_AIDS, SUPER_CASH } from '../config.js';

const FORMAT = [1, 1, 1];
/** Format d'une partie : [Duo, Carré, Cash] par joueur et par manche. */
export const formatOf = (meta) => meta?.plan?.format ?? FORMAT;

/** Super Cash prévus dans la manche `round` d'un plan : 'fin' = dernière manche seulement, 'manches' = chacune. */
export const superIn = (plan, round) => (plan?.superCash === 'manches' || (plan?.superCash === 'fin' && round === plan.rounds - 1) ? 1 : 0);

/** Questions à réserver dans une manche : le format, plus une réponse libre par joueur s'il y a un Super Cash. */
export function reserveFormat(meta, round) {
  const [duo, carre, cash] = formatOf(meta);
  return [duo, carre, cash + superIn(meta?.plan, round)];
}

/** Déroulé complet d'une partie : tours par manche, nombre de questions. */
export function roulettePlan({ rounds, format, superCash = null, units }) {
  const plan = { rounds, format: [...format], ...(superCash ? { superCash } : {}) };
  const per = format.reduce((a, b) => a + b, 0);
  plan.toursPerRound = Array.from({ length: rounds }, (_, r) => per + superIn(plan, r));
  plan.tours = plan.toursPerRound.reduce((a, b) => a + b, 0);
  plan.questions = plan.tours * units;
  return plan;
}

/** Aide imposée au tour n° `tour` d'une manche (0 = premier tour de la manche). */
export function rouletteAid(meta, tour) {
  const [duo, carre] = formatOf(meta);
  return tour < duo ? 2 : tour < duo + carre ? 4 : 0;
}

/**
 * Bonus de vote après une manche : le premier de la manche gagne N voix de plus (N = nombre de joueurs ou
 * d'équipes), le deuxième N − 1, etc. ; le dernier n'a rien. Ex æquo : même rang (classement « 1, 1, 3 ») ;
 * les derniers ex æquo n'ont rien, si bien qu'une manche où tout le monde est à égalité ne donne aucun bonus.
 */
export function voteBonus(roundScores) {
  const n = roundScores.length;
  const min = Math.min(...roundScores);
  return roundScores.map(sc => {
    if (sc === min) return 0;
    const rank = 1 + roundScores.filter(x => x > sc).length;
    return n - rank + 1;
  });
}

export default {
  id: 'roulette',
  label: 'La Roulette',
  configs: ['solo', 'teams'],
  needsAid: false,
  aids: ROULETTE_AIDS,
  aidFor: (meta, tour) => rouletteAid(meta, tour),
  /** Le Super Cash ferme la manche, après toutes les autres questions. */
  superFor: (meta, round, tour) => superIn(meta.plan, round) > 0 && tour === meta.plan.toursPerRound[round] - 1,
  points(turn, correct, meta) {
    if (turn.superCash) return correct ? SUPER_CASH.win : turn.typed ? SUPER_CASH.lose : 0; // rien d'écrit = passe
    if (!correct || turn.tb) return correct && turn.tb ? 1 : 0;
    const i = ROULETTE_AIDS.findIndex(a => a.id === turn.aid);
    return meta?.scale?.[i] ?? ROULETTE_AIDS[i]?.points ?? 1;
  },
};
