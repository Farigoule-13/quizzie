// Questions avec image (v1.0.0-rc.29).
import { test, assert } from '../harness.js';
import { buildImages, imageSrc, imageReady, wireText, readWire, mixImages, imageCollections, imageLevel } from '../../js/questions/images.js';
import { validateQuestion, analyzeData } from '../../js/questions/validator.js';
import { buildBank } from '../../js/questions/bank.js';
import { reserveRound } from '../../js/questions/draw.js';
import { reserveDuel, GENERAL_KEY } from '../../js/questions/duelThemes.js';
import { createBanc, handleBanc, viewForBanc } from '../../js/live/banc-engine.js';
import { rngFor } from '../../js/core/rng.js';
import { syntheticPack } from '../fixtures.js';

const withImages = (every = 20) => { const p = syntheticPack(60); p.questions = p.questions.map((q, i) => (i % every ? q : { ...q, image: `im-test${i}` })); return p; };
const bankWith = (share, opt) => Object.assign(buildBank([withImages()], opt), { imageShare: share });

test('Images · catalogue : dessins et photos valides seulement, dessin chargé comme image isolée', () => {
  const m = buildImages({ images: { 'im-aaaa': { svg: '<svg xmlns="x"/>', alt: 'Dessin' }, 'im-bbbb': { svg: '<script>' }, mauvais: { svg: '<svg/>' } } },
    { images: { 'ph-aaaa': { fichier: 'ph-aaaa.jpg', v: 'f1', auteur: 'A', licence: 'CC BY 4.0' }, 'ph-bbbb': { fichier: '../../x.jpg' }, 'ph-cccc': { fichier: 'https://x/y.jpg' } } });
  assert.deepEqual([...m.keys()], ['im-aaaa', 'ph-aaaa']);
  assert.ok(imageSrc(m.get('im-aaaa')).startsWith('data:image/svg+xml'));
  assert.equal(imageSrc(m.get('ph-aaaa')), './data/images/photos/ph-aaaa.jpg?v=f1');
  assert.equal(buildImages(null, null).size, 0);
  assert.ok(imageReady({}, m) && imageReady({ image: 'im-aaaa' }, m) && !imageReady({ image: 'ph-zzzz' }, m));
});

test('Images · énoncé transmis aux téléphones : repère retiré, texte ordinaire intact', () => {
  const q = { question: 'Quel pays a ce drapeau ?', image: 'im-0a1b2c3d' };
  assert.deepEqual(readWire(wireText(q)), { text: q.question, image: q.image });
  assert.deepEqual(readWire(wireText({ question: 'Sans image ⟦?⟧' })), { text: 'Sans image ⟦?⟧', image: null });
  assert.deepEqual(readWire(undefined), { text: '', image: null });
});

test('Images · service connecté 0.9.0 inchangé : l’image arrive au bon téléphone, masquée pour les autres', () => {
  const text = wireText({ question: 'Quel pays a ce drapeau ?', image: 'im-0a1b2c3d' });
  let s = createBanc({ code: 'ABCD', units: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], hostToken: 'h', now: 1 });
  const send = (msg, token) => { const r = handleBanc(s, msg, { now: 2, token }); assert.ok(!r.error, r.error); s = r.state; };
  send({ type: 'join', unit: 0 }, 'ta'); send({ type: 'join', unit: 1 }, 'tb');
  send({ type: 'bq', key: 'k', text, choices: ['1', '2'], seat: 0 }, 'h');
  assert.equal(readWire(viewForBanc(s, 0, 3, 'ta').q.text).image, 'im-0a1b2c3d');
  assert.equal(viewForBanc(s, 1, 3, 'tb').q.text, '');
});

test('Images · validateur : identifiant contrôlé, même énoncé avec une autre image accepté sans avertissement', () => {
  const q = { id: 'x-1', type: 'qcm', theme: 'films', niveau: 1, question: 'Quel pays ?', choix: ['a', 'b', 'c', 'd'], solution: 0, explication: 'Une explication.', image: 'im-aaaa' };
  assert.equal(validateQuestion(q).length, 0);
  assert.equal(validateQuestion({ ...q, image: 'https://exemple.fr/x.png' }).length, 1);
  assert.equal(analyzeData([q, { ...q, id: 'x-2', image: 'im-bbbb' }]).warnings.length, 0);
  assert.equal(analyzeData([q, { ...q, id: 'x-2' }]).warnings.length, 1);
});

test('Images · fréquence : aucune, une sur dix, trois sur dix ; images déjà vues non favorisées', () => {
  const rate = (share, seenEver = {}) => { const b = bankWith(share); let n = 0, t = 0;
    for (let i = 0; i < 60; i++) for (const r of reserveRound(b, { seed: `s${i}`, round: 0, theme: 'quiz-general', difficulty: 'melange', tours: 3, units: 4, excluded: new Set(), seenEver })) for (const id of r.ids) { t++; if (b.byId.get(id).image) n++; }
    return n / t; };
  const some = rate(0.1), many = rate(0.3);
  assert.ok(some > 0.05 && some < 0.16, `quelques-unes : ${some}`);
  assert.ok(many > 0.22 && many < 0.38, `beaucoup : ${many}`);
  const seen = Object.fromEntries(bankWith(0).qcm.filter(q => q.image).map(q => [q.id, 5]));
  assert.equal(rate(0.3, seen), 0, 'déjà vues : après les questions neuves');
  const off = bankWith(0, { images: false });
  assert.ok(off.qcm.every(q => !q.image) && [...off.byId.values()].some(q => q.image), 'aucune : hors tirage, mais lisibles dans une partie en cours');
  assert.equal(imageLevel(undefined).id, 'quelques');
});

test('Images · Duel : images tirées aussi, sans doublon, même niveau pour les deux', () => {
  const b = bankWith(0.3); let n = 0;
  for (let i = 0; i < 40; i++) {
    const r = reserveDuel(b, { seed: `d${i}`, label: 'm0', keys: [GENERAL_KEY, GENERAL_KEY], difficulty: 'melange', count: 5, excluded: new Set() });
    const all = r.ids.flat(); assert.equal(new Set(all).size, 10); assert.deepEqual(r.levels[0], r.levels[1]);
    n += all.filter(id => b.byId.get(id).image).length;
  }
  assert.ok(n / 400 > 0.2 && n / 400 < 0.4, `part ${n / 400}`);
});

test('Images · tirage inchangé sans image ou dans un thème tout en images', () => {
  const plain = [1, 2, 3].map(id => ({ id })), pics = plain.map(q => ({ ...q, image: 'im-aaaa' }));
  assert.ok(mixImages(rngFor('a'), plain, 0.3) === plain && mixImages(rngFor('a'), pics, 0.3) === pics && mixImages(rngFor('a'), pics, undefined) === pics);
});

test('Images · thèmes « En images » : seulement ceux qui ont assez de questions installées', () => {
  const qs = Array.from({ length: 14 }, (_, i) => ({ id: `q${i}`, image: 'im-aaaa', sousTheme: i < 12 ? 'Drapeaux en images' : 'Où est-ce ?' }));
  assert.deepEqual(imageCollections(qs).collections.map(c => c.id), ['im-tout', 'im-drapeaux']);
});

test('Images · rc.30 : fond commun, dessin animé et GIF avec version fixe', () => {
  const m = buildImages({ fonds: { france: '<g id="f"/>' }, images: { 'im-fond': { svg: '<svg>@@france@@@@absent@@</svg>' }, 'im-anim': { svg: '<svg><circle r="1"><animate attributeName="r" values="1;2"/></circle></svg>' } } },
    { images: { 'ph-gif0': { fichier: 'ph-gif0.gif', fixe: 'ph-gif0-fixe.jpg', v: '7' }, 'ph-gif1': { fichier: 'ph-gif1.gif', fixe: '../x.jpg' } } });
  assert.equal(m.get('im-fond').svg, '<svg><g id="f"/></svg>');
  assert.ok(m.get('im-anim').anime && !m.get('im-fond').anime);
  assert.ok(decodeURIComponent(imageSrc(m.get('im-anim'))).includes('<animate') && !decodeURIComponent(imageSrc(m.get('im-anim'), true)).includes('<animate'));
  assert.equal(imageSrc(m.get('ph-gif0')), './data/images/photos/ph-gif0.gif?v=7');
  assert.equal(imageSrc(m.get('ph-gif0'), true), './data/images/photos/ph-gif0-fixe.jpg?v=7');
  assert.equal(m.get('ph-gif1').fixe, null);
});
