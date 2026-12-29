// Mode Scolaire (v1.0.0-rc.19) : banque séparée (data/scolaire), jamais mêlée aux tirages de soirée.
// Une question scolaire porte « classe » (6e … Tle, prepa) et « matiere », plus « chapitre », « notion » et « programme ».
// Une matière d'une classe se désigne par la clé « sc:<classe>/<matière> » ; plusieurs clés s'unissent par « mix:… », comme
// dans les Thèmes à la carte. Le tirage, le vote et le départage passent donc par les fonctions communes.
// v1.0.0-rc.24 : en prépa, une filière (« sc:prepa~MPSI/maths ») ; second mode « Scolaire Cash », réponse libre à voix haute,
// avec sa propre banque (buildSchoolBank(…, { cash: true })) : questions cash et QCM jouables sans leurs choix.
// v1.0.0-rc.31 : au lycée, des parcours (tronc commun, spécialités, options, ou séries S, ES, L) ; et partout, le choix de la
// rentrée. Une question est retenue si l'un de ses parcours la met au programme cette année-là : « sc:Tle~Tle-S@2012-2019/svt ».
import { buildBank, mixKey, inPlace, periodsOf, currentRentree, parseSchoolKey } from './bank.js';
import { themeFeasible } from './draw.js';

export const SCHOOL_MODE = 'scolaire';
export const SCHOOL_CASH_MODE = 'scolaire-cash';
export const SCHOOL_MODES = [SCHOOL_MODE, SCHOOL_CASH_MODE];
export const isSchoolMode = (mode) => SCHOOL_MODES.includes(mode);
export const SCHOOL_FORMAT = 'quiz-party/scolaire';
export const CASH_FORMAT = 'quiz-party/cash';
export const SCHOOL_HOWS = [
  { id: 'mix', icon: '🎯', label: 'Matières mélangées' },
  { id: 'hasard', icon: '🎲', label: 'Une matière au hasard par manche' },
  { id: 'vote', icon: '🗳', label: 'Vote à chaque manche' },
];
export const isSchoolQuestion = (q) => typeof q?.classe === 'string' && typeof q?.matiere === 'string';
/** Clé d'une matière ; `codes` : filière ou parcours, `periode` : « 2012-2019 », '*' ou null (programme en vigueur). */
export const schoolKey = (classe, matiere, codes = null, periode = null) => `sc:${classe}${codes ? `~${[].concat(codes).join('+')}${periode ? `@${periode}` : ''}` : ''}/${matiere}`;
/** Spécialités au plus : trois en première, deux en terminale. */
export const MAX_SPES = { '1re': 3, Tle: 2 };

/**
 * Paquet de questions cash (« quiz-party/cash ») : réponse libre, sans choix. Renvoie { ok, pack, valid, errors } comme
 * analyzeData. Chaque question reçoit choix = [réponse] et solution = 0 : correction, bilan et validation la lisent
 * ainsi comme un QCM. Le drapeau « cash » l'exclut de la banque à quatre choix.
 */
export function analyzeCash(data) {
  const valid = [], errors = [], seen = new Set();
  const text = (v) => typeof v === 'string' && v.trim().length > 0;
  const list = (v) => (Array.isArray(v) ? v.filter(text) : []);
  for (const [i, q] of (Array.isArray(data?.questions) ? data.questions : []).entries()) {
    const ok = q && /^[a-z0-9-]{3,60}$/.test(q.id ?? '') && !seen.has(q.id) && text(q.question) && text(q.reponse) && text(q.explication) && [1, 2, 3].includes(q.niveau) && isSchoolQuestion(q);
    if (!ok) { errors.push(`Question cash n°${i + 1}${q?.id ? ` (${q.id})` : ''} : entrée incomplète ou en double`); continue; }
    seen.add(q.id);
    valid.push({ ...q, type: 'qcm', cash: true, theme: q.theme ?? 'sciences-nature', choix: [q.reponse], solution: 0, oralOk: true, variantes: list(q.variantes), refus: list(q.refus), critere: text(q.critere) ? q.critere : '', paquet: data.paquet?.id });
  }
  return { ok: valid.length > 0, pack: { ...(data?.paquet ?? {}) }, valid, errors, warnings: [] };
}

/** Manifeste data/scolaire/index.json → { classes, matieres, filieres, parcours } ; null si invalide. */
export function parseSchoolIndex(data) {
  if (!data || data.format !== SCHOOL_FORMAT || !Array.isArray(data.classes)) return null;
  const classes = data.classes.filter(c => c && typeof c.id === 'string')
    .map(c => ({ id: c.id, label: String(c.label ?? c.id), court: String(c.court ?? c.id), prevues: Array.isArray(c.prevues) ? c.prevues.map(String) : [], cash: c.cash === true, note: typeof c.note === 'string' ? c.note : '' }));
  const matieres = (Array.isArray(data.matieres) ? data.matieres : []).filter(m => m && typeof m.id === 'string')
    .map(m => ({ id: m.id, label: String(m.label ?? m.id), icon: String(m.icon ?? '📘') }));
  const filieres = (Array.isArray(data.filieres) ? data.filieres : []).filter(f => f && typeof f.id === 'string' && typeof f.classe === 'string' && f.fin == null)
    .map(f => ({ id: f.id, label: String(f.label ?? f.id), classe: f.classe, annee: f.annee === 2 ? 2 : 1 }));
  const parcours = (Array.isArray(data.parcours) ? data.parcours : []).filter(p => p && typeof p.id === 'string' && typeof p.classe === 'string' && typeof p.type === 'string')
    .map(p => ({ id: p.id, label: String(p.label ?? p.id), court: String(p.court ?? p.label ?? p.id), classe: p.classe, type: p.type }));
  return { classes, matieres, filieres, parcours };
}

/**
 * Banque scolaire : même forme que la banque de soirée, plus « school » (classes, filières et matières réellement
 * disponibles). `cash` : banque de Scolaire Cash, pour les seules classes dont les QCM ont été triés (« cash » au manifeste).
 */
export function buildSchoolBank(packs, index, { cash = false, images = true } = {}) {
  const info = index ?? { classes: [], matieres: [], filieres: [], parcours: [] };
  const sorted = new Set(info.classes.filter(c => c.cash).map(c => c.id));
  const keep = cash ? (q) => isSchoolQuestion(q) && sorted.has(q.classe) && (q.cash === true || q.oralOk === true) : (q) => isSchoolQuestion(q) && !q.cash;
  const bank = buildBank(packs.map(p => ({ pack: p.pack, questions: p.questions.filter(keep) })), { images });
  const by = new Map();
  for (const q of bank.qcm) {
    if (!by.has(q.classe)) by.set(q.classe, new Map());
    const m = by.get(q.classe);
    m.set(q.matiere, (m.get(q.matiere) ?? 0) + 1);
  }
  const known = new Set(info.classes.map(c => c.id));
  const classes = [...info.classes, ...[...by.keys()].filter(id => !known.has(id)).map(id => ({ id, label: id, court: id, prevues: [] }))];
  bank.school = { matieres: info.matieres, classes: [] }; // placeOf en a besoin pour ranger les matières
  // Parcours qui ont au moins une question, à une rentrée ou à une autre (jamais ceux d'un programme à venir).
  const now = currentRentree(), used = new Set();
  for (const q of bank.qcm) for (const p of periodsOf(q) ?? []) if (p.a <= now) used.add(p.code);
  const filieresOf = (classe) => (info.filieres ?? []).filter(f => f.classe === classe).map(f => ({ ...f, ...placeOf(bank, classe, [f.id]) })).filter(f => f.n > 0);
  bank.school = {
    matieres: info.matieres,
    classes: classes.map(c => {
      const matieres = listMatieres(info.matieres, by.get(c.id) ?? new Map());
      return { ...c, matieres, filieres: filieresOf(c.id), parcours: (info.parcours ?? []).filter(p => p.classe === c.id && used.has(p.id) && (p.type !== 'serie' || placeOf(bank, c.id, [p.id], '*').n > 0)), n: matieres.reduce((a, x) => a + x.n, 0) };
    }),
  };
  return bank;
}

/** Matières d'un décompte { matière → n }, dans l'ordre du manifeste. */
function listMatieres(all, m) {
  const rank = (id) => { const i = all.findIndex(x => x.id === id); return i < 0 ? 99 : i; };
  return [...m.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).map(id => ({ ...matiereInfo({ matieres: all }, id), n: m.get(id) }));
}
/** Au lycée et en prépa, une matière livrée avec moins de questions qu'une partie courte n'est pas proposée (série ou filière encore trop pauvre). */
export const MIN_MATIERE = 10;
/** Matières et nombre de questions d'une sélection (classe, codes, rentrée). */
export function placeOf(bank, classe, codes = null, rentree = null) {
  bank._places ??= new Map();
  const key = `${classe}~${codes?.join('+') ?? ''}@${rentree ?? currentRentree()}`;
  if (!bank._places.has(key)) {
    const m = new Map(), own = new Set(); // own : matières de paquets privés sans parcours ni filière, toujours gardées
    for (const q of bank.qcm) if (inPlace(q, classe, codes, rentree)) { m.set(q.matiere, (m.get(q.matiere) ?? 0) + 1); if (!periodsOf(q)) own.add(q.matiere); }
    if (codes) for (const [id, n] of m) if (n < MIN_MATIERE && !own.has(id)) m.delete(id);
    const matieres = listMatieres(bank.school.matieres, m);
    bank._places.set(key, { matieres, n: matieres.reduce((a, x) => a + x.n, 0) });
  }
  return bank._places.get(key);
}
/**
 * Rentrées jouables pour ces codes, regroupées tant que les questions restent les mêmes : [{ a, b, n, actuel }], de la plus
 * récente à la plus ancienne ; b = null pour le programme en vigueur. Les programmes à venir n'y sont pas.
 */
export function rentreesOf(bank, classe, codes) {
  bank._rentrees ??= new Map();
  const now = currentRentree(), key = `${codes.join('+')}@${now}`;
  if (!bank._rentrees.has(key)) {
    const cuts = new Set();
    for (const q of bank.qcm) for (const p of periodsOf(q) ?? []) if (codes.includes(p.code)) { cuts.add(p.a); cuts.add(p.b + 1); }
    const starts = [...cuts].filter(y => y <= now).sort((x, y) => x - y), out = [];
    starts.forEach((a, i) => {
      const ids = bank.qcm.filter(q => periodsOf(q) && inPlace(q, classe, codes, a)).map(q => q.id).join();
      const b = i + 1 < starts.length ? starts[i + 1] - 1 : now, last = out.at(-1);
      if (!ids || !placeOf(bank, classe, codes, a).n) return;
      if (last && last.b === a - 1 && last.ids === ids) last.b = b; else out.push({ a, b, ids });
    });
    bank._rentrees.set(key, out.reverse().map(({ a, b }) => ({ a, b: b === now ? null : b, actuel: b === now, n: placeOf(bank, classe, codes, a).n })));
  }
  return bank._rentrees.get(key);
}
/** « 2012 à 2019 », « depuis 2021 », « 2022 ». */
export const rentreeLabel = (r) => (r.actuel ? `depuis ${r.a}` : r.a === r.b ? `${r.a}` : `${r.a} à ${r.b}`);

/** Libellé d'une sélection : « MPSI », « 1re · Tronc commun, Maths, SVT », « Terminale S, spécialité SVT (rentrées 2012 à 2019) ». */
export function placeLabel(bank, classe, codes, periode = null) {
  const c = bank?.school?.classes.find(x => x.id === classe), court = c?.court ?? classe;
  let label = court;
  if (codes) {
    const list = codes.map(id => c?.filieres.find(f => f.id === id) ?? c?.parcours.find(p => p.id === id) ?? { id, label: id, court: id });
    const serie = list.length > 1 ? list.find(p => p.type === 'serie') : null;
    label = serie ? list.find(p => p !== serie).label : list.length === 1 && !['specialite', 'option'].includes(list[0].type) ? list[0].label : `${court} · ${list.map(p => p.court).join(', ')}`;
  }
  if (!periode) return label;
  if (periode === '*') return `${label} (toutes les rentrées)`;
  const [a, b] = periode.split('-');
  return `${label} (${a === b ? `rentrée ${a}` : `rentrées ${a} à ${b}`})`;
}

function matiereInfo(info, id) { return info?.matieres?.find(m => m.id === id) ?? { id, label: id, icon: '📘' }; }

/** Libellé d'une clé scolaire : « Mathématiques », ou « 3e · toutes les matières » pour un mélange. */
export function schoolThemeInfo(bank, key) {
  const keys = key.startsWith('mix:') ? key.slice(4).split('|') : [key];
  const { classe, codes, periode, rentree, matiere } = parseSchoolKey(keys[0]);
  if (keys.length === 1) return { id: key, ...pickInfo(matiereInfo(bank?.school, matiere)) };
  const all = bank?.school && keys.length === placeOf(bank, classe, codes, rentree).matieres.length;
  return { id: key, icon: '🎒', label: `${placeLabel(bank, classe, codes, periode)} · ${all ? 'toutes les matières' : `${keys.length} matières`}` };
}
const pickInfo = ({ label, icon }) => ({ label, icon });

/**
 * Codes joués dans une classe, à partir du choix brut.
 * Prépa : une filière. Lycée, époque « actuel » : tronc commun (sauf raw.commun === false), spécialités, options ; époque
 * « series » : une série et, au plus, une spécialité de cette série. Autres classes : aucun code.
 */
function chosenCodes(info, raw) {
  const none = { codes: null, filiere: null, epoques: [], epoque: null, serie: null, parcours: [] };
  const filiere = info.filieres.find(f => f.id === raw?.filiere) ?? info.filieres[0] ?? null;
  if (filiere) return { ...none, codes: [filiere.id], filiere };
  const of = (...types) => info.parcours.filter(p => types.includes(p.type));
  const actuels = of('commun', 'specialite', 'option'), series = of('serie');
  if (!actuels.length && !series.length) return none;
  const epoques = [actuels.length ? 'actuel' : null, series.length ? 'series' : null].filter(Boolean);
  const epoque = epoques.includes(raw?.epoque) ? raw.epoque : epoques[0];
  if (epoque === 'series') {
    const serie = series.find(p => p.id === raw?.serie) ?? series[0];
    const spe = of('specialite-serie').find(p => p.id === raw?.speSerie && p.id.startsWith(`${serie.id}-`));
    const list = spe ? [serie, spe] : [serie];
    return { ...none, codes: list.map(p => p.id), epoques, epoque, serie, parcours: list };
  }
  const max = MAX_SPES[info.id] ?? 0, want = Array.isArray(raw?.parcours) ? raw.parcours : [];
  const extra = [...of('specialite').filter(p => want.includes(p.id)).slice(0, max), ...of('option').filter(p => want.includes(p.id))];
  const commun = raw?.commun === false && extra.length ? [] : of('commun');
  const list = commun.length || extra.length ? [...commun, ...extra] : [actuels[0]];
  return { ...none, codes: list.map(p => p.id), epoques, epoque, parcours: list };
}

/**
 * Réglage scolaire effectif à partir du choix brut { classe, filiere, epoque, commun, parcours, serie, speSerie, rentree,
 * matieres, how } : première classe disponible par défaut, choix absents ignorés, aucune matière choisie = toutes.
 * `rentree` : une année, '*' (toutes) ou rien ; par défaut, le programme en vigueur, sinon le dernier de la série.
 * Renvoie { classe, info, codes, filiere, epoques, epoque, serie, parcours, rentrees, rentree, place, matieres, keys, how, pick } ;
 * « place » porte le libellé et les matières de la sélection.
 */
export function schoolSettings(bank, raw = {}) {
  const ready = (bank?.school?.classes ?? []).filter(c => c.n > 0);
  const info = ready.find(c => c.id === raw?.classe) ?? ready[0] ?? null;
  if (!info) return { classe: null, info: null, codes: null, filiere: null, epoques: [], epoque: null, serie: null, parcours: [], rentrees: [], rentree: null, place: null, matieres: [], keys: [], how: 'mix', pick: null };
  const sel = chosenCodes(info, raw), { codes } = sel;
  const rentrees = codes ? rentreesOf(bank, info.id, codes) : [];
  const all = raw?.rentree === '*' && rentrees.length > 1;
  const r = all ? null : rentrees.find(x => x.a <= raw?.rentree && raw.rentree <= (x.b ?? Infinity)) ?? rentrees.find(x => x.actuel) ?? rentrees[0] ?? null;
  const periode = all ? '*' : r && !r.actuel ? `${r.a}-${r.b}` : null;
  const place = { label: placeLabel(bank, info.id, codes, periode), ...placeOf(bank, info.id, codes, all ? '*' : periode ? r.b : null) };
  const wanted = Array.isArray(raw?.matieres) ? place.matieres.filter(m => raw.matieres.includes(m.id)) : [];
  const matieres = wanted.length ? wanted : place.matieres;
  const keys = matieres.map(m => schoolKey(info.id, m.id, codes, periode));
  const how = keys.length > 1 && SCHOOL_HOWS.some(h => h.id === raw?.how) ? raw.how : 'mix';
  return { classe: info.id, info, ...sel, rentrees, rentree: all ? '*' : r, place, matieres, keys, how, pick: { how, keys } };
}

/** Une partie complète est-elle possible avec ces matières ? Mélange : sur l'union ; sinon, manche par manche. */
export function schoolStockOk(bank, st, { plan, difficulty, units, excluded }) {
  if (!st.keys.length) return false;
  if (st.how === 'mix') return themeFeasible(bank, schoolMix(st.keys), difficulty, plan.tours, units, excluded);
  const per = Math.max(...plan.toursPerRound);
  let rounds = 0;
  for (const k of st.keys) for (let r = 1; r <= plan.rounds && themeFeasible(bank, k, difficulty, r * per, units, excluded); r++) rounds++;
  return rounds >= plan.rounds;
}
export const schoolMix = (keys) => (keys.length > 1 ? mixKey(keys) : keys[0]);

/**
 * Bilan de fin de partie : réussite par matière et par unité, et questions à revoir (ratées ou passées, départage compris).
 * `s` : état du moteur à tour de rôle ; `bank` : banque scolaire.
 */
export function schoolReport(s, bank) {
  const rows = new Map(), review = [];
  for (const t of s.turns) {
    const q = bank.byId.get(t.qid);
    if (!q || (t.answer == null && t.oralOk == null)) continue;
    const right = t.aid === 0 ? t.oralOk === true : t.correct === true;
    const row = rows.get(q.matiere) ?? { matiere: q.matiere, ...pickInfo(matiereInfo(bank.school, q.matiere)), right: 0, asked: 0, byUnit: s.meta.units.map(() => ({ right: 0, asked: 0 })) };
    row.asked++; row.byUnit[t.unit].asked++;
    if (right) { row.right++; row.byUnit[t.unit].right++; } else review.push({ q, unit: t.unit });
    rows.set(q.matiere, row);
  }
  return { rows: [...rows.values()], review };
}
