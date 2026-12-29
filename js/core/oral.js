// Fin d'une réponse sans indice (Cash), commune au moteur des tours et au Duel.

/**
 * Réponse sans indice terminée. v1.0.0-rc.9 : une réponse écrite (pupitre, Cash de la Roulette) est gardée dans le tour ;
 * si elle correspond à la solution (match, calculé par l'appareil hôte), elle est validée d'office, sinon elle part
 * en validation comme une réponse orale.
 */
export function oralDone(s, ev) {
  const t = s.turns[ev.turn];
  if (typeof ev.text === 'string') t.typed = ev.text.slice(0, 80);
  if (ev.match === true) { t.oralOk = true; t.auto = true; s.step = { name: 'correction', turn: ev.turn }; }
  else s.step = { name: 'judge', turn: ev.turn };
}
