// Moteur du « banc de validation » (mode développeur, v1.0.0-rc.1), exécuté par le service connecté.
// Module pur et autonome, comme scene-engine.js : le même fichier est importé par le Worker et testé sous Node.
//
// Rôles : l'hôte (le PC projeté sur la télé) n'occupe pas de siège ; il est reconnu à son jeton (hostToken).
// Chaque joueur occupe un siège avec son téléphone. Déroulé d'une question :
//   hôte « bq » (énoncé et choix, jamais la solution) → joueurs « answer » (modifiable jusqu'à la correction)
//   → hôte « reveal » (solution) → hôte « bq » suivant, ou « lobby » (pause).
// Chaque téléphone ne voit que sa propre réponse et le nombre de joueurs ayant répondu ; l'hôte voit tout.
// Depuis la v1.0.0-rc.4 (service 0.6.0), le même salon sert aussi de « pupitres » aux modes à questions communes
// (Le Grand Pari sur PC) : titre du salon (settings.title) et passe autorisée (q.allowPass, réponse -1).
// Service 0.8.0 (v1.0.0-rc.9) : pupitres pour tous les modes.
//   - q.seat : seul ce siège répond (question à tour de rôle) ; les autres sièges ne voient ni l'énoncé ni les choix,
//     seulement « À <nom> de jouer » (la question reste masquée comme au passage du téléphone).
//   - q.input : « choices » (par défaut), « text » (réponse écrite, Cash) ou « ready » (bouton « Je suis prêt »).
//   - réponse écrite : { type: 'answer', key, text } ; correction : reveal { solution: -1, solutionText }.
//   - q.note : texte d'appoint (ex. réponse écrite à valider, montrée au siège qui arbitre).
// Service 0.9.0 (v1.0.0-rc.25) : une question différente par siège, au même moment.
//   - q.parts : un élément par siège, { text, choices, input, note, label, theme, allowPass } ou null (ce siège attend) ;
//     chacun ne reçoit que le sien. q.final : la première réponse est définitive.
//   - part.options : aides au choix, { label, input, choices, note }. Le siège envoie { type: 'answer', key, aid } une seule
//     fois ; il ne reçoit les propositions qu'ensuite (sinon, il verrait la réponse avant de choisir). Hôte : view.picked.
//   - q.seconds et q.sentAt : chrono affiché sur les téléphones, à l'heure du service.

export const BANC = { maxChoices: 4, maxText: 600, maxChoiceText: 200, maxAnswerText: 80 };
const INPUTS = ['choices', 'text', 'ready'];

const PART_FIELDS = ['text', 'choices', 'input', 'note', 'label', 'theme', 'allowPass'];
/** Question d'un siège : la question commune, ou celle qui lui est réservée ; `wait` quand il n'a rien à faire. */
function questionFor(q, seat, picked = {}) {
  if (!q?.parts) return q;
  const { parts, ...rest } = q, mine = parts[seat];
  if (mine?.options) {
    const { options, ...base } = mine, o = options[picked?.[seat]];
    return { ...rest, ...base, ...(o ?? { input: 'aid', choices: options.map(x => x.label) }) };
  }
  return mine ? { ...rest, ...mine } : { ...rest, text: '', choices: [], note: '', wait: true };
}
function cleanPart(p) {
  if (!p || typeof p !== 'object') return null;
  const input = INPUTS.includes(p.input) ? p.input : 'choices';
  const choices = input === 'choices' && Array.isArray(p.choices) ? p.choices.slice(0, BANC.maxChoices).map(c => clip(c, BANC.maxChoiceText)) : [];
  const out = { text: clip(p.text, BANC.maxText), choices, input, note: clip(p.note, BANC.maxText), label: clip(p.label, 60), theme: clip(p.theme, 40), allowPass: !!p.allowPass };
  const res = Object.fromEntries(PART_FIELDS.map(k => [k, out[k]]));
  if (Array.isArray(p.options) && p.options.length > 1) {
    res.options = p.options.slice(0, BANC.maxChoices).map(o => { const c = cleanPart({ ...o, options: null }); return { label: c.label, input: c.input, choices: c.choices, note: c.note }; });
  }
  return res;
}

export function createBanc({ code, units, hostToken, now, title = '' }) {
  return {
    v: 1, kind: 'banc', code, createdAt: now, lastActivity: now, hostToken, title: String(title ?? '').slice(0, 40),
    units: units.map(u => ({ id: u.id, name: String(u.name).slice(0, 24), emblem: u.emblem ?? '●', color: u.color ?? '#FFC93C' })),
    seats: units.map(() => ({ token: null, connected: false, joinedAt: null })),
    phase: 'lobby', q: null, answers: {}, solution: null, served: 0,
  };
}

const clip = (s, n) => String(s ?? '').slice(0, n);

/** ctx = { now, token }. Renvoie { state, error? }. */
export function handleBanc(state, msg, ctx) {
  const s = structuredClone(state);
  s.lastActivity = ctx.now;
  const isHost = !!ctx.token && ctx.token === s.hostToken;
  const seat = s.seats.findIndex(x => x.token && x.token === ctx.token);
  const err = (e) => ({ state, error: e });
  switch (msg.type) {
    case 'join': {
      const u = msg.unit;
      if (isHost) return err('l’hôte n’occupe pas de siège');
      if (!(Number.isInteger(u) && u >= 0 && u < s.units.length)) return err('siège inconnu');
      if (!ctx.token) return err('jeton manquant');
      const target = s.seats[u];
      if (target.token && target.token !== ctx.token) return err('siège déjà pris');
      if (seat >= 0 && seat !== u) s.seats[seat] = { token: null, connected: false, joinedAt: null };
      s.seats[u] = { token: ctx.token, connected: true, joinedAt: target.joinedAt ?? ctx.now };
      return { state: s };
    }
    case 'leave': {
      if (seat < 0) return err('pas de siège');
      s.seats[seat] = { token: null, connected: false, joinedAt: null };
      delete s.answers[seat];
      return { state: s };
    }
    case 'connected': {
      if (seat >= 0) s.seats[seat].connected = !!msg.value;
      return { state: s };
    }
    case 'tick': return { state: s };
    case 'bq': {
      if (!isHost) return err('réservé à l’hôte');
      const input = INPUTS.includes(msg.input) ? msg.input : 'choices';
      const choices = Array.isArray(msg.choices) ? msg.choices.slice(0, BANC.maxChoices).map(c => clip(c, BANC.maxChoiceText)) : [];
      const parts = Array.isArray(msg.parts) ? s.units.map((_, i) => cleanPart(msg.parts[i])) : null;
      if (parts ? parts.some(p => p && (p.options ?? [p]).some(o => o.input === 'choices' && o.choices.length < 2)) : input === 'choices' && choices.length < 2) return err('choix manquants');
      const seatQ = Number.isInteger(msg.seat) && msg.seat >= 0 && msg.seat < s.units.length ? msg.seat : null;
      s.q = { key: clip(msg.key, 64), n: Number(msg.n) || 0, total: Number(msg.total) || 0, text: clip(msg.text, BANC.maxText), choices: input === 'choices' ? choices : [], vf: !!msg.vf, theme: clip(msg.theme, 40), allowPass: !!msg.allowPass, label: clip(msg.label, 60), input, seat: seatQ, note: clip(msg.note, BANC.maxText) };
      if (parts) s.q.parts = parts;
      if (msg.final) s.q.final = true;
      if (Number(msg.seconds) > 0) { s.q.seconds = Math.min(600, Number(msg.seconds)); s.q.sentAt = ctx.now; }
      s.phase = 'question'; s.answers = {}; s.picked = {}; s.solution = null; s.served++;
      return { state: s };
    }
    case 'answer': {
      if (seat < 0) return err('vous n’avez pas de siège');
      if (s.phase !== 'question' || !s.q) return err('pas de question ouverte');
      if (msg.key != null && msg.key !== s.q.key) return err('question terminée');
      if (s.q.seat != null && seat !== s.q.seat) return err('ce n’est pas votre tour');
      const q = questionFor(s.q, seat, s.picked);
      if (q.wait) return err('ce n’est pas votre tour');
      if (s.q.final && s.answers[seat] !== undefined) return err('réponse déjà envoyée');
      if (q.input === 'aid') {
        if (!(Number.isInteger(msg.aid) && msg.aid >= 0 && msg.aid < q.choices.length)) return err('choisissez d’abord une aide');
        (s.picked ??= {})[seat] = msg.aid;
        return { state: s };
      }
      if (q.input === 'text') {
        if (typeof msg.text !== 'string') return err('réponse invalide');
        s.answers[seat] = { text: clip(msg.text.replace(/\s+/g, ' ').trim(), BANC.maxAnswerText) };
        return { state: s };
      }
      if (q.input === 'ready') { s.answers[seat] = 0; return { state: s }; }
      const c = msg.choice;
      if (!(Number.isInteger(c) && ((c >= 0 && c < q.choices.length) || (c === -1 && q.allowPass)))) return err('réponse invalide');
      s.answers[seat] = c;
      return { state: s };
    }
    case 'reveal': {
      if (!isHost) return err('réservé à l’hôte');
      if (s.phase !== 'question') return err('rien à corriger');
      const sol = msg.solution;
      const free = s.q.input !== 'choices';
      if (!(Number.isInteger(sol) && ((sol >= 0 && sol < s.q.choices.length) || (free && sol === -1)))) return err('solution invalide');
      s.phase = 'reveal'; s.solution = sol; s.solutionText = clip(msg.solutionText, BANC.maxChoiceText); s.verdict = typeof msg.ok === 'boolean' ? msg.ok : null;
      return { state: s };
    }
    case 'lobby': {
      if (!isHost) return err('réservé à l’hôte');
      s.phase = 'lobby'; s.q = null; s.answers = {}; s.solution = null; s.solutionText = ''; s.verdict = null;
      s.status = clip(msg.text, 120); // message d'attente (« À Léa de jouer », « Vote du thème »…)
      return { state: s };
    }
  }
  return err('message inconnu');
}

export function nextDeadlineBanc() { return null; }

/** Vue d'un appareil : l'hôte voit toutes les réponses ; un joueur ne voit que la sienne avant la correction. */
export function viewForBanc(s, seat, now, token) {
  const isHost = !!token && token === s.hostToken;
  const revealed = s.phase === 'reveal';
  // Question à tour de rôle : les autres sièges ne voient que le nom du joueur attendu.
  const hidden = !isHost && s.q && s.q.seat != null && s.q.seat !== seat;
  const q = !s.q ? null : hidden ? { key: s.q.key, n: s.q.n, total: s.q.total, theme: s.q.theme, label: s.q.label, seat: s.q.seat, input: s.q.input, masked: true, text: '', choices: [] } : isHost ? s.q : questionFor(s.q, seat, s.picked);
  return {
    kind: 'banc', code: s.code, title: s.title ?? '', phase: s.phase, serverNow: now, isHost, mySeat: seat,
    units: s.units, seats: s.seats.map(x => ({ taken: !!x.token, connected: x.connected })),
    q, solution: revealed && !hidden ? s.solution : null, solutionText: revealed && !hidden ? (s.solutionText ?? '') : '', verdict: revealed && !hidden ? (s.verdict ?? null) : null, status: s.status ?? '',
    ...(isHost && s.q?.parts ? { picked: s.picked ?? {} } : {}),
    answered: Object.keys(s.answers).map(Number),
    answers: isHost || (revealed && !hidden) ? s.answers : (seat >= 0 && s.answers[seat] !== undefined ? { [seat]: s.answers[seat] } : {}),
  };
}
