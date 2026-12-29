#!/usr/bin/env node
// Thèmes transversaux (v1.0.0-rc.9) : regroupe des questions de toute la banque sous des thèmes comme « Cascades et
// chutes d'eau », « Desserts à la crème » ou « Découvertes par hasard », pour la Roulette et les Thèmes à la carte.
// Entrée : tools/themes-transversaux.spec.json (règles). Sortie : data/questions/themes-transversaux.json
// (même forme que les collections de categories.json, plus transversal: true). Aucune dépendance.
//   node tools/themes-transversaux.mjs            → écrit le fichier et affiche le stock de chaque thème
//   node tools/themes-transversaux.mjs --exemples → montre en plus 5 questions tirées de chaque thème (relecture)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Q = path.join(ROOT, 'data/questions');
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/themes-transversaux.spec.json'), 'utf8'));
const idx = JSON.parse(fs.readFileSync(path.join(Q, 'index.json'), 'utf8'));
const byId = new Map();
for (const p of idx.paquets) for (const q of JSON.parse(fs.readFileSync(path.join(Q, p.fichier), 'utf8')).questions) if (!byId.has(q.id)) byId.set(q.id, q);
const all = [...byId.values()];
// Les questions de palmarès (« Qui a reçu le Nobel de… en 1975 ? ») ne passent par les mots-clés que si la règle
// le demande (palmares: true) : sinon une année ou un mot du titre suffirait à les ranger n'importe où.
const cats = JSON.parse(fs.readFileSync(path.join(Q, 'categories.json'), 'utf8'));
const palmaresSt = new Set(cats.categories.filter(c => c.palmares).flatMap(c => c.sousThemes.map(s => `${c.theme}::${s}`)));

export const norm = (s) => String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´\-]/g, ' ').replace(/\s+/g, ' ');
const textOf = (q, withExpl) => norm([q.question, q.choix?.[q.solution], q.affirmation, withExpl ? q.explication : ''].filter(Boolean).join(' · '));

// Familles (v1.0.0-rc.11) : rubriques des Thèmes à la carte, et la Roulette évite deux thèmes de la même famille.
export const FAMILLES = ['Expressions et clins d’œil', 'Gens et destins', 'Couleurs, chiffres et formes', 'Lieux et voyages', 'Nature et animaux', 'À table !', 'Histoire et société', 'Sciences et inventions', 'Écrans et scène', 'Sport et jeux', 'Mythes, croyances et mystères', 'Mots et langue'];
const horsMots = new Set(spec.horsMots ?? []);
const out = [], report = [];
const seenIds = new Set();
for (const t of spec.themes) {
  if (!/^tx-[a-z0-9-]+$/.test(t.id) || seenIds.has(t.id)) throw new Error(`identifiant invalide ou en double : ${t.id}`);
  if (t.famille && !FAMILLES.includes(t.famille)) throw new Error(`famille inconnue pour ${t.id} : ${t.famille}`);
  seenIds.add(t.id);
  const st = new Set((t.st ?? []).map(String));
  const re = (list) => (list ?? []).map(r => new RegExp(r));
  const mots = re(t.mots), avec = re(t.avec), sauf = re(t.sauf);
  // ids : liste explicite, relue à la main (les phrases que les mots-clés ne savent pas trier) ; retirer : exclusions.
  const listed = new Set(t.ids ?? []), removed = new Set(t.retirer ?? []);
  const unknown = [...listed, ...removed].filter(id => !byId.has(id));
  if (unknown.length) console.warn(`⚠ ${t.id} : ${unknown.length} identifiant(s) absent(s) de la banque : ${unknown.slice(0, 5).join(', ')}`);
  const ids = [];
  for (const q of all) {
    if (removed.has(q.id)) continue;
    const inSt = st.has(`${q.theme}::${q.sousTheme}`) || st.has(`::${q.sousTheme}`);
    let ok = inSt || listed.has(q.id);
    if (!ok && mots.length && !horsMots.has(`${q.theme}::${q.sousTheme}`) && (t.palmares || !palmaresSt.has(`${q.theme}::${q.sousTheme}`)) && q.origine?.source !== 'insee-cog') {
      const txt = textOf(q, !!t.explication);
      ok = mots.some(r => r.test(txt)) && (!avec.length || avec.some(r => r.test(txt))) && !sauf.some(r => r.test(txt));
    }
    if (ok) ids.push(q.id);
  }
  const qs = ids.map(id => byId.get(id));
  const qcm = qs.filter(q => q.type === 'qcm' && !q.expert);
  const niveaux = [1, 2, 3].map(l => qcm.filter(q => q.niveau === l).length);
  const min = t.min ?? 24;
  report.push({ id: t.id, label: t.label, qcm: qcm.length, vf: qs.filter(q => q.type === 'vf').length, niveaux, kept: qcm.length >= min, ids });
  if (qcm.length < min) continue;
  out.push({ id: t.id, label: t.label, icon: t.icon, description: t.description ?? '', famille: t.famille ?? 'Divers', transversal: true, total: qs.length, qcm: qcm.length, vf: qs.filter(q => q.type === 'vf').length, niveaux, questions: ids.sort() });
}

fs.writeFileSync(path.join(Q, 'themes-transversaux.json'), JSON.stringify({ format: 'quiz-party/collections', formatVersion: 1, aide: 'Fichier produit par tools/themes-transversaux.mjs à partir de tools/themes-transversaux.spec.json : ne pas modifier à la main.', collections: out }, null, 1) + '\n');
for (const r of report) console.log(`${r.kept ? '✓' : '✗'} ${r.label.padEnd(42)} ${String(r.qcm).padStart(5)} QCM ${String(r.vf).padStart(4)} V/F  niveaux ${r.niveaux.join('/')}`);
console.log(`\n${out.length}/${spec.themes.length} thèmes gardés → data/questions/themes-transversaux.json`);
if (process.argv.includes('--exemples')) {
  for (const r of report) {
    const pickN = r.ids.filter((_, i) => i % Math.max(1, Math.floor(r.ids.length / 6)) === 0).slice(0, 6);
    console.log(`\n## ${r.label}`);
    for (const id of pickN) { const q = byId.get(id); console.log(`  - [${q.sousTheme}] ${q.question ?? q.affirmation} → ${q.choix?.[q.solution] ?? ''}`); }
  }
}
