// Banque active : index des questions par identifiant, thème et niveau.
import { THEMES, QUIZ_GENERAL } from '../config.js';
import { categoriesOf } from './categories.js';

/** `images: false` : les questions avec image quittent les tirages, mais restent lisibles (partie en cours). */
export function buildBank(packs, { images = true } = {}) {
  const byId = new Map();
  const packsInfo = [];
  const labels = {}; // thèmes perso : libellés déclarés par les paquets privés (paquet.themes)
  for (const p of packs) {
    packsInfo.push({ ...p.pack, count: p.questions.length });
    for (const [id, t] of Object.entries(p.pack.themes ?? {})) labels[id] ??= t;
    for (const q of p.questions) if (!byId.has(q.id)) byId.set(q.id, q);
  }
  const qcm = [...byId.values()].filter(q => q.type === 'qcm' && (images || !q.image));
  const themeIds = new Set(qcm.map(q => q.theme));
  const themes = [
    ...THEMES.filter(t => themeIds.has(t.id)),
    ...[...themeIds].filter(id => !THEMES.some(t => t.id === id)).map(id => ({ id, label: labels[id]?.label ?? id.replace(/^perso-/, '').replace(/-/g, ' '), icon: labels[id]?.icon ?? '⭐', prive: true })),
  ];
  const vf = [...byId.values()].filter(q => q.type === 'vf');
  return { byId, qcm, vf, themes, packs: packsInfo, size: qcm.length };
}

// Clés de thème (v1.0.0-rc.9) : en plus des thèmes entiers et du Quiz général, un vote ou une manche peut porter sur
//   « col:<id> »            une collection ou un thème transversal (data/questions/themes-transversaux.json),
//   « cat:<id> »            une catégorie fine (catégorie principale ou secondaire),
//   « st:<thème>::<sous> »  un sous-thème,
//   « sc:<classe>/<matière> » une matière du mode Scolaire (banque séparée, voir school.js),
//   « sc:<classe>~<codes>/<matière> » la même, limitée à une filière de prépa ou à des parcours de lycée unis par « + »,
//                          au programme en vigueur, ou à celui d'autres rentrées : « ~Tle-S@2012-2019 », « ~MP@* » (rc.31),
//   « mix:<clé>|<clé>… »    l'union de plusieurs de ces clés (Thèmes à la carte, « tout mélanger »).
// bank.cats (les catégories et collections chargées) sert à résoudre les clés ; les ensembles sont mis en cache.
export const isGroupKey = (k) => typeof k === 'string' && /^(col|cat|st|sc|mix):/.test(k);
/** Clé scolaire, seule ou mélangée (« sc:… », « mix:sc:… »). */
export const isSchoolKey = (k) => typeof k === 'string' && /^(mix:)?sc:/.test(k);
export const mixKey = (keys) => `mix:${keys.join('|')}`;

/** Dernière rentrée scolaire (septembre) : en décembre 2026 comme en juin 2027, 2026. */
export const currentRentree = (date = new Date()) => Math.max(2026, date.getFullYear() - (date.getMonth() >= 8 ? 0 : 1));

const PERIODS = new WeakMap();
/**
 * Programmes où figure une question, d'après « parcours » (lycée) ou « filieres » (prépa) : ["MPSI:2021-", "PT:2014-2021"…]
 * → [{ code, a, b }], rentrées comprises, b = Infinity sans année de fin. null : question sans indication (3e, paquet
 * privé), qui convient à toute sa classe. Une entrée mal écrite est ignorée.
 */
export function periodsOf(q) {
  const list = Array.isArray(q.parcours) ? q.parcours : Array.isArray(q.filieres) ? q.filieres : null;
  if (!list) return null;
  if (!PERIODS.has(list)) PERIODS.set(list, list.flatMap(p => { const m = /^([A-Za-z0-9-]+):(\d{4})-(\d{4})?$/.exec(p); return m ? [{ code: m[1], a: +m[2], b: m[3] ? +m[3] : Infinity }] : []; }));
  return PERIODS.get(list);
}
/**
 * Question d'une classe, et au programme de l'un de ces codes à cette rentrée ? `rentree` : année, null (programme en
 * vigueur) ou '*' (toutes). Une question commune à plusieurs classes convient à chacune, quelle que soit sa « classe ».
 */
export function inPlace(q, classe, codes = null, rentree = null) {
  const list = codes && periodsOf(q);
  if (!list) return q.classe === classe;
  const y = rentree ?? currentRentree();
  return list.some(p => codes.includes(p.code) && (y === '*' || (p.a <= y && y <= p.b)));
}
/** « sc:Tle~Tle-S+Tle-S-spe-maths@2012-2019/maths » → { classe, codes, periode, rentree, matiere } ; codes null sans « ~ ». */
export function parseSchoolKey(key) {
  const [place, matiere] = key.slice(3).split('/');
  const [classe, sel = null] = place.split('~');
  const [codes, periode = null] = (sel ?? '').split('@');
  return { classe, codes: sel ? codes.split('+') : null, periode, rentree: periode === '*' ? '*' : periode ? +periode.split('-').at(-1) : null, matiere };
}

/** Ensemble des identifiants (QCM et V/F) d'une clé de groupe ; ensemble vide si elle est inconnue. */
export function groupSet(bank, key) {
  bank._groups ??= new Map();
  if (bank._groups.has(key)) return bank._groups.get(key);
  const cats = bank.cats;
  let set = new Set();
  if (key.startsWith('mix:')) {
    for (const k of key.slice(4).split('|').filter(Boolean)) for (const id of groupSet(bank, k)) set.add(id);
  } else if (key.startsWith('col:')) {
    set = cats?.colById?.get(key.slice(4))?.questions ?? set;
  } else if (key.startsWith('sc:')) {
    const { classe, codes, rentree, matiere } = parseSchoolKey(key);
    for (const q of bank.byId.values()) if (q.matiere === matiere && inPlace(q, classe, codes, rentree)) set.add(q.id);
  } else if (key.startsWith('cat:') || key.startsWith('st:')) {
    // Un seul passage sur la banque remplit toutes les catégories et tous les sous-thèmes d'un coup.
    if (!bank._indexed) {
      bank._indexed = true;
      const add = (k, id) => { let x = bank._groups.get(k); if (!x) bank._groups.set(k, x = new Set()); x.add(id); };
      for (const q of bank.byId.values()) {
        add(`st:${q.theme}::${q.sousTheme || ''}`, q.id);
        if (cats) for (const c of categoriesOf(cats, q)) add(`cat:${c}`, q.id);
      }
      if (bank._groups.has(key)) return bank._groups.get(key);
    }
  }
  bank._groups.set(key, set);
  return set;
}

export function themeInfo(bank, id) {
  if (id === QUIZ_GENERAL.id) return QUIZ_GENERAL;
  if (isGroupKey(id)) {
    const cats = bank.cats;
    if (id.startsWith('col:')) { const c = cats?.colById?.get(id.slice(4)); if (c) return { id, label: c.label, icon: c.icon, description: c.description }; }
    if (id.startsWith('cat:')) { const c = cats?.byId?.get(id.slice(4)); if (c) return { id, label: c.label, icon: c.icon }; }
    if (id.startsWith('st:')) { const [th, st] = id.slice(3).split('::'); return { id, label: st, icon: bank.themes.find(t => t.id === th)?.icon ?? '🔎' }; }
    if (id.startsWith('mix:')) return { id, label: 'Ma sélection', icon: '🎯' };
    return { id, label: id.replace(/^[a-z]+:/, ''), icon: '⭐' };
  }
  return bank.themes.find(t => t.id === id) ?? { id, label: id, icon: '⭐' };
}

/** Questions disponibles (non exclues) pour un thème et un niveau (null = tous niveaux ; tableau = l'un de ces niveaux). */
export function pool(bank, theme, level, excluded) {
  const group = isGroupKey(theme) ? groupSet(bank, theme) : null;
  const inLevel = level == null ? () => true : Array.isArray(level) ? (q) => level.includes(q.niveau) : (q) => q.niveau === level;
  return bank.qcm.filter(q =>
    (theme === QUIZ_GENERAL.id || (group ? group.has(q.id) : q.theme === theme)) &&
    inLevel(q) &&
    !excluded.has(q.id));
}

export function countByLevel(bank, theme, excluded) {
  const c = { 1: 0, 2: 0, 3: 0 };
  for (const q of pool(bank, theme, null, excluded)) c[q.niveau]++;
  return c;
}
