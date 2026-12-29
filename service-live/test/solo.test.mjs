// Tous en scène à un seul pupitre (service ≥ 0.7.0) : node test/solo.test.mjs [http://localhost:8787]
// Salon d'une seule unité accepté, aucune phase Joker, main vide, la réponse passe directement à la correction.
const BASE = process.argv[2] ?? 'http://localhost:8787';
const WS = BASE.replace(/^http/, 'ws');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log(`${c ? '  ✓' : '  ✗'} ${m}`); if (!c) fails++; };
function client(code, token) {
  const ws = new WebSocket(`${WS}/api/salons/${code}/ws?token=${token}`);
  const c = { ws, view: null, errors: [], waiters: [], phases: [] };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === 'view') { c.view = m.view; c.phases.push(m.view.phase); c.waiters = c.waiters.filter(w => !w(c.view)); } if (m.type === 'error') c.errors.push(m.error); };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = (pred, ms = 15000) => new Promise((res, rej) => { if (c.view && pred(c.view)) return res(c.view); const t = setTimeout(() => rej(new Error('délai : ' + c.view?.phase)), ms); c.waiters.push((v) => { if (pred(v)) { clearTimeout(t); res(v); return true; } return false; }); });
  c.open = new Promise(r => ws.onopen = r);
  return c;
}
const tok = `jeton-de-test-solo-${Math.random().toString(36).slice(2, 10)}`;
const Q = (i, sol) => ({ id: `s-${i}`, question: `Q${i}`, choix: ['A', 'B', 'C', 'D'], solution: sol, explication: '', theme: 't', niveau: 2, typeReponse: 'autre' });
const r = await fetch(`${BASE}/api/salons`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ units: [{ name: 'Léa' }], settings: { express: true }, hostToken: tok }) });
const { code } = await r.json();
ok(r.status === 201, `salon d'un seul joueur créé (${r.status} ${code})`);
const A = client(code, tok); await A.open;
A.send({ type: 'join', unit: 0 });
await A.until(v => v.seats.every(s => s.taken));
A.send({ type: 'start' });
await A.until(v => v.phase === 'vote-proposals');
A.send({ type: 'proposals', round: 0, proposals: [{ id: 't', label: 'Thème' }] });
await A.until(v => v.phase === 'vote');
A.send({ type: 'vote', theme: 't' });
await A.until(v => v.phase === 'await-questions');
A.send({ type: 'questions', round: 0, list: [0, 1, 2, 3].map(i => Q(i, 1)) });
const vq = await A.until(v => v.phase === 'question');
ok(!A.phases.includes('joker'), 'aucune phase Joker');
ok(Object.values(vq.hand ?? {}).every(k => !k), 'main de jokers vide');
A.send({ type: 'joker', joker: { type: 'double' } }); await sleep(200);
A.send({ type: 'answer', choice: 1 });
const vr = await A.until(v => v.phase === 'reveal');
ok(vr.scores[0] === 1, `bonne réponse comptée sans joker (${vr.scores})`);
A.ws.close();
console.log(fails ? `\n${fails} échec(s)` : '\nTout est passé');
process.exit(fails ? 1 : 0);
