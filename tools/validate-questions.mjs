#!/usr/bin/env node
// Valide toute la banque publique : node tools/validate-questions.mjs
// Contrôle chaque paquet listé dans data/questions/index.json, les identifiants en double entre paquets,
// et affiche la répartition par thème et par niveau.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeData } from '../js/questions/validator.js';
import { analyzeCash, CASH_FORMAT } from '../js/questions/school.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const qdir = path.join(ROOT, 'data/questions');
const idx = JSON.parse(fs.readFileSync(path.join(qdir, 'index.json'), 'utf8'));
let errors = 0;
const ids = new Set();
const table = {};
for (const p of idx.paquets) {
  const file = path.join(qdir, p.fichier);
  const r = analyzeData(JSON.parse(fs.readFileSync(file, 'utf8')), ids);
  r.valid.forEach(q => { ids.add(q.id); (table[q.theme] ??= [0, 0, 0])[q.niveau - 1]++; });
  if (r.errors.length) { errors += r.errors.length; console.log(`✗ ${p.fichier} : ${r.errors.length} erreur(s)`); r.errors.slice(0, 10).forEach(e => console.log('   ' + e)); }
  else console.log(`✓ ${p.fichier} : ${r.valid.length} questions${r.warnings.length ? ` (${r.warnings.length} avertissement(s))` : ''}`);
}
// Banque scolaire (data/scolaire) : même format, plus classe, matiere, chapitre et notion ; séparée de la soirée.
const sdir = path.join(ROOT, 'data/scolaire');
let nSchool = 0;
for (const id of ids) if (id.startsWith('qp-sc-')) { errors++; console.log(`✗ question scolaire dans la banque de soirée : ${id}`); }
if (fs.existsSync(path.join(sdir, 'index.json'))) {
  const sidx = JSON.parse(fs.readFileSync(path.join(sdir, 'index.json'), 'utf8'));
  const classes = new Set(sidx.classes.map(c => c.id)), matieres = new Set(sidx.matieres.map(m => m.id)), filieres = new Set((sidx.filieres ?? []).map(f => f.id)), parcours = new Set((sidx.parcours ?? []).map(p => p.id)), sids = new Set(ids);
  for (const p of sidx.paquets) {
    const data = JSON.parse(fs.readFileSync(path.join(sdir, p.fichier), 'utf8'));
    const r = data.format === CASH_FORMAT ? analyzeCash(data) : analyzeData(data, sids);
    const errs = [...r.errors];
    for (const q of r.valid) {
      if (q.cash && sids.has(q.id)) errs.push(`${q.id} : identifiant déjà utilisé`);
      sids.add(q.id); nSchool++;
      if (q.classe === 'prepa' && !q.filieres?.length) errs.push(`${q.id} : aucune filière`);
      for (const f of q.filieres ?? []) if (!/^[A-Z0-9]+:\d{4}-(\d{4})?$/.test(f) || !filieres.has(f.split(':')[0])) errs.push(`${q.id} : filière « ${f} » inconnue`);
      if (['2de', '1re', 'Tle'].includes(q.classe) && !q.parcours?.length) errs.push(`${q.id} : aucun parcours`);
      for (const f of q.parcours ?? []) if (!/^[A-Za-z0-9-]+:\d{4}-(\d{4})?$/.test(f) || !parcours.has(f.split(':')[0])) errs.push(`${q.id} : parcours « ${f} » inconnu`);
      if (!classes.has(q.classe)) errs.push(`${q.id} : classe « ${q.classe} » inconnue`);
      if (!matieres.has(q.matiere)) errs.push(`${q.id} : matière « ${q.matiere} » inconnue`);
      if (!q.chapitre || !q.notion) errs.push(`${q.id} : chapitre ou notion manquant`);
    }
    errors += errs.length;
    console.log(`${errs.length ? '✗' : '✓'} scolaire ${p.fichier} : ${r.valid.length} questions`); errs.slice(0, 10).forEach(e => console.log('   ' + e));
  }
}
console.log('\nThème                 niv.1  niv.2  niv.3  total');
for (const [t, [a, b, c]] of Object.entries(table).sort()) console.log(`${t.padEnd(20)} ${String(a).padStart(6)} ${String(b).padStart(6)} ${String(c).padStart(6)} ${String(a + b + c).padStart(6)}`);
console.log(`\nTotal : ${ids.size} questions de soirée, ${nSchool} scolaires · ${errors} erreur(s)`);
process.exit(errors ? 1 : 0);
