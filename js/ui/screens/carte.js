// Thèmes à la carte (v1.0.0-rc.9) : choisir des thèmes précis (transversaux, soirées à thème, catégories, sous-thèmes)
// puis la façon de les jouer : vote à chaque manche, un thème au hasard à chaque manche, ou tout mélangé.
// Depuis l'accueil : la sélection prépare une nouvelle partie (joueurs puis mode). Depuis « Quel jeu ? » : elle
// s'applique au brouillon en cours.
import { h, btn, toast } from '../dom.js';
import { app, go, ensureSoiree, startDraftFromSoiree, teamsMatchPeople, reshuffleTeams } from '../../app.js';
import { THEMES } from '../../config.js';
import { themeInfo, groupSet, mixKey } from '../../questions/bank.js';
import { PICK_HOWS, activePick } from '../../questions/carte.js';
import { rngFor, shuffle, newSeed } from '../../core/rng.js';
import { topbar } from './setup.js';

const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'\-]/g, ' ');
const MAX_KEYS = 40;
const FAMILLE_ORDER = ['Expressions et clins d’œil', 'Gens et destins', 'Couleurs, chiffres et formes', 'Lieux et voyages', 'Nature et animaux', 'À table !', 'Histoire et société', 'Sciences et inventions', 'Écrans et scène', 'Sport et jeux', 'Mythes, croyances et mystères', 'Mots et langue', 'Divers'];
let query = '';
const open = new Set();
const openCats = new Set(); // catégories dépliées (sous-thèmes et groupes précis visibles)

/** Sélection en cours d'édition : celle du brouillon, sinon la dernière jouée. */
function editing() {
  app.carte ??= structuredClone(activePick(app.draft?.pick) ?? activePick(app.settings.lastPick) ?? { how: 'vote', keys: [] });
  return app.carte;
}

/** Nombre de QCM jouables (hors questions d'expert) d'une clé, mis en cache par la banque. */
function qcmCount(key) {
  app.bank._qcmCount ??= new Map();
  if (!app.bank._qcmCount.has(key)) {
    const set = groupSet(app.bank, key);
    let n = 0;
    for (const id of set) { const q = app.bank.byId.get(id); if (q?.type === 'qcm' && !q.expert) n++; }
    app.bank._qcmCount.set(key, n);
  }
  return app.bank._qcmCount.get(key);
}

/** Résumé d'une sélection : « 🗳 Vote · 💦 Cascades, 🍮 Desserts +3 ». */
export function pickSummary(pick) {
  const p = activePick(pick);
  if (!p) return '';
  const how = PICK_HOWS.find(x => x.id === p.how);
  const names = p.keys.slice(0, 2).map(k => { const t = themeInfo(app.bank, k); return `${t.icon} ${t.label}`; });
  return `${how.icon} ${names.join(', ')}${p.keys.length > 2 ? ` +${p.keys.length - 2}` : ''}`;
}

export function carteScreen() {
  const cats = app.categories;
  const sel = editing();
  const back = () => { app.carte = null; go(app.params.back ?? 'home', app.params.backParams ?? {}); };
  if (!cats) return h('main', { class: 'screen' }, topbar('🎯 Thèmes à la carte', back), h('p', {}, 'Cette banque ne fournit pas de catégories (categories.json absent).'));
  const selected = new Set(sel.keys);
  const toggle = (k) => {
    if (selected.has(k)) sel.keys = sel.keys.filter(x => x !== k);
    else { if (sel.keys.length >= MAX_KEYS) { toast(`${MAX_KEYS} thèmes au plus.`); return; } sel.keys = [...sel.keys, k]; }
    app.render();
  };
  const chip = (k, extraLabel = '') => {
    const t = themeInfo(app.bank, k), n = qcmCount(k), on = selected.has(k);
    return btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, `${on ? '✓ ' : ''}${t.icon} `), t.label, h('span', { class: 'cat-count' }, ` ${n}`)), () => toggle(k),
      { cls: 'btn btn-small cat-chip' + (on ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(on), title: t.description || undefined,
        'aria-label': `${t.label}, ${n} questions : ${on ? 'choisi' : 'non choisi'}`, dataset: { k: norm(`${t.label} ${t.description ?? ''} ${extraLabel}`) } });
  };
  const section = (id, title, hint, chips, { blocks = false, count = chips.length } = {}) => h('section', { class: 'card stack carte-sec', dataset: { sec: id } },
    h('details', { class: 'cat-details', open: open.has(id) || !!query, ontoggle: (e) => { if (query) return; if (e.target.open) open.add(id); else open.delete(id); } },
      h('summary', { class: 'cat-summary-toggle' }, h('strong', {}, title), h('span', { class: 'small muted' }, ` · ${count}`)),
      hint ? h('p', { class: 'small muted' }, hint) : null,
      blocks ? h('div', { class: 'stack carte-cats' }, chips) : h('div', { class: 'cat-chips', role: 'group', 'aria-label': title }, chips)));

  // v1.0.0-rc.11 : chaque catégorie se déplie d'un clic sur ses sous-thèmes et ses groupes précis, choisis d'un clic.
  const precisOf = new Map();
  for (const c of cats.collections) if (c.precis) precisOf.set(c.parent, [...(precisOf.get(c.parent) ?? []), c]);
  const catBlock = (c) => {
    const subs = [
      ...(precisOf.get(c.id) ?? []).map(g => chip(`col:${g.id}`, c.label)),
      ...(c.sousThemes.length > 1 ? c.sousThemes.filter(st => qcmCount(`st:${c.theme}::${st}`) > 0).map(st => chip(`st:${c.theme}::${st}`, c.label)) : []), // un seul sous-thème = la catégorie
    ];
    const isOpen = openCats.has(c.id);
    const subId = `sub-${c.id}`;
    return h('div', { class: 'carte-cat', dataset: { cat: c.id } },
      h('div', { class: 'row carte-cat-head' },
        chip(`cat:${c.id}`),
        subs.length > 1 ? btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, isOpen ? '▾ ' : '▸ '), `${subs.length} plus précis`), () => { if (openCats.has(c.id)) openCats.delete(c.id); else openCats.add(c.id); open.add(`t-${c.theme}`); app.render(); },
          { cls: 'btn btn-small btn-ghost carte-cat-toggle', repeat: true, 'aria-expanded': String(isOpen), 'aria-controls': subId, 'aria-label': `${subs.length} plus précis dans ${c.label}` }) : null),
      subs.length > 1 ? h('div', { class: 'cat-chips carte-sub', id: subId, role: 'group', 'aria-label': `${c.label} : plus précis`, hidden: !isOpen }, subs) : null);
  };

  const tx = cats.collections.filter(c => c.transversal).sort((a, b) => a.label.localeCompare(b.label, 'fr'));
  const soirees = cats.collections.filter(c => !c.transversal && !c.precis);
  const families = [...new Set(tx.map(c => c.famille))].sort((a, b) => FAMILLE_ORDER.indexOf(a) - FAMILLE_ORDER.indexOf(b));
  const catsByTheme = THEMES.map(t => ({ t, list: cats.categories.filter(c => c.theme === t.id && qcmCount(`cat:${c.id}`) > 0) })).filter(x => x.list.length);

  const filter = (root, q) => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    for (const sec of root.querySelectorAll('.carte-sec')) {
      let any = false;
      for (const c of sec.querySelectorAll('.cat-chip')) { const ok = !words.length || words.every(w => c.dataset.k.includes(w)); c.hidden = !ok; any ||= ok; }
      for (const b of sec.querySelectorAll('.carte-cat')) { // catégorie : visible si elle ou un de ses sous-thèmes correspond
        const sub = b.querySelector('.carte-sub');
        const subHit = !!sub && [...sub.querySelectorAll('.cat-chip')].some(c => !c.hidden);
        const headHit = !b.querySelector('.carte-cat-head .cat-chip').hidden;
        b.hidden = words.length > 0 && !subHit && !headHit;
        if (sub) sub.hidden = words.length ? !subHit : !openCats.has(b.dataset.cat);
        if (words.length && !headHit && subHit) b.querySelector('.carte-cat-head .cat-chip').hidden = false;
      }
      sec.hidden = !any && words.length > 0;
      const det = sec.querySelector('details'); if (words.length && any) det.open = true;
    }
  };

  const union = sel.keys.length ? qcmCount(mixKey([...sel.keys].sort())) : 0;
  const how = PICK_HOWS.find(x => x.id === sel.how) ?? PICK_HOWS[0];
  const fromMode = app.params.back === 'mode' || app.params.back === 'explain';
  const confirm = async () => {
    if (!sel.keys.length) { toast('Choisissez au moins un thème.'); return; }
    const pick = { how: sel.how, keys: [...sel.keys] };
    app.carte = null;
    if (fromMode && app.draft) { app.draft.pick = pick; go(app.params.back, app.params.backParams ?? {}); return; }
    await ensureSoiree();
    const d = startDraftFromSoiree();
    if (d.config === 'teams' && !teamsMatchPeople()) reshuffleTeams();
    d.pick = pick;
    go('players');
  };
  const surprise = () => {
    const rng = rngFor(newSeed(), 'surprise');
    const list = shuffle(rng, tx.filter(c => qcmCount(`col:${c.id}`) >= 40)).slice(0, 6).map(c => `col:${c.id}`);
    sel.keys = list; sel.how = 'hasard'; app.render();
  };

  const root = h('main', { class: 'screen cat-screen carte-screen' },
    topbar('🎯 Thèmes à la carte', back),
    h('p', { class: 'small muted' }, 'Choisissez un ou plusieurs thèmes, puis comment les jouer. Le nombre à côté de chaque thème est son stock de questions à choix.'),
    h('section', { class: 'card stack' },
      h('h3', {}, sel.keys.length ? `Ma sélection · ${sel.keys.length} thème${sel.keys.length > 1 ? 's' : ''} · ${union} questions` : 'Ma sélection'),
      sel.keys.length
        ? h('div', { class: 'cat-chips', role: 'group', 'aria-label': 'Thèmes choisis' }, sel.keys.map(k => {
            const t = themeInfo(app.bank, k);
            return btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, `${t.icon} `), `${t.label} `, h('span', { 'aria-hidden': 'true' }, '✕')), () => toggle(k), { cls: 'btn btn-small cat-chip', repeat: true, 'aria-label': `${t.label} (retirer)` });
          }))
        : h('p', { class: 'small muted' }, 'Aucun thème pour l’instant. Pas d’idée ? Laissez faire la chance :'),
      h('div', { class: 'row' },
        btn('🎲 Surprends-moi (6 thèmes)', surprise, { cls: 'btn btn-small', repeat: true }),
        sel.keys.length ? btn('Tout retirer', () => { sel.keys = []; app.render(); }, { cls: 'btn btn-small btn-ghost', repeat: true }) : null)),
    h('section', { class: 'card stack' },
      h('h3', {}, 'Comment jouer ces thèmes ?'),
      h('div', { class: 'stack', role: 'group', 'aria-label': 'Façon de jouer la sélection' }, PICK_HOWS.map(x =>
        btn(h('span', { style: { textAlign: 'left' } }, h('strong', {}, `${x.icon} ${x.label}`), h('span', { class: 'small muted', style: { display: 'block' } }, x.hint)),
          () => { sel.how = x.id; app.render(); }, { cls: 'btn carte-how' + (sel.how === x.id ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(sel.how === x.id) }))),
      h('p', { class: 'small muted' }, how.id === 'mix' ? 'Valable dans tous les modes.' : 'Pour Apéro, Prise de risque, La Roulette, Contre-la-montre et Le Grand Pari. Le Duel et Le Fauteuil jouent la sélection mélangée.')),
    h('label', { class: 'stack' }, h('span', { class: 'small' }, 'Rechercher un thème (facultatif)'),
      h('input', { type: 'search', class: 'input', value: query, placeholder: 'ex. : cascade, crème, manga, Napoléon…', autocomplete: 'off', enterkeyhint: 'search', oninput: (e) => { query = e.target.value; filter(root, query); } })),
    h('h3', { class: 'carte-h' }, `✨ Thèmes transversaux · ${tx.length}`),
    h('p', { class: 'small muted' }, 'Des questions de tout le jeu, regroupées autrement. Ce sont aussi les thèmes surprises de La Roulette.'),
    ...families.map(f => { const list = tx.filter(c => c.famille === f); return section(`tx-${f}`, f, list.slice(0, 3).map(c => c.label).join(' · ') + '…', list.map(c => chip(`col:${c.id}`))); }),
    h('h3', { class: 'carte-h' }, '📂 Par thème, catégorie et sous-thème'),
    section('soirees', '🎉 Soirées à thème', null, soirees.map(c => chip(`col:${c.id}`))),
    ...catsByTheme.map(({ t, list }) => section(`t-${t.id}`, `${t.icon} ${t.label}`, 'Touchez une catégorie pour la choisir entière, ou « plus précis » pour ses sous-thèmes.', list.map(catBlock), { blocks: true, count: list.length })),
    h('div', { class: 'bottom stack focus-bar' },
      sel.keys.length && union < 40 ? h('p', { class: 'small danger-text', role: 'note' }, 'Peu de questions : ajoutez un thème, ou le jeu proposera une partie plus courte.') : null,
      btn(fromMode ? '✓ Valider ma sélection' : sel.keys.length ? `Jouer ces thèmes (${sel.keys.length}) → joueurs et mode` : 'Choisissez au moins un thème', confirm, { cls: 'btn btn-primary', repeat: true, disabled: !sel.keys.length })));
  if (query) queueMicrotask(() => filter(root, query));
  return root;
}
