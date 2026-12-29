// Écrans du mode Scolaire (v1.0.0-rc.19) : choix de la classe et des matières, règles, notion après la réponse, bilan.
import { qImage } from '../image.js';
import { h, btn, unitBadge } from '../dom.js';
import { app, draftOptions, draftSchool, bankOfMode, bankOf } from '../../app.js';
import { DIFFICULTIES } from '../../config.js';
import { isSchoolKey, parseSchoolKey } from '../../questions/bank.js';
import { SCHOOL_HOWS, MAX_SPES, schoolReport, placeLabel, rentreeLabel } from '../../questions/school.js';

/** Lycée (v1.0.0-rc.31) : programmes actuels (tronc commun, spécialités, options) ou anciennes séries S, ES et L. */
function lyceeChoices(st, set) {
  const of = (type) => st.info.parcours.filter(p => p.type === type), on = (p) => st.codes.includes(p.id);
  const pick = (label, pressed, fn, o = {}) => btn(`${pressed ? '✓ ' : ''}${label}`, fn, { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(pressed), ...o });
  const group = (title, label, items) => [h('h3', {}, title), h('div', { class: 'row', role: 'group', 'aria-label': label ?? title }, items)];
  const fresh = (patch) => set({ matieres: [], ...patch }); // autre parcours : on repart de toutes ses matières
  const epoque = st.epoques.length > 1 ? group('Époque', 'Époque', [
    pick('Spécialités', st.epoque === 'actuel', () => fresh({ epoque: 'actuel', rentree: null }), { 'aria-label': 'Spécialités, programmes actuels' }),
    pick('Séries S, ES, L', st.epoque === 'series', () => fresh({ epoque: 'series', rentree: null }), { 'aria-label': 'Séries S, ES, L, anciens programmes' })]) : null;
  if (st.epoque === 'series') {
    const spes = of('specialite-serie').filter(p => p.id.startsWith(`${st.serie.id}-`));
    return [epoque, group('Série', 'Série', of('serie').map(p => pick(p.court, on(p), () => fresh({ serie: p.id, speSerie: null, rentree: null }), { 'aria-label': p.label }))),
      spes.length ? group('Spécialité ou option', 'Spécialité ou option', [pick('Aucune', st.codes.length === 1, () => fresh({ speSerie: null })), spes.map(p => pick(p.court, on(p), () => fresh({ speSerie: p.id }), { 'aria-label': p.label }))]) : null];
  }
  const spes = of('specialite'), options = of('option'), commun = of('commun')[0];
  if (!spes.length && !options.length) return epoque;
  const extra = st.codes.filter(id => id !== commun?.id), max = MAX_SPES[st.info.id] ?? 0, count = spes.filter(on).length;
  const flip = (p) => fresh({ parcours: extra.includes(p.id) ? extra.filter(x => x !== p.id) : [...extra, p.id] });
  return [epoque,
    commun ? group('Tronc commun', 'Tronc commun', [pick('Avec', on(commun), () => fresh({ commun: true })), pick('Sans', !on(commun), () => fresh({ commun: false }), { disabled: !extra.length })]) : null,
    spes.length ? [group(`Spécialités (${max} au plus)`, 'Spécialités', spes.map(p => pick(p.court, on(p), () => flip(p), { disabled: !on(p) && count >= max, 'aria-label': p.label })))] : null,
    options.length ? group('Options', 'Options', options.map(p => pick(p.court, on(p), () => flip(p), { 'aria-label': p.label }))) : null];
}

/** Rentrée : programme en vigueur, ou celui d'une ancienne promotion. Une seule période : rien à choisir. */
function rentreeChoice(st, set) {
  if (st.rentrees.length < 2) return st.rentrees[0] && !st.rentrees[0].actuel ? h('p', { class: 'small muted' }, `Programme des rentrées ${rentreeLabel(st.rentrees[0])}.`) : null;
  const value = st.rentree === '*' ? '*' : String(st.rentree.a);
  return h('label', { class: 'stack', style: { gap: '6px' } },
    h('span', { style: { fontWeight: 700 } }, 'Année de rentrée'),
    h('select', { class: 'input', 'aria-label': 'Année de rentrée', onchange: (e) => set({ rentree: e.target.value === '*' ? '*' : +e.target.value, matieres: [] }) },
      st.rentrees.map(r => h('option', { value: String(r.a), selected: value === String(r.a) }, r.actuel ? `Depuis ${r.a} (actuel)` : rentreeLabel(r))),
      h('option', { value: '*', selected: value === '*' }, 'Toutes les rentrées')),
    h('span', { class: 'small muted' }, 'Choisissez l’année où vous êtes entré dans cette classe, en septembre : seules les questions au programme cette année-là sont posées.'));
}

/** Carte « Classe et matières », sous la carte du mode. `set(patch)` enregistre le choix et réaffiche. */
export function schoolSetupCard(d, save) {
  const st = draftSchool(d);
  // La classe et la filière affichées partent avec chaque choix : les deux modes scolaires restent sur la même sélection.
  const set = (patch) => save({ classe: st.classe, filiere: st.filiere?.id, ...patch });
  if (!st.info) return h('div', { class: 'banner danger' }, h('p', {}, 'Aucune question scolaire n’est installée.'));
  const bank = bankOfMode(d.mode).school, cash = d.mode === 'scolaire-cash', place = st.place;
  const all = st.keys.length === place.matieres.length;
  const toggle = (id) => {
    const cur = all ? [] : st.matieres.map(m => m.id);
    const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
    set({ matieres: next.length === place.matieres.length ? [] : next });
  };
  // Scolaire Cash : une classe dont les QCM ne sont pas encore triés pour l'oral est grisée, comme une classe vide.
  const soon = bank.classes.filter(c => !c.n);
  const years = [1, 2].map(y => [y, st.info.filieres.filter(f => f.annee === y)]).filter(([, l]) => l.length);
  return h('section', { class: 'card stack school-card', 'aria-label': 'Classe et matières' },
    h('h3', {}, 'Classe'),
    h('div', { class: 'row', role: 'group', 'aria-label': 'Classe' }, bank.classes.map(c =>
      btn(c.court, () => set({ classe: c.id, matieres: [], rentree: null, commun: true }), { cls: 'btn btn-small', repeat: true, disabled: !c.n, 'aria-pressed': String(c.id === st.classe), 'aria-label': `${c.court} · ${c.label}${c.n ? `, ${c.n} questions` : ', bientôt'}` }))),
    soon.length ? h('p', { class: 'small muted' }, cash ? 'Sans propositions, seules les classes dont les questions ont été préparées pour l’oral sont jouables.' : 'Les classes grisées arrivent avec les prochains lots de questions.') : null,
    years.length ? h('h3', {}, 'Filière') : null,
    years.map(([y, list]) => h('div', { class: 'stack', style: { gap: '6px' } },
      h('span', { class: 'small muted' }, y === 1 ? '1re année' : '2e année'),
      h('div', { class: 'row', role: 'group', 'aria-label': `Filière, ${y === 1 ? '1re' : '2e'} année` }, list.map(f =>
        btn(`${f.id === st.filiere.id ? '✓ ' : ''}${f.label.replace(/ (1re|2e) année$/, '')}`, () => set({ classe: st.classe, filiere: f.id, matieres: [] }), { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(f.id === st.filiere.id), 'aria-label': `${f.label}, ${f.n} questions` }))))),
    st.epoque ? lyceeChoices(st, set) : null,
    rentreeChoice(st, set),
    st.info.note && st.epoque !== 'series' ? h('p', { class: 'small muted' }, st.info.note) : null,
    h('h3', {}, 'Matières'),
    h('div', { class: 'row', role: 'group', 'aria-label': 'Matières' },
      btn(`${all ? '✓ ' : ''}Toutes`, () => set({ matieres: [] }), { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(all) }),
      place.matieres.map(m => { const on = !all && st.matieres.some(x => x.id === m.id);
        return btn(`${on ? '✓ ' : ''}${m.icon} ${m.label}`, () => toggle(m.id), { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(on), 'aria-label': `${m.label}, ${m.n} questions` }); })),
    st.keys.length > 1 ? h('div', { class: 'stack', style: { gap: '6px' } },
      h('span', { style: { fontWeight: 700 } }, 'Déroulé des manches'),
      h('div', { class: 'row', role: 'group', 'aria-label': 'Déroulé des manches' }, SCHOOL_HOWS.map(x =>
        btn(`${x.icon} ${x.label}`, () => set({ how: x.id }), { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(x.id === st.how) })))) : null,
    h('p', { class: 'small muted' }, `${st.matieres.reduce((a, m) => a + m.n, 0)} questions pour ce choix, tirées des notions du programme${st.rentree?.actuel ? ' en vigueur' : ''}. ${st.filiere ? 'Une question commune à plusieurs filières sert à chacune. ' : ''}${cash ? 'Réponses à donner à voix haute.' : 'Elles n’apparaissent dans aucun mode de soirée.'}`));
}

export function schoolRules(d, plan) {
  const st = draftSchool(d);
  const sc = draftOptions(d).scale, cash = d.mode === 'scolaire-cash';
  const solo = (d.config === 'solo' ? d.people.length : d.teamCount) === 1;
  return h('ul', { class: 'list-plain' },
    h('li', {}, `${st.filiere ? `${st.info.label} ` : ''}${st.codes ? st.place.label : st.info?.label ?? ''} · ${st.matieres.map(m => m.label).join(', ')}.`),
    h('li', {}, `${plan.questions} question${plan.questions > 1 ? 's' : ''} en ${plan.rounds} manche${plan.rounds > 1 ? 's' : ''}. ${st.how === 'vote' ? 'Avant chaque manche, la table vote pour la matière.' : st.how === 'hasard' ? 'Une matière tirée au sort à chaque manche.' : st.keys.length > 1 ? 'Les matières sont mélangées.' : ''}`),
    h('li', {}, sc.every(v => v === 1) ? 'Une bonne réponse vaut 1 point.' : `Une bonne réponse vaut ${sc[0]}, ${sc[1]} ou ${sc[2]} points selon son niveau (●, ●●, ●●●). À chaque tour, le niveau est le même pour tous.`),
    h('li', {}, `Difficulté : ${DIFFICULTIES.find(x => x.id === d.difficulty).label}, pour un élève de la classe. Une erreur ou une passe vaut 0.`),
    cash ? h('li', {}, `Aucune proposition : annoncez votre réponse à voix haute, puis affichez la solution. ${solo ? 'Vous jugez vous-même, en toute honnêteté.' : 'Le joueur suivant accorde ou refuse les points.'} L’arbitrage se rectifie avant la question suivante.`) : null,
    h('li', {}, 'Après chaque réponse, la règle à retenir s’affiche. À la fin : bilan par matière et questions à revoir.'),
    (d.config === 'solo' ? d.people.length : d.teamCount) > 1 ? h('li', {}, 'Le téléphone passe de main en main : la question reste cachée jusqu’à « Prêts ! ». Égalité en tête : départage, une question chacun.') : null);
}

/** Sous la correction : chapitre et notion du programme (jamais avant la réponse : ils pourraient la donner). */
export function schoolNote(q) {
  if (!q?.classe) return null;
  const info = app.school.school, c = info.classes.find(x => x.id === q.classe);
  // La sélection jouée si on la connaît : la même question sert souvent à plusieurs filières, classes ou époques.
  const key = app.game?.state?.meta?.pick?.keys?.[0], sel = isSchoolKey(key) ? parseSchoolKey(key) : null;
  const label = sel?.codes ? placeLabel(app.school, sel.classe, sel.codes, sel.periode) : c?.court ?? q.classe;
  return h('p', { class: 'small muted' }, `📘 Programme de ${label}${q.chapitre ? ` · ${q.chapitre}` : ''}${q.notion ? ` · ${q.notion}` : ''}`);
}

/** Validation d'une réponse de Scolaire Cash : réponses proches mais fausses, et critère pour trancher. */
export function judgeNote(q) {
  if (!q?.refus?.length && !q?.critere) return null;
  return h('div', { class: 'stack', style: { gap: '4px' } },
    q.refus?.length ? h('p', { class: 'small' }, h('strong', {}, '✗ À refuser : '), q.refus.join(', ')) : null,
    q.critere ? h('p', { class: 'small' }, h('strong', {}, 'Pour trancher : '), q.critere) : null);
}

/** Podium : réussite par matière, puis questions à revoir avec leur règle. */
export function schoolSummary(s) {
  const { rows, review } = schoolReport(s, bankOf(s));
  const units = s.meta.units;
  return [
    h('section', { class: 'card stack school-report' }, h('h3', {}, '🎒 Bilan par matière'),
      h('ul', { class: 'list-plain' }, rows.map(r => h('li', {},
        h('div', { class: 'row' }, h('span', { class: 'grow' }, `${r.icon} ${r.label}`), h('strong', {}, `${r.right}/${r.asked}`)),
        h('div', { class: 'school-bar', 'aria-hidden': 'true' }, h('span', { style: { width: `${Math.round(100 * r.right / r.asked)}%` } })),
        units.length > 1 ? h('p', { class: 'small muted' }, units.map((u, i) => r.byUnit[i].asked ? `${u.name} ${r.byUnit[i].right}/${r.byUnit[i].asked}` : null).filter(Boolean).join(' · ')) : null)))),
    review.length ? h('details', { class: 'card school-review' },
      h('summary', {}, `À revoir : ${review.length} question${review.length > 1 ? 's' : ''}`),
      h('ul', { class: 'list-plain' }, review.map(({ q, unit }) => h('li', { class: 'stack', style: { gap: '4px' } },
        units.length > 1 ? unitBadge(units[unit]) : null,
        h('p', {}, q.question), qImage(q, { small: true }), h('p', {}, h('strong', {}, `→ ${q.choix[q.solution]}`)), h('p', { class: 'small' }, q.explication), schoolNote(q)))))
      : h('p', { class: 'center' }, '🌟 Sans faute : rien à revoir !'),
  ];
}
