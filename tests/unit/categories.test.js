// Catégories fines, banc de validation (v1.0.0-rc.1) : filtres, préréglages, moteur du salon, borne statistique.
import { test, assert } from '../harness.js';
import { parseCategories, categoryOf, categoriesOf, offFilter, activePreset, toggleCategory, setTheme, expandThemes, catKey, colKey, setCollection, activeCollection, presetOff, countByCategory, stKey, focusOf, toggleFocus, clearFocus, countBySousTheme, EXPERT_KEY } from '../../js/questions/categories.js';
import { createBanc, handleBanc, viewForBanc } from '../../js/live/banc-engine.js';
import { upperBound, binomCdf } from '../../js/dev/binom.js';

const RAW = {
  format: 'quiz-party/categories', formatVersion: 1,
  categories: [
    { id: 'a', label: 'A', icon: 'a', theme: 'films', palmares: false, sousThemes: ['Westerns', 'James Bond'] },
    { id: 'b', label: 'B', icon: 'b', theme: 'films', palmares: true, sousThemes: ['Oscars'] },
    { id: 'c', label: 'C', icon: 'c', theme: 'sport', palmares: false, sousThemes: ['Rugby'] },
  ],
  presets: [{ id: 'tout', label: 'Tout', off: [] }, { id: 'gp', label: 'Grand public', off: ['b', 'zzz'] }],
};
const Q = (theme, sousTheme) => ({ id: `${theme}-${sousTheme}`, theme, sousTheme, type: 'qcm' });

test('catégories : lecture, catégorie d’une question, préréglage nettoyé', () => {
  const c = parseCategories(RAW);
  assert.equal(categoryOf(c, Q('films', 'Westerns')), 'a');
  assert.equal(categoryOf(c, Q('films', 'Inconnu')), null);
  assert.deepEqual(c.presets[1].off, ['b'], 'catégorie inconnue retirée du préréglage');
  assert.equal(parseCategories({ format: 'autre' }), null);
  assert.equal(parseCategories(null), null);
});

test('partie ciblée : seuls les sous-thèmes choisis, catégories et collection ignorées, thèmes et expert respectés', () => {
  const c = parseCategories(RAW);
  const k = stKey('films', 'Oscars');
  // La catégorie b (Oscars) est désactivée, mais la partie ciblée l'emporte.
  const off = offFilter(c, [catKey('b'), k]);
  assert.ok(!off(Q('films', 'Oscars')), 'sous-thème ciblé jouable même si sa catégorie est éteinte');
  assert.ok(off(Q('films', 'Westerns')), 'autre sous-thème exclu');
  assert.ok(off(Q('sport', 'Rugby')));
  assert.ok(off({ id: 'x', theme: 'films', type: 'vf' }), 'question sans sous-thème exclue');
  assert.ok(offFilter(c, ['films', k])(Q('films', 'Oscars')), 'thème entier exclu : reste exclu');
  const ex = { ...Q('films', 'Oscars'), expert: 4 };
  assert.ok(offFilter(c, [k])(ex), 'expert exclu sans l’option');
  assert.ok(!offFilter(c, [k, EXPERT_KEY])(ex), 'expert tiré avec l’option');
  // Bascules : choisir un sous-thème retire la collection ; préréglage et collection annulent la partie ciblée.
  assert.deepEqual(toggleFocus([colKey('noel'), EXPERT_KEY], 'films', 'Oscars'), [EXPERT_KEY, k]);
  assert.deepEqual(toggleFocus([k], 'films', 'Oscars'), []);
  assert.deepEqual(clearFocus([k, catKey('a'), EXPERT_KEY]), [catKey('a'), EXPERT_KEY]);
  assert.deepEqual(setCollection([k, EXPERT_KEY], 'noel'), [EXPERT_KEY, colKey('noel')]);
  assert.deepEqual(setCollection([k], null), [k], 'retirer une collection garde la partie ciblée');
  assert.deepEqual(presetOff(c.presets[1], [k, EXPERT_KEY]), [catKey('b'), EXPERT_KEY]);
  assert.equal(activePreset(c, [k]), null, 'partie ciblée : pas de préréglage affiché');
  assert.deepEqual(expandThemes(c, [k, 'sport']), [k, catKey('c')], 'les clés st: survivent au dépliage');
  assert.deepEqual([...focusOf([k, catKey('a')])], ['films::Oscars']);
  const bank = { byId: new Map([['1', Q('films', 'Oscars')], ['2', { ...Q('films', 'Oscars'), id: '2', expert: 5 }], ['3', Q('sport', 'Rugby')]]) };
  const n = countBySousTheme(bank, (q) => !!q.expert);
  assert.equal(n.get('films::Oscars'), 1); assert.equal(n.get('sport::Rugby'), 1);
});

test('catégories : filtre (thèmes entiers et catégories), bascules, préréglage actif', () => {
  const c = parseCategories(RAW);
  const off = offFilter(c, [catKey('b')]);
  assert.ok(off(Q('films', 'Oscars'))); assert.ok(!off(Q('films', 'Westerns'))); assert.ok(!off(Q('sport', 'Rugby')));
  assert.ok(offFilter(c, ['sport'])(Q('sport', 'Rugby')), 'thème entier exclu');
  assert.ok(!offFilter(null, [catKey('b')])(Q('films', 'Oscars')), 'sans fichier de catégories : rien n’est exclu par catégorie');
  assert.equal(activePreset(c, [catKey('b')]).id, 'gp');
  assert.equal(activePreset(c, []).id, 'tout');
  assert.equal(activePreset(c, ['sport']), null, 'thème entier : pas de préréglage');
  assert.deepEqual(expandThemes(c, ['films']), [catKey('a'), catKey('b')]);
  assert.deepEqual(toggleCategory(c, ['films'], 'a'), [catKey('b')], 'un thème exclu se déplie avant la bascule');
  assert.deepEqual(setTheme(c, [], 'films', false), [catKey('a'), catKey('b')]);
  assert.deepEqual(setTheme(c, [catKey('a'), catKey('c')], 'films', true), [catKey('c')]);
});

const RAW2 = { ...RAW, formatRevision: 2,
  secondaires: { 'films-Westerns': ['c', 'inconnue'], 'films-Oscars': ['b'] },
  collections: [{ id: 'noel', label: 'Noël', icon: '🎄', questions: ['films-Westerns', 'sport-Rugby'] }] };

test('catégories multiples (base v1.2.0) : une question reste jouable tant qu’une de ses catégories est active', () => {
  const c = parseCategories(RAW2);
  assert.deepEqual(categoriesOf(c, Q('films', 'Westerns')), ['a', 'c'], 'catégorie inconnue ignorée');
  assert.deepEqual(categoriesOf(c, Q('films', 'Oscars')), ['b'], 'doublon de la principale ignoré');
  assert.deepEqual(categoriesOf(c, Q('films', 'Inconnu')), []);
  assert.ok(!offFilter(c, [catKey('a')])(Q('films', 'Westerns')), 'encore active par « c »');
  assert.ok(offFilter(c, [catKey('a'), catKey('c')])(Q('films', 'Westerns')), 'toutes ses catégories désactivées');
  assert.ok(offFilter(c, ['films'])(Q('films', 'Westerns')), 'thème entier exclu : exclue malgré la secondaire');
  assert.ok(!offFilter(c, [catKey('a'), catKey('b'), catKey('c')])({ id: 'perso', theme: 'films', sousTheme: 'Ma soirée' }), 'paquet privé jamais exclu par catégorie');
  const bank = { byId: new Map([Q('films', 'Westerns'), Q('films', 'Oscars'), Q('sport', 'Rugby')].map(q => [q.id, q])) };
  const n = countByCategory(c, bank);
  assert.equal(n.get('c').qcm, 2, 'Rugby + Westerns en secondaire');
});

test('collections : restreignent le tirage, se combinent aux catégories et aux préréglages', () => {
  const c = parseCategories(RAW2);
  const off = setCollection([catKey('b')], 'noel');
  assert.equal(activeCollection(c, off).id, 'noel');
  const isOff = offFilter(c, off);
  assert.ok(!isOff(Q('films', 'Westerns'))); assert.ok(!isOff(Q('sport', 'Rugby')));
  assert.ok(isOff(Q('films', 'Oscars')), 'hors collection');
  assert.ok(offFilter(c, setCollection([catKey('a'), catKey('c')], 'noel'))(Q('films', 'Westerns')), 'dans la collection mais catégories désactivées');
  assert.equal(activePreset(c, off).id, 'gp', 'la collection ne masque pas le préréglage');
  assert.deepEqual(presetOff(c.presets[0], off), [colKey('noel')], 'un préréglage garde la collection');
  assert.deepEqual(toggleCategory(c, off, 'a'), [catKey('b'), colKey('noel'), catKey('a')]);
  assert.deepEqual(setCollection(off, null), [catKey('b')]);
  assert.equal(activeCollection(c, [colKey('disparue')]), null, 'collection inconnue : sans effet');
  assert.ok(!offFilter(c, [colKey('disparue')])(Q('films', 'Oscars')));
  const v1 = parseCategories(RAW);
  assert.deepEqual(categoriesOf(v1, Q('films', 'Westerns')), ['a'], 'fichier v1.1.0 : catégorie principale seule');
  assert.equal(v1.collections.length, 0);
});

test('banc : salon, sièges, la solution n’est jamais envoyée avant la correction', () => {
  let s = createBanc({ code: 'ABCD', units: [{ id: 'j1', name: 'Alice' }, { id: 'j2', name: 'Bruno' }], hostToken: 'H'.repeat(20), now: 0 });
  const H = { now: 1, token: 'H'.repeat(20) }, A = { now: 1, token: 'a'.repeat(20) }, B = { now: 1, token: 'b'.repeat(20) };
  assert.ok(handleBanc(s, { type: 'join', unit: 0 }, H).error, 'l’hôte ne prend pas de siège');
  s = handleBanc(s, { type: 'join', unit: 0 }, A).state;
  assert.ok(handleBanc(s, { type: 'join', unit: 0 }, B).error, 'siège pris');
  s = handleBanc(s, { type: 'join', unit: 1 }, B).state;
  assert.ok(handleBanc(s, { type: 'bq', key: 'q', text: 't', choices: ['x', 'y'] }, A).error, 'joueur ≠ hôte');
  s = handleBanc(s, { type: 'bq', key: 'q1', n: 1, total: 400, text: 'Q ?', choices: ['a', 'b', 'c', 'd'] }, H).state;
  s = handleBanc(s, { type: 'answer', key: 'q1', choice: 2 }, A).state;
  s = handleBanc(s, { type: 'answer', key: 'q1', choice: 1 }, B).state;
  assert.ok(handleBanc(s, { type: 'answer', key: 'q1', choice: 9 }, B).error, 'choix hors liste');
  const vA = viewForBanc(s, 0, 2, A.token);
  assert.equal(vA.solution, null); assert.deepEqual(vA.answers, { 0: 2 }); assert.deepEqual(vA.answered, [0, 1]);
  assert.deepEqual(viewForBanc(s, -1, 2, H.token).answers, { 0: 2, 1: 1 });
  s = handleBanc(s, { type: 'reveal', solution: 1 }, H).state;
  assert.equal(viewForBanc(s, 0, 3, A.token).solution, 1);
  assert.ok(handleBanc(s, { type: 'answer', key: 'q1', choice: 0 }, A).error, 'plus de réponse après la correction');
  s = handleBanc(s, { type: 'bq', key: 'q2', text: 'V/F', choices: ['Vrai', 'Faux'], vf: true }, H).state;
  assert.deepEqual(viewForBanc(s, 0, 4, A.token).answers, {});
  assert.ok(handleBanc(s, { type: 'answer', key: 'q1', choice: 0 }, A).error, 'ancienne question');
});

test('banc : borne de Clopper-Pearson et règle d’acceptation (12 rejets sur 400)', () => {
  assert.ok(Math.abs(upperBound(12, 400) - 0.0482) < 0.0005, `borne ${upperBound(12, 400)}`);
  assert.ok(upperBound(13, 400) > 0.05, '13 rejets : on ne garantit plus 5 %');
  assert.ok(Math.abs(upperBound(0, 400) - (1 - 0.05 ** (1 / 400))) < 1e-4, 'cas sans défaut');
  assert.ok(Math.abs(binomCdf(12, 400, 0.05) - 0.036) < 0.002, 'risque client ≈ 3,6 %');
  assert.equal(upperBound(0, 0), 1);
});

test('rc.5 · questions d’expert écartées sauf choix explicite, sans toucher au reste du réglage', async () => {
  const { setExpert, expertOn, EXPERT_KEY } = await import('../../js/questions/categories.js');
  const c = parseCategories(RAW);
  const exp = { ...Q('films', 'Westerns'), id: 'x-1', expert: 5 };
  assert.ok(offFilter(c, [])(exp), 'écartée par défaut');
  assert.ok(!offFilter(c, [])(Q('films', 'Westerns')));
  assert.ok(!offFilter(c, [EXPERT_KEY])(exp), 'tirée une fois activée');
  assert.ok(offFilter(c, [EXPERT_KEY, catKey('a')])(exp), 'catégorie désactivée : écartée malgré l’option');
  assert.ok(offFilter(null, [])(exp), 'sans fichier de catégories aussi');
  const on = setExpert([catKey('b')], true);
  assert.ok(expertOn(on));
  assert.equal(activePreset(c, on).id, 'gp', 'l’option ne masque pas le préréglage');
  assert.deepEqual(presetOff(c.presets[0], on), [EXPERT_KEY], 'un préréglage garde l’option');
  assert.ok(toggleCategory(c, on, 'a').includes(EXPERT_KEY));
  assert.ok(setCollection(on, 'noel').includes(EXPERT_KEY));
  assert.deepEqual(setExpert(on, false), [catKey('b')]);
  assert.ok(!offFilter(c, [EXPERT_KEY])({ ...Q('films', 'Westerns'), id: 'z' }), 'l’option n’est pas un thème exclu');
});
