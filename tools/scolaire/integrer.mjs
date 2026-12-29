// Intègre les lots de l'atelier (ajouts.json et cash.json) dans data/scolaire (v1.0.0-rc.31).
//   node tools/scolaire/integrer.mjs DOSSIER_DES_LOTS
// Chaque paquet est réécrit en entier à partir de ses lots : relancer la commande donne le même résultat. Pour ajouter un
// lot, l'inscrire dans PAQUETS. Le dossier contient un sous-dossier par lot (PA1, F1a…) et P0b/parcours-etendus.csv.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'data/scolaire');
const PAQUETS = [
  { id: '2de', nom: 'seconde', lots: ['F1a', 'F1b'] },
  { id: '1re', nom: 'première', lots: ['F2a', 'F2b', 'F2c'] },
  { id: 'tle', nom: 'terminale', lots: ['F3a', 'F3b'] },
  { id: 'prepa-anciens', nom: 'prépa, compléments des programmes de 2003 et 2013', lots: ['PA1', 'PA2'] },
];
// Matière des lots → matière du jeu.
const MATIERES = { histoire: 'histoire-geo' };
const DATE = '2026-12-27';

const src = process.argv[2];
if (!src) { console.error('Usage : node tools/scolaire/integrer.mjs DOSSIER_DES_LOTS'); process.exit(1); }
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
// Une question par ligne : fichiers plus petits, différences lisibles.
const write = (f, d) => fs.writeFileSync(path.join(OUT, f), `{\n"format": ${JSON.stringify(d.format)},\n"formatVersion": ${d.formatVersion},\n"paquet": ${JSON.stringify(d.paquet)},\n"questions": [\n${d.questions.map(q => JSON.stringify(q)).join(',\n')}\n]\n}\n`);
const fix = (q) => ({ ...q, matiere: MATIERES[q.matiere] ?? q.matiere });

const seen = new Set();
for (const p of PAQUETS) for (const cash of [false, true]) {
  const questions = p.lots.flatMap(l => read(path.join(src, l, cash ? 'cash.json' : 'ajouts.json')).questions.map(fix));
  for (const q of questions) { if (seen.has(q.id)) throw new Error(`identifiant en double : ${q.id}`); seen.add(q.id); }
  write(`${p.id}${cash ? '-cash' : ''}.json`, {
    format: cash ? 'quiz-party/cash' : 'quiz-party/questions', formatVersion: 1,
    paquet: { id: `quiz-party-scolaire-${p.id}${cash ? '-cash' : ''}`, nom: `${cash ? 'Scolaire Cash' : 'Scolaire'} · ${p.nom}`, langue: 'fr', version: '1.0.0', prive: false, licence: 'CC-BY-SA-4.0',
      attribution: 'Quiz Party, questions originales rédigées avec assistance IA et rattachées aux programmes officiels. Réponses résolues deux fois, à relire. https://creativecommons.org/licenses/by-sa/4.0/', sourceUrl: 'https://www.education.gouv.fr/', importeLe: DATE },
    questions });
  console.log(`${p.id}${cash ? ' (cash)' : ''} : ${questions.length}`);
}

// Anciennes périodes des questions de prépa P1 à P5, et trois explications raccourcies (P0b, confirmées en PA1).
const ext = new Map(fs.readFileSync(path.join(src, 'P0b/parcours-etendus.csv'), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1)
  .map(l => { const [slug, n, p] = l.split(';'); return [`qp-${slug}-${n}`, p.replace(/"/g, '').split(',')]; }));
const EXPLICATIONS = {
  'qp-sc-prepa-maths-cash-02-15': 'On divise la variance par le carré de l’écart, soit σ²/(2σ)².',
  'qp-sc-prepa-physique-02-21': 'L’intensité dans une bobine ne peut pas sauter d’une valeur à une autre. Sa chute très rapide crée une forte tension, car u = L di/dt.',
  'qp-sc-prepa-physique-05-29': 'Ce couple tend à l’aligner sur le champ, comme l’aiguille d’une boussole.',
};
let etendues = 0, reecrites = 0;
for (const f of ['prepa.json', 'prepa-cash.json']) {
  const d = read(path.join(OUT, f));
  for (const q of d.questions) {
    if (ext.has(q.id)) { q.filieres = [...new Set([...q.filieres, ...ext.get(q.id)])]; etendues++; ext.delete(q.id); }
    if (EXPLICATIONS[q.id]) { q.explication = EXPLICATIONS[q.id]; reecrites++; }
  }
  write(f, d);
}
if (ext.size) throw new Error(`questions à étendre introuvables : ${[...ext.keys()].slice(0, 5)}`);
console.log(`prépa : ${etendues} questions étendues, ${reecrites} explications`);
