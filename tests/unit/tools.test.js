// Tests de la chaîne d'import (Node uniquement). Les exemples ci-dessous imitent des structures plausibles ;
// ils ne remplacent pas un essai sur les vrais fichiers des sources.
import { parseSchoolIndex, buildSchoolBank, isSchoolQuestion, analyzeCash, placeOf, CASH_FORMAT } from '../../js/questions/school.js';
import { pool, periodsOf } from '../../js/questions/bank.js';
import { analyzeData } from '../../js/questions/validator.js';
import { test, assert } from '../harness.js';
import { extractRaw, resolveAnswer, convert, levelFrom, themeFor } from '../../tools/import/import.mjs';
import { qualityCheck } from '../../tools/import/filters.mjs';
import { inferTypeReponse } from '../../js/questions/typeReponse.js';

const oqdbLike = {
  'fournisseur': 'Exemple', 'licence': 'CC BY-SA', 'rédacteur': 'Auteur',
  'catégorie-nom-slogan': { fr: { 'catégorie': 'Géographie', nom: 'Capitales', slogan: '' } },
  quizz: { fr: {
    'débutant': [{ id: 1, question: 'Quelle ville est la capitale du Portugal ?', propositions: ['Porto', 'Lisbonne', 'Faro', 'Braga'], 'réponse': 'Lisbonne', anecdote: 'Lisbonne se situe sur l’estuaire du Tage.' }],
    'confirmé': [{ id: 2, question: 'Quelle ville est la capitale de l’Australie ?', propositions: ['Sydney', 'Canberra', 'Melbourne', 'Perth'], 'réponse': 'Canberra', anecdote: 'Canberra a été construite pour départager Sydney et Melbourne.' }],
    'expert': [{ id: 3, question: 'Quelle question invalide ?', propositions: ['A', 'B', 'C', 'D'], 'réponse': 'Z', anecdote: '' }],
  } },
};

const qultureLike = { questions: [
  { question: 'Combien de cordes compte un violon classique ?', choices: ['Trois', 'Quatre', 'Cinq', 'Six'], answer: 1, explanation: 'Sol, ré, la, mi.', category: 'Musique', difficulty: 'facile', sources: ['https://fr.wikipedia.org/wiki/Violon'], verified_at: '2026-08-26T10:00:00Z' },
] };

test('import : questions trouvées dans une structure imbriquée, niveau hérité de la clé', () => {
  const raws = extractRaw(oqdbLike, 'a.json');
  assert.equal(raws.length, 3);
  assert.deepEqual(raws.map(r => r.level), [1, 2, 3]);
  assert.equal(raws[0].category, 'Géographie');
});

test('import : réponse retrouvée par son texte, par index ou par lettre', () => {
  assert.equal(resolveAnswer({ choices: ['a', 'b', 'c', 'd'], answer: 'C' }).solution, 2);
  assert.equal(resolveAnswer({ choices: ['Porto', 'Lisbonne', 'x', 'y'], answer: ' lisbonne ' }).solution, 1);
  assert.equal(resolveAnswer({ choices: ['a', 'b', 'c', 'd'], answer: 3 }).solution, 3);
  const r = resolveAnswer({ choices: ['a', 'b', 'c'], answer: 'd' });
  assert.equal(r.choices.length, 4); assert.equal(r.solution, 3);
  assert.equal(resolveAnswer({ choices: ['a', 'b', 'c', 'd'], answer: 'z' }), null);
});

test('import : conversion complète, question invalide écartée, thème et type déduits', () => {
  const raws = [...extractRaw(oqdbLike, 'a.json'), ...extractRaw(qultureLike, 'b.json')];
  const { questions, rejected } = convert(raws, { source: 'test', importYear: 2026 });
  assert.equal(questions.length, 3);
  assert.equal(rejected.length, 1);
  assert.ok(questions.every(q => q.theme === 'histoire-geo' || q.theme === 'musique'));
  assert.equal(questions.find(q => /Portugal/.test(q.question)).typeReponse, 'lieu');
  assert.equal(questions.find(q => /violon/.test(q.question)).typeReponse, 'nombre');
  assert.equal(questions.find(q => /violon/.test(q.question)).verifieLe, '2026-08-26');
});

test('niveaux : débutant/confirmé/expert, facile/moyen/difficile, échelle sur 5', () => {
  assert.deepEqual(['débutant', 'confirmé', 'expert', 'Facile', 'moyen', 'Difficile', '1 / 5', '3 / 5', '5 / 5'].map(levelFrom), [1, 2, 3, 1, 2, 3, 1, 2, 3]);
});

test('thèmes : catégories connues et inconnues', () => {
  assert.equal(themeFor('Cinéma').theme, 'films');
  assert.equal(themeFor('Séries TV').theme, 'series-tv');
  assert.ok(!themeFor('Brocante').mapped);
});

test('filtres : mots datés et années récentes signalés, « toutes ces réponses » écarté', () => {
  const q = { question: 'Qui est actuellement le capitaine de l’équipe ?', choix: ['A', 'B', 'C', 'D'], solution: 0, explication: 'Une explication.' };
  assert.equal(qualityCheck(q).action, 'flag');
  assert.equal(qualityCheck({ ...q, question: 'Quel film est sorti en 2025 au cinéma ?' }, { importYear: 2026 }).action, 'flag');
  assert.equal(qualityCheck({ ...q, question: 'Laquelle est juste parmi celles-ci ?', choix: ['A', 'B', 'C', 'Toutes ces réponses'] }).action, 'reject');
});

test('type de réponse : date, personne, titre', () => {
  assert.equal(inferTypeReponse('En quelle année a eu lieu la prise de la Bastille ?', '1789'), 'date');
  assert.equal(inferTypeReponse('Qui a peint La Joconde ?', 'Léonard de Vinci'), 'personne');
  assert.equal(inferTypeReponse('Quel film a remporté la Palme d’or ?', 'X'), 'titre');
});

test('rc.13 · mythologies et religions : 20 sous-thèmes de 60, rangés, équilibrés, sources citées', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8'));
  const qs = read('quiz-party/culture-generale.json').questions.filter(q => /^qp-f1[67]-/.test(q.id));
  assert.equal(qs.length, 1200);
  const cats = read('categories.json');
  const bySt = new Map();
  for (const q of qs) bySt.set(q.sousTheme, [...(bySt.get(q.sousTheme) ?? []), q]);
  assert.equal(bySt.size, 20);
  for (const [st, list] of bySt) {
    assert.equal(cats.categories.filter(c => c.theme === 'culture-generale' && c.sousThemes.includes(st)).length, 1, `${st} : une seule catégorie`);
    const qcm = list.filter(q => q.type === 'qcm'), vf = list.filter(q => q.type === 'vf');
    assert.equal(qcm.length, 50); assert.equal(vf.length, 10);
    assert.equal(vf.filter(q => q.solution).length, 5, `${st} : autant de vrai que de faux`);
    assert.equal(qcm.filter(q => q.expert).length, 20);
    for (let i = 0; i < 4; i++) assert.ok(qcm.filter(q => q.solution === i).length >= 12, `${st} : bonnes réponses réparties`);
    assert.ok(list.every(q => /^https:\/\/fr\.wikipedia\.org\/wiki\/\S+$/.test(q.source)), `${st} : page citée`);
  }
  const byId = new Map(qs.map(q => [q.id, q]));
  const tx = read('themes-transversaux.json').collections.filter(c => /^tx-[cd]-/.test(c.id));
  assert.equal(tx.length, 22);
  for (const c of tx) { assert.ok(c.qcm >= 27, `${c.label} : ${c.qcm}`); assert.ok(c.questions.every(i => !byId.get(i)?.expert), c.label); }
});

test('rc.14 · lots A et B : 43 sous-thèmes rangés, équilibrés, sources citées, 9 thèmes en phrases', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8'));
  const all = ['culture-generale', 'histoire-geo', 'sciences-nature', 'series-tv', 'sport', 'films', 'musique', 'insolite'].flatMap(t => read(`quiz-party/${t}.json`).questions);
  const qs = all.filter(q => /^qp-f1[89]-/.test(q.id));
  assert.equal(qs.length, 1300);
  assert.equal(new Set(qs.map(q => q.id)).size, 1300);
  const cats = read('categories.json'), bySlug = new Map();
  for (const q of qs) { const s = q.id.replace(/-\d+$/, ''); bySlug.set(s, [...(bySlug.get(s) ?? []), q]); }
  assert.equal(bySlug.size, 43);
  for (const [slug, list] of bySlug) {
    const { theme, sousTheme } = list[0];
    assert.ok(list.every(q => q.theme === theme && q.sousTheme === sousTheme), slug);
    assert.equal(cats.categories.filter(c => c.theme === theme && c.sousThemes.includes(sousTheme)).length, 1, `${slug} : une seule catégorie`);
    const qcm = list.filter(q => q.type === 'qcm'), vf = list.filter(q => q.type === 'vf');
    if (vf.length) { assert.equal(vf.length, 40); assert.equal(vf.filter(q => q.solution).length, 20); } else {
      assert.equal(qcm.length, 30);
      for (let n = 1; n <= 3; n++) assert.equal(qcm.filter(q => q.niveau === n).length, 10, `${slug} niveau ${n}`);
      for (let i = 0; i < 4; i++) assert.ok(qcm.filter(q => q.solution === i).length >= 7, `${slug} : bonnes réponses réparties`);
    }
    assert.ok(list.every(q => /^https:\/\/fr\.wikipedia\.org\/wiki\/\S+$/.test(q.source)), `${slug} : page citée`);
  }
  assert.ok(cats.categories.length >= 159);
  const tx = read('themes-transversaux.json').collections.filter(c => /^tx-e-/.test(c.id));
  assert.equal(tx.length, 9);
  for (const c of tx) assert.ok(c.qcm >= 27, `${c.label} : ${c.qcm}`);
});

test('rc.15 · lots C, D et E : 18 sous-thèmes rangés, équilibrés, sources citées', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8'));
  const qs = read('quiz-party/culture-generale.json').questions.filter(q => /^qp-f2[012]-/.test(q.id));
  assert.equal(qs.length, 930);
  assert.equal(new Set(qs.map(q => q.id)).size, 930);
  const cats = read('categories.json'), bySt = new Map();
  for (const q of qs) bySt.set(q.sousTheme, [...(bySt.get(q.sousTheme) ?? []), q]);
  assert.equal(bySt.size, 18);
  for (const [st, list] of bySt) {
    assert.equal(cats.categories.filter(c => c.theme === 'culture-generale' && c.sousThemes.includes(st)).length, 1, `${st} : une seule catégorie`);
    const qcm = list.filter(q => q.type === 'qcm'), vf = list.filter(q => q.type === 'vf'), long = vf.length > 0;
    assert.equal(qcm.length, long ? 50 : 30, st); assert.equal(vf.length, long ? 10 : 0, st);
    assert.equal(vf.filter(q => q.solution).length, long ? 5 : 0, `${st} : autant de vrai que de faux`);
    assert.equal(qcm.filter(q => q.expert).length, long ? 20 : 0, st);
    for (let i = 0; i < 4; i++) assert.ok(qcm.filter(q => q.solution === i).length >= (long ? 12 : 7), `${st} : bonnes réponses réparties`);
    assert.ok(list.every(q => /^https:\/\/fr\.wikipedia\.org\/wiki\/\S+$/.test(q.source)), `${st} : page citée`);
  }
  assert.equal(cats.categories.length, 181);
});

test('rc.16 · banque corrigée : questions 2026, Nobel de la paix, énoncés corrigés', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8')).questions;
  const all = ['wikipedia/sport', 'wikipedia/musique', 'nobel/histoire-geo', 'openquizzdb/films', 'quiz-party/sport'].flatMap(p => read(`${p}.json`));
  const by = new Map(all.map(q => [q.id, q])), rep = (id) => { const q = by.get(id); return q.choix[q.solution]; };
  assert.equal(rep('qp-culture-tour-2026'), 'Tadej Pogačar');
  assert.equal(rep('qp-culture-giro-2026'), 'Jonas Vingegaard');
  assert.equal(rep('qp-culture-vuelta-2026'), 'Enric Mas');
  assert.equal(rep('qp-palmares-rg-2026'), 'Alexander Zverev');
  assert.equal(rep('qp-palmares-rgf-2026'), 'Mirra Andreeva');
  assert.equal(rep('qp-palmares-wc-2026'), 'Espagne');
  assert.equal(rep('qp-palmares-euro-2026'), 'Bulgarie');
  const nobel = all.filter(q => q.id.startsWith('qp-nobel-pea-'));
  assert.equal(nobel.length, 107);
  assert.ok(nobel.every(q => !/ en \d{4}/.test((q.question ?? q.affirmation) + q.explication)));
  assert.equal(rep('qp-f14-sport-badminton-tennis-table-01-13'), '15');
  assert.ok(rep("qp-oqh-250-3").startsWith("3 millions"));
});

test('Scolaire · fichiers livrés : 3e, lycée et prépa, séparés de la banque de soirée', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/${p}`, import.meta.url), 'utf8'));
  const idx = read('scolaire/index.json'), packs = idx.paquets.map(p => read(`scolaire/${p.fichier}`)).map(d => (d.format === CASH_FORMAT ? analyzeCash(d) : analyzeData(d)));
  assert.ok(packs.every(p => p.ok && !p.errors.length));
  const all = packs.map(p => ({ pack: p.pack, questions: p.valid })), b = buildSchoolBank(all, parseSchoolIndex(idx)), cash = buildSchoolBank(all, parseSchoolIndex(idx), { cash: true });
  assert.equal(b.size, 3648); assert.equal(cash.size, 3893, '840 questions cash et 3 053 QCM jouables sans leurs choix'); assert.equal(idx.classes.length, 8);
  assert.equal(b.qcm.filter(q => q.image && q.classe === '3e').length, 28);
  const [troisieme, seconde, premiere, terminale, prepa] = b.school.classes.filter(c => c.n);
  assert.equal(troisieme.matieres.map(m => `${m.id}:${m.n}`).join(), 'maths:78,francais:60,histoire-geo:60,svt:60,physique-chimie:70,technologie:60');
  for (const m of troisieme.matieres) for (const n of [1, 2, 3]) assert.equal(b.qcm.filter(q => q.classe === '3e' && q.matiere === m.id && q.niveau === n && !q.image).length, 20, `${m.id}, niveau ${n}`);
  assert.equal(prepa.id, 'prepa'); assert.equal(prepa.n, 1700); assert.deepEqual([seconde.n, premiere.n, terminale.n], [420, 660, 480]); assert.equal(prepa.filieres.length, 9);
  for (const [bank, min] of [[b, 10], [cash, 9]]) for (const f of bank.school.classes.find(c => c.id === 'prepa').filieres) for (const m of f.matieres) for (const n of [1, 2, 3])
    assert.ok(pool(bank, `sc:prepa~${f.id}/${m.id}`, n, new Set()).length >= min, `${f.id}, ${m.id}, niveau ${n} : au moins ${min} questions`);
  // Lycée : chaque parcours actuel a au moins 10 QCM et 10 questions cash par niveau et par matière qui lui est propre.
  for (const [bank, min] of [[b, 10], [cash, 10]]) for (const c of bank.school.classes) for (const p of c.parcours.filter(x => ['commun', 'specialite', 'option'].includes(x.type) && x.id !== 'Tle-opt-maths-comp')) for (const m of placeOf(bank, c.id, [p.id]).matieres.filter(x => !(p.id === 'Tle-spe-si' && x.id === 'physique-chimie'))) for (const n of [1, 2, 3])
    assert.ok(pool(bank, `sc:${c.id}~${p.id}/${m.id}`, n, new Set()).length >= min, `${p.id}, ${m.id}, niveau ${n} : ${pool(bank, `sc:${c.id}~${p.id}/${m.id}`, n, new Set()).length}`);
  const known = new Set([...idx.parcours, ...idx.filieres].map(p => p.id));
  for (const q of [...b.byId.values(), ...cash.byId.values()]) for (const p of periodsOf(q) ?? []) assert.ok(known.has(p.code) && p.a <= p.b, `${q.id} : ${p.code}`);
  assert.deepEqual(prepa.filieres.find(f => f.id === 'BCPST2').matieres.map(m => m.id), ['maths', 'svt', 'physique-chimie'], 'BCPST 2e année : pas d’informatique');
  assert.ok(b.qcm.every(q => q.chapitre && q.notion && q.programme && q.explication));
  const evening = read('questions/index.json').paquets.flatMap(p => read(`questions/${p.fichier}`).questions);
  assert.equal(evening.length, 26283);
  assert.ok(evening.every(q => !isSchoolQuestion(q) && !(q.tags ?? []).includes('scolaire')), 'aucune question scolaire en soirée');
  const ids = new Set(evening.map(q => q.id));
  assert.ok(b.qcm.every(q => !ids.has(q.id)));
});

test('rc.19 · 810 questions ajoutées : 24 sous-thèmes rangés chacun dans une seule catégorie', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8'));
  const qs = ['films', 'culture-generale', 'series-tv', 'sciences-nature'].flatMap(t => read(`quiz-party/${t}.json`).questions).filter(q => /^qp-f(32|33|36|39)-/.test(q.id));
  assert.equal(qs.length, 810);
  const cats = read('categories.json').categories, st = new Set(qs.map(q => `${q.theme}::${q.sousTheme}`));
  assert.equal(st.size, 24);
  for (const k of st) assert.equal(cats.filter(c => c.sousThemes.some(s => `${c.theme}::${s}` === k)).length, 1, k);
  const myth = read('themes-transversaux.json').collections.find(c => c.label === 'Dieux et héros des mythologies');
  assert.ok(!qs.some(q => myth.questions.includes(q.id)), 'Hercule Poirot n’est pas un héros grec');
});

test('rc.21 · 810 questions de films et séries : 24 sous-thèmes rangés, équilibrés, sources citées', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8'));
  const qs = ['films', 'series-tv'].flatMap(t => read(`quiz-party/${t}.json`).questions).filter(q => /^qp-f3[4578]-/.test(q.id));
  assert.equal(qs.length, 810);
  assert.equal(new Set(qs.map(q => q.id)).size, 810);
  const cats = read('categories.json').categories, bySt = new Map();
  for (const q of qs) { const k = `${q.theme}::${q.sousTheme}`; bySt.set(k, [...(bySt.get(k) ?? []), q]); }
  assert.equal(bySt.size, 24);
  for (const [k, list] of bySt) {
    assert.equal(cats.filter(c => c.sousThemes.some(s => `${c.theme}::${s}` === k)).length, 1, `${k} : une seule catégorie`);
    const qcm = list.filter(q => q.type === 'qcm'), vf = list.filter(q => q.type === 'vf'), long = vf.length > 0;
    assert.equal(qcm.length, long ? 50 : 30, k); assert.equal(vf.length, long ? 10 : 0, k);
    assert.equal(vf.filter(q => q.solution).length, long ? 5 : 0, `${k} : autant de vrai que de faux`);
    assert.equal(qcm.filter(q => q.expert).length, long ? 20 : 0, k);
    for (let i = 0; i < 4; i++) assert.ok(qcm.filter(q => q.solution === i).length >= (long ? 12 : 7), `${k} : bonnes réponses réparties`);
    assert.ok(list.every(q => /^https:\/\/fr\.wikipedia\.org\/wiki\/\S+$/.test(q.source)), `${k} : page citée`);
  }
  // Un sous-thème de fiction n’entre dans un thème transversal que s’il est cité en entier, jamais par mot-clé.
  const tx = read('themes-transversaux.json').collections;
  for (const c of tx) { const inside = new Set(c.questions); for (const [k, list] of bySt) { const n = list.filter(q => inside.has(q.id)).length; assert.ok(n === 0 || n === list.length, `${c.label} : ${k}`); } }
});

test('rc.22 · 540 questions de livres et de maths : 18 sous-thèmes rangés, équilibrés, sources citées', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8'));
  const qs = ['culture-generale', 'sciences-nature'].flatMap(t => read(`quiz-party/${t}.json`).questions).filter(q => /^qp-f(30|31|40)-/.test(q.id));
  assert.equal(qs.length, 540);
  assert.equal(new Set(qs.map(q => q.id)).size, 540);
  const cats = read('categories.json').categories, bySt = new Map();
  for (const q of qs) { const k = `${q.theme}::${q.sousTheme}`; bySt.set(k, [...(bySt.get(k) ?? []), q]); }
  assert.equal(bySt.size, 18);
  for (const [k, list] of bySt) {
    assert.equal(cats.filter(c => c.sousThemes.some(s => `${c.theme}::${s}` === k)).length, 1, `${k} : une seule catégorie`);
    assert.equal(list.length, 30, k); assert.ok(list.every(q => q.type === 'qcm'), k);
    for (const n of [1, 2, 3]) assert.equal(list.filter(q => q.niveau === n).length, 10, `${k}, niveau ${n}`);
    for (let i = 0; i < 4; i++) assert.ok(list.filter(q => q.solution === i).length >= 7, `${k} : bonnes réponses réparties`);
    assert.ok(list.every(q => /^https:\/\/fr\.wikipedia\.org\/wiki\/\S+$/.test(q.source)), `${k} : page citée`);
  }
  const tx = read('themes-transversaux.json').collections;
  for (const c of tx) { const inside = new Set(c.questions); for (const [k, list] of bySt) { const n = list.filter(q => inside.has(q.id)).length; assert.ok(n === 0 || n === list.length, `${c.label} : ${k}`); } }
});

test('rc.22 · sélections toutes prêtes : ni film ni série dans « Savoirs » et « Sciences pointues », totaux des catégories exacts', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../data/questions/${p}`, import.meta.url), 'utf8'));
  const cats = read('categories.json'), ids = new Set(cats.categories.map(c => c.id));
  for (const p of cats.presets) { assert.ok(p.off.every(id => ids.has(id)), p.id); assert.equal(new Set(p.off).size, p.off.length, p.id); }
  for (const id of ['savoirs', 'sciences-pointues']) {
    const off = new Set(cats.presets.find(p => p.id === id).off);
    assert.deepEqual(cats.categories.filter(c => ['films', 'series-tv'].includes(c.theme) && !off.has(c.id)).map(c => c.id), [], id);
  }
  const all = read('index.json').paquets.flatMap(p => read(p.fichier.replace('./', '')).questions), n = new Map();
  for (const q of all) { const k = `${q.theme}::${q.sousTheme}`; n.set(k, (n.get(k) ?? 0) + 1); }
  for (const c of cats.categories) assert.equal(c.total, c.sousThemes.reduce((t, s) => t + (n.get(`${c.theme}::${s}`) ?? 0), 0), c.id);
});

test('rc.23 · affichage PC : fichiers présents hors ligne, dans la page et dans la version autonome ; styles limités au réglage', async () => {
  const fs = await import('node:fs');
  const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
  assert.ok(read('sw.js').includes("'./js/modes/scolaireCash.js'") && read('sw.js').includes("'./css/desktop.css'") && read('sw.js').includes("'./js/ui/desktop.js'"));
  assert.ok(read('index.html').includes('./css/desktop.css') && read('tools/build-standalone.mjs').includes("'css/desktop.css'"));
  const wide = read('css/desktop.css').split('@media screen and (min-width: 900px) {')[1];
  for (const l of wide.split('\n').filter(x => x.includes('{') && !x.trim().startsWith('/*'))) assert.ok(/^\s*(html\.pc|\.pc-switch)/.test(l), l);
});

test('rc.29 · images livrées : chaque question a son dessin ou attend une photo listée, sans indice dans les identifiants', async () => {
  const fs = await import('node:fs');
  const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
  const img = read('data/images/vecteurs.json').images, photos = read('data/images/photos.json').images;
  const lieux = JSON.parse(fs.readFileSync(new URL('../../tools/photos/lieux.js', import.meta.url), 'utf8').replace(/^[\s\S]*?window\.LIEUX = /, '').replace(/;\s*$/, ''));
  const wanted = new Set(lieux.map(l => l.id));
  const qs = ['data/questions/images/histoire-geo.json', 'data/questions/images/sciences-nature.json', 'data/questions/images/culture-generale.json', 'data/scolaire/images.json'].flatMap(f => read(f).questions);
  assert.equal(qs.length, 518); assert.equal(wanted.size, 94);
  const used = new Set();
  for (const q of qs) {
    assert.ok(img[q.image] || wanted.has(q.image), `${q.id} : image ${q.image} absente`); used.add(q.image);
    // Un mot de la réponse dans l'énoncé n'est un indice que si aucun leurre ne le contient aussi.
    const words = (t) => t.toLowerCase().split(/[^a-zà-ÿœ]+/).filter(w => w.length > 4), decoys = new Set(q.choix.filter((_, i) => i !== q.solution).flatMap(words));
    for (const w of words(q.choix[q.solution])) assert.ok(!q.id.includes(w) && (decoys.has(w) || !words(q.question).includes(w)), `${q.id} : « ${w} » donne la réponse (${q.question} → ${q.choix[q.solution]})`);
  }
  for (const [id, v] of Object.entries(img)) {
    assert.ok(used.has(id), `dessin inutilisé : ${id}`);
    assert.ok(!/<script|<foreignObject|href="http|\bon\w+=/i.test(v.svg), `dessin suspect : ${id}`);
  }
  for (const [id, p] of Object.entries(photos)) assert.ok(wanted.has(id) && p.licence && fs.existsSync(new URL(`../../data/images/photos/${p.fichier}`, import.meta.url)), `photo ${id}`);
});
