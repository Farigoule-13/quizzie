// Contexte d'une question (v1.0.0-rc.10) : la catégorie précise affichée sous l'énoncé (« 📂 Les Simpson »), pour
// les questions qui la supposent connue (« dans la saison 2 », « le héros », « la ville »…).
// Elle ne doit jamais aider à trouver la réponse : si un mot du sous-thème se retrouve dans une des propositions (ou
// dans une variante acceptée), on se rabat sur la catégorie plus large, puis sur rien.
import { categoryOf } from './categories.js';
import { normalize } from '../core/text.js';

const STOP = new Set(['les', 'des', 'une', 'aux', 'sur', 'par', 'pour', 'dans', 'avec', 'and', 'the']);
const words = (s) => normalize(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !STOP.has(w)).map(w => w.replace(/[sx]$/, ''));
/** Même mot, ou même racine d'au moins 4 lettres (Lyon / lyonnaise, Japon / japonais, Chat / chats). */
const akin = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

/** Vrai si l'étiquette a un mot commun avec une proposition ou une réponse acceptée de la question. */
export function labelGivesAnswer(label, q) {
  const l = words(label);
  const answers = [...(q.choix ?? []), ...(q.variantes ?? [])].flatMap(words);
  return l.some(a => answers.some(b => akin(a, b)));
}

/** Étiquette de contexte d'un QCM : sous-thème, sinon catégorie, sinon ''. `shown` : libellé déjà visible à l'écran. */
export function contextLabel(cats, q, shown = '') {
  if (!q || q.type === 'vf' || q.classe || q.image) return ''; // scolaire : la matière suffit, le chapitre pourrait donner la réponse ; image : l'énoncé suffit
  for (const label of [q.sousTheme, cats?.byId?.get(categoryOf(cats, q))?.label]) {
    if (!label) continue;
    if (normalize(label) === normalize(shown)) return '';
    if (!labelGivesAnswer(label, q)) return label;
  }
  return '';
}

/** La même étiquette pour la note d'un pupitre (« 📂 Les Simpson »), ou ''. */
export function contextNote(cats, q, shown = '') { const c = contextLabel(cats, q, shown); return c ? `📂 ${c}` : ''; }
