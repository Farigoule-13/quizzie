// Pupitres pour tous les modes (v1.0.0-rc.9, service 0.8.0) : question à tour de rôle, réponse écrite, bouton « prêt ».
import { test, assert } from '../harness.js';
import { createBanc, handleBanc, viewForBanc } from '../../js/live/banc-engine.js';

const H = { now: 1, token: 'H'.repeat(20) }, A = { now: 1, token: 'a'.repeat(20) }, B = { now: 1, token: 'b'.repeat(20) };
function salon() {
  let s = createBanc({ code: 'ABCD', units: [{ id: 'j1', name: 'Alice' }, { id: 'j2', name: 'Bruno' }], hostToken: H.token, now: 0, title: 'Apéro' });
  s = handleBanc(s, { type: 'join', unit: 0 }, A).state;
  return handleBanc(s, { type: 'join', unit: 1 }, B).state;
}

test('pupitres · question à tour de rôle : seul le siège visé la voit et y répond', () => {
  let s = salon();
  s = handleBanc(s, { type: 'bq', key: 't0', text: 'Capitale ?', choices: ['Rome', 'Paris'], seat: 0, allowPass: true }, H).state;
  const vB = viewForBanc(s, 1, 2, B.token);
  assert.ok(vB.q.masked, 'masquée pour les autres'); assert.equal(vB.q.text, ''); assert.deepEqual(vB.q.choices, []);
  assert.equal(vB.q.seat, 0);
  assert.equal(viewForBanc(s, 0, 2, A.token).q.text, 'Capitale ?');
  assert.ok(handleBanc(s, { type: 'answer', key: 't0', choice: 1 }, B).error, 'pas son tour');
  s = handleBanc(s, { type: 'answer', key: 't0', choice: 1 }, A).state;
  assert.deepEqual(viewForBanc(s, -1, 3, H.token).answers, { 0: 1 });
  s = handleBanc(s, { type: 'reveal', solution: 1 }, H).state;
  assert.equal(viewForBanc(s, 1, 4, B.token).solution, null, 'la solution reste cachée aux autres');
  assert.equal(viewForBanc(s, 0, 4, A.token).solution, 1);
});

test('pupitres · réponse écrite (Cash) et correction par texte', () => {
  let s = salon();
  assert.ok(handleBanc(s, { type: 'bq', key: 'c', text: 'Q', input: 'choices', choices: [] }, H).error, 'choix manquants');
  s = handleBanc(s, { type: 'bq', key: 'c1', text: 'Qui a peint la Joconde ?', input: 'text', seat: 1 }, H).state;
  assert.ok(handleBanc(s, { type: 'answer', key: 'c1', choice: 0 }, B).error, 'il faut un texte');
  s = handleBanc(s, { type: 'answer', key: 'c1', text: '  léonard   de vinci ' + 'x'.repeat(200) }, B).state;
  const a = viewForBanc(s, -1, 2, H.token).answers[1];
  assert.ok(a.text.startsWith('léonard de vinci'), 'espaces normalisés'); assert.equal(a.text.length, 80, 'texte borné');
  assert.ok(handleBanc(s, { type: 'reveal', solution: 2 }, H).error, 'indice hors liste');
  s = handleBanc(s, { type: 'reveal', solution: -1, solutionText: 'Léonard de Vinci', ok: true }, H).state;
  const v = viewForBanc(s, 1, 3, B.token);
  assert.equal(v.solutionText, 'Léonard de Vinci'); assert.equal(v.verdict, true);
});

test('pupitres · bouton prêt, message d’attente, rétrocompatibilité Grand Pari', () => {
  let s = salon();
  s = handleBanc(s, { type: 'bq', key: 'r0', text: 'À toi !', input: 'ready', seat: 0 }, H).state;
  s = handleBanc(s, { type: 'answer', key: 'r0' }, A).state;
  assert.deepEqual(viewForBanc(s, -1, 2, H.token).answers, { 0: 0 });
  s = handleBanc(s, { type: 'lobby', text: 'Vote du thème' }, H).state;
  assert.equal(viewForBanc(s, 1, 3, B.token).status, 'Vote du thème');
  s = handleBanc(s, { type: 'bq', key: 'g1', text: 'Q', choices: ['a', 'b', 'c', 'd'], allowPass: true }, H).state;
  s = handleBanc(s, { type: 'answer', key: 'g1', choice: -1 }, A).state;
  s = handleBanc(s, { type: 'answer', key: 'g1', choice: 3 }, B).state;
  assert.deepEqual(viewForBanc(s, -1, 4, H.token).answers, { 0: -1, 1: 3 }, 'question commune : tous répondent');
});

test('réponse écrite · tolérance (majuscules, accents, articles, variantes) et réponses proches', async () => {
  const { matchAnswer, normalizeAnswer } = await import('../../js/questions/answer.js');
  const q = { choix: ['Picasso', 'Léonard de Vinci', 'Monet', 'Dalí'], solution: 1, variantes: ['Leonardo da Vinci'] };
  assert.equal(normalizeAnswer(' L’Étoile du Nord ! '), 'etoile du nord');
  assert.equal(matchAnswer(q, 'LEONARD DE VINCI'), 'exact');
  assert.equal(matchAnswer(q, 'leonardo da vinci'), 'exact', 'variante');
  assert.equal(matchAnswer(q, 'Léonard de Vinsi'), 'proche', 'une faute');
  assert.equal(matchAnswer(q, 'Vinci'), 'proche', 'nom seul');
  assert.equal(matchAnswer(q, 'Michel-Ange'), 'non');
  assert.equal(matchAnswer(q, '   '), 'vide');
  assert.equal(matchAnswer({ choix: ['Le Caire'], solution: 0 }, 'caire'), 'exact', 'article en tête ignoré');
  assert.equal(matchAnswer({ choix: ['Œdipe'], solution: 0 }, 'oedipe'), 'exact');
  assert.equal(matchAnswer({ choix: ['Ré'], solution: 0 }, 'ra'), 'non', 'mot court : aucune tolérance');
});

test('pupitres 0.9.0 (rc.25) : une question par siège, chacun ne voit que la sienne ; réponse définitive ; chrono', () => {
  const T = (i) => `jeton-de-test-${i}-abcdef`;
  let s = createBanc({ code: 'ABCD', units: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], hostToken: T(9), now: 0 });
  const send = (msg, i, now = 1000) => { const r = handleBanc(s, msg, { now, token: T(i) }); s = r.state; return r.error ?? null; };
  for (const i of [0, 1, 2]) send({ type: 'join', unit: i }, i);
  assert.equal(send({ type: 'bq', key: 'k', final: true, seconds: 20, parts: [{ text: 'QA', choices: ['1', '2'], allowPass: true }, { text: 'QB', input: 'text' }, null] }, 9, 5000), null);
  const view = (i) => viewForBanc(s, i, 6000, T(i));
  assert.equal(view(0).q.text, 'QA'); assert.equal(view(1).q.text, 'QB'); assert.equal(view(1).q.input, 'text');
  assert.ok(!JSON.stringify(view(0)).includes('QB'), 'la question des autres ne part pas'); assert.ok(view(2).q.wait);
  assert.equal(view(0).q.seconds, 20); assert.equal(view(0).q.sentAt, 5000);
  assert.ok(send({ type: 'answer', key: 'k', choice: 2 }, 0), 'choix hors liste'); assert.ok(send({ type: 'answer', key: 'k', choice: 0 }, 1), 'texte attendu'); assert.ok(send({ type: 'answer', key: 'k', choice: 0 }, 2), 'rien pour C');
  assert.equal(send({ type: 'answer', key: 'k', choice: 1 }, 0), null); assert.ok(send({ type: 'answer', key: 'k', choice: 0 }, 0), 'définitive');
  assert.equal(send({ type: 'answer', key: 'k', text: ' mot ' }, 1), null);
  assert.deepEqual(viewForBanc(s, -1, 0, T(9)).answers, { 0: 1, 1: { text: 'mot' } }); assert.deepEqual(view(0).answers, { 0: 1 });
  assert.ok(send({ type: 'bq', key: 'k2', parts: [{ text: 'x', choices: ['1'] }] }, 9), 'choix manquants');
});

test('pupitres 0.9.0 (rc.25) : aide choisie sur le téléphone, une seule fois, avant de voir les propositions', () => {
  const T = (i) => `jeton-de-test-${i}-abcdef`;
  let s = createBanc({ code: 'ABCD', units: [{ name: 'A' }, { name: 'B' }], hostToken: T(9), now: 0 });
  const send = (msg, i) => { const r = handleBanc(s, msg, { now: 1, token: T(i) }); s = r.state; return r.error ?? null; };
  for (const i of [0, 1]) send({ type: 'join', unit: i }, i);
  const options = [{ label: 'Duo', choices: ['X1', 'X2'] }, { label: 'Cash', input: 'text' }];
  assert.equal(send({ type: 'bq', key: 'k', final: true, parts: [{ text: 'QA', options }, { text: 'QB', options }] }, 9), null);
  const view = (i) => viewForBanc(s, i, 1, T(i));
  assert.equal(view(0).q.input, 'aid'); assert.deepEqual(view(0).q.choices, ['Duo', 'Cash']); assert.ok(!JSON.stringify(view(0)).includes('X1'), 'propositions cachées');
  assert.ok(send({ type: 'answer', key: 'k', choice: 0 }, 0), 'pas de réponse avant l’aide');
  assert.equal(send({ type: 'answer', key: 'k', aid: 0 }, 0), null); assert.deepEqual(view(0).q.choices, ['X1', 'X2']);
  assert.ok(send({ type: 'answer', key: 'k', aid: 1 }, 0), 'aide définitive'); assert.equal(view(0).q.input, 'choices');
  assert.equal(view(1).q.input, 'aid', 'l’autre choisit la sienne'); assert.equal(send({ type: 'answer', key: 'k', choice: 1 }, 0), null);
  const host = viewForBanc(s, -1, 1, T(9)); assert.deepEqual(host.picked, { 0: 0 }); assert.deepEqual(host.answers, { 0: 1 }); assert.equal(view(1).picked, undefined);
});
