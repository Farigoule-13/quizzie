// Tour joué en même temps par tous (v1.0.0-rc.25) : La Roulette et Le Duel avec un téléphone par joueur.
// Tous reçoivent la même question (rc.26, `shared`), pour comparer les scores. Exception : en finale du Duel, chacun a son
// thème, donc sa question, de même niveau ; et au Super Cash (rc.27), chacun la sienne (`shared: false`). Déroulé :
//   handoff → TOUR_OPENED → tour → [TOUR_AID au Duel] → TOUR_ANSWERED (une par unité, dans n'importe quel ordre)
//   → judge (chaque Cash non reconnu, l'un après l'autre) → tour-correction → TOUR_NEXT.
// Sans TOUR_OPENED, rien ne change : le téléphone passe de main en main, et les anciennes parties se relisent.

/** Tours restants du même tour de table que `turn` (ou de la même série de départage). */
export function tourGroup(s, turn) {
  const t = s.turns[turn];
  if (!t) return [];
  return s.turns.filter(x => !x.done && (t.tb ? x.tb?.series === t.tb.series && x.tb.kind === t.tb.kind : !x.tb && x.tour === t.tour && x.round === t.round && x.part === t.part)).map(x => x.index);
}

/** Même question pour tous ? Oui, sauf quand les joueurs du tour ont des thèmes différents. */
export const canShare = (s, turns) => turns.every(i => s.turns[i].theme === s.turns[turns[0]].theme);
/** Le tour en cours porte-t-il sur une seule question ? */
export const isShared = (s, turns) => turns.length > 1 && turns.every(i => s.turns[i].qid === s.turns[turns[0]].qid);

const inTour = (s, ev) => s.step.turns?.includes(ev.turn);

/** `allowed` : le mode se joue-t-il ensemble ? Raison du refus, null si l'événement est accepté, undefined s'il ne concerne pas un tour joué ensemble. */
export function refuseTour(s, ev, allowed) {
  const st = s.step;
  switch (ev.type) {
    case 'TOUR_OPENED': return st.name === 'handoff' && ev.turn === st.turn && allowed && tourGroup(s, ev.turn).length > 1 ? null : 'tour déjà lancé';
    case 'TOUR_AID': return st.name === 'tour' && inTour(s, ev) && s.turns[ev.turn].aid == null && [0, 2, 4].includes(ev.aid) ? null : 'aide déjà choisie';
    case 'TOUR_ANSWERED': {
      if (st.name !== 'tour' || !inTour(s, ev) || s.turns[ev.turn].got) return 'réponse déjà enregistrée';
      if (s.turns[ev.turn].aid == null) return 'choisissez d’abord une aide';
      if (s.turns[ev.turn].aid === 0) return typeof ev.text === 'string' ? null : 'réponse écrite attendue';
      return ev.choice === 'pass' || ([0, 1, 2, 3].includes(ev.choice) && typeof ev.correct === 'boolean') ? null : 'réponse invalide';
    }
    case 'TOUR_NEXT': return st.name === 'tour-correction' && ev.turn === st.turns[0] ? null : 'déjà passé';
    case 'ORAL_RECTIFIED': return st.name !== 'tour-correction' ? undefined : inTour(s, ev) && s.turns[ev.turn].aid === 0 && typeof ev.ok === 'boolean' ? null : 'rectification impossible';
    default: return undefined;
  }
}

/** Applique l'événement. Renvoie false s'il ne concerne pas un tour joué ensemble. */
export function reduceTour(s, ev, advance) {
  const st = s.step, t = s.turns[ev.turn];
  switch (ev.type) {
    case 'TOUR_OPENED': {
      const turns = tourGroup(s, ev.turn);
      // Les questions réservées aux autres joueurs redeviennent libres : elles n'ont pas été vues.
      if (ev.shared && canShare(s, turns)) for (const i of turns) { s.turns[i].qid = s.turns[turns[0]].qid; s.turns[i].level = s.turns[turns[0]].level; }
      s.step = { name: 'tour', turns };
      return true;
    }
    case 'TOUR_AID': t.aid = ev.aid; return true;
    case 'TOUR_ANSWERED': {
      t.got = true;
      t.timedOut = !!ev.timedOut;
      if (t.aid === 0) {
        t.typed = ev.text.slice(0, 80);
        if (ev.match === true) { t.oralOk = true; t.auto = true; } else if (!t.typed) t.oralOk = false;
      } else { t.answer = ev.choice; t.correct = ev.choice !== 'pass' && ev.correct === true; }
      if (st.turns.every(i => s.turns[i].got)) afterAnswers(s, st.turns);
      return true;
    }
    case 'ORAL_JUDGED': if (!st.turns) return false; t.oralOk = ev.ok; afterAnswers(s, st.turns); return true;
    case 'ORAL_RECTIFIED': if (!st.turns) return false; t.oralOk = ev.ok; return true;
    case 'TOUR_NEXT': for (const i of st.turns) s.turns[i].done = true; advance(s); return true;
    default: return false;
  }
}

function afterAnswers(s, turns) {
  const next = turns.find(i => s.turns[i].aid === 0 && s.turns[i].oralOk == null);
  s.step = next != null ? { name: 'judge', turn: next, turns } : { name: 'tour-correction', turns };
}
