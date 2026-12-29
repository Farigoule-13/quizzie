// Écrans de préparation : accueil, qui joue, équipes, mode et difficulté, explication.
import { h, btn, dialog, toast, unitBadge } from '../dom.js';
import { app, go, commitDraft, newEvening, ensureSoiree, startDraftFromSoiree, reshuffleTeams, teamsMatchPeople, stockCheck, startGame, saveSettings, abandonGame, personName, buildUnits, isCommonMode, fauteuilChampion, releaseFauteuil, draftOptions, draftSchool, setDraftSchool } from '../../app.js';
import { categorySummary } from './categories.js';
import { MODE_OPTIONS, THEME_FILTER_MODES, scaleLabel, defaultFormat, defaultSuperCash, hasTimer, timerFor, timerOptions } from '../../core/options.js';
import { FAUTEUIL } from '../../core/duel.js';
import { VERSION, LIMITS, DIFFICULTIES, MODES_INFO, SUPER_CASH, THINK_OPTIONS } from '../../config.js';
import { resizePeople, findDuplicates, initials } from '../../roster/people.js';
import { swapMembers, teamsProblems } from '../../roster/teams.js';
import { sfx } from '../../fx/audio.js';
import { createLive, resumeLive, liveBase } from '../../live/session.js';
import { isLoopback } from '../../live/local.js';
import { openPads } from '../../live/pads.js';
import { pickSummary } from './carte.js';
import { activePick, MODES_WITH_ROUNDS } from '../../questions/carte.js';
import { formatLine } from './roulette.js';
import { schoolSetupCard, schoolRules } from './scolaire.js';
import { isSchoolMode } from '../../questions/school.js';
import { displaySwitch } from '../desktop.js';
import { turnPadsMode } from '../../live/turnpads.js';

export function homeScreen() {
  const g = app.game;
  const inProgress = g && g.state.step.name !== 'podium';
  const empty = app.bank.size === 0;
  const where = inProgress ? describeStep(g.state) : '';
  return h('main', { class: 'screen' },
    h('div', { class: 'home-top' },
      btn(app.settings.sound ? '🔊 Ambiance' : '🔇 Ambiance', async () => { await saveSettings({ sound: !app.settings.sound }); if (app.settings.sound) sfx.jingle(); app.render(); },
        { cls: 'btn btn-small btn-ghost', repeat: true, 'aria-pressed': String(app.settings.sound), 'aria-label': app.settings.sound ? 'Couper l’ambiance sonore' : 'Activer l’ambiance sonore' }),
      h('span', { class: 'version' }, `v${VERSION}${globalThis.__QP_STANDALONE__ ? ' · fichier de test' : ''}`),
      displaySwitch(),
      btn('⚙', () => go('settings'), { cls: 'iconbtn', repeat: true, 'aria-label': 'Réglages et données' })),
    h('div', { class: 'stack', style: { marginTop: '6vh' } },
      h('h1', { class: 'logo' }, h('span', { class: 'q', 'aria-hidden': 'true' }, 'Q'), 'UIZ PARTY'),
      h('p', { class: 'tagline' }, 'Le plateau, c’est chez vous.')),
    h('div', { class: 'spacer' }),
    empty ? h('div', { class: 'banner danger', role: 'alert' },
      h('p', {}, h('strong', {}, 'Aucune question disponible. '), 'La banque de questions n’est pas encore installée. Importez un paquet de questions (JSON) dans Réglages → Questions.')) : null,
    inProgress ? h('button', { type: 'button', class: 'card selectable', onclick: () => { g.ui.paused = true; go('game'); } },
      h('h3', {}, '▶ Reprendre la partie'), h('p', { class: 'muted small' }, where)) : null,
    app.liveSaved && !inProgress ? h('button', { type: 'button', class: 'card selectable', onclick: async () => { await resumeLive(); go('live'); } },
      h('h3', {}, `🎭 Revenir au salon ${app.liveSaved.code}`), h('p', { class: 'muted small' }, 'Tous en scène · reconnexion de ce pupitre')) : null,
    h('div', { class: 'stack' },
      btn('✚ Nouvelle soirée', onNewEvening, { cls: 'btn btn-primary', repeat: true, disabled: empty }),
      app.soiree ? btn('↻ Continuer la soirée (mêmes joueurs)', () => { startDraftFromSoiree(); go('players'); }, { cls: 'btn btn-block', repeat: true, disabled: empty }) : null,
      btn('⚡ Apéro express · 12 questions', onExpress, { cls: 'btn btn-block', repeat: true, disabled: empty }),
      app.categories ? btn('🎯 Thèmes à la carte', () => { app.carte = null; go('carte', { back: 'home' }); }, { cls: 'btn btn-block', repeat: true, disabled: empty }) : null,
      app.school.size ? btn('🎒 Mode Scolaire', () => onSchool(), { cls: 'btn btn-block', repeat: true }) : null,
      btn('🎭 Rejoindre un salon', () => go('join'), { cls: 'btn btn-block', repeat: true }),
      app.categories ? btn(`🎯 Catégories · ${categorySummary()}`, () => go('categories', { back: 'home' }), { cls: 'btn btn-block btn-ghost', repeat: true }) : null,
      app.soiree?.history?.length ? btn('📊 La soirée (palmarès, records)', () => go('stats', { back: 'home' }), { cls: 'btn btn-block btn-ghost', repeat: true }) : null,
      app.duelHistory?.length ? btn('⚔️ Historique des duels', () => go('duelHistory', { back: 'home' }), { cls: 'btn btn-block btn-ghost', repeat: true }) : null),
    h('div', { class: 'row', style: { justifyContent: 'center' } },
      btn('Règles', () => go('rules'), { cls: 'btn btn-small btn-ghost', repeat: true }),
      btn('Crédits', () => go('credits'), { cls: 'btn btn-small btn-ghost', repeat: true }),
      btn('Mes questions', () => go('questions', { back: 'home' }), { cls: 'btn btn-small btn-ghost', repeat: true }),
      btn('Réglages', () => go('settings'), { cls: 'btn btn-small btn-ghost', repeat: true }),
      btn('🛠 Développeur', () => go('dev', { back: 'home' }), { cls: 'btn btn-small btn-ghost', repeat: true })),
  );

  async function onNewEvening() {
    if (app.soiree?.history?.length || inProgress) {
      const ok = await dialog('Nouvelle soirée ?', 'Les résultats et victoires de la soirée en cours seront effacés. Vos paquets de questions privés sont conservés.', [
        { label: 'Oui, nouvelle soirée', value: true, cls: 'btn-danger' }, { label: 'Annuler', value: false }]);
      if (!ok) return;
    }
    await newEvening();
    go('players');
  }
  async function onSchool() {
    await ensureSoiree();
    startDraftFromSoiree().mode = 'scolaire';
    go('players');
  }
  async function onExpress() {
    if (inProgress) {
      const ok = await dialog('Remplacer la partie en cours ?', 'La partie en cours sera abandonnée.', [{ label: 'Oui', value: true, cls: 'btn-danger' }, { label: 'Annuler', value: false }]);
      if (!ok) return;
      await abandonGame();
    }
    await ensureSoiree();
    const d = startDraftFromSoiree();
    if (d.config === 'teams' && !teamsMatchPeople()) reshuffleTeams();
    Object.assign(d, { mode: 'apero', express: true, difficulty: 'melange' });
    d.opts = { ...(d.opts ?? {}), apero: { ...(d.opts?.apero ?? {}), length: MODE_OPTIONS.apero.length.values[0] } };
    launch();
  }
}

function describeStep(s) {
  const mode = MODES_INFO[s.meta.mode]?.label ?? s.meta.mode;
  const st = s.step;
  if (st.name === 'vote') return `${mode} · vote du thème de la manche ${st.round + 1}`;
  if (st.turn != null) {
    const t = s.turns[st.turn];
    if (t.tb) return `${mode} · départage en cours`;
    return `${mode} · manche ${t.round + 1} · question ${s.turns.filter(x => !x.tb && x.index <= t.index).length}/${s.meta.plan.questions}`;
  }
  return mode;
}

// ---------- Qui joue ? ----------
export function playersScreen() {
  const d = app.draft ?? startDraftFromSoiree();
  const n = d.people.length;
  const soloAllowed = n <= LIMITS.soloMax;
  if (d.config === 'solo' && !soloAllowed) d.config = 'teams';
  const minPeople = d.config === 'solo' ? LIMITS.soloMin : Math.max(2, d.teamCount * LIMITS.teamSizeMin);
  const maxPeople = d.config === 'solo' ? LIMITS.soloMax : d.teamCount * LIMITS.teamSizeMax;
  const warnEl = h('p', { class: 'warn', 'aria-live': 'polite' });
  const updateDup = () => {
    const groups = findDuplicates(d.people.map(p => p.name));
    warnEl.textContent = groups.length ? `⚠ Noms en double : ${groups.map(g => g.map(i => d.people[i].name.trim()).join(' / ')).join(' ; ')}` : '';
  };
  updateDup();

  const setPeople = (k) => { d.people = resizePeople(d.people, Math.max(minPeople, Math.min(maxPeople, k))); d.teams = []; app.render(); };
  const setTeams = (k) => {
    d.teamCount = Math.max(LIMITS.teamsMin, Math.min(LIMITS.teamsMax, k));
    if (d.people.length < d.teamCount) d.people = resizePeople(d.people, d.teamCount);
    if (d.people.length > d.teamCount * LIMITS.teamSizeMax) d.people = d.people.slice(0, d.teamCount * LIMITS.teamSizeMax);
    d.teams = []; app.render();
  };

  return h('main', { class: 'screen' },
    topbar('Qui joue ?', () => go('home'), '1/3'),
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Configuration' },
      btn('👤 Chacun pour soi', () => { d.config = 'solo'; if (d.people.length < LIMITS.soloMin) d.people = resizePeople(d.people, LIMITS.soloMin); app.render(); }, { repeat: true, 'aria-pressed': String(d.config === 'solo'), disabled: !soloAllowed }),
      btn('👥 En équipes', () => { d.config = 'teams'; if (d.people.length < d.teamCount) d.people = resizePeople(d.people, d.teamCount); d.teams = []; app.render(); }, { repeat: true, 'aria-pressed': String(d.config === 'teams') })),
    !soloAllowed ? h('p', { class: 'muted small' }, '« Chacun pour soi » : 12 joueurs maximum. Jouez en équipes.') : null,
    stepper(d.config === 'solo' ? 'Joueurs' : 'Personnes', d.people.length, setPeople, minPeople, maxPeople),
    d.config === 'teams' ? stepper('Équipes', d.teamCount, setTeams, LIMITS.teamsMin, LIMITS.teamsMax) : null,
    h('div', { class: 'field' },
      h('h3', {}, 'Prénoms ', h('span', { class: 'muted small' }, '(facultatif)')),
      h('div', { class: 'names' }, d.people.map((p, i) => h('label', { class: 'row', style: { gap: '8px', flexWrap: 'nowrap' } },
        h('span', { class: 'avatar', style: { background: p.avatar?.color }, 'aria-hidden': 'true' }, initials(p.name)),
        h('span', { class: 'sr-only' }, `Prénom ${i + 1}`),
        h('input', {
          class: 'input', value: p.name, maxlength: String(LIMITS.nameMax), autocomplete: 'off', autocapitalize: 'words', enterkeyhint: i < d.people.length - 1 ? 'next' : 'done',
          oninput: (e) => { p.name = e.target.value; updateDup(); },
          onfocus: (e) => { if (/^Joueur \d+$/.test(e.target.value)) e.target.select(); },
          onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); const all = [...document.querySelectorAll('.names input')]; all[i + 1]?.focus() ?? e.target.blur(); } },
        })))),
      warnEl),
    h('div', { class: 'bottom' },
      btn(d.config === 'teams' ? 'Former les équipes' : 'Choisir le jeu', () => {
        d.people.forEach((p, i) => { p.name = p.name.trim() || `Joueur ${i + 1}`; });
        if (d.config === 'teams') { if (!teamsMatchPeople()) reshuffleTeams(); go('teams'); } else go('mode');
      }, { cls: 'btn btn-primary' })),
  );
}

export function stepper(label, value, set, min, max) {
  return h('div', { class: 'stepper card' },
    h('span', { style: { fontWeight: 700 } }, label),
    h('div', { class: 'ctrl' },
      btn('−', () => set(value - 1), { repeat: true, 'aria-label': `${label} : un de moins`, disabled: value <= min }),
      h('output', { 'aria-live': 'polite', 'aria-label': label }, String(value)),
      btn('+', () => set(value + 1), { repeat: true, 'aria-label': `${label} : un de plus`, disabled: value >= max })));
}

export function topbar(title, onBack, step) {
  return h('div', { class: 'row', style: { flexWrap: 'nowrap' } },
    onBack ? btn('←', onBack, { cls: 'iconbtn', repeat: true, 'aria-label': 'Retour' }) : null,
    h('h2', { class: 'grow' }, title),
    step ? h('span', { class: 'muted small' }, step) : null);
}

// ---------- Équipes ----------
export function teamsScreen() {
  const d = app.draft;
  if (!d.teams.length || !teamsMatchPeople()) reshuffleTeams();
  const sel = app.params.sel ?? null;
  const nameOf = (id) => d.people.find(p => p.id === id)?.name || '?';
  const problems = teamsProblems(d.teams);
  return h('main', { class: 'screen' },
    topbar('Équipes', () => go('players'), '2/3'),
    h('p', { class: 'muted' }, sel ? `Touchez la personne à échanger avec ${nameOf(sel)}.` : 'Touchez deux prénoms de deux équipes pour les échanger.'),
    h('div', { class: 'teams' }, d.teams.map((t, ti) => h('section', { class: 'card team-card', style: { borderColor: t.color } },
      h('h3', {}, h('span', { class: 'emblem', style: { color: t.color }, 'aria-hidden': 'true' }, t.emblem), h('span', { class: 'grow' }, t.name),
        btn('✎', () => renameTeam(ti), { cls: 'iconbtn', repeat: true, 'aria-label': `Renommer l’équipe ${t.name}` })),
      t.members.map(id => btn(nameOf(id), () => {
        if (!sel) return go('teams', { sel: id });
        if (sel === id) return go('teams', {});
        d.teams = swapMembers(d.teams, sel, id); go('teams', {});
      }, { cls: 'btn member' + (sel === id ? ' sel' : ''), repeat: true, 'aria-pressed': String(sel === id) })),
      t.members.length === 0 ? h('p', { class: 'err' }, 'Équipe vide') : null))),
    problems.includes('desequilibre') ? h('p', { class: 'warn' }, '⚠ Équipes déséquilibrées') : null,
    h('div', { class: 'bottom' },
      btn('↻ Remélanger', () => { reshuffleTeams(); app.render(); }, { cls: 'btn btn-block', repeat: true }),
      btn('Choisir le jeu', () => go('mode'), { cls: 'btn btn-primary', disabled: problems.includes('vide') })),
  );

  async function renameTeam(i) {
    const input = h('input', { class: 'input', value: d.teams[i].name, maxlength: String(LIMITS.nameMax), 'aria-label': 'Nom de l’équipe' });
    const ok = await dialog('Nom de l’équipe', input, [{ label: 'Valider', value: true, cls: 'btn-primary' }, { label: 'Annuler', value: false }]);
    if (ok && input.value.trim()) d.teams[i].name = input.value.trim().slice(0, LIMITS.nameMax);
    app.render();
  }
}

// ---------- Mode, difficulté, options ----------
export function modeScreen() {
  const d = app.draft ?? startDraftFromSoiree();
  if (d.mode === 'scene' && !liveBase()) d.mode = 'grandpari';
  if (d.mode === 'duel' && (d.config === 'solo' ? d.people.length : d.teamCount) !== 2) d.mode = 'apero';
  if (d.mode === 'fauteuil' && (d.config === 'solo' ? d.people.length : d.teamCount) < FAUTEUIL.minUnits) d.mode = 'apero';
  const soloAllowed = d.people.length <= LIMITS.soloMax;
  const check = stockCheck(d);
  const n = d.config === 'solo' ? d.people.length : d.teamCount;
  const modeCard = (id) => {
    const m = MODES_INFO[id];
    const c = d.mode === id ? check : stockCheck({ ...d, mode: id });
    const common = isCommonMode(id) || id === 'scene';
    if (id === 'scene') {
      const base = liveBase();
      const tooMany = n > LIMITS.sceneMax;
      const minutesS = Math.round((c.plan.questions * m.secPerQuestion + 240) / 60 / 5) * 5;
      return h('button', { type: 'button', class: 'card selectable' + (d.mode === id ? ' selected' : ''), 'aria-pressed': String(d.mode === id), disabled: !base || tooMany, onclick: () => { d.mode = id; app.render(); } },
        h('h3', {}, `${m.icon} ${m.label.toUpperCase()}`, h('span', { class: 'muted small', style: { float: 'right' } }, `≈ ${minutesS} min`)),
        h('p', { class: 'muted small' }, !base ? 'Service connecté non configuré : voir Réglages → Tous en scène.' : tooMany ? `${LIMITS.sceneMax} pupitres maximum.`
          : `Un smartphone par ${d.config === 'solo' ? 'joueur' : 'équipe'} · ${c.plan.questions} questions · rapidité, buzzer, jokers · ${app.local ? 'Wi-Fi de ce PC, sans Internet' : 'Internet requis'}`));
    }
    if (id === 'duel') {
      const two = n === 2;
      const minutesD = Math.round((c.plan.questions * 2 * m.secPerQuestion + 240) / 60 / 5) * 5;
      return h('button', { type: 'button', class: 'card selectable' + (d.mode === id ? ' selected' : ''), 'aria-pressed': String(d.mode === id), disabled: !two, onclick: () => { d.mode = id; app.render(); } },
        h('h3', {}, `${m.icon} ${m.label.toUpperCase()}`, h('span', { class: 'muted small', style: { float: 'right' } }, two ? `≈ ${minutesD} min` : '')),
        h('p', { class: 'muted small' }, two ? `Face-à-face · ${c.plan.questions} questions chacun · Duo, Carré ou Cash · finale aux thèmes choisis` : n === 1 ? 'Face-à-face : il faut un adversaire (2 joueurs).' : `Pour 2 ${d.config === 'solo' ? 'joueurs' : 'équipes'} exactement.`));
    }
    if (id === 'fauteuil') {
      const okN = n >= FAUTEUIL.minUnits;
      const champ = okN ? fauteuilChampion(d) : null;
      const minutesF = Math.round(((c.plan.perQualif * c.plan.contenders * 2 + c.plan.perPart * 6) * m.secPerQuestion + 300) / 60 / 5) * 5;
      return h('div', { class: 'stack', style: { gap: '6px' } },
        h('button', { type: 'button', class: 'card selectable' + (d.mode === id ? ' selected' : ''), 'aria-pressed': String(d.mode === id), disabled: !okN, onclick: () => { d.mode = id; app.render(); } },
          h('h3', {}, `${m.icon} ${m.label.toUpperCase()}`, h('span', { class: 'muted small', style: { float: 'right' } }, okN ? `≈ ${minutesF} min` : '')),
          h('p', { class: 'muted small' }, !okN ? `Dès 3 ${d.config === 'solo' ? 'joueurs' : 'équipes'} (à deux, jouez au Duel).`
            : champ ? `👑 ${champ.name} défend le Fauteuil${champ.reign ? ` (${champ.reign} défense${champ.reign > 1 ? 's' : ''})` : ''} · qualifications puis finale contre le meilleur prétendant`
            : `Qualifications (${c.plan.perQualif} questions chacun par manche) · finale à deux · Duo, Carré ou Cash`)),
        champ && d.mode === id ? btn('Libérer le Fauteuil (repartir sans champion)', async () => { await releaseFauteuil(); app.render(); }, { cls: 'btn btn-small btn-ghost', repeat: true }) : null);
    }
    if (id === 'relais') {
      const minutesR = Math.max(5, Math.round((c.plan.rounds * n * m.secPerSeries + c.plan.rounds * 60) / 60 / 5) * 5);
      return h('button', { type: 'button', class: 'card selectable' + (d.mode === id ? ' selected' : ''), 'aria-pressed': String(d.mode === id), onclick: () => { d.mode = id; app.render(); } },
        h('h3', {}, `${m.icon} ${m.label.toUpperCase()}`, h('span', { class: 'muted small', style: { float: 'right' } }, `≈ ${minutesR} min`)),
        h('p', { class: 'muted small' }, `${c.plan.rounds} manche${c.plan.rounds > 1 ? 's' : ''} votée${c.plan.rounds > 1 ? 's' : ''} · une série de ${c.plan.seriesS ?? 45} s par ${d.config === 'solo' ? 'joueur' : 'équipe'} et par manche · 10 questions au plus`));
    }
    if (id === 'roulette') {
      const minutesRo = rouletteMinutes(c.plan);
      return h('button', { type: 'button', class: 'card selectable' + (d.mode === id ? ' selected' : ''), 'aria-pressed': String(d.mode === id), onclick: () => { d.mode = id; app.render(); } },
        h('h3', {}, `${m.icon} ${m.label.toUpperCase()}`, h('span', { class: 'muted small', style: { float: 'right' } }, `≈ ${minutesRo} min`)),
        h('p', { class: 'muted small' }, `${c.plan.rounds} manches aux thèmes surprises, vote pondéré · par manche et par ${d.config === 'solo' ? 'joueur' : 'équipe'} : ${formatLine({ plan: c.plan })}${c.plan.superCash === 'fin' ? ` · 💥 ${SUPER_CASH.label} final` : ''}`));
    }
    if (isSchoolMode(id)) {
      const st = draftSchool(d, id), cash = id === 'scolaire-cash';
      if (cash && !st.info) return null; // aucune classe jouable sans propositions
      return h('button', { type: 'button', class: 'card selectable' + (d.mode === id ? ' selected' : ''), 'aria-pressed': String(d.mode === id), disabled: !st.info, onclick: () => { d.mode = id; app.render(); } },
        h('h3', {}, `${m.icon} ${m.label.toUpperCase()}`, cash ? h('span', { class: 'tag', style: { marginLeft: '6px' } }, 'nouveau') : null, h('span', { class: 'muted small', style: { float: 'right' } }, st.info ? `≈ ${Math.max(5, Math.round(c.plan.questions * m.secPerQuestion / 60 / 5) * 5)} min` : '')),
        h('p', { class: 'muted small' }, st.info ? `${st.place.label} · ${st.matieres.map(x => x.label).join(', ')} · ${c.plan.questions} questions du programme, ${cash ? 'sans propositions : réponse à voix haute, validée par le joueur suivant' : 'règle à retenir après chaque réponse'}` : 'Aucune question scolaire installée.'));
    }
    const minutes = Math.round((c.plan.questions * m.secPerQuestion + (common ? 300 : 0)) / 60 / 5) * 5;
    return h('button', { type: 'button', class: 'card selectable' + (d.mode === id ? ' selected' : ''), 'aria-pressed': String(d.mode === id), onclick: () => { d.mode = id; app.render(); } },
      h('h3', {}, `${m.icon} ${m.label.toUpperCase()}`, h('span', { class: 'muted small', style: { float: 'right' } }, `≈ ${minutes} min`)),
      h('p', { class: 'muted small' }, common
        ? `${c.plan.questions} questions pour toute la table · ${c.plan.rounds} manches votées · jokers, paris, Sprint Vrai/Faux`
        : `${c.plan.questions} questions · ${c.plan.rounds} manche${c.plan.rounds > 1 ? 's' : ''} votée${c.plan.rounds > 1 ? 's' : ''} · ${c.plan.tours} tour${c.plan.tours > 1 ? 's' : ''}`));
  };
  return h('main', { class: 'screen' },
    topbar('Quel jeu ?', () => go(d.config === 'teams' ? 'teams' : 'players'), '3/3'),
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Configuration' },
      btn('👤 Chacun pour soi', () => { d.config = 'solo'; app.render(); }, { repeat: true, 'aria-pressed': String(d.config === 'solo'), disabled: !soloAllowed }),
      btn('👥 En équipes', () => { d.config = 'teams'; if (!teamsMatchPeople()) reshuffleTeams(); app.render(); }, { repeat: true, 'aria-pressed': String(d.config === 'teams'), disabled: d.people.length < 2, title: d.people.length < 2 ? 'Il faut au moins 2 personnes pour former des équipes' : undefined })),
    h('p', { class: 'muted small' }, d.config === 'solo' ? (n === 1 ? '1 joueur : partie en solitaire, sans jokers' : `${n} joueurs`) : `${n} équipes : ${buildUnits(d).map(u => u.name).join(', ')}`),
    activePick(d.pick) && !isSchoolMode(d.mode) ? h('div', { class: 'card stack carte-active' },
      h('p', {}, h('strong', {}, '🎯 Thèmes à la carte : '), pickSummary(d.pick)),
      h('p', { class: 'small muted' }, activePick(d.pick).how !== 'mix' && !MODES_WITH_ROUNDS.includes(d.mode) ? 'Dans ce mode, la sélection est jouée mélangée.' : 'La sélection remplace les catégories pour cette partie.'),
      h('div', { class: 'row' },
        btn('Modifier', () => { app.carte = null; go('carte', { back: 'mode' }); }, { cls: 'btn btn-small', repeat: true }),
        btn('✕ Retirer', () => { d.pick = null; app.render(); }, { cls: 'btn btn-small btn-ghost', repeat: true }))) : null,
    modeCard('roulette'), d.mode === 'roulette' ? rouletteFormatCard(d, n) : null, modeCard('duel'), modeCard('fauteuil'), modeCard('scene'), modeCard('grandpari'), modeCard('apero'), modeCard('risque'), modeCard('relais'),
    modeCard('scolaire'), modeCard('scolaire-cash'), isSchoolMode(d.mode) ? schoolSetupCard(d, (patch) => { setDraftSchool(d, patch); app.render(); }) : null,
    h('h3', {}, 'Difficulté'),
    difficultyRow(d, 'Un seul niveau', DIFFICULTIES.filter(df => !df.upTo), '1fr 1fr 1fr'),
    difficultyRow(d, 'Un niveau et ceux d’en dessous, mélangés', DIFFICULTIES.filter(df => df.upTo), '1fr 1fr'),
    h('details', { class: 'card', open: !!app.params.custom, ontoggle: (e) => { app.params.custom = e.target.open; } },
      h('summary', { style: { cursor: 'pointer', fontWeight: 700 } }, 'Personnaliser', customSummary(d)),
      d.mode === 'scene' ? h('label', { class: 'toggle' }, h('span', {}, 'Partie express (12 questions)'),
        h('input', { type: 'checkbox', checked: d.express, onchange: (e) => { d.express = e.target.checked; app.render(); } })) : null,
      ...modeOptionsBlock(d),
      isCommonMode(d.mode) ? btn('🖨 Cartes à imprimer (1 à 4, Vrai, Faux, Passe)', () => go('cards', { back: 'mode' }), { cls: 'btn btn-small', repeat: true }) : null,
      isCommonMode(d.mode) ? choiceRow('Réflexion avant le signal', THINK_OPTIONS, d.think ?? 15, (t) => (t ? `${t} s` : 'Temps libre'), (t) => { d.think = t; }) : null,
      hasTimer(d.mode) ? choiceRow('Chrono par question', timerOptions(d.mode), timerFor(d.mode, d.timer), (t) => (t ? `${t} s` : 'Aucun'), (t) => { d.timer = t; }) : null),
    !check.ok ? h('p', { class: 'warn' }, isSchoolMode(d.mode) ? `⚠ Pas assez de questions nouvelles pour ce choix (${check.available} disponibles).` : `⚠ Pas assez de questions pour cette partie (${check.available} dans la banque).`) : null,
    h('div', { class: 'bottom' }, btn('Jouer', launch, { cls: 'btn btn-primary', repeat: true })),
  );
}

/** Difficulté : une rangée de boutons, points au-dessus du nom pour tenir à 320 px. */
function difficultyRow(d, title, list, cols) {
  return h('div', { class: 'stack', style: { gap: '6px' } }, h('p', { class: 'small muted' }, title),
    h('div', { class: 'seg', role: 'group', 'aria-label': `Difficulté : ${title}`, style: { gridTemplateColumns: cols } }, list.map(df =>
      btn(h('span', { style: { display: 'block' } }, h('span', { style: { display: 'block' } }, `${df.dots}${df.upTo ? ' et moins' : ''}`), h('span', { class: 'small', style: { display: 'block' } }, df.label)),
        () => { d.difficulty = df.id; app.render(); }, { repeat: true, 'aria-pressed': String(d.difficulty === df.id) }))));
}

export async function launch() {
  const d = app.draft;
  const check = stockCheck(d);
  if (check.ok) return go('explain');
  const options = [];
  if (d.difficulty !== 'melange') options.push({ label: 'Passer en Mélangé', value: 'mix' });
  const lenSpec = MODE_OPTIONS[d.mode]?.length;
  const o = draftOptions(d);
  if (d.mode === 'scene' ? !d.express : lenSpec && o.length !== lenSpec.values[0]) options.push({ label: d.mode === 'scene' ? 'Partie express (12 questions)' : `Partie plus courte (${lenSpec.label.toLowerCase()} : ${lenSpec.values[0]})`, value: 'express' });
  if (isSchoolMode(d.mode)) {
    const st = draftSchool(d);
    if (st.info && (st.how !== 'mix' || st.keys.length < st.place.matieres.length)) options.push({ label: 'Mélanger toutes les matières', value: 'matieres' });
    if (st.rentrees.length > 1 && st.rentree !== '*') options.push({ label: 'Élargir à toutes les rentrées', value: 'rentrees' });
  } else if (activePick(d.pick)) options.push({ label: 'Retirer les thèmes à la carte', value: 'pick' });
  else if (o.themesOff.length) options.push({ label: 'Réautoriser tous les thèmes', value: 'themes' });
  if (stockCheck(d, { allowSeen: true }).ok) options.push({ label: 'Reprendre des questions déjà vues ce soir', value: 'seen' });
  options.push({ label: 'Annuler', value: null });
  const v = await dialog('Pas assez de questions', `Il n’y a pas assez de questions disponibles pour ${check.plan.questions} questions avec ces réglages (${check.available} ${isSchoolMode(d.mode) ? 'disponibles' : 'questions dans la banque'}).`, options);
  if (v === 'matieres') { setDraftSchool(d, { matieres: [], how: 'mix' }); return launch(); }
  if (v === 'rentrees') { setDraftSchool(d, { rentree: '*' }); return launch(); }
  if (v === 'mix') { d.difficulty = 'melange'; return launch(); }
  if (v === 'express') { if (d.mode === 'scene') d.express = true; else setModeOpt(d, 'length', lenSpec.values[0]); return launch(); }
  if (v === 'themes') { d.themesOff = []; return launch(); }
  if (v === 'pick') { d.pick = null; return launch(); }
  if (v === 'seen') { app.params = { allowSeen: true }; return go('explain', { allowSeen: true }); }
  app.render();
}

export function explainScreen() {
  const d = app.draft;
  const m = MODES_INFO[d.mode];
  const plan = stockCheck(d).plan;
  return h('main', { class: 'screen' },
    topbar(`${m.icon} ${m.label}`, () => go('mode')),
    h('div', { class: 'spotlight' }, h('p', { class: 'question-text' }, m.pitch)),
    d.mode === 'duel' ? h('ul', { class: 'list-plain' },
      h('li', {}, `À chaque question, lisez l’énoncé puis choisissez : Duo (2 propositions) ${pts(plan, 0)}, Carré (4) ${pts(plan, 1)}, Cash (réponse libre à voix haute, validée par l’adversaire) ${pts(plan, 2)}. Une erreur vaut 0.`),
      h('li', {}, `Manche 1 : Quiz général, ${plan.tours} questions chacun. Manche 2 : un thème précis tiré au sort, le même pour les deux.`),
      h('li', {}, 'Le vainqueur des manches 1 et 2 choisit les thèmes de la finale (en cas d’égalité de manches : chifoumi).'),
      h('li', {}, `Finale en 3 parties de ${plan.tours} questions chacun. Parties 1 et 2 : il impose le thème de l’adversaire parmi 4, puis prend le sien. Partie 3 : il prend le sien, l’adversaire choisit le sien parmi les 3 restants. Les thèmes non choisis disparaissent.`),
      h('li', {}, 'Seule la finale compte pour la victoire. Égalité : mort subite en Cash.'),
      h('li', {}, 'Les thèmes déjà joués sont mémorisés (historique) : les moins joués sont proposés en premier.')) :
    d.mode === 'fauteuil' ? fauteuilRules(d, plan) :
    isSchoolMode(d.mode) ? schoolRules(d, plan) :
    d.mode === 'relais' ? h('ul', { class: 'list-plain' },
      h('li', {}, `${plan.rounds} manche${plan.rounds > 1 ? 's' : ''}, thème voté avant chacune. À chaque manche, chaque ${d.config === 'solo' ? 'joueur' : 'équipe'} joue une série.`),
      h('li', {}, `Une série : ${plan.seriesS ?? 45} secondes, 10 questions au plus. Touchez une réponse, la suivante arrive aussitôt ; « Passer » ne coûte que du temps.`),
      h('li', {}, 'Pas de correction pendant la série : tout est corrigé à la fin. 1 point par bonne réponse.'),
      d.config === 'teams' ? h('li', {}, 'En équipe, c’est un relais : le téléphone passe de main en main, un coéquipier par question (le jeu affiche à qui).') : null,
      h('li', {}, 'Pause (appel, écran verrouillé) : le chrono se fige et la question affichée compte comme passée.'),
      h('li', {}, 'Égalité en tête : mini-relais de 20 s entre les ex æquo.'),
      h('li', {}, `Difficulté : ${DIFFICULTIES.find(x => x.id === d.difficulty).label}. Tout le monde a la même suite de niveaux.`)) :
    d.mode === 'scene' ? h('ul', { class: 'list-plain' },
      h('li', {}, `${plan.questions} questions, la même pour tous, en 3 manches votées sur les téléphones.`),
      h('li', {}, tvScreen(d)
        ? 'Chaque équipe (ou joueur) répond sur son smartphone, en scannant le QR code affiché ici. Cet appareil devient l’écran télé : il montre les questions, le chrono et le classement à toute la salle, sans jouer.'
        : 'Chaque équipe (ou joueur) répond sur son smartphone. Ce téléphone devient le pupitre de l’hôte et affiche un QR code pour les autres.'),
      h('li', {}, 'Manche 1 : 1 point, 15 s. Manche 2 : 2 points, et +3, +2, +1 pour les trois bonnes réponses les plus rapides.'),
      h('li', {}, 'Manche 3 : buzzer au TOP, 3 points ; une erreur barre la réponse et donne la main au suivant, une seule fois.'),
      h('li', {}, 'Avant chaque question, 10 s pour jouer un joker en secret : Réduction, Double, Blocage, Vol (2 de chaque). Les Loges avant la question 12 en redonnent.'),
      h('li', {}, `Difficulté : ${DIFFICULTIES.find(x => x.id === d.difficulty).label}. ${app.local ? 'Relais local : les téléphones doivent être sur le même Wi-Fi que ce PC (Internet inutile).' : 'Connexion Internet requise pour tous les pupitres.'}`)) :
    d.mode === 'roulette' ? h('ul', { class: 'list-plain' },
      h('li', {}, activePick(d.pick) && activePick(d.pick).how !== 'vote'
        ? `${plan.rounds} manches sur vos thèmes à la carte (${activePick(d.pick).how === 'hasard' ? 'un thème tiré au sort à chaque manche' : 'tout mélangé'}).`
        : `${plan.rounds} manches. Avant chacune, la roue propose 4 thèmes surprises${activePick(d.pick) ? ' tirés de votre sélection' : ''} et chacun vote en secret (égalité : tirage au sort).`),
      h('li', {}, `Le vote est pondéré : chaque voix compte 1, plus un bonus selon la manche précédente. Le premier de la manche gagne autant de voix en plus qu’il y a de ${d.config === 'solo' ? 'joueurs' : 'équipes'}, le deuxième une de moins… le dernier aucune.`),
      h('li', {}, `À chaque manche, pour chacun : ${formatLine({ plan })}. Duo (2 propositions) ${pts(plan, 0)}, Carré (4 propositions) ${pts(plan, 1)}, Cash ${pts(plan, 2)}.`),
      h('li', {}, 'Cash : la réponse s’écrit, sans aucune proposition. Majuscules, accents et articles ne comptent pas. Si le jeu ne la reconnaît pas, le joueur suivant juge : une orthographe approximative s’accepte si la prononciation est la bonne.'),
      plan.superCash ? h('li', {}, `💥 ${SUPER_CASH.label} : ${plan.superCash === 'fin' ? 'la toute dernière question de chacun' : 'la dernière question de chacun, à chaque manche'}. Réponse écrite : juste, +${SUPER_CASH.win} ; fausse, −${-SUPER_CASH.lose}. Passer vaut 0. Un score peut devenir négatif.`) : null,
      h('li', {}, 'Le téléphone passe de main en main (ou chacun joue sur le sien, voir ci-dessous). Une erreur ou une passe vaut 0. Égalité en tête : départage, une question chacun.'),
      h('li', {}, `Difficulté : ${DIFFICULTIES.find(x => x.id === d.difficulty).label}.`)) :
    isCommonMode(d.mode) ? h('ul', { class: 'list-plain' },
      h('li', {}, `${plan.questions} questions pour toute la table, en 3 manches à ${(draftOptions(d).scale ?? [1, 2, 3]).join(', ').replace(/, (\d+)$/, ' puis $1')} point(s). Avant chaque manche, vote du thème.`),
      h('li', {}, 'Le téléphone circule : à chaque question, un lecteur différent lit à voix haute, puis saisit les réponses montrées. Il joue comme les autres.'),
      h('li', {}, 'Au signal « MONTREZ ! », tout le monde montre 1 à 4 doigts, ou le poing pour passer (ou ses cartes imprimées).'),
      h('li', {}, 'Jokers : Écho, Double, Bouclier, Vol. Manche 3 : on mise 0, 1 ou 2 points avant chaque question.'),
      h('li', {}, 'Après la 1re question de la manche 3 : Sprint Vrai/Faux. 3 d’affilée = un joker surprise ; 5 d’affilée = un joker au choix et la Mise royale (jusqu’à 3).'),
      h('li', {}, `Difficulté : ${DIFFICULTIES.find(x => x.id === d.difficulty).label}.`)) : h('ul', { class: 'list-plain' },
      h('li', {}, `${plan.questions} questions en ${plan.rounds} manche${plan.rounds > 1 ? 's' : ''} : avant chaque manche, la table vote pour le thème.`),
      h('li', {}, `Difficulté : ${DIFFICULTIES.find(x => x.id === d.difficulty).label}.`),
      h('li', {}, 'Le téléphone passe de main en main : la question reste cachée jusqu’à « Prêts ! ».'),
      d.mode === 'risque' ? h('li', {}, `Après la lecture : Deux choix ${pts(plan, 0)}, Quatre choix ${pts(plan, 1)}, Sans indice ${pts(plan, 2)} (répondez à voix haute ; le joueur suivant valide).`) : null,
      h('li', {}, 'Égalité en tête : départage, une question chacun.')),
    timerFor(d.mode, d.timer) ? h('p', { class: 'banner' }, h('strong', {}, `⏱ Chrono : ${timerFor(d.mode, d.timer)} s par question.`), ' Il part quand la question s’affiche.') : null,
    d.mode === 'scene' ? h('div', { class: 'card stack' },
      h('h3', {}, 'Cet appareil…'),
      h('div', { class: 'row', role: 'group', 'aria-label': 'Rôle de cet appareil' },
        btn(`${tvScreen(d) ? '✓ ' : ''}📺 Écran télé (ne joue pas)`, () => { d.screen = true; app.render(); }, { cls: 'btn btn-small' + (tvScreen(d) ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(tvScreen(d)) }),
        btn(`${tvScreen(d) ? '' : '✓ '}📱 Pupitre de l’hôte (joue)`, () => { d.screen = false; app.render(); }, { cls: 'btn btn-small' + (tvScreen(d) ? ' btn-ghost' : ''), repeat: true, 'aria-pressed': String(!tvScreen(d)) })),
      h('p', { class: 'small muted' }, tvScreen(d)
        ? `Branchez cet appareil sur la télé. Il faut un smartphone par ${d.config === 'solo' ? 'joueur' : 'équipe'} : tous scannent le QR code. N’importe quel pupitre peut lancer la partie et passer à la question suivante.`
        : 'Ce téléphone joue comme les autres et passe aux questions suivantes.')) : null,
    isCommonMode(d.mode) && liveBase() ? h('div', { class: 'card stack' },
      h('h3', {}, '📱 Pupitres téléphones'),
      h('div', { class: 'row', role: 'group', 'aria-label': 'Façon de répondre' },
        btn(`${padsWanted(d) ? '✓ ' : ''}📱 Sur les téléphones`, () => { d.pads = true; app.render(); }, { cls: 'btn btn-small' + (padsWanted(d) ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(padsWanted(d)) }),
        btn(`${padsWanted(d) ? '' : '✓ '}✋ Aux doigts`, () => { d.pads = false; app.render(); }, { cls: 'btn btn-small' + (padsWanted(d) ? ' btn-ghost' : ''), repeat: true, 'aria-pressed': String(!padsWanted(d)) })),
      h('p', { class: 'small muted' }, padsWanted(d)
        ? `Chaque ${d.config === 'solo' ? 'joueur' : 'équipe'} scanne un QR code et répond en secret sur son téléphone, au lieu de montrer ses doigts. La grille se remplit toute seule ; jokers, mises et Sprint restent annoncés à voix haute et saisis ici. ${app.local ? 'Même Wi-Fi que ce PC, sans Internet.' : 'Internet requis.'}`
        : 'Réponses montrées avec les doigts au signal, puis saisies par le lecteur (sans réseau).')) : null,
    turnPadsMode(d.mode) && liveBase() ? h('div', { class: 'card stack' },
      h('h3', {}, '📱 Chacun son téléphone'),
      h('div', { class: 'row', role: 'group', 'aria-label': 'Façon de répondre' },
        btn(`${padsWanted(d) ? '✓ ' : ''}📱 Un téléphone par ${d.config === 'solo' ? 'joueur' : 'équipe'}`, () => { d.pads = true; app.render(); }, { cls: 'btn btn-small' + (padsWanted(d) ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(padsWanted(d)) }),
        btn(`${padsWanted(d) ? '' : '✓ '}🔄 Un seul téléphone qui circule`, () => { d.pads = false; app.render(); }, { cls: 'btn btn-small' + (padsWanted(d) ? ' btn-ghost' : ''), repeat: true, 'aria-pressed': String(!padsWanted(d)) })),
      h('p', { class: 'small muted' }, padsWanted(d)
        ? `Chaque ${d.config === 'solo' ? 'joueur' : 'équipe'} scanne un QR code. ${d.mode === 'roulette' ? 'Tout le monde répond en même temps à la même question (au Super Cash, chacun la sienne). Le vote du thème se fait aussi en secret.' : d.mode === 'duel' ? 'Vous répondez en même temps à la même question : aide, puis réponse. En finale, chacun a son thème, donc sa question. Dès que vous avez répondu tous les deux, la correction s’affiche et la question suivante arrive.' : 'À son tour, la question s’affiche sur son téléphone (masquée pour les autres) : aide, réponse, Cash écrit.'} Un Cash non reconnu se valide sur le téléphone d’un adversaire. Quand tous ont touché « Prêt », on passe à la suite. Cet appareil-ci affiche le jeu et garde tous les boutons : un téléphone absent ne bloque rien. ${app.local ? 'Même Wi-Fi que ce PC, sans Internet.' : 'Internet requis.'}`
        : 'Sans réseau : le téléphone passe de main en main, la question reste cachée jusqu’à « Prêts ! ».')) : null,
    h('div', { class: 'bottom' }, d.mode === 'scene'
      ? btn(tvScreen(d) ? '📺 Ouvrir le salon sur cet écran' : 'Ouvrir le salon', async (e) => {
        const b = e.currentTarget; b.disabled = true; b.textContent = 'Ouverture du salon…';
        try { await commitDraft(); await createLive(d, { screen: tvScreen(d) }); go('live'); }
        catch (err) { b.disabled = false; b.textContent = 'Ouvrir le salon'; dialog('Salon impossible à ouvrir', app.local ? `Le relais local ne répond pas (${err.message}). Vérifiez que la fenêtre « Quiz Party - relais local » est toujours ouverte sur ce PC.` : `Le service connecté ne répond pas (${err.message}). Vérifiez la connexion Internet, ou jouez au Grand Pari qui fonctionne sans réseau.`, [{ label: 'OK', value: true }]); }
      }, { cls: 'btn btn-primary', repeat: true })
      : [btn('C’est parti !', async () => {
          const withPads = (isCommonMode(d.mode) || turnPadsMode(d.mode)) && padsWanted(d) && !!liveBase();
          await startGame({ allowSeen: !!app.params.allowSeen });
          if (!withPads || !app.game?.state?.meta) return;
          try { await openPads({ units: app.game.state.meta.units, gameId: app.game.state.meta.gameId, title: MODES_INFO[d.mode].label, minVersion: isCommonMode(d.mode) ? null : '0.8.0' }); go('pads', { back: 'game', first: true }); }
          catch (err) { dialog('Pupitres indisponibles', `${app.local ? 'Le relais local' : 'Le service connecté'} ne répond pas (${err.message}). La partie continue ${isCommonMode(d.mode) ? 'aux doigts' : 'avec un seul téléphone qui circule'}.`, [{ label: 'OK', value: true }]); }
        }, { cls: 'btn btn-primary', repeat: true }),
        isCommonMode(d.mode) ? btn('🖨 Cartes à imprimer', () => go('cards', { back: 'explain', allowSeen: app.params.allowSeen }), { cls: 'btn btn-block btn-ghost', repeat: true }) : null]),
  );
}

export { unitBadge, toast, personName };

/** Écran télé pour Tous en scène : choix de l'hôte, sinon oui sur un grand écran avec souris (ordinateur, télé). */
/** Pupitres téléphones du Grand Pari : choix explicite, sinon oui sur le PC du relais local. */
export function padsWanted(d) {
  if (typeof d.pads === 'boolean') return d.pads;
  return !!(app.local && isLoopback(location.hostname));
}

export function tvScreen(d) {
  if (typeof d.screen === 'boolean') return d.screen;
  if (app.local && isLoopback(location.hostname)) return true; // PC qui fait tourner le relais local
  try { return matchMedia('(min-width: 900px) and (pointer: fine)').matches; } catch { return false; }
}

function fauteuilRules(d, plan) {
  const champ = fauteuilChampion(d);
  const units = buildUnits(d);
  return h('ul', { class: 'list-plain' },
    champ ? h('li', {}, `👑 ${champ.name} est dans le Fauteuil. ${d.config === 'solo' ? 'Il ne joue' : 'Elle ne joue'} pas les qualifications : ${d.config === 'solo' ? 'il' : 'elle'} lit les questions, passe le téléphone et valide les Cash.`) : h('li', {}, 'Personne n’est encore dans le Fauteuil : tout le monde joue les qualifications.'),
    h('li', {}, `À chaque question, lisez l’énoncé puis choisissez : Duo (2 propositions) ${pts(plan, 0)}, Carré (4) ${pts(plan, 1)}, Cash (réponse libre à voix haute) ${pts(plan, 2)}. Une erreur vaut 0.`),
    h('li', {}, `Qualifications : manche 1 en Quiz général, manche 2 sur un thème précis tiré au sort, ${plan.perQualif} questions chacun par manche.`),
    h('li', {}, champ ? `Le meilleur total affronte ${champ.name} en finale. Le champion choisit les thèmes et garde le Fauteuil en cas d’égalité.` : 'Les deux meilleurs totaux vont en finale ; le premier choisit les thèmes (à égalité : chifoumi).'),
    h('li', {}, 'Égalité pour une place en finale : barrage en Cash, une question chacun.'),
    h('li', {}, `Finale : celle du Duel, en 3 parties de ${plan.perPart} questions chacun, sur des thèmes choisis. Seul le total de la finale compte. Le vainqueur s’assoit dans le Fauteuil.`),
    h('li', {}, units.length > 4 ? 'Au-delà de 4 prétendants, les qualifications sont raccourcies. Changer de joueurs ou d’équipes libère le Fauteuil.' : 'Changer de joueurs ou d’équipes libère le Fauteuil.'));
}

// ---------- Réglages par mode (v0.8.0) ----------
export function setModeOpt(d, key, value) {
  d.opts ??= {};
  d.opts[d.mode] = { ...(d.opts[d.mode] ?? {}), [key]: value };
}
/** Résumé des réglages qui diffèrent des règles, affiché à côté de « Personnaliser ». */
function customSummary(d) {
  const spec = MODE_OPTIONS[d.mode];
  if (!spec) return null;
  const o = draftOptions(d), parts = [];
  if (spec.length && o.length !== spec.length.def) parts.push(`${spec.length.label.toLowerCase()} : ${o.length}`);
  if (spec.series && o.series !== spec.series.def) parts.push(`séries de ${o.series} s`);
  if (spec.scale && o.scaleIndex !== spec.scale.def) parts.push(`barème ${scaleLabel(o.scale)}`);
  if (timerFor(d.mode, d.timer)) parts.push(`chrono ${timerFor(d.mode, d.timer)} s`);
  if (activePick(d.pick) && !isSchoolMode(d.mode)) parts.push(pickSummary(d.pick));
  if (o.themesOff.length && !activePick(d.pick)) parts.push(app.categories ? categorySummary(o.themesOff) : `${o.themesOff.length} thème${o.themesOff.length > 1 ? 's' : ''} exclu${o.themesOff.length > 1 ? 's' : ''}`);
  return parts.length ? h('span', { class: 'small muted', style: { fontWeight: 400 } }, ` · ${parts.join(' · ')}`) : null;
}
/** Rangée de choix. Le rôle « group » est indispensable : c'est lui qui colore le bouton choisi (css/components.css). */
function optionRow(label, values, cur, fmt, set, hint) {
  return h('div', { class: 'stack', style: { gap: '6px' } },
    h('span', { style: { fontWeight: 700 } }, label),
    h('div', { class: 'row', role: 'group', 'aria-label': label }, values.map((v, i) => btn(fmt(v, i), () => { set(v, i); app.render(); }, { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(cur(v, i)) }))),
    hint ? h('span', { class: 'small muted' }, hint) : null);
}
const choiceRow = (label, values, current, fmt, set) => optionRow(label, values, (v) => v === current, fmt, set);
function modeOptionsBlock(d) {
  const spec = MODE_OPTIONS[d.mode];
  const o = draftOptions(d);
  const out = [];
  const row = optionRow;
  if (spec?.length) out.push(row(spec.length.label, spec.length.values, (v) => v === o.length, (v) => `${spec.length.unit(v)}${v === spec.length.def ? ' ★' : ''}`, (v) => setModeOpt(d, 'length', v),
    v0Hint(d.mode, spec, o)));
  if (spec?.series) out.push(row(spec.series.label, spec.series.values, (v) => v === o.series, (v) => `${spec.series.unit(v)}${v === spec.series.def ? ' ★' : ''}`, (v) => setModeOpt(d, 'series', v)));
  if (spec?.scale) out.push(row(spec.scale.label, spec.scale.values, (v, i) => i === o.scaleIndex, (v, i) => `${scaleLabel(v)}${i === spec.scale.def ? ' ★' : ''}`, (v, i) => setModeOpt(d, 'scale', i)));
  if (THEME_FILTER_MODES.includes(d.mode) && app.categories) {
    out.push(h('div', { class: 'stack', style: { gap: '6px' } },
      h('span', { style: { fontWeight: 700 } }, 'Thèmes à la carte'),
      btn(activePick(d.pick) ? `${pickSummary(d.pick)} · changer` : '🎯 Choisir des thèmes précis (vote, hasard ou mélange)', () => { app.carte = null; go('carte', { back: app.screen, backParams: app.params }); }, { cls: 'btn btn-block', repeat: true })));
    // v1.0.0-rc.1 : catégories fines, réglées sur un écran dédié (préréglages en un geste).
    out.push(h('div', { class: 'stack', style: { gap: '6px' } },
      h('span', { style: { fontWeight: 700 } }, 'Catégories'),
      btn(`🎯 ${categorySummary(d.themesOff ?? [])} · changer`, () => go('categories', { back: app.screen, backParams: app.params }), { cls: 'btn btn-block', repeat: true }),
      h('span', { class: 'small muted' }, 'Une catégorie désactivée n’est ni proposée au vote ni tirée dans le Quiz général, les thèmes du Duel ou le Sprint.')));
  } else if (THEME_FILTER_MODES.includes(d.mode)) {
    const off = new Set(d.themesOff ?? []);
    const themes = app.bank.themes;
    const onCount = themes.filter(t => !off.has(t.id)).length;
    out.push(h('div', { class: 'stack', style: { gap: '6px' } },
      h('span', { style: { fontWeight: 700 } }, `Thèmes autorisés (${onCount}/${themes.length})`),
      h('div', { class: 'row', role: 'group', 'aria-label': 'Thèmes autorisés' }, themes.map(t => {
        const on = !off.has(t.id);
        return btn(`${on ? '✓' : '✗'} ${t.icon} ${t.label}`, () => {
          if (on && onCount <= 1) { toast('Gardez au moins un thème.'); return; }
          d.themesOff = on ? [...off, t.id] : [...off].filter(x => x !== t.id); app.render();
        }, { cls: 'btn btn-small' + (on ? '' : ' btn-ghost'), repeat: true, 'aria-pressed': String(on), 'aria-label': `${t.label} : ${on ? 'autorisé' : 'exclu'}` });
      })),
      h('span', { class: 'small muted' }, 'Un thème exclu n’est ni proposé au vote ni tiré dans le Quiz général, les thèmes du Duel ou le Sprint.')));
  }
  if (spec) out.push(h('p', { class: 'small muted' }, '★ = réglage des règles. Vos choix sont mémorisés pour ce mode.'));
  return out;
}
/** Durée estimée d'une partie de Roulette, en minutes (arrondie à 5). */
function rouletteMinutes(plan) {
  return Math.max(5, Math.round((plan.questions * MODES_INFO.roulette.secPerQuestion + plan.rounds * 90) / 60 / 5) * 5);
}

/** La Roulette (v1.0.0-rc.17) : on choisit combien de questions de chaque sorte dans une manche, avec la durée en direct. */
function rouletteFormatCard(d, n) {
  const { format: f, superCash } = draftOptions(d), bestSuper = defaultSuperCash(n), max = MODE_OPTIONS.roulette.format.max;
  const { plan } = stockCheck(d);
  const per = f.reduce((a, b) => a + b, 0), best = defaultFormat(n);
  const same = (a, b) => a.every((v, i) => v === b[i]);
  // Revenir au conseil efface le réglage : il suivra le nombre de joueurs aux prochaines parties.
  const set = (v) => { setModeOpt(d, 'format', same(v, best) ? undefined : v); app.render(); };
  const quick = [[1, 1, 1], best, [3, 3, 3], [4, 4, 4]];
  const who = d.config === 'solo' ? 'joueur' : 'équipe';
  return h('section', { class: 'card stack roulette-format', 'aria-label': 'Questions par manche' },
    h('h3', {}, `Questions par manche, pour chaque ${who}`),
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Choix rapide', style: { gridTemplateColumns: 'repeat(4, 1fr)' } }, quick.map(v => {
      const t = v.reduce((a, b) => a + b, 0);
      return btn(`${t}${same(v, best) ? ' ★' : ''}`, () => set([...v]), { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(same(v, f)), 'aria-label': `${t} questions par manche${same(v, best) ? ', conseillé' : ''}` });
    })),
    ['Duo', 'Carré', 'Cash'].map((label, i) => stepper(label, f[i], (v) => set(f.map((x, j) => j === i ? v : x)), per - f[i] > 0 ? 0 : 1, max)),
    h('div', { class: 'stack', style: { gap: '6px' } },
      h('span', { style: { fontWeight: 700 } }, `💥 ${SUPER_CASH.label} (+${SUPER_CASH.win} ou −${-SUPER_CASH.lose})`),
      h('div', { class: 'row', role: 'group', 'aria-label': SUPER_CASH.label }, [['non', 'Aucun'], ['fin', 'En fin de partie'], ['manches', 'À chaque manche']].map(([v, label]) =>
        btn(`${label}${v === bestSuper ? ' ★' : ''}`, () => { setModeOpt(d, 'superCash', v === bestSuper ? undefined : v); app.render(); }, { cls: 'btn btn-small', repeat: true, 'aria-pressed': String(superCash === v) }))),
      h('span', { class: 'small muted' }, `Une question de plus pour chaque ${who}, en réponse écrite : juste, ${SUPER_CASH.win} points gagnés ; fausse, ${-SUPER_CASH.lose} perdus. Passer ne coûte rien.`)),
    h('p', { 'aria-live': 'polite' }, h('strong', {}, `${per} question${per > 1 ? 's' : ''} par ${who} et par manche`), `${superCash === 'non' ? '' : ' + Super Cash'} · ${plan.questions} en tout · ≈ ${rouletteMinutes(plan)} min`),
    per * n > 50 ? h('p', { class: 'small muted' }, 'Manche longue : la roue écarte les petits thèmes et complète avec de grands thèmes.') : null,
    h('p', { class: 'small muted' }, `★ = conseillé à ${n} ${who}${n > 1 ? 's' : ''}. Nombre de manches et barème : dans « Personnaliser ».`));
}
function v0Hint(mode, spec, o) {
  if (mode === 'fauteuil') return 'Les qualifications n’ont jamais plus de questions que la finale.';
  if (mode === 'apero' || mode === 'risque' || isSchoolMode(mode)) return 'Arrondi pour que chacun ait autant de questions.';
  return null;
}

/** « 3 points » : points de l'aide n° i selon le barème choisi (plan.opts vient de stockCheck). */
function pts(plan, i) {
  const o = plan.opts ?? draftOptions(app.draft);
  const base = { duel: [1, 3, 5], fauteuil: [1, 3, 5], risque: [1, 2, 4], roulette: [1, 3, 5] }[app.draft.mode] ?? [1, 2, 4];
  const v = o.scale?.[i] ?? base[i];
  return `${v} point${v > 1 ? 's' : ''}`;
}
