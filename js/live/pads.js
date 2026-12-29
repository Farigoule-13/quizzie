// Pupitres téléphones des modes à questions communes (Le Grand Pari), v1.0.0-rc.4.
// Le jeu reste sur cet appareil (PC ou tablette) ; chaque équipe ou joueur répond en secret sur son téléphone
// au lieu de montrer ses doigts. Les réponses préremplissent la grille du lecteur, qui peut encore les corriger.
// Transport : un salon « banc » (js/live/banc-engine.js) sur le relais local ou le service Cloudflare (0.6.0).
// Rien de tout cela n'entre dans le journal de la partie : sans pupitres, le jeu fonctionne comme avant.
import { app } from '../app.js';
import { connect, createSalon, randomToken } from './client.js';
import { liveBase, joinLink, serviceAtLeast } from './session.js';
import { health } from './client.js';

/** Charge la session de pupitres enregistrée (après un rechargement du PC). */
export async function loadPadsSaved() {
  try { app.padsSaved = await app.db.get('pads') ?? null; } catch { app.padsSaved = null; }
  if (app.padsSaved && Date.now() - (app.padsSaved.at ?? 0) > 6 * 3600 * 1000) app.padsSaved = null;
}

async function persist() {
  const P = app.pads;
  app.padsSaved = P ? { base: P.base, code: P.code, token: P.token, version: P.version, gameId: P.gameId, title: P.title, at: Date.now() } : null;
  try { await app.db.set('pads', app.padsSaved); } catch {}
}

/** Ouvre un salon de pupitres pour les unités de la partie. */
export async function openPads({ units, gameId, title = 'Le Grand Pari', minVersion = null }) {
  const base = liveBase();
  let version = null;
  if (!base) throw new Error('aucun service connecté');
  if (minVersion) { // pupitres à tour de rôle (v1.0.0-rc.9) : service 0.8.0
    const hh = await health(base);
    if (!hh) throw new Error('service injoignable');
    version = hh.version;
    if (!serviceAtLeast(hh.version, minVersion)) throw new Error(`le service est en version ${hh.version} ; un téléphone par joueur dans ce mode demande la ${minVersion} (redéployez service-live : npx wrangler deploy)`);
  }
  closePads();
  const token = randomToken();
  const code = await createSalon(base, { units: units.map((u, i) => ({ id: u.id ?? `u${i}`, name: u.name, emblem: u.emblem, color: u.color })), settings: { kind: 'banc', title }, hostToken: token });
  attach({ base, code, token, gameId, title, version });
  await persist();
  return code;
}

function attach({ base, code, token, gameId, title, version = null }) {
  const P = app.pads = { base, code, token, gameId, title, version, view: null, status: 'connecting', error: null, current: null, revealed: null, conn: null };
  P.conn = { send() {}, close() {} };
  P.conn = connect({
    base, code, token,
    onView: (v) => {
      if (app.pads !== P) return;
      P.view = v; P.error = null;
      // Après une reconnexion (relais relancé, PC en veille), on renvoie la question en cours si le salon l'a perdue.
      if (P.resync || P.pendingSend) {
        P.resync = false; P.pendingSend = false;
        if (P.current?.type === 'lobby') { if (v.phase !== 'lobby' || v.status !== P.current.text) P.conn.send({ type: 'lobby', text: P.current.text }); }
        else if (P.current && v.q?.key !== P.current.key) P.conn.send(P.current);
        else if (P.revealed && v.q?.key === P.revealed.key && v.phase !== 'reveal') P.conn.send({ type: 'reveal', solution: P.revealed.solution });
      }
      if (['pads', 'game'].includes(app.screen) && !document.activeElement?.matches?.('input, textarea')) app.render();
    },
    onError: (e) => { if (app.pads === P) { P.error = e; if (app.screen === 'pads') app.render(); } },
    onStatus: (st) => { if (app.pads !== P) return; P.status = st; if (st === 'open') P.resync = true; if (st === 'gone') { app.pads = null; persist(); } if (app.screen === 'pads') queueMicrotask(() => app.render()); },
  });
}

export function closePads({ forget = true } = {}) {
  try { app.pads?.conn?.close(); } catch {}
  app.pads = null;
  if (forget) persist();
}

/** Pupitres de la partie en cours (reconnecte la session enregistrée si besoin). */
export function padsFor(gameId) {
  if (app.pads?.gameId === gameId) return app.pads;
  const S = app.padsSaved;
  if (!app.pads && S?.gameId === gameId) { attach(S); return app.pads; }
  return null;
}

export const padsLink = (code) => joinLink('banc', code);

/** Envoie la question ouverte aux téléphones (une seule fois par clé). */
export function padQuestion(P, { key, n, total, text, choices, theme, note = '' }) {
  padSend(P, { type: 'bq', key, n, total, text, choices, theme, allowPass: true, vf: false, note });
}

/**
 * Envoi générique d'une question (« bq ») aux pupitres, une seule fois par clé (v1.0.0-rc.9). Champs du service 0.8.0 :
 * seat (question à tour de rôle), input (« choices », « text », « ready »), note.
 */
export function padSend(P, msg) {
  if (!P || P.current?.key === msg.key) return;
  P.current = msg;
  P.revealed = null;
  // Salon pas encore lu (PC rechargé) : l'envoi se fera à la première vue, sauf si la question y est déjà
  // (un second envoi effacerait les réponses reçues).
  if (!P.view) { P.pendingSend = true; return; }
  if (P.view.q?.key === msg.key) return;
  P.conn.send(msg);
}

/** Écran d'attente des pupitres avec un message (« À Léa de jouer », « Vote du thème »…). */
export function padLobby(P, text) {
  const key = `lobby:${text}`;
  if (!P || P.current?.key === key) return;
  P.current = { type: 'lobby', key, text };
  P.revealed = null;
  if (!P.view) { P.pendingSend = true; return; }
  if (P.view.phase === 'lobby' && P.view.status === text) return;
  P.conn.send({ type: 'lobby', text });
}

/** Vote du thème sur les pupitres (Roulette) : une question commune dont les choix sont les thèmes proposés. */
export function padVote(P, { key, proposals, label }) {
  padSend(P, { type: 'bq', key, n: 0, total: 0, text: 'Votez en secret pour le thème de la manche !', choices: proposals.map(th => `${th.icon} ${th.label}`), theme: '🎡 Roulette', label, input: 'choices' });
}
export const padVoteAnswers = (P, key) => padAnswers(P, key);

/** Montre la bonne réponse sur les téléphones (indice dans l'ordre affiché). */
export function padReveal(P, key, solution) {
  if (!P || P.revealed?.key === key) return;
  P.revealed = { key, solution };
  if (!P.view || (P.view.q?.key === key && P.view.phase === 'reveal')) return;
  P.conn.send({ type: 'reveal', solution });
}

/** Réponses reçues pour cette question : { siège: indice affiché, ou -1 pour une passe }. */
export function padAnswers(P, key) {
  const v = P?.view;
  if (!v || v.q?.key !== key) return {};
  return v.answers ?? {};
}

/** « Prêt » reçus pour cette clé. `all` : chaque téléphone relié a confirmé (ceux qui n'en ont pas ne sont pas attendus). */
export function readyInfo(P, key) {
  const seats = P?.view?.seats ?? [], got = padAnswers(P, key);
  const ready = seats.map((x, i) => x.taken && got[i] !== undefined), total = seats.filter(x => x.taken).length, done = ready.filter(Boolean).length;
  return { ready, total, done, all: total > 0 && done === total };
}

export function seatsInfo(P) {
  const v = P?.view;
  if (!v) return { taken: 0, total: 0, seats: [] };
  return { taken: v.seats.filter(s => s.taken).length, total: v.seats.length, seats: v.seats };
}
