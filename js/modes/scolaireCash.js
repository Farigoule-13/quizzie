// Scolaire Cash (v1.0.0-rc.24) : le mode Scolaire sans aucune proposition. La réponse se donne à voix haute, puis un
// adversaire la valide une fois la solution affichée (seul : le joueur lui-même). Même barème par niveau que Scolaire.
import scolaire from './scolaire.js';
export default {
  ...scolaire,
  id: 'scolaire-cash',
  label: 'Scolaire Cash',
  aids: [{ id: 0, label: 'Cash', points: 1 }],
  aidFor: () => 0,
  tiebreakAid: 0,
};
