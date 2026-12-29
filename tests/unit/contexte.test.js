// Contexte d'une question et départage dans la sélection (v1.0.0-rc.10).
import { test, assert } from '../harness.js';
import { contextLabel, contextNote, labelGivesAnswer } from '../../js/questions/context.js';
import { reserveTiebreak } from '../../js/questions/draw.js';
import { buildBank, mixKey } from '../../js/questions/bank.js';
import { parseCategories, mergeTransversal } from '../../js/questions/categories.js';
import { syntheticPack } from '../fixtures.js';

const Q = (sousTheme, choix, extra = {}) => ({ id: 'x', type: 'qcm', theme: 'series-tv', sousTheme, choix, solution: 0, ...extra });

test('Contexte · le sous-thème s’affiche quand il n’aide pas à répondre', () => {
  assert.equal(contextLabel(null, Q('Stranger Things', ['En membres de SOS Fantômes', 'En pirates', 'En vampires', 'En robots'])), 'Stranger Things');
  assert.equal(contextNote(null, Q('Lost', ['Vincent', 'Max', 'Rex', 'Bob'])), '📂 Lost');
});

test('Contexte · masqué s’il recoupe une proposition, même au pluriel ou en dérivé, ou une variante', () => {
  assert.equal(contextLabel(null, Q('Friends', ['Friends', 'Seinfeld', 'Cheers', 'Frasier'])), '');
  assert.equal(contextLabel(null, Q('Chats', ['Un chat', 'Un chien', 'Un rat', 'Un âne'])), '');
  assert.equal(contextLabel(null, Q('Lyon', ['La salade lyonnaise', 'La niçoise', 'La César', 'La grecque'])), '');
  assert.equal(contextLabel(null, Q('Naruto', ['Le ninja blond', 'b', 'c', 'd'], { variantes: ['Naruto Uzumaki'] })), '');
  assert.ok(!labelGivesAnswer('Dans la rue', Q('', ['Les cartes', 'Pour voir', 'Un', 'Deux'])), 'les petits mots ne comptent pas');
});

test('Contexte · jamais deux fois le même libellé, rien pour un vrai/faux', () => {
  assert.equal(contextLabel(null, Q('Lost', ['a', 'b', 'c', 'd']), 'Lost'), '');
  assert.equal(contextLabel(null, { type: 'vf', sousTheme: 'Lost' }), '');
  assert.equal(contextLabel(null, null), '');
});

function smallBank() {
  const pack = syntheticPack(20), bank = buildBank([pack]);
  const ids = bank.qcm.slice(0, 6).map(q => q.id);
  const cats = parseCategories({ format: 'quiz-party/categories', formatVersion: 1, categories: [] }) ?? { collections: [], colById: new Map(), byId: new Map(), index: new Map() };
  mergeTransversal(cats, { format: 'quiz-party/collections', collections: [{ id: 'tx-t', label: 'T', questions: ids }] });
  bank.cats = cats;
  return { bank, ids };
}

test('Départage · reste dans la sélection, à tout niveau, et n’en sort que si elle est épuisée', () => {
  const { bank, ids } = smallBank();
  const theme = mixKey(['col:tx-t']);
  for (const difficulty of ['melange', 'debutant', 'confirme', 'expert']) for (let series = 0; series < 5; series++) {
    const r = reserveTiebreak(bank, { seed: 'g', series, difficulty, count: 3, excluded: new Set(), theme });
    assert.equal(r.length, 3); assert.ok(r.every(id => ids.includes(id)), `${difficulty} : ${r}`);
  }
  const used = new Set(ids.slice(0, 4)); // 2 questions restantes pour 3 joueurs : Quiz général
  const r = reserveTiebreak(bank, { seed: 'g', series: 0, difficulty: 'melange', count: 3, excluded: used, theme });
  assert.equal(r.length, 3); assert.ok(r.every(id => !used.has(id)));
});
