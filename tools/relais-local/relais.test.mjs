// Tests du relais local (sans navigateur) : node tools/relais-local/relais.test.mjs
// Fichiers servis, politique de sécurité réécrite, compression, chemins interdits, adresses réseau,
// salon de pupitres (passe), reprise des salons après redémarrage du relais.
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { startRelais, lanAddresses } from './relais.mjs';

let fails = 0; const ok = (c, m) => { console.log(`${c ? '  ✓' : '  ✗'} ${m}`); if (!c) fails++; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const store = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qp-relais-')), 'salons.json');
let R = await startRelais({ port: 0, host: '127.0.0.1', store, quiet: true });
const B = () => `http://127.0.0.1:${R.port}`;

// Fichiers du jeu
let r = await fetch(`${B()}/`, { headers: { 'Accept-Encoding': 'identity' } });
let html = await r.text();
ok(r.status === 200 && html.includes('<div id="app"'), 'index.html servi à la racine');
ok(html.includes('<meta name="qp-relais" content="0.9.0">'), 'marqueur du relais dans la page');
ok(html.includes(`connect-src 'self' ws://127.0.0.1:${R.port} http://127.0.0.1:${R.port}`), 'politique de sécurité : WebSocket vers ce PC autorisé');
r = await fetch(`${B()}/data/questions/index.json`, { headers: { 'Accept-Encoding': 'gzip' } });
ok(r.status === 200 && (await r.json()).paquets?.length > 0, 'données servies (décompression transparente)');
const raw = await new Promise((res) => { import('node:http').then(({ get }) => get(`${B()}/js/app.js`, { headers: { 'Accept-Encoding': 'gzip' } }, (x) => { const c = []; x.on('data', d => c.push(d)); x.on('end', () => res({ h: x.headers, b: Buffer.concat(c) })); })); });
ok(raw.h['content-encoding'] === 'gzip' && zlib.gunzipSync(raw.b).toString().includes('export'), 'compression gzip');
ok((await fetch(`${B()}/../../etc/passwd`)).status !== 200, 'remontée de dossier refusée');
const rawStatus = (p0) => new Promise((res) => { import('node:http').then(({ request }) => { const q = request({ host: '127.0.0.1', port: R.port, path: p0 }, (x) => { x.resume(); res(x.statusCode); }); q.end(); }); });
ok(![await rawStatus('/%2e%2e/%2e%2e/etc/passwd'), await rawStatus('/..%5c..%5cwindows%5cwin.ini'), await rawStatus('/js/../../../etc/passwd')].includes(200), 'remontée encodée refusée (requête brute)');
ok((await fetch(`${B()}/service-live/.gitignore`)).status === 404, 'fichiers cachés non servis');
ok((await fetch(`${B()}/nexiste-pas.js`)).status === 404, 'fichier absent : 404');
r = await fetch(`${B()}/api/health`);
const hh = await r.json();
ok(hh.ok && hh.local === true && hh.version === '0.9.0' && Array.isArray(hh.lan), `santé : relais ${hh.version}, ${hh.lan.length} adresse(s) réseau`);
ok((r.headers.get('cache-control') ?? '').includes('no-store'), 'API jamais mise en cache');

// Choix de l'adresse réseau
const fake = { lo: [{ family: 'IPv4', address: '127.0.0.1', internal: true }], 'vEthernet (WSL)': [{ family: 'IPv4', address: '172.20.48.1', internal: false }], 'Wi-Fi': [{ family: 'IPv4', address: '192.168.1.23', internal: false }], Ethernet: [{ family: 'IPv4', address: '169.254.3.4', internal: false }], Tailscale: [{ family: 4, address: '100.101.1.2', internal: false }] };
const la = lanAddresses(fake);
ok(la[0].ip === '192.168.1.23' && !la.some(a => a.ip.startsWith('169.254') || a.ip === '127.0.0.1'), `adresse choisie : ${la.map(a => a.ip).join(' > ')}`);
ok(la.findIndex(a => a.ip === '172.20.48.1') > 0 && la.findIndex(a => a.ip === '100.101.1.2') > 0, 'cartes virtuelles et VPN relégués');

// Salon de pupitres : passe, titre
function client(code, token) {
  const ws = new WebSocket(`${B().replace('http', 'ws')}/api/salons/${code}/ws?token=${token}`);
  const c = { view: null, errors: [], waiters: [] };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === 'view') { c.view = m.view; c.waiters = c.waiters.filter(w => !w(c.view)); } if (m.type === 'error') c.errors.push(m.error); };
  c.send = (m) => ws.send(JSON.stringify(m)); c.ws = ws;
  c.until = (pred, ms = 4000) => new Promise((res, rej) => { if (c.view && pred(c.view)) return res(c.view); const t = setTimeout(() => rej(new Error('délai')), ms); c.waiters.push(v => { if (pred(v)) { clearTimeout(t); res(v); return true; } return false; }); });
  c.open = new Promise(r0 => { ws.onopen = r0; });
  return c;
}
const host = 'jeton-hote-pupitres-0001', t1 = 'jeton-joueur-un-00000001', t2 = 'jeton-joueur-deux-000002';
r = await fetch(`${B()}/api/salons`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ units: [{ name: 'Bleus' }, { name: 'Verts' }], settings: { kind: 'banc', title: 'Le Grand Pari' }, hostToken: host }) });
const { code } = await r.json();
ok(r.status === 201 && /^[A-Z]{4}$/.test(code), `salon de pupitres ${code}`);
const H = client(code, host), A = client(code, t1), C = client(code, t2);
await Promise.all([H.open, A.open, C.open]);
A.send({ type: 'join', unit: 0 }); C.send({ type: 'join', unit: 1 });
await H.until(v => v.seats.every(s => s.taken));
ok(H.view.title === 'Le Grand Pari', 'titre du salon transmis');
H.send({ type: 'bq', key: 'g1-q0', n: 1, total: 12, text: 'Q ?', choices: ['a', 'b', 'c', 'd'], allowPass: true });
await A.until(v => v.q?.key === 'g1-q0');
A.send({ type: 'answer', key: 'g1-q0', choice: -1 }); C.send({ type: 'answer', key: 'g1-q0', choice: 2 });
await H.until(v => Object.keys(v.answers).length === 2);
ok(H.view.answers[0] === -1 && H.view.answers[1] === 2, 'l’hôte reçoit une passe (-1) et une réponse');
ok(A.view.answers[1] === undefined, 'un joueur ne voit pas la réponse des autres');
H.send({ type: 'bq', key: 'g1-q1', n: 2, total: 12, text: 'Q2 ?', choices: ['a', 'b', 'c', 'd'] });
await A.until(v => v.q?.key === 'g1-q1');
A.send({ type: 'answer', key: 'g1-q1', choice: -1 }); await sleep(200);
ok(A.errors.includes('réponse invalide'), 'passe refusée quand la question ne l’autorise pas');
C.send({ type: 'answer', key: 'g1-q1', choice: 1 });
await H.until(v => v.answers[1] === 1);

// Redémarrage du relais : le salon et ses réponses sont repris.
await sleep(400); // sauvegarde différée
await R.close();
R = await startRelais({ port: 0, host: '127.0.0.1', store, quiet: true });
const sum = await (await fetch(`${B()}/api/salons/${code}`)).json();
ok(sum.exists && sum.seats.every(s => s.taken && !s.connected), 'après redémarrage : salon repris, pupitres à reconnecter');
const H2 = client(code, host), A2 = client(code, t1); await Promise.all([H2.open, A2.open]);
await H2.until(v => v.seats[0].connected);
await A2.until(v => v.mySeat === 0);
ok(H2.view.q?.key === 'g1-q1' && H2.view.answers[1] === 1 && A2.view.mySeat === 0, 'question, réponses et sièges retrouvés');
for (const c of [H2, A2]) c.ws.close();
await R.close();
console.log(fails ? `\n${fails} échec(s)` : '\nTout est conforme.');
process.exit(fails ? 1 : 0);
