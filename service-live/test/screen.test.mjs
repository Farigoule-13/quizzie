// Test d'intégration de l'écran télé (service 0.5.0 ; wrangler dev doit tourner) : node test/screen.test.mjs [http://localhost:8787]
const BASE = process.argv[2] ?? 'http://localhost:8787';
const WS = BASE.replace(/^http/, 'ws');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log(`${c ? '  ✓' : '  ✗'} ${m}`); if (!c) fails++; };
function client(code, token) {
  const ws = new WebSocket(`${WS}/api/salons/${code}/ws?token=${token}`);
  const c = { ws, view: null, errors: [], waiters: [] };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === 'view') { c.view = m.view; c.waiters = c.waiters.filter(w => !w(c.view)); } if (m.type === 'error') c.errors.push(m.error); };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = (pred, ms = 8000) => new Promise((res, rej) => { if (c.view && pred(c.view)) return res(c.view); const t = setTimeout(() => rej(new Error('délai : ' + c.view?.phase)), ms); c.waiters.push((v) => { if (pred(v)) { clearTimeout(t); res(v); return true; } return false; }); });
  c.open = new Promise(r => ws.onopen = r);
  return c;
}
const tok = (i) => `jeton-ecran-${i}-${Math.random().toString(36).slice(2, 10)}`;
const Q = (i) => ({ id: `e-${i}`, question: `Q${i}`, choix: ['A', 'B', 'C', 'D'], solution: 1, explication: '', theme: 'films', niveau: 2, typeReponse: 'autre' });

const health = await (await fetch(`${BASE}/api/health`)).json();
ok(health.version === '0.8.0', `version du service ${health.version}`);
const tvTok = tok('tv');
const r = await fetch(`${BASE}/api/salons`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ units: [{ name: 'Rouges' }, { name: 'Verts' }], settings: { express: true, screen: true }, hostToken: tvTok }) });
const { code } = await r.json();
ok(r.status === 201, `salon avec écran télé ${code}`);

const P0 = client(code, tok(0)), P1 = client(code, tok(1));
await Promise.all([P0.open, P1.open]);
P0.send({ type: 'join', unit: 0 }); P1.send({ type: 'join', unit: 1 });
await P1.until(v => v.seats.every(s => s.taken));
P0.send({ type: 'start' }); await sleep(300);
ok(P0.errors.some(e => /écran télé/.test(e)) && P0.view.phase === 'lobby', 'démarrage refusé tant que l’écran n’est pas connecté');

let TV = client(code, tvTok); await TV.open;
await TV.until(v => v.screen?.connected);
ok(TV.view.isScreen === true && TV.view.mySeat === -1, 'l’écran reçoit une vue d’écran, sans pupitre');
ok((await P0.until(v => v.screen?.connected === true).catch(() => P0.view)).screen.connected === true, 'les pupitres voient l’écran connecté');
P1.send({ type: 'start' });
await TV.until(v => v.phase === 'vote-proposals');
TV.send({ type: 'proposals', round: 0, proposals: [{ id: 'films', label: 'Films' }] });
await P0.until(v => v.phase === 'vote');
P0.send({ type: 'vote', theme: 'films' }); P1.send({ type: 'vote', theme: 'films' });
await TV.until(v => v.phase === 'await-questions');
TV.send({ type: 'questions', round: 0, list: Array.from({ length: TV.view.plan.perRound[0] }, (_, i) => Q(i)) });
await P0.until(v => v.phase === 'joker');
P0.send({ type: 'joker', joker: null }); P1.send({ type: 'joker', joker: null });
await TV.until(v => v.phase === 'question');
ok(TV.view.question && TV.view.question.solution === undefined, 'question affichée sur l’écran, sans la solution');

TV.ws.close(); await P0.until(v => v.paused?.reason === 'ecran');
ok(true, 'fermeture de l’écran : pause sur les pupitres');
P0.send({ type: 'answer', choice: 1 }); await sleep(300);
ok(P0.errors.some(e => /pause/.test(e)), 'réponse refusée pendant la pause');
TV = client(code, tvTok); await TV.open;
await P0.until(v => !v.paused && v.phase === 'question');
ok(true, 'retour de l’écran : la partie reprend seule');
P0.send({ type: 'answer', choice: 1 }); P1.send({ type: 'answer', choice: 0 });
await TV.until(v => v.phase === 'reveal');
ok(JSON.stringify(TV.view.scores) === '[1,0]', `correction ${JSON.stringify(TV.view.scores)}`);
P1.send({ type: 'next' });
await TV.until(v => v.phase === 'joker');
ok(true, 'un pupitre quelconque enchaîne');
for (const c of [TV, P0, P1]) c.ws.close();
console.log(fails ? `\n${fails} échec(s)` : '\nTout est passé');
process.exit(fails ? 1 : 0);
