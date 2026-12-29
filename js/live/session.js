// Session « Tous en scène » côté pupitre : création ou entrée dans un salon, tâches de l'hôte
// (propositions de vote, tirage des questions à partir de la banque du téléphone), fin de partie.
import { wireText } from '../questions/images.js';
import { LIVE } from '../config.js';
import { app, buildUnits, personName, saveSoiree, compositionLabel, unitKey, themeOffIds } from '../app.js';
import { connect, createSalon, randomToken, normalizeBase, health } from './client.js';
import { publicOrigin } from './local.js';
import { contextLabel } from '../questions/context.js';
import { voteProposals, reserveRound, reserveTiebreak, choiceOrder } from '../questions/draw.js';
import { themeInfo } from '../questions/bank.js';
import { compositionKey } from '../roster/teams.js';
import { recordGame, mergeSeenEver } from '../core/soiree.js';
import { newSeed } from '../core/rng.js';
import { sfx, vibrate } from '../fx/audio.js';

/**
 * Adresse du service : le relais local quand le jeu est servi par un PC (tools/relais-local), sinon réglage
 * du téléphone, sinon paramètre ?service= du lien, sinon config.js.
 */
export function liveBase() {
  if (app.local) return app.local.base;
  let fromLink = '';
  try { fromLink = new URLSearchParams(location.search).get('service') ?? ''; } catch {}
  return normalizeBase(app.settings.liveUrl || fromLink || LIVE.url);
}

/** Lien d'invitation (QR code) : ?salon=ABCD ou ?banc=ABCD. Avec le relais local, adresse réseau du PC. */
export function joinLink(param, code) {
  const u = new URL(location.href);
  if (app.local) { const o = new URL(publicOrigin()); u.protocol = o.protocol; u.host = o.host; }
  u.search = ''; u.hash = '';
  u.searchParams.set(param, code);
  const base = liveBase();
  if (!app.local && base && base !== normalizeBase(LIVE.url)) u.searchParams.set('service', base);
  return u.href;
}

export function salonLink(code) { return joinLink('salon', code); }

async function persist() {
  const L = app.live;
  app.liveSaved = L ? { base: L.base, code: L.code, token: L.token, seed: L.seed, meta: L.meta, recorded: L.recorded, creator: L.creator, at: Date.now() } : null;
  return app.db.set('live', app.liveSaved);
}

/** Version du service au moins égale à min (« 0.5.0 ») ? */
export function serviceAtLeast(version, min) {
  const a = String(version ?? '0').split('.').map(Number), b = min.split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); }
  return true;
}

export async function createLive(d, { screen = false } = {}) {
  const base = liveBase();
  if (screen) {
    // L'écran télé demande le service 0.5.0 : un service plus ancien ferait de cet appareil un simple spectateur.
    const h = await health(base);
    if (!h) throw new Error('service injoignable');
    if (!serviceAtLeast(h.version, '0.5.0')) throw new Error(`le service est en version ${h.version} ; l’écran télé demande la 0.5.0 (redéployez service-live : npx wrangler deploy)`);
  }
  const units = buildUnits(d).map(u => ({ ...u, members: u.members.map(personName).filter(Boolean) }));
  if (units.length === 1) {
    // Un seul pupitre (v1.0.0-rc.5) : il faut le service 0.7.0, qui accepte un salon d'une unité.
    const h = await health(base);
    if (!h) throw new Error('service injoignable');
    if (!serviceAtLeast(h.version, '0.7.0')) throw new Error(`le service est en version ${h.version} ; jouer seul à Tous en scène demande la 0.7.0 (redéployez service-live : npx wrangler deploy)`);
  }
  const token = randomToken();
  const code = await createSalon(base, { units, settings: { difficulty: d.difficulty, express: !!d.express, screen: !!screen }, hostToken: token });
  const raw = buildUnits(d);
  const meta = { config: d.config, compoKey: compositionKey(d.config, raw), compoLabel: compositionLabel({ config: d.config, units: raw }), unitKeys: raw.map(unitKey), difficulty: d.difficulty };
  await openLive({ base, code, token, seed: newSeed(), meta, creator: true });
}

export async function joinLive(code) {
  const base = liveBase();
  const saved = await app.db.get('live');
  const same = saved && saved.code === code && saved.base === base;
  await openLive({ base, code, token: same ? saved.token : randomToken(), seed: same ? saved.seed : newSeed(), meta: same ? saved.meta : null, recorded: same ? saved.recorded : false });
}

/** Reprend la session enregistrée (après un rechargement ou une mise en veille). */
export async function resumeLive() {
  const saved = app.liveSaved ?? await app.db.get('live');
  if (!saved) return false;
  await openLive({ ...saved });
  return true;
}

async function openLive({ base, code, token, seed, meta = null, recorded = false, creator = false }) {
  closeLive({ forget: false });
  const L = app.live = { base, code, token, seed, meta, recorded, creator, view: null, status: 'connecting', sent: {}, ui: {}, lastError: null, conn: null };
  L.conn = connect({
    base, code, token,
    onView: (v) => onView(L, v),
    onError: (e) => { L.lastError = { text: e, at: Date.now() }; if (app.screen === 'live') app.render(); },
    onStatus: (st) => {
      // Après une coupure, la régie renverra ce qui a pu se perdre (le service refuse les doublons).
      if (st === 'open') { if (L.everOpen) L.sent = {}; L.everOpen = true; }
      L.status = st; if (app.screen === 'live') app.render();
    },
  });
  keepAwake(true);
  await persist();
}

// Écran allumé pendant la partie (Screen Wake Lock, si le navigateur le permet).
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener?.('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && app.live) keepAwake(true); });

export function closeLive({ forget = true } = {}) {
  keepAwake(false);
  app.live?.conn?.close();
  app.live = null;
  if (forget) persist();
}

export function sendLive(msg) { app.live?.conn?.send(msg); }
export function serverNow() { return app.live?.conn?.now() ?? Date.now(); }

function onView(L, v) {
  if (app.live !== L) return;
  const prev = L.view;
  L.view = v;
  L.lastError = null;
  cues(prev, v);
  if (!prev || prev.phase !== v.phase) persist();
  hostDuties(L, v);
  if (v.phase === 'podium' && !L.recorded && L.meta) recordEnd(L, v);
  if (app.screen === 'live' || app.screen === 'join') app.render();
}

function cues(prev, v) {
  if (!prev || prev.phase === v.phase) return;
  if (v.phase === 'joker') sfx.tap?.();
  if (v.phase === 'reveal' || v.phase === 'tb-reveal') sfx.reveal?.();
  if ((v.phase === 'buzz-hold' && v.buzz?.holder === v.mySeat) || (v.phase === 'tb-hold' && v.tiebreak?.buzz?.holder === v.mySeat)) vibrate?.(80);
  if (v.phase === 'podium') sfx.jingle?.();
}

// ---------- Tâches du pupitre hôte ----------
function excluded(v, { withSoiree = true } = {}) {
  const ex = new Set(app.settings.contested);
  for (const id of v.usedIds ?? []) ex.add(id);
  for (const id of themeOffIds(app.settings.themesOff ?? [])) ex.add(id); // catégories choisies sur le téléphone hôte
  if (withSoiree && app.soiree) for (const id of Object.keys(app.soiree.seenSoiree)) ex.add(id);
  return ex;
}

export function questionPayload(L, q) {
  const order = choiceOrder(L.seed, q.id);
  return { id: q.id, question: wireText(q), choix: order.map(i => q.choix[i]), solution: order.indexOf(q.solution), explication: q.explication ?? '', theme: q.theme, sousTheme: contextLabel(app.categories, q), niveau: q.niveau, typeReponse: q.typeReponse ?? 'autre' };
}

function hostDuties(L, v) {
  // Régie : l'écran télé s'il y en a un, sinon le pupitre de l'hôte.
  const regie = v.settings?.screen ? v.isScreen : (v.mySeat >= 0 && v.host === v.mySeat);
  if (!regie || v.paused) return;
  const once = (key, fn) => { if (L.sent[key]) return; L.sent[key] = true; fn(); };
  const tours = v.plan.perRound[v.round];
  if (v.phase === 'vote-proposals') once(`p${v.round}`, () => {
    const played = v.rounds.map(r => r?.theme).filter(Boolean);
    let ids = voteProposals(app.bank, { seed: L.seed, round: v.round, difficulty: v.settings.difficulty, tours, units: 1, excluded: excluded(v), played });
    if (!ids.length) ids = voteProposals(app.bank, { seed: L.seed, round: v.round, difficulty: 'melange', tours, units: 1, excluded: excluded(v, { withSoiree: false }), played });
    const proposals = ids.map(id => { const t = themeInfo(app.bank, id); return { id, label: t.label, icon: t.icon }; });
    if (!proposals.length) { L.lastError = { text: 'Plus assez de questions sur ce téléphone hôte.', at: Date.now() }; return; }
    sendLive({ type: 'proposals', round: v.round, proposals });
  });
  if (v.phase === 'await-questions') once(`q${v.round}`, () => {
    const theme = v.awaitTheme;
    const attempt = (difficulty, withSoiree) => reserveRound(app.bank, { seed: L.seed, round: v.round, theme, difficulty, tours, units: 1, excluded: excluded(v, { withSoiree }), seenEver: app.seenEver });
    const res = attempt(v.settings.difficulty, true) ?? attempt(v.settings.difficulty, false) ?? attempt('melange', false);
    if (!res) { L.lastError = { text: 'Impossible de tirer les questions de cette manche.', at: Date.now() }; return; }
    sendLive({ type: 'questions', round: v.round, list: res.map(r => questionPayload(L, app.bank.byId.get(r.ids[0]))) });
  });
  if (v.phase === 'tb-await') once(`tb${v.tiebreak?.series}`, () => {
    const ids = reserveTiebreak(app.bank, { seed: L.seed, series: v.tiebreak.series, difficulty: v.settings.difficulty, count: 1, excluded: excluded(v, { withSoiree: false }), seenEver: app.seenEver });
    if (ids) sendLive({ type: 'tbquestion', question: questionPayload(L, app.bank.byId.get(ids[0])) });
  });
}

// Si l'hôte reçoit une erreur sur une tâche, il la retente au prochain changement d'étape.
export function retryHostDuties() { if (app.live) { app.live.sent = {}; if (app.live.view) hostDuties(app.live, app.live.view); } }

function recordEnd(L, v) {
  L.recorded = true;
  const ids = v.usedIds ?? [];
  if (app.soiree) {
    recordGame(app.soiree, { compoKey: L.meta.compoKey, compoLabel: L.meta.compoLabel, unitKeys: L.meta.unitKeys, winnerIdx: v.result.winners, mode: 'scene', questionIds: ids });
    saveSoiree();
  }
  app.seenEver = mergeSeenEver(app.seenEver, ids);
  app.db.set('seenEver', app.seenEver);
  persist();
}
