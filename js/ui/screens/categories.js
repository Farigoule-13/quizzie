// Choix des catégories (v1.0.0-rc.2) : préréglages en un geste, soirée à thème (collection), puis bascule fine par
// thème (rubriques repliables) et par catégorie. Une question peut appartenir à plusieurs catégories : elle reste
// jouable tant qu'une de ses catégories est active.
// Le réglage est commun à tous les modes (themesOff) ; il est mémorisé sur l'appareil et enregistré dans chaque partie.
import { h, btn, toast } from '../dom.js';
const isCatKey = (k) => typeof k === 'string' && k.startsWith('cat:');
import { app, go, saveSettings } from '../../app.js';
import { THEMES } from '../../config.js';
import { offFilter, countByCategory, countBySousTheme, activePreset, toggleCategory, setTheme, expandThemes, presetOff, catKey, isColKey, isOptKey, isStKey, activeCollection, setCollection, expertOn, setExpert, focusOf, toggleFocus, clearFocus } from '../../questions/categories.js';
import { topbar } from './setup.js';

const MIN_QCM = 120; // en dessous, une partie de 30 questions en Mélangé risque de manquer de stock
const openThemes = new Set(); // rubriques de thème dépliées (gardées d'un affichage à l'autre)

export function currentOff() { return app.draft?.themesOff ?? app.settings.themesOff ?? []; }

export async function setOff(list) {
  const off = [...new Set(list)];
  if (app.draft) app.draft.themesOff = off;
  await saveSettings({ themesOff: off });
  app.render();
}

/** Résumé court : « 🎄 Noël · Soirée grand public · 89/103 catégories ». */
export function categorySummary(off = currentOff()) {
  const cats = app.categories;
  if (!cats) return off.length ? `${off.length} thème(s) exclu(s)` : 'Tous les thèmes';
  const expanded = expandThemes(cats, off);
  const on = cats.categories.filter(c => !expanded.includes(catKey(c.id))).length;
  const focus = focusOf(expanded);
  if (focus.size) {
    const names = [...focus].map(k => k.split('::')[1]);
    return `🔎 Partie ciblée : ${names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ')}${expertOn(expanded) ? ' · 🎓 expert' : ''}`;
  }
  const p = activePreset(cats, expanded);
  const col = activeCollection(cats, expanded);
  return `${col ? `${col.icon} ${col.label} · ` : ''}${p ? `${p.icon} ${p.label} · ` : ''}${on}/${cats.categories.length} catégories${expertOn(expanded) ? ' · 🎓 expert' : ''}`;
}

export function categoriesScreen() {
  const cats = app.categories;
  const back = () => go(app.params.back ?? 'home', app.params.backParams ?? {});
  if (!cats) {
    return h('main', { class: 'screen' }, topbar('🎯 Catégories', back),
      h('p', {}, 'Cette banque de questions ne fournit pas de catégories fines (fichier categories.json absent).'),
      h('p', { class: 'muted small' }, 'Les thèmes entiers restent réglables dans « Personnaliser », avant une partie.'));
  }
  const off = expandThemes(cats, currentOff());
  const offSet = new Set(off);
  const isOff = offFilter(cats, off);
  const col = activeCollection(cats, off);
  const colKeys = off.filter(k => isColKey(k) || isOptKey(k)); // collection et options, gardées par les boutons globaux
  const expert = expertOn(off);
  const nExpert = app.bank.hasExpert ? [...app.bank.byId.values()].filter(q => q.expert).length : 0;
  // Stock affiché : questions de la collection choisie (ou de toute la banque), principales et secondaires.
  const counts = countByCategory(cats, app.bank, (q) => (q.expert && !expert) || (col ? !col.questions.has(q.id) : false));
  const available = app.bank.qcm.filter(q => !isOff(q)).length;
  const availableVf = app.bank.vf.filter(q => !isOff(q)).length;
  const expertIn = expert ? app.bank.qcm.filter(q => q.expert && !isOff(q)).length : 0;
  const onCats = cats.categories.filter(c => !offSet.has(catKey(c.id)));
  const preset = activePreset(cats, off);
  const multi = cats.secondary?.size ?? 0;
  const focus = focusOf(off);
  const toFocus = () => go('focus', { back: app.params.back, backParams: app.params.backParams });

  const change = async (next) => {
    const nextOn = cats.categories.filter(c => !next.includes(catKey(c.id)));
    if (!nextOn.length) { toast('Gardez au moins une catégorie.'); return; }
    await setOff(next);
  };

  return h('main', { class: 'screen cat-screen' },
    topbar('🎯 Catégories', back),
    h('p', { class: 'cat-summary', 'aria-live': 'polite' },
      focus.size ? h('strong', {}, `🔎 Partie ciblée : ${focus.size} sous-thème${focus.size > 1 ? 's' : ''}`) : h('strong', {}, `${onCats.length}/${cats.categories.length} catégories`), ` · ${available + availableVf} questions jouables : ${available} QCM + ${availableVf} vrai/faux`,
      expert ? ` (dont ${expertIn} d’expert)` : nExpert ? ` · ${nExpert} questions d’expert en plus si vous les activez` : '',
      col ? h('span', { class: 'tag', style: { marginLeft: '8px' } }, `${col.icon} ${col.label}`) : null,
      preset ? h('span', { class: 'tag', style: { marginLeft: '8px' } }, `${preset.icon} ${preset.label}`) : null),
    available < MIN_QCM && !focus.size ? h('div', { class: 'banner danger small', role: 'alert' },
      h('p', {}, `Attention : ${available} questions seulement. Une partie longue risque de manquer de questions ; ajoutez des catégories ou jouez en express.`)) : null,

    h('section', { class: 'card stack carte-promo' },
      h('h3', {}, '🎯 Thèmes à la carte'),
      h('p', { class: 'small muted' }, 'Le plus simple pour lancer une partie sur des thèmes précis (cascades, desserts à la crème, mangas…) : choisissez-les, puis jouez-les tous mélangés, au vote ou au hasard à chaque manche.'),
      btn('🎯 Choisir mes thèmes', () => go('carte', { back: 'categories', backParams: app.params }), { cls: 'btn btn-small', repeat: true })),
    h('section', { class: 'card stack' + (focus.size ? ' cat-focus-on' : '') },
      h('h3', {}, '🔎 Partie ciblée'),
      focus.size
        ? [h('p', { class: 'small' }, `Seules les questions de ${focus.size > 1 ? `ces ${focus.size} sous-thèmes` : 'ce sous-thème'} sont tirées (${available} à choix). Les catégories ci-dessous sont ignorées tant que la partie ciblée est active.`),
          h('div', { class: 'cat-chips', role: 'group', 'aria-label': 'Sous-thèmes choisis' }, [...focus].map(k => {
            const [theme, st] = k.split('::');
            return btn(h('span', {}, `${st} `, h('span', { 'aria-hidden': 'true' }, '✕')), () => change(toggleFocus(off, theme, st)),
              { cls: 'btn btn-small cat-chip', repeat: true, 'aria-label': `Retirer ${st}` });
          })),
          h('div', { class: 'row' },
            btn('➕ Modifier les sous-thèmes', toFocus, { cls: 'btn btn-small', repeat: true }),
            btn('Annuler la partie ciblée', () => change(clearFocus(off)), { cls: 'btn btn-small btn-ghost', repeat: true }))]
        : [h('p', { class: 'small muted' }, 'Pour une partie très précise : choisissez un ou plusieurs sous-thèmes (Cryptographie, Rois et reines de France, Tubes des années 1990…) et seules leurs questions seront tirées.'),
          btn('🔎 Choisir des sous-thèmes', toFocus, { cls: 'btn btn-small', repeat: true })]),

    h('section', { class: 'card stack' },
      h('h3', {}, 'En un geste'),
      h('div', { class: 'cat-presets', role: 'group', 'aria-label': 'Préréglages' },
        cats.presets.map(p => btn(h('span', {}, h('span', { class: 'cat-preset-title' }, `${p.icon} ${p.label}`), h('span', { class: 'small muted cat-preset-desc' }, p.description)),
          () => change(presetOff(p, off)), { cls: 'btn cat-preset', repeat: true, 'aria-pressed': String(preset?.id === p.id) }))),
      h('div', { class: 'row' },
        btn('⇄ Inverser la sélection', () => change([...cats.categories.filter(c => !offSet.has(catKey(c.id))).map(c => catKey(c.id)), ...colKeys, ...off.filter(isStKey)]), { cls: 'btn btn-small btn-ghost', repeat: true }),
        btn('✓ Tout réactiver', () => change([...colKeys, ...off.filter(isStKey)]), { cls: 'btn btn-small btn-ghost', repeat: true, disabled: !off.some(isCatKey) }))),

    nExpert ? h('section', { class: 'card stack' },
      h('h3', {}, '🎓 Questions d’expert'),
      h('p', { class: 'small muted' }, `Les sciences pointues ont deux niveaux de plus, « Expert » (premier cycle du supérieur) et « Spécialiste » (master ou métier) : ${nExpert} questions, jouées comme des questions difficiles. Elles ne sortent que si vous les activez.`),
      btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, expert ? '✓ ' : ''), expert ? 'Questions d’expert activées' : 'Activer les questions d’expert'),
        () => change(setExpert(off, !expert)), { cls: 'btn btn-small' + (expert ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(expert) })) : null,
    cats.collections.length ? h('section', { class: 'card stack' },
      h('h3', {}, '🎉 Soirée à thème'),
      h('p', { class: 'small muted' }, 'Choisissez une collection : seules ses questions sont tirées, parmi les catégories actives.'),
      h('div', { class: 'cat-chips', role: 'group', 'aria-label': 'Collections' },
        btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, col ? '' : '✓ '), 'Aucune'), () => change(setCollection(off, null)),
          { cls: 'btn btn-small cat-chip' + (col ? ' btn-ghost' : ''), repeat: true, 'aria-pressed': String(!col) }),
        cats.collections.filter(c => !c.transversal && !c.precis).map(c => {
          const on = col?.id === c.id;
          return btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, on ? '✓ ' : ''), `${c.icon} ${c.label}`, h('span', { class: 'cat-count' }, ` ${c.questions.size}`)),
            () => change(setCollection(off, on ? null : c.id)),
            { cls: 'btn btn-small cat-chip' + (on ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(on), title: c.description,
              'aria-label': `${c.label}, ${c.questions.size} questions : ${on ? 'choisie' : 'non choisie'}` });
        }))) : null,

    THEMES.filter(t => cats.categories.some(c => c.theme === t.id)).map(t => {
      const list = cats.categories.filter(c => c.theme === t.id);
      const nOn = list.filter(c => !offSet.has(catKey(c.id))).length;
      return h('section', { class: 'card stack cat-theme' },
        h('div', { class: 'row', style: { flexWrap: 'nowrap' } },
          h('h3', { class: 'grow' }, `${t.icon} ${t.label}`, h('span', { class: 'small muted' }, ` · ${nOn}/${list.length}`)),
          btn(nOn === list.length ? 'Aucune' : 'Toutes', () => change(setTheme(cats, off, t.id, nOn !== list.length)),
            { cls: 'btn btn-small btn-ghost', repeat: true, 'aria-label': nOn === list.length ? `Aucune catégorie en ${t.label} (tout désactiver)` : `Toutes les catégories en ${t.label} (tout activer)` })),
        h('details', { class: 'cat-details', open: openThemes.has(t.id), ontoggle: (e) => { if (e.target.open) openThemes.add(t.id); else openThemes.delete(t.id); } },
        h('summary', { class: 'cat-summary-toggle' }, openThemes.has(t.id) ? 'Masquer les catégories' : `Voir les ${list.length} catégories`),
        h('div', { class: 'cat-chips', role: 'group', 'aria-label': t.label }, list.map(c => {
          const on = !offSet.has(catKey(c.id));
          const n = counts.get(c.id) ?? { qcm: 0, vf: 0 };
          return btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, on ? '✓ ' : '✗ '), `${c.icon} ${c.label}`,
            h('span', { class: 'cat-count' }, ` ${n.qcm + n.vf}`), c.palmares ? h('span', { class: 'cat-flag', title: 'Palmarès ou liste générée' }, ' 🏆') : null),
          () => change(toggleCategory(cats, off, c.id)),
          { cls: 'btn btn-small cat-chip' + (on ? '' : ' btn-ghost off'), repeat: true, 'aria-pressed': String(on), 'aria-label': `${c.label}, ${n.qcm + n.vf} questions : ${on ? 'activée' : 'désactivée'}` });
        }))));
    }),
    h('p', { class: 'small muted' }, '🏆 = palmarès ou liste tirée d’une source (prix, Nobel, UNESCO, musée). '
      + (multi ? `Certaines questions appartiennent à plusieurs catégories (${multi} dans cette banque) : elles restent tirées tant qu’une de leurs catégories est active. ` : '')
      + 'Les réglages valent pour tous les modes : vote, Quiz général, thèmes du Duel et Sprint. Ils sont mémorisés sur cet appareil.'),
    btn('✓ Terminé', back, { cls: 'btn btn-primary btn-block', repeat: true }));
}

// ---------- Partie ciblée (v1.0.0-rc.7) ----------
// Choix d'un ou plusieurs sous-thèmes, parcourus par thème puis par catégorie, avec une recherche facultative.
const openFocus = new Set(); // thèmes dépliés dans cet écran
let focusQuery = '';
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
const FOCUS_MIN = 30; // en dessous, une partie normale risque de manquer de questions

export function focusScreen() {
  const cats = app.categories;
  const back = () => go('categories', { back: app.params.back, backParams: app.params.backParams });
  if (!cats) { go('categories', app.params); return h('main', { class: 'screen' }); }
  const off = expandThemes(cats, currentOff());
  const expert = expertOn(off);
  const focus = focusOf(off);
  const counts = countBySousTheme(app.bank, (q) => q.expert && !expert);
  const isOff = offFilter(cats, off);
  const available = focus.size ? app.bank.qcm.filter(q => !isOff(q)).length : 0;
  const total = [...focus].reduce((n, k) => n + (counts.get(k) ?? 0), 0);

  const filter = (root, q) => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    for (const sec of root.querySelectorAll('.focus-theme')) {
      let any = false;
      for (const grp of sec.querySelectorAll('.focus-cat')) {
        let anyCat = false;
        for (const chip of grp.querySelectorAll('.cat-chip')) {
          const ok = !words.length || words.every(w => chip.dataset.k.includes(w));
          chip.hidden = !ok; anyCat ||= ok;
        }
        grp.hidden = !anyCat; any ||= anyCat;
      }
      sec.hidden = !any;
      const det = sec.querySelector('details');
      if (words.length && any) det.open = true;
      else if (!words.length) det.open = openFocus.has(sec.dataset.theme);
    }
    root.querySelector('.focus-none').hidden = !words.length || [...root.querySelectorAll('.focus-theme')].some(s => !s.hidden);
  };

  const themes = THEMES.filter(t => cats.categories.some(c => c.theme === t.id)).map(t => {
    const list = cats.categories.filter(c => c.theme === t.id)
      .map(c => ({ c, sts: c.sousThemes.filter(st => (counts.get(`${t.id}::${st}`) ?? 0) > 0) }))
      .filter(x => x.sts.length);
    const nSel = list.reduce((n, x) => n + x.sts.filter(st => focus.has(`${t.id}::${st}`)).length, 0);
    const nSt = list.reduce((n, x) => n + x.sts.length, 0);
    return h('section', { class: 'card stack focus-theme', dataset: { theme: t.id } },
      h('details', { class: 'cat-details', open: openFocus.has(t.id), ontoggle: (e) => { if (focusQuery) return; if (e.target.open) openFocus.add(t.id); else openFocus.delete(t.id); } },
        h('summary', { class: 'cat-summary-toggle' }, h('strong', {}, `${t.icon} ${t.label}`), h('span', { class: 'small muted' }, ` · ${nSt} sous-thèmes${nSel ? ` · ${nSel} choisi${nSel > 1 ? 's' : ''}` : ''}`)),
        list.map(({ c, sts }) => h('div', { class: 'stack focus-cat' },
          h('h4', { class: 'small muted focus-cat-title' }, `${c.icon} ${c.label}`),
          h('div', { class: 'cat-chips', role: 'group', 'aria-label': c.label }, sts.map(st => {
            const k = `${t.id}::${st}`; const on = focus.has(k); const n = counts.get(k) ?? 0;
            return btn(h('span', {}, h('span', { 'aria-hidden': 'true' }, on ? '✓ ' : ''), st, h('span', { class: 'cat-count' }, ` ${n}`)),
              async () => { await setOff(toggleFocus(off, t.id, st)); },
              { cls: 'btn btn-small cat-chip' + (on ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(on),
                'aria-label': `${st}, ${n} questions : ${on ? 'choisi' : 'non choisi'}`, dataset: { k: norm(`${st} ${c.label} ${t.label}`) } });
          }))))));
  });

  const root = h('main', { class: 'screen cat-screen focus-screen' },
    topbar('🔎 Partie ciblée', back),
    h('p', { class: 'small muted' }, 'Touchez un ou plusieurs sous-thèmes : seules leurs questions seront tirées, dans tous les modes. Les catégories désactivées sont ignorées ; l’option « Questions d’expert » reste valable.'),
    h('label', { class: 'stack' }, h('span', { class: 'small' }, 'Rechercher un sous-thème (facultatif)'),
      h('input', { type: 'search', class: 'input', value: focusQuery, placeholder: 'ex. : crypto, rois, jazz…', autocomplete: 'off', enterkeyhint: 'search',
        oninput: (e) => { focusQuery = e.target.value; filter(root, focusQuery); } })),
    h('p', { class: 'small muted focus-none', hidden: true }, 'Aucun sous-thème ne correspond à cette recherche.'),
    themes,
    h('div', { class: 'bottom stack focus-bar' },
      h('p', { class: 'small', 'aria-live': 'polite' }, focus.size
        ? h('span', {}, h('strong', {}, `${focus.size} sous-thème${focus.size > 1 ? 's' : ''}`), ` · ${available} questions à choix (${total} au total)`)
        : 'Aucun sous-thème choisi : la partie suit les catégories.'),
      focus.size && available < FOCUS_MIN ? h('p', { class: 'small danger-text', role: 'note' }, 'Peu de questions : ajoutez un sous-thème ou jouez en express. Avant le lancement, le jeu proposera de réduire la partie si besoin.') : null,
      h('div', { class: 'row', style: { flexWrap: 'nowrap' } },
        focus.size ? btn('Tout retirer', async () => { await setOff(clearFocus(off)); }, { cls: 'btn btn-ghost', repeat: true }) : null,
        btn('✓ Terminé', back, { cls: 'btn btn-primary grow', repeat: true }))));
  if (focusQuery) queueMicrotask(() => filter(root, focusQuery));
  return root;
}
