// Réponses écrites (Cash de la Roulette, Cash sur les pupitres) : comparaison tolérante avec la solution (v1.0.0-rc.9).
// Majuscules, accents, ponctuation, espaces et articles en tête ne comptent pas ; les variantes acceptées à l'oral
// sont reconnues. Une réponse « proche » (une faute de frappe, un nom de famille seul) n'est jamais refusée d'office :
// elle part en validation par les autres joueurs, qui jugent si la prononciation est la bonne.

const ARTICLES = /^(?:l|le|la|les|un|une|des|du|de|d|au|aux|the|a|an|el|il|lo|der|die|das)\s+/;

/** Forme comparable d'une réponse : « L'Étoile du Nord ! » → « etoile du nord ». */
export function normalizeAnswer(text) {
  let s = String(text ?? '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`´]/g, ' ').replace(/&/g, ' et ')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  for (let i = 0; i < 2; i++) s = s.replace(ARTICLES, '');
  return s.replace(/\s+/g, ' ').trim();
}

/** Distance d'édition (Levenshtein), bornée : renvoie max+1 dès qu'elle est dépassée. */
export function editDistance(a, b, max = 3) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Réponses acceptées d'une question : la bonne proposition et ses variantes. */
export function acceptedAnswers(q) {
  const list = [q?.choix?.[q.solution], ...(q?.variantes ?? [])].filter(x => typeof x === 'string' && x.trim());
  return [...new Set(list)];
}

/**
 * Verdict d'une réponse écrite : « exact » (validée d'office), « proche » (à faire valider), « non » (à faire valider
 * aussi, mais rien ne la rapproche de la solution) ou « vide ».
 */
export function matchAnswer(q, text) {
  const t = normalizeAnswer(text);
  if (!t) return 'vide';
  const sols = acceptedAnswers(q).map(normalizeAnswer).filter(Boolean);
  if (sols.some(s => s === t || s.replace(/ /g, '') === t.replace(/ /g, ''))) return 'exact';
  for (const s of sols) {
    const tol = s.length >= 12 ? 2 : s.length >= 5 ? 1 : 0;
    if (tol && editDistance(s, t, tol) <= tol) return 'proche';
    const words = s.split(' ').filter(w => w.length >= 4);
    if (words.length > 1 && words.includes(t)) return 'proche'; // nom de famille seul, mot-clé
    if (t.length >= 4 && s.length > t.length && s.startsWith(t + ' ')) return 'proche';
  }
  return 'non';
}

/**
 * Verdict strict (Scolaire Cash, v1.0.0-rc.24) : une réponse n'est validée d'office que si elle est égale à une réponse
 * acceptée, signes et symboles compris. matchAnswer, faite pour les noms, confondrait « 1/2 » et « 12 », « −2 » et « 2 ».
 * Accents, espaces, guillemets et point final ne comptent pas ; « ! », « ≠ » et les symboles, si. La casse ne compte
 * que dans les réponses courtes ou chiffrées, où elle a un sens : « 100 mHz » n'est pas « 100 MHz ».
 */
export function matchExact(q, text) {
  const key = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u0337\u0339-\u036f]/g, '').normalize('NFC')
    .replace(/[’'`´]/g, '\'').replace(/[−–]/g, '-').replace(/[«»"“”]/g, '').replace(/\s+/g, ' ').trim().replace(/[.,;:?]+$/, '').trim();
  const t = key(text);
  if (!t) return 'vide';
  const same = (a) => {
    if (a.toLowerCase().replace(/ /g, '') !== t.toLowerCase().replace(/ /g, '')) return false;
    return !(/\d/.test(a) || a.replace(/ /g, '').length <= 3) || a.replace(/ /g, '') === t.replace(/ /g, '');
  };
  if (acceptedAnswers(q).some(a => same(key(a)))) return 'exact';
  return matchAnswer(q, text) === 'non' ? 'non' : 'proche';
}
