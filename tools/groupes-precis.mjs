#!/usr/bin/env node
// Classement précis (v1.0.0-rc.11) : découpe les très grands sous-thèmes de palmarès (Patrimoine mondial, Nobel,
// grands tours cyclistes, prix littéraires…) en groupes plus fins, choisis d'un clic sous leur catégorie dans les
// Thèmes à la carte : « Sites UNESCO d'Europe », « Nobel de la paix avant 1945 », « Vainqueurs du Giro »…
// Règles déterministes (pays → continent, année de l'énoncé, nom de la course) ; aucune question modifiée.
// Sortie : data/questions/groupes-precis.json (format des collections, avec precis: true et parent = catégorie).
//   node tools/groupes-precis.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Q = path.join(ROOT, 'data/questions');
const idx = JSON.parse(fs.readFileSync(path.join(Q, 'index.json'), 'utf8'));
const all = new Map();
for (const p of idx.paquets) for (const q of JSON.parse(fs.readFileSync(path.join(Q, p.fichier), 'utf8')).questions) if (!all.has(q.id)) all.set(q.id, q);
const bank = [...all.values()];
const of = (st) => bank.filter(q => q.sousTheme === st);
const yearOf = (q) => { const m = String(q.question ?? q.affirmation ?? '').match(/\b(1[89]\d\d|20\d\d)\b/); return m ? +m[1] : null; };
const answer = (q) => q.type === 'qcm' ? q.choix[q.solution] : null;

const CONTINENT = {
  Europe: 'France, Allemagne, Italie, Espagne, Royaume-Uni, Grèce, Russie, Portugal, Tchéquie, Pologne, Suède, Pays-Bas, Belgique, Danemark, Bulgarie, Suisse, Roumanie, Croatie, Ukraine, Serbie, Norvège, Hongrie, Finlande, Autriche, Slovaquie, Lituanie, Biélorussie, Irlande, Slovénie, Monténégro, Malte, Lettonie, Islande, Bosnie-Herzégovine, Andorre, Albanie, Chypre, Estonie, Luxembourg, Macédoine du Nord, Moldavie, Saint-Marin, Vatican, État de la Cité du Vatican',
  'Moyen-Orient et Asie centrale': 'Iran, Turquie, Arabie saoudite, Ouzbékistan, Azerbaïdjan, Arménie, Émirats arabes unis, Oman, Kazakhstan, Géorgie, Afghanistan, Turkménistan, Tadjikistan, Bahreïn, Israël, Jordanie, Liban, Syrie, Irak, Yémen, Qatar, Kirghizistan, Palestine',
  'Asie et Pacifique': 'Chine, Inde, Japon, Corée du Sud, Viêt Nam, Vietnam, Sri Lanka, Thaïlande, Pakistan, Mongolie, Laos, Indonésie, Cambodge, Malaisie, Népal, Myanmar (Birmanie), Bangladesh, Philippines, Australie, Nouvelle-Zélande, Vanuatu, Fidji, Papouasie-Nouvelle-Guinée, Îles Marshall, Palaos, Kiribati, Îles Salomon, Corée du Nord, Bhoutan',
  Afrique: 'Maroc, Éthiopie, Tanzanie, Tunisie, Kenya, Afrique du Sud, Égypte, Sénégal, Mali, Libye, Algérie, Soudan, Maurice, Malawi, Burkina Faso, Zimbabwe, Tchad, Niger, Nigeria, Namibie, Ghana, Gambie, Gabon, Côte d’Ivoire, Cameroun, Bénin, Angola, Madagascar, Ouganda, Zambie, Botswana, Mozambique, Congo, Congo-Kinshasa, Congo-Brazzaville, République démocratique du Congo, Guinée, Guinée-Bissau, Sierra Leone, Rwanda, Mauritanie, Seychelles, Cap-Vert, Togo, Érythrée, Lesotho, République centrafricaine',
  Amériques: 'Mexique, Brésil, Canada, États-Unis, Pérou, Chili, Argentine, Uruguay, Guatemala, Colombie, Bolivie, Suriname, Nicaragua, Jamaïque, Cuba, Équateur, Salvador, Paraguay, Honduras, Haïti, Costa Rica, Barbade, Antigua-et-Barbuda, Panama, Belize, Venezuela, République dominicaine, Dominique, Sainte-Lucie, Saint-Christophe-et-Niévès',
};
const continentOf = new Map(Object.entries(CONTINENT).flatMap(([c, list]) => list.split(', ').map(n => [n, c])));
const unescoCountry = (q) => q.type === 'qcm' ? (q.question.startsWith('Quel pays') ? answer(q) : null) : (String(q.affirmation ?? '').match(/pays « ([^»]+) »/)?.[1] ?? null);

const groups = [];
const add = (g) => groups.push(g);
const ICON = { Europe: '🏰', 'Moyen-Orient et Asie centrale': '🕌', 'Asie et Pacifique': '🏯', Afrique: '🌍', Amériques: '🗽' };

// 1. Patrimoine mondial : par grande région, et les pays qui en ont assez.
for (const [st, parent, label] of [['Patrimoine mondial', 'hg-unesco', 'Sites UNESCO'], ['Patrimoine naturel', 'hg-unesco-nature', 'Merveilles naturelles UNESCO']]) {
  const qs = of(st);
  const unknown = new Set();
  // Peu de sites naturels au Moyen-Orient : ils rejoignent l'Afrique.
  const regionOf = (c) => { const r = continentOf.get(c); return parent === 'hg-unesco-nature' && r === 'Moyen-Orient et Asie centrale' ? 'Afrique' : r; };
  for (const reg of Object.keys(CONTINENT)) {
    const ids = qs.filter(q => { const c = unescoCountry(q); if (c && !continentOf.has(c)) unknown.add(c); return c && regionOf(c) === reg; }).map(q => q.id);
    const name = parent === 'hg-unesco-nature' && reg === 'Afrique' ? 'Afrique et Moyen-Orient' : reg;
    add({ id: `pr-${parent}-${slug(name)}`, parent, label: `${label} : ${name}`, icon: ICON[reg], ids });
  }
  if (unknown.size) console.warn(`pays sans continent (${st}) : ${[...unknown].join(', ')}`);
  const byCountry = new Map();
  for (const q of qs) { const c = unescoCountry(q); if (c && continentOf.has(c)) byCountry.set(c, [...(byCountry.get(c) ?? []), q.id]); }
  for (const [c, ids] of byCountry) add({ id: `pr-${parent}-pays-${slug(c)}`, parent, label: `${label} : ${c}`, icon: '📍', ids });
}

// 2. Palmarès datés : par époque.
const ERAS = [[0, 1944, 'avant 1945'], [1945, 1979, 'de 1945 à 1979'], [1980, 9999, 'depuis 1980']];
const DATED = [
  ['Nobel de la paix', 'hg-nobel', 'Nobel de la paix', '🕊️'], ['Nobel de chimie', 'sn-nobel', 'Nobel de chimie', '⚗️'],
  ['Nobel de médecine', 'sn-nobel', 'Nobel de médecine', '🩺'], ['Nobel de physique', 'sn-nobel', 'Nobel de physique', '⚛️'],
  ['Nobel de littérature', 'cg-prix', 'Nobel de littérature', '📜'], ['Prix littéraires', 'cg-prix', 'Prix Goncourt', '🏅'],
];
for (const [st, parent, label, icon] of DATED) for (const [a, b, name] of ERAS) {
  add({ id: `pr-${slug(st)}-${a}`, parent, label: `${label} ${name}`, icon, ids: of(st).filter(q => { const y = yearOf(q); return y && y >= a && y <= b; }).map(q => q.id) });
}

for (const [a, b, name] of [[0, 1979, 'avant 1980'], [1980, 9999, 'depuis 1980']]) {
  add({ id: `pr-oscars-${a}`, parent: 'fi-oscars', label: `Oscars du meilleur film ${name}`, icon: '🎬', ids: of('Oscars du meilleur film').filter(q => { const y = yearOf(q); return y && y >= a && y <= b; }).map(q => q.id) });
}

// 3. Grands tours cyclistes : par course, puis par époque.
for (const [re, name, icon] of [[/Tour de France/, 'du Tour de France', '💛'], [/Giro/, 'du Giro', '🩷'], [/Vuelta/, 'de la Vuelta', '❤️']]) {
  add({ id: `pr-velo-${slug(name)}`, parent: 'sp-velo-palmares', label: `Vainqueurs ${name}`, icon, ids: of('Cyclisme sur route').filter(q => re.test(q.question ?? q.affirmation ?? '')).map(q => q.id) });
}
for (const [a, b, name] of [[0, 1959, 'avant 1960'], [1960, 1989, 'de 1960 à 1989'], [1990, 9999, 'depuis 1990']]) {
  add({ id: `pr-velo-${a}`, parent: 'sp-velo-palmares', label: `Grands tours ${name}`, icon: '🚴', ids: of('Cyclisme sur route').filter(q => { const y = yearOf(q); return y && y >= a && y <= b; }).map(q => q.id) });
}

const MIN = 27;
const qcmCount = (ids) => ids.filter(id => { const q = all.get(id); return q.type === 'qcm' && !q.expert; }).length;
const kept = groups.filter(g => qcmCount(g.ids) >= MIN).map(g => ({ ...g, qcm: qcmCount(g.ids) }));
for (const g of kept) console.log(`✓ ${g.label.padEnd(55)} ${g.qcm}`);
const out = kept.map(g => ({ id: g.id, label: g.label, icon: g.icon, description: '', precis: true, parent: g.parent, total: g.ids.length, qcm: g.qcm, questions: [...new Set(g.ids)].sort() }));
fs.writeFileSync(path.join(Q, 'groupes-precis.json'), JSON.stringify({ format: 'quiz-party/collections', formatVersion: 1, aide: 'Produit par tools/groupes-precis.mjs : ne pas modifier à la main.', collections: out }, null, 1) + '\n');
console.log(`\n${out.length}/${groups.length} groupes gardés (≥ ${MIN} QCM) → data/questions/groupes-precis.json`);

function slug(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
