// Scolaire (v1.0.0-rc.19) : questions des programmes officiels, à tour de rôle et à quatre choix.
// Une bonne réponse rapporte 1, 2 ou 3 points selon le niveau (barème par défaut), ou toujours 1. Départage : 1 point.
export const SCHOOL_SCALE = [1, 2, 3];
export default {
  id: 'scolaire',
  label: 'Scolaire',
  configs: ['solo', 'teams'],
  needsAid: false,
  points(turn, correct, meta) {
    if (!correct) return 0;
    if (turn.tb) return 1;
    return (meta?.scale ?? SCHOOL_SCALE)[turn.level - 1] ?? 1;
  },
};
