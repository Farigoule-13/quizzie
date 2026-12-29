// Mode Scolaire (v1.0.0-rc.19) : banque séparée, choix de la classe et des matières, tirage, barème, départage, bilan.
import { test, assert } from '../harness.js';
import { apply, emptyState, replay, gameCreatedEvent, scores, turnPoints } from '../../js/core/engine.js';
import { optionsFor, THEME_FILTER_MODES } from '../../js/core/options.js';
import { buildBank, pool, groupSet, isSchoolKey, currentRentree, inPlace, parseSchoolKey } from '../../js/questions/bank.js';
import { planTours, reserveRound, reserveTiebreak } from '../../js/questions/draw.js';
import { pickProposals } from '../../js/questions/carte.js';
import { contextLabel } from '../../js/questions/context.js';
import { parseSchoolIndex, buildSchoolBank, schoolSettings, schoolStockOk, schoolMix, schoolThemeInfo, schoolReport, analyzeCash, rentreeLabel } from '../../js/questions/school.js';
import { matchExact } from '../../js/questions/answer.js';
import { validateQuestion } from '../../js/questions/validator.js';
import { units } from '../fixtures.js';

const INDEX = parseSchoolIndex({ format: 'quiz-party/scolaire', classes: [{ id: '6e', label: 'Sixième' }, { id: '4e', label: 'Quatrième' }, { id: '3e', label: 'Troisième', court: '3e' }],
  matieres: [{ id: 'maths', label: 'Mathématiques', icon: '📐' }, { id: 'svt', label: 'SVT', icon: '🧬' }, { id: 'histoire-geo', label: 'Histoire-géo', icon: '🗺️' }] });
function schoolPack(per = 10) {
  const questions = [];
  for (const [classe, mats] of [['3e', ['maths', 'histoire-geo', 'svt']], ['4e', ['maths']]]) for (const matiere of mats) for (const niveau of [1, 2, 3]) for (let i = 0; i < per; i++)
    questions.push({ id: `sc-${classe}-${matiere}-${niveau}-${i}`, type: 'qcm', theme: 'sciences-nature', niveau, classe, matiere, chapitre: 'Ch.', notion: 'N.', question: `Q ${classe} ${matiere} ${niveau}.${i} ?`, choix: ['A', 'B', 'C', 'D'], solution: i % 4, explication: 'Règle.' });
  return { pack: { id: 'sc' }, questions };
}
const bank = () => buildSchoolBank([schoolPack()], INDEX);

test('Scolaire · classes et matières disponibles, classe vide signalée, choix par défaut', () => {
  const b = bank();
  assert.deepEqual(b.school.classes.map(c => [c.id, c.n]), [['6e', 0], ['4e', 30], ['3e', 90]]);
  assert.deepEqual(b.school.classes[2].matieres.map(m => m.id), ['maths', 'svt', 'histoire-geo'], 'ordre du manifeste');
  const st = schoolSettings(b, {});
  assert.equal(st.classe, '4e', 'première classe qui a des questions'); assert.equal(st.how, 'mix');
  const s3 = schoolSettings(b, { classe: '3e', matieres: ['svt', 'inconnue'], how: 'vote' });
  assert.deepEqual(s3.keys, ['sc:3e/svt']); assert.equal(s3.how, 'mix', 'une seule matière : rien à voter');
  assert.equal(schoolSettings(b, { classe: '6e' }).classe, '4e', 'classe vide ignorée');
  assert.equal(schoolSettings(b, { classe: '3e', matieres: ['svt', 'maths'], how: 'vote' }).how, 'vote');
  assert.equal(schoolSettings(buildSchoolBank([], INDEX), {}).pick, null, 'aucune question : pas de partie');
  assert.equal(parseSchoolIndex({ format: 'autre' }), null);
});

test('Scolaire · une clé ne prend que sa classe et sa matière ; libellés', () => {
  const b = bank(), none = new Set();
  assert.equal(pool(b, 'sc:3e/maths', null, none).length, 30);
  assert.ok(pool(b, 'sc:3e/maths', 2, none).every(q => q.classe === '3e' && q.matiere === 'maths' && q.niveau === 2));
  const all = schoolSettings(b, { classe: '3e' }).keys;
  assert.equal(groupSet(b, schoolMix(all)).size, 90);
  assert.ok(isSchoolKey('sc:3e/maths') && isSchoolKey(schoolMix(all)) && !isSchoolKey('mix:col:a|st:b::c') && !isSchoolKey('films'));
  assert.equal(schoolThemeInfo(b, 'sc:3e/maths').label, 'Mathématiques');
  assert.equal(schoolThemeInfo(b, schoolMix(all)).label, '3e · toutes les matières');
  assert.equal(schoolThemeInfo(b, schoolMix(all.slice(0, 2))).label, '3e · 2 matières');
  assert.equal(contextLabel(null, { ...b.qcm[0], sousTheme: 'Maths de 3e' }), '', 'aucun chapitre affiché avant la réponse');
});

test('Scolaire · stock : mélange, vote par manche, grande tablée, niveau unique', () => {
  const b = bank(), ok = (raw, n, target, difficulty = 'melange', excluded = new Set()) => schoolStockOk(b, schoolSettings(b, { classe: '3e', ...raw }), { plan: planTours(n, target), difficulty, units: n, excluded });
  assert.ok(ok({}, 1, 20)); assert.ok(ok({}, 12, 30)); assert.ok(ok({ how: 'vote' }, 4, 30));
  assert.ok(!ok({ matieres: ['maths'] }, 12, 20), '12 joueurs, 10 questions par niveau : une seule matière ne suffit pas');
  assert.ok(ok({ matieres: ['maths'] }, 5, 30), '5 joueurs : 6 tours, deux par niveau');
  assert.ok(!ok({ matieres: ['maths'] }, 2, 20, 'facile'), '10 questions faciles, 20 demandées');
  assert.ok(!ok({}, 2, 20, 'melange', new Set(b.qcm.slice(0, 85).map(q => q.id))), 'questions déjà vues');
});

test('Scolaire · partie entière : aucune question hors choix, niveau égal par tour, points 1 · 2 · 3', () => {
  for (const [n, how, scale] of [[1, 'mix', null], [3, 'vote', null], [12, 'mix', [1, 1, 1]], [4, 'hasard', null]]) {
    const b = bank(), st = schoolSettings(b, { classe: '3e', how }), events = [];
    let s = emptyState();
    const push = (ev) => { const r = apply(s, ev); assert.ok(r.accepted, r.reason); s = r.state; events.push(ev); };
    push({ ...gameCreatedEvent({ gameId: 'g', mode: 'scolaire', config: 'solo', units: units(n, 'solo'), difficulty: 'melange', target: 20, scale, seed: 11, composition: 'c' }), pick: st.pick });
    while (s.step.name !== 'podium' && s.step.name !== 'tiebreak-intro') {
      if (s.step.name === 'vote') {
        const round = s.step.round, used = new Set(s.turns.map(t => t.qid));
        const props = pickProposals(b, s.meta.pick, { seed: 11, round, difficulty: 'melange', tours: s.meta.plan.toursPerRound[round], units: n, excluded: used, played: s.rounds.map(r => r.theme) });
        assert.ok(props.length && props.every(isSchoolKey), how);
        if (how !== 'vote') assert.equal(props.length, 1);
        const reservation = reserveRound(b, { seed: 11, round, theme: props[0], difficulty: 'melange', tours: s.meta.plan.toursPerRound[round], units: n, excluded: used });
        push({ type: 'VOTE_LOCKED', round, proposals: props, counts: { [props[0]]: 1 }, theme: props[0], tied: [], reservation });
      } else if (s.step.name === 'handoff') push({ type: 'READY', turn: s.step.turn });
      else if (s.step.name === 'question') {
        const t = s.turns[s.step.turn], q = b.byId.get(t.qid);
        assert.equal(q.classe, '3e'); assert.equal(q.niveau, t.level); assert.equal(t.aid, 4);
        push({ type: 'ANSWERED', turn: t.index, choice: q.solution, correct: true });
        assert.equal(turnPoints(s, s.turns[t.index]), scale ? 1 : q.niveau);
        assert.ok(!apply(s, { type: 'ANSWERED', turn: t.index, choice: 0, correct: true }).accepted, 'double validation refusée');
      } else push({ type: 'NEXT', turn: s.step.turn });
    }
    assert.equal(new Set(s.turns.map(t => t.qid)).size, s.meta.plan.questions, 'aucune répétition');
    assert.equal(new Set(scores(s)).size, 1, 'tout juste : mêmes chances, même score');
    if (n > 1) assert.equal(s.step.name, 'tiebreak-intro');
    assert.deepEqual(replay(events), s, 'relecture identique');
  }
});

test('Scolaire · départage dans les matières choisies, jamais dans une autre classe', () => {
  const b = bank(), theme = 'sc:4e/maths', args = { seed: 1, series: 0, difficulty: 'melange', count: 2, theme };
  assert.ok(reserveTiebreak(b, { ...args, excluded: new Set() }).every(id => id.startsWith('sc-4e-maths')));
  assert.equal(reserveTiebreak(b, { ...args, excluded: new Set(pool(b, theme, null, new Set()).map(q => q.id)) }), null, 'plus de question : victoire partagée');
});

test('Scolaire · bilan : réussite par matière et par joueur, questions à revoir', () => {
  const b = bank();
  const s = { meta: { units: units(2, 'solo') }, turns: [
    { unit: 0, qid: 'sc-3e-maths-1-0', answer: 0, correct: true }, { unit: 1, qid: 'sc-3e-maths-1-1', answer: 'pass', correct: false },
    { unit: 0, qid: 'sc-3e-svt-2-0', answer: 2, correct: false }, { unit: 1, qid: 'sc-3e-svt-2-1', answer: null }] };
  const r = schoolReport(s, b);
  assert.deepEqual(r.rows.map(x => [x.matiere, x.right, x.asked]), [['maths', 1, 2], ['svt', 0, 1]]);
  assert.deepEqual(r.rows[0].byUnit, [{ right: 1, asked: 1 }, { right: 0, asked: 1 }]);
  assert.deepEqual(r.review.map(x => [x.unit, x.q.id]), [[1, 'sc-3e-maths-1-1'], [0, 'sc-3e-svt-2-0']]);
});

test('Scolaire · réglages : 10, 20 ou 30 questions, barème par niveau, catégories de soirée sans effet', () => {
  const o = optionsFor('scolaire', { themesOff: ['films'] });
  assert.equal(o.length, 20); assert.deepEqual(o.scale, [1, 2, 3]); assert.deepEqual(o.themesOff, []);
  assert.deepEqual(optionsFor('scolaire', { scale: 1, length: 10 }).scale, [1, 1, 1]);
  assert.ok(!THEME_FILTER_MODES.includes('scolaire'));
});

// ---------- v1.0.0-rc.24 : filières de prépa et Scolaire Cash ----------
const PREPA = parseSchoolIndex({ format: 'quiz-party/scolaire', classes: [{ id: '3e', label: 'Troisième' }, { id: 'prepa', label: 'Classe préparatoire', court: 'Prépa', cash: true }],
  matieres: [{ id: 'maths', label: 'Mathématiques', icon: '📐' }, { id: 'svt', label: 'SVT', icon: '🧬' }],
  filieres: [{ id: 'MPSI', label: 'MPSI', classe: 'prepa', annee: 1, fin: null }, { id: 'MP', label: 'MP', classe: 'prepa', annee: 2, fin: null }, { id: 'BCPST1', label: 'BCPST 1re année', classe: 'prepa', annee: 1, fin: null }, { id: 'PT', label: 'PT', classe: 'prepa', annee: 2, fin: null }, { id: 'VIEUX', label: 'Close', classe: 'prepa', fin: 2010 }] });
function prepaPacks() {
  const base = (id, niveau, matiere, filieres) => ({ id, theme: 'sciences-nature', niveau, classe: 'prepa', matiere, filieres, question: `Question ${id} ?`, explication: 'Règle.' });
  const qcm = [], cash = [];
  for (const niveau of [1, 2, 3]) for (let i = 0; i < 12; i++) {
    qcm.push({ ...base(`p-${niveau}-${i}`, niveau, 'maths', i % 2 ? ['MPSI:2021-'] : ['MPSI:2021-', 'MP:2022-']), type: 'qcm', choix: ['A', 'B', 'C', 'D'], solution: 1, oralOk: i !== 0 });
    qcm.push({ ...base(`s-${niveau}-${i}`, niveau, 'svt', ['BCPST1:2021-', 'PT:2004-2021']), type: 'qcm', choix: ['A', 'B', 'C', 'D'], solution: 1, oralOk: true });
    cash.push({ ...base(`c-${niveau}-${i}`, niveau, 'maths', ['MPSI:2021-']), type: 'cash', reponse: '−1/2', variantes: ['moins un demi'], refus: ['1/2'], critere: 'Le signe est exigé.' });
  }
  const old = { ...schoolPack(4).questions[0], oralOk: true };
  const c = analyzeCash({ format: 'quiz-party/cash', paquet: { id: 'pc' }, questions: [...cash, { id: 'x' }, cash[0]] });
  assert.equal(c.errors.length, 2, 'entrée incomplète et doublon refusés'); assert.equal(c.valid.length, 36);
  return [{ pack: { id: 'pq' }, questions: [...qcm, old] }, { pack: { id: 'pc' }, questions: c.valid }];
}

test('Prépa · filière : ses questions seulement, programme en vigueur, matières qu’elle a', () => {
  const b = buildSchoolBank(prepaPacks(), PREPA), none = new Set();
  const p = b.school.classes.find(c => c.id === 'prepa');
  assert.deepEqual(p.filieres.map(f => [f.id, f.n]), [['MPSI', 36], ['MP', 18], ['BCPST1', 36]], 'PT close en 2021 et filière ancienne : absentes');
  const st = schoolSettings(b, { classe: 'prepa', filiere: 'MP' });
  assert.deepEqual(st.keys, ['sc:prepa~MP/maths']); assert.equal(pool(b, st.keys[0], null, none).length, 18);
  assert.equal(schoolSettings(b, { classe: 'prepa', filiere: 'inconnue' }).filiere.id, 'MPSI');
  assert.deepEqual(schoolSettings(b, { classe: 'prepa', filiere: 'BCPST1', matieres: ['maths'] }).matieres.map(m => m.id), ['svt'], 'matière absente de la filière : toutes');
  assert.equal(schoolSettings(b, { classe: '3e' }).filiere, null); assert.deepEqual(schoolSettings(b, { classe: '3e' }).keys, ['sc:3e/maths'], 'clé des autres classes inchangée');
  assert.equal(schoolThemeInfo(b, 'sc:prepa~MPSI/maths').label, 'Mathématiques');
  assert.equal(schoolThemeInfo(b, 'mix:sc:prepa~MPSI/maths|sc:prepa~MPSI/svt').label, 'MPSI · 2 matières');
  assert.ok(!b.qcm.some(q => q.cash), 'aucune question sans choix en mode Scolaire');
});

test('Scolaire Cash · banque : questions cash et QCM jouables sans choix, classes triées seulement', () => {
  const b = buildSchoolBank(prepaPacks(), PREPA, { cash: true });
  assert.equal(b.size, 33 + 36 + 36); assert.ok(b.qcm.every(q => q.oralOk === true));
  assert.deepEqual(b.school.classes.map(c => [c.id, c.n > 0]), [['3e', false], ['prepa', true]], '3e : QCM non triés pour l’oral');
  assert.equal(schoolSettings(b, { classe: '3e' }).classe, 'prepa');
});

test('Scolaire Cash · partie : réponse orale à chaque tour, barème par niveau, rectification, départage oral, bilan', () => {
  const b = buildSchoolBank(prepaPacks(), PREPA, { cash: true }), st = schoolSettings(b, { classe: 'prepa', filiere: 'MPSI' }), events = [];
  let s = emptyState();
  const push = (ev) => { const r = apply(s, ev); assert.ok(r.accepted, r.reason); s = r.state; events.push(ev); };
  push({ ...gameCreatedEvent({ gameId: 'g', mode: 'scolaire-cash', config: 'solo', units: units(2, 'solo'), difficulty: 'melange', target: 10, seed: 5, composition: 'c' }), pick: st.pick });
  while (s.step.name !== 'tiebreak-intro') {
    if (s.step.name === 'vote') {
      const round = s.step.round, reservation = reserveRound(b, { seed: 5, round, theme: st.keys[0], difficulty: 'melange', tours: s.meta.plan.toursPerRound[round], units: 2, excluded: new Set(s.turns.map(t => t.qid)) });
      push({ type: 'VOTE_LOCKED', round, proposals: st.keys, counts: {}, theme: st.keys[0], tied: [], reservation });
    } else if (s.step.name === 'handoff') push({ type: 'READY', turn: s.step.turn });
    else if (s.step.name === 'question') {
      const turn = s.step.turn;
      assert.equal(s.turns[turn].aid, 0);
      assert.ok(!apply(s, { type: 'ANSWERED', turn, choice: 0, correct: true }).accepted, 'aucun choix possible');
      push({ type: 'ORAL_DONE', turn }); push({ type: 'ORAL_JUDGED', turn, ok: false }); assert.equal(turnPoints(s, s.turns[turn]), 0);
      push({ type: 'ORAL_RECTIFIED', turn, ok: true }); assert.equal(turnPoints(s, s.turns[turn]), s.turns[turn].level);
      assert.ok(!apply(s, { type: 'ORAL_JUDGED', turn, ok: true }).accepted, 'double validation refusée');
    } else push({ type: 'NEXT', turn: s.step.turn });
  }
  assert.equal(new Set(s.turns.map(t => t.qid)).size, s.meta.plan.questions);
  const r = schoolReport(s, b); assert.deepEqual(r.rows.map(x => [x.matiere, x.right, x.asked]), [['maths', 10, 10]]); assert.equal(r.review.length, 0);
  const ids = reserveTiebreak(b, { seed: 5, series: 0, difficulty: 'melange', count: 2, theme: st.keys[0], excluded: new Set(s.turns.map(t => t.qid)) });
  push({ type: 'TB_STARTED', series: 0, units: [0, 1], ids });
  for (const ok of [true, false]) { const turn = s.step.turn; assert.equal(s.turns[turn].aid, 0, 'départage sans propositions'); push({ type: 'READY', turn }); push({ type: 'ORAL_DONE', turn }); push({ type: 'ORAL_JUDGED', turn, ok }); push({ type: 'NEXT', turn }); }
  assert.equal(s.step.name, 'podium'); assert.equal(s.result.winners.length, 1); assert.deepEqual(replay(events), s);
});

test('Scolaire Cash · réponse écrite : signes et symboles comptent, au moindre doute la table juge', () => {
  const q = { choix: ['−1/2'], solution: 0, variantes: ['moins un demi'] };
  for (const t of ['-1/2', '− 1/2', '–1/2', 'Moins un demi']) assert.equal(matchExact(q, t), 'exact', t);
  for (const t of ['1/2', '12', '-12', '1 2']) assert.ok(['proche', 'non'].includes(matchExact(q, t)), t);
  assert.equal(matchExact(q, '  '), 'vide');
  for (const [sol, t] of [['x²', 'x'], ['n!', 'n'], ['x ≠ 0', 'x = 0'], ['100 MHz', '100 mHz'], ['300 Hz', '200 Hz']]) assert.ok(matchExact({ choix: [sol], solution: 0 }, t) !== 'exact', `${sol} / ${t}`);
  for (const [sol, t] of [['Un pétale', 'un petale.'], ['L’argon', "l'argon"], ['100 MHz', '100MHz']]) assert.equal(matchExact({ choix: [sol], solution: 0 }, t), 'exact', t);
});

test('Prépa · filières mal écrites : refusées à l’import, sans effet si elles sont déjà enregistrées', () => {
  const q = (filieres) => ({ id: 'perso-1', theme: 'sciences-nature', niveau: 1, classe: 'prepa', matiere: 'maths', filieres, type: 'qcm', question: 'Une question ?', choix: ['A', 'B', 'C', 'D'], solution: 0, explication: 'Règle.' });
  for (const f of [[2021], [null], ['MPSI'], [], 'MPSI:2021-']) assert.ok(validateQuestion(q(f)).length, JSON.stringify(f));
  assert.deepEqual(validateQuestion(q(['MPSI:2021-', 'PT:2014-2021'])), []);
  assert.equal(buildSchoolBank([{ pack: { id: 'x' }, questions: [q([2021]), { ...q([null]), id: 'perso-2' }] }], PREPA).size, 2, 'le jeu démarre quand même');
});

// ---------- v1.0.0-rc.31 : parcours du lycée et choix de la rentrée ----------
const P = (id, court, classe, type) => ({ id, label: `${classe} ${court}`, court, classe, type });
const LYCEE = parseSchoolIndex({ format: 'quiz-party/scolaire', classes: [{ id: '2de', label: 'Seconde' }, { id: '1re', label: 'Première' }, { id: 'Tle', label: 'Terminale' }, { id: 'prepa', label: 'Prépa' }],
  matieres: ['maths', 'svt', 'ses', 'nsi', 'francais'].map(id => ({ id, label: id })), filieres: [{ id: 'MPSI', label: 'MPSI', classe: 'prepa', annee: 1, fin: null }],
  parcours: [P('2de-commun', 'Tronc commun', '2de', 'commun'), P('1re-commun', 'Tronc commun', '1re', 'commun'), ...['maths', 'svt', 'ses', 'nsi'].map(x => P(`1re-spe-${x}`, x, '1re', 'specialite')), P('1re-S', 'S', '1re', 'serie'),
    P('Tle-commun', 'Tronc commun', 'Tle', 'commun'), ...['maths', 'svt', 'ses'].map(x => P(`Tle-spe-${x}`, x, 'Tle', 'specialite')), P('Tle-opt-maths-expertes', 'Maths expertes', 'Tle', 'option'),
    P('Tle-S', 'S', 'Tle', 'serie'), P('Tle-L', 'L', 'Tle', 'serie'), P('Tle-S-spe-svt', 'SVT', 'Tle', 'specialite-serie')] });
function lyceeBank() {
  const questions = [];
  const add = (nom, classe, matiere, parcours, per = 4) => { for (const niveau of [1, 2, 3]) for (let i = 0; i < per; i++) questions.push({ id: `l-${nom}-${niveau}-${i}`, type: 'qcm', theme: 'sciences-nature', niveau, classe, matiere, parcours, question: `Q ${nom} ${niveau}.${i} ?`, choix: ['A', 'B', 'C', 'D'], solution: 0, explication: 'Règle.' }); };
  add('fr', '1re', 'francais', ['1re-commun:2019-']); add('fr26', '1re', 'francais', ['1re-commun:2026-']); add('m', '1re', 'maths', ['1re-spe-maths:2019-', '1re-S:2011-2018']);
  add('v', '1re', 'svt', ['1re-spe-svt:2019-', 'Tle-S:2012-2019']); add('s', '1re', 'ses', ['1re-spe-ses:2019-']); add('n', '1re', 'nsi', ['1re-spe-nsi:2019-']);
  add('tm', 'Tle', 'maths', ['Tle-spe-maths:2020-', 'Tle-S:2012-2019']); add('t27', 'Tle', 'maths', ['Tle-spe-maths:2027-'], 1); add('ts', 'Tle', 'svt', ['Tle-S-spe-svt:2012-2019']); add('tv', 'Tle', 'svt', ['Tle-spe-svt:2020-']); add('tses', 'Tle', 'ses', ['Tle-spe-ses:2020-']); add('tx', 'Tle', 'maths', ['Tle-opt-maths-expertes:2020-']);
  add('2', '2de', 'maths', ['2de-commun:2009-2018', '2de-commun:2026-']); add('2b', '2de', 'svt', ['2de-commun:2019-']);
  const pre = (nom, filieres) => { for (let i = 0; i < 10; i++) questions.push({ ...questions[0], id: `${nom}-${i}`, classe: 'prepa', matiere: 'maths', parcours: undefined, filieres, question: `${nom} ${i} ?` }); };
  pre('p-now', ['MPSI:2021-']); pre('p-old', ['MPSI:2003-2012']); pre('p-all', ['MPSI:2003-']);
  return buildSchoolBank([{ pack: { id: 'l' }, questions }], LYCEE);
}

test('Rentrée · année scolaire en cours : elle change en septembre', () => {
  assert.equal(currentRentree(new Date(2026, 11, 27)), 2026); assert.equal(currentRentree(new Date(2027, 7, 31)), 2026);
  assert.equal(currentRentree(new Date(2027, 8, 1)), 2027); assert.equal(currentRentree(new Date(2020, 0, 1)), 2026, 'horloge déréglée');
});

test('Lycée · spécialités : tronc commun d’office, trois au plus en première, deux en terminale, options', () => {
  const b = lyceeBank(), one = schoolSettings(b, { classe: '1re' });
  assert.deepEqual(one.codes, ['1re-commun']); assert.equal(one.epoque, 'actuel'); assert.deepEqual(one.keys, ['sc:1re~1re-commun/francais']);
  const all = ['maths', 'svt', 'ses', 'nsi'].map(x => `1re-spe-${x}`);
  assert.deepEqual(schoolSettings(b, { classe: '1re', parcours: all }).codes, ['1re-commun', ...all.slice(0, 3)]);
  assert.deepEqual(schoolSettings(b, { classe: '1re', commun: false, parcours: ['1re-spe-svt'] }).matieres.map(m => m.id), ['svt']);
  assert.deepEqual(schoolSettings(b, { classe: '1re', commun: false }).codes, ['1re-commun'], 'jamais de sélection vide');
  const t = schoolSettings(b, { classe: 'Tle', parcours: ['Tle-spe-maths', 'Tle-spe-svt', 'Tle-spe-ses', 'Tle-opt-maths-expertes', '1re-spe-nsi'] });
  assert.deepEqual(t.codes, ['Tle-spe-maths', 'Tle-spe-svt', 'Tle-opt-maths-expertes'], 'pas encore de question de tronc commun, code d’une autre classe ignoré');
  assert.equal(t.place.label, 'Terminale · maths, svt, Maths expertes'.replace('Terminale', 'Tle'));
  assert.ok(![...groupSet(b, schoolMix(t.keys))].some(id => id.startsWith('l-t27')), 'programme de 2027 : pas encore');
  assert.deepEqual(schoolSettings(b, { classe: '2de' }).epoques, ['actuel']);
});

test('Lycée · séries : dernier programme d’office, questions partagées entre classes, spécialité de la série seulement', () => {
  const b = lyceeBank(), s = schoolSettings(b, { classe: 'Tle', epoque: 'series' });
  assert.deepEqual(s.codes, ['Tle-S']); assert.ok(!s.info.parcours.some(p => p.id === 'Tle-L'), 'série sans question : absente');
  assert.deepEqual(s.keys, ['sc:Tle~Tle-S@2012-2019/maths', 'sc:Tle~Tle-S@2012-2019/svt']);
  assert.ok([...groupSet(b, s.keys[1])].every(id => id.startsWith('l-v-')), 'SVT rédigée pour la première, au programme de terminale S');
  assert.equal(schoolSettings(b, { classe: 'Tle', epoque: 'series', speSerie: 'Tle-S-spe-svt' }).place.n, 36);
  assert.equal(schoolSettings(b, { classe: '1re', epoque: 'series', speSerie: 'Tle-S-spe-svt' }).codes.join(), '1re-S');
  assert.equal(schoolThemeInfo(b, schoolMix(s.keys)).label, 'Tle S (rentrées 2012 à 2019) · toutes les matières');
});

test('Rentrée · périodes regroupées, année précise, toutes les rentrées, prépa ancienne', () => {
  const b = lyceeBank(), d = schoolSettings(b, { classe: '2de' });
  assert.deepEqual(d.rentrees.map(rentreeLabel), ['depuis 2026', '2019 à 2025', '2009 à 2018']); assert.deepEqual(d.rentrees.map(r => r.n), [24, 12, 12]);
  assert.deepEqual(schoolSettings(b, { classe: '2de', rentree: 2016 }).keys, ['sc:2de~2de-commun@2009-2018/maths']);
  assert.deepEqual(schoolSettings(b, { classe: '2de', rentree: 1990 }).keys, d.keys, 'année inconnue : programme en vigueur');
  const all = schoolSettings(b, { classe: '1re', rentree: '*' }); assert.deepEqual(all.keys, ['sc:1re~1re-commun@*/francais']); assert.equal(all.place.n, 24);
  assert.equal(schoolSettings(b, { classe: '1re', rentree: 2024 }).place.n, 12);
  const p = (rentree) => [...new Set([...groupSet(b, schoolSettings(b, { classe: 'prepa', rentree }).keys[0])].map(id => id.replace(/-\d$/, '')))].sort();
  assert.deepEqual(p(null), ['p-all', 'p-now']); assert.deepEqual(p(2005), ['p-all', 'p-old']); assert.deepEqual(p(2015), ['p-all']); assert.deepEqual(p('*'), ['p-all', 'p-now', 'p-old']);
  assert.deepEqual(parseSchoolKey('sc:prepa~MPSI/maths'), { classe: 'prepa', codes: ['MPSI'], periode: null, rentree: null, matiere: 'maths' }, 'clé d’une partie de la rc.30');
  assert.ok(inPlace({ classe: '1re' }, '1re', ['1re-S'], 2015) && !inPlace({ classe: '3e' }, '1re', ['1re-S'], 2015), 'question privée sans parcours : toute sa classe');
});

test('Lycée · matière livrée trop pauvre : pas proposée ; série sans matière jouable : absente ; paquet privé gardé', () => {
  const q = (id, matiere, parcours, classe = '1re') => ({ id, type: 'qcm', theme: 'x', niveau: 1, classe, matiere, parcours, question: `${id} ?`, choix: ['A', 'B', 'C', 'D'], solution: 0, explication: 'Règle.' });
  const list = [...Array(12)].map((_, i) => q(`a${i}`, 'maths', ['1re-S:2011-2018', '1re-commun:2019-'])), few = [...Array(3)].map((_, i) => q(`b${i}`, 'svt', ['1re-S:2011-2018', 'Tle-S:2012-2019']));
  const b = buildSchoolBank([{ pack: { id: 'x' }, questions: [...list, ...few, { ...q('perso', 'ses'), parcours: undefined }] }], LYCEE);
  assert.deepEqual(schoolSettings(b, { classe: '1re', epoque: 'series' }).matieres.map(m => m.id), ['maths', 'ses']);
  assert.equal(b.school.classes.find(c => c.id === 'Tle').parcours.length, 0);
});

test('Lycée · parcours mal écrits : refusés à l’import, sans effet au démarrage', () => {
  const q = (parcours) => ({ id: 'perso-1', theme: 'sciences-nature', niveau: 1, classe: '1re', matiere: 'maths', parcours, type: 'qcm', question: 'Une question ?', choix: ['A', 'B', 'C', 'D'], solution: 0, explication: 'Règle.' });
  for (const f of [[2019], ['1re-S'], [], '1re-S:2011-']) assert.ok(validateQuestion(q(f)).length, JSON.stringify(f));
  assert.deepEqual(validateQuestion(q(['1re-spe-maths:2019-', '1re-S:2011-2018'])), []);
  assert.equal(buildSchoolBank([{ pack: { id: 'x' }, questions: [q([null]), { ...q(['zut']), id: 'perso-2' }] }], LYCEE).size, 2);
});
