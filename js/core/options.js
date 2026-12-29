// Réglages par mode (v0.8.0) : longueur, durée des séries, barème et thèmes autorisés.
// Les valeurs par défaut sont celles des règles ; un réglage choisi est enregistré dans l'événement GAME_CREATED,
// si bien qu'une partie se relit toujours à l'identique, et qu'une ancienne sauvegarde garde les valeurs d'origine.
import { TIMER_OPTIONS, SCHOOL_TIMER_OPTIONS } from '../config.js';

/** Pour chaque mode : choix proposés dans « Personnaliser ». `def` = valeur par défaut (index pour les barèmes). */
export const MODE_OPTIONS = {
  apero: {
    length: { label: 'Nombre de questions', values: [12, 20, 30, 40], def: 30, unit: (v) => `${v}` },
  },
  risque: {
    length: { label: 'Nombre de questions', values: [12, 20, 30, 40], def: 30, unit: (v) => `${v}` },
    scale: { label: 'Barème : deux choix · quatre choix · sans indice', values: [[1, 2, 4], [1, 3, 5], [1, 2, 3]], def: 0 },
  },
  // v1.0.0-rc.19 : la classe, les matières et le déroulé des manches sont dans opts.scolaire (voir questions/school.js).
  scolaire: {
    length: { label: 'Nombre de questions', values: [10, 20, 30], def: 20, unit: (v) => `${v}` },
    scale: { label: 'Points selon le niveau ● · ●● · ●●●', values: [[1, 2, 3], [1, 1, 1]], def: 0 },
  },
  // v1.0.0-rc.24 : mêmes choix, réponse libre à voix haute.
  'scolaire-cash': {
    length: { label: 'Nombre de questions', values: [10, 20, 30], def: 20, unit: (v) => `${v}` },
    scale: { label: 'Points selon le niveau ● · ●● · ●●●', values: [[1, 2, 3], [1, 1, 1]], def: 0 },
  },
  grandpari: {
    length: { label: 'Questions par manche', values: [4, 7, 10], def: 10, unit: (v) => `${v}` },
    scale: { label: 'Points des manches 1 · 2 · 3', values: [[1, 2, 3], [1, 1, 1], [1, 2, 4]], def: 0 },
  },
  relais: {
    length: { label: 'Manches', values: [1, 2, 3], def: 3, unit: (v) => `${v}` },
    series: { label: 'Durée d’une série', values: [30, 45, 60], def: 45, unit: (v) => `${v} s` },
  },
  duel: {
    length: { label: 'Questions par manche', values: [3, 4, 6], def: 6, unit: (v) => `${v}` },
    scale: { label: 'Barème : Duo · Carré · Cash', values: [[1, 3, 5], [1, 2, 4]], def: 0 },
  },
  roulette: {
    length: { label: 'Manches', values: [2, 3, 4], def: 3, unit: (v) => `${v}` },
    // v1.0.0-rc.17 : nombre de questions libre pour chaque sorte. `legacy` : anciens réglages enregistrés par numéro.
    format: { max: 6, legacy: [[1, 1, 1], [2, 1, 1], [2, 2, 1], [2, 2, 2], [3, 2, 1]] },
    superCash: { values: ['non', 'fin', 'manches'] },
    // v1.0.0-rc.27 : 1 · 3 · 5 par défaut. L'ordre ne change pas, car les réglages enregistrés notent le numéro du barème.
    scale: { label: 'Barème : Duo · Carré · Cash', values: [[1, 2, 4], [1, 3, 5], [1, 2, 3]], def: 1 },
  },
  fauteuil: {
    length: { label: 'Questions par manche de finale', values: [3, 4, 6], def: 6, unit: (v) => `${v}` },
    scale: { label: 'Barème : Duo · Carré · Cash', values: [[1, 3, 5], [1, 2, 4]], def: 0 },
  },
};
/** Modes dont les thèmes peuvent être restreints (Tous en scène est géré par le service connecté). */
export const THEME_FILTER_MODES = ['apero', 'risque', 'roulette', 'grandpari', 'relais', 'duel', 'fauteuil'];

/** La Roulette : questions par manche conseillées selon le nombre de joueurs ou d'équipes (la partie reste sous 1 h 20). */
export function defaultFormat(units = 3) { return units <= 3 ? [2, 2, 2] : units <= 5 ? [2, 2, 1] : [2, 1, 1]; }

/** Super Cash conseillé : dès 4 joueurs ou équipes, où chacun a moins de questions, un en fin de partie. */
export function defaultSuperCash(units = 3) { return units >= 4 ? 'fin' : 'non'; }

/** Format [Duo, Carré, Cash] valide : trois entiers de 0 à `max`, au moins une question. Sinon, le format conseillé. */
function formatFor(spec, raw, units) {
  const legacy = Number.isInteger(raw) ? spec.legacy[raw] : null;
  if (legacy) return [...legacy];
  const ok = Array.isArray(raw) && raw.length === 3 && raw.every(v => Number.isInteger(v) && v >= 0 && v <= spec.max) && raw.some(v => v > 0);
  return ok ? [...raw] : defaultFormat(units);
}

/**
 * Réglages effectifs d'un mode à partir des choix bruts (`raw`) et de l'ancien interrupteur « express ».
 * `units` : nombre de joueurs ou d'équipes (format conseillé de la Roulette).
 * Renvoie { length, series, scale, scaleIndex, format, [superCash], themesOff, express } ; les champs sans objet valent null.
 */
export function optionsFor(mode, raw = {}, express = false, units = 3) {
  const spec = MODE_OPTIONS[mode] ?? {};
  const pick = (o, v) => (o ? (o.values.includes(v) ? v : o.def) : null);
  const length = spec.length ? (raw.length != null ? pick(spec.length, raw.length) : express ? spec.length.values[0] : spec.length.def) : null;
  const series = pick(spec.series, raw.series);
  const scaleIndex = spec.scale ? (Number.isInteger(raw.scale) && spec.scale.values[raw.scale] ? raw.scale : spec.scale.def) : null;
  const scale = spec.scale ? spec.scale.values[scaleIndex] : null;
  const format = spec.format ? formatFor(spec.format, raw.format, units) : null;
  const superCash = spec.superCash ? (spec.superCash.values.includes(raw.superCash) ? raw.superCash : defaultSuperCash(units)) : null;
  const themesOff = THEME_FILTER_MODES.includes(mode) && Array.isArray(raw.themesOff) ? [...new Set(raw.themesOff)] : [];
  return { length, series, scale, scaleIndex, format, ...(superCash ? { superCash } : {}), themesOff, express: spec.length ? length === spec.length.values[0] : !!express };
}

/** Libellé court d'un barème : « 1 · 2 · 4 ». */
export const scaleLabel = (v) => v.join(' · ');

/** Modes joués question par question, avec un chrono facultatif. Les autres n'en ont pas, ou ont le leur. */
const TIMER_MODES = ['apero', 'risque', 'roulette', 'scolaire', 'scolaire-cash'];
export const hasTimer = (mode) => TIMER_MODES.includes(mode);
export const timerOptions = (mode) => (mode.startsWith('scolaire') ? SCHOOL_TIMER_OPTIONS : TIMER_OPTIONS);
/**
 * Chrono réellement joué, en secondes (0 : aucun). Une durée choisie dans un autre mode et absente de celui-ci
 * (90 s en Scolaire, 20 s en Apéro…) prend la valeur proposée la plus proche : le bouton allumé dit toujours vrai.
 */
export function timerFor(mode, timer) {
  if (!hasTimer(mode) || !(timer > 0)) return 0;
  const near = (a, b) => (Math.abs(b - timer) < Math.abs(a - timer) ? b : a);
  return timerOptions(mode).filter(Boolean).reduce(near);
}
