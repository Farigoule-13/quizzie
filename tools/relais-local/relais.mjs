#!/usr/bin/env node
// Quiz Party — relais local : jouer avec les téléphones sur le Wi-Fi d'un PC, sans Internet ni service en ligne.
//
// Ce programme, lancé sur le PC (Node.js 18 ou plus, aucune dépendance à installer) :
//   1. sert les fichiers du jeu sur le réseau local (http://<adresse-du-PC>:8787/) ;
//   2. remplace le service Cloudflare de Tous en scène : mêmes routes, mêmes moteurs (js/live/*-engine.js).
// Les téléphones scannent le QR code affiché par le PC : ils chargent le jeu depuis le PC et s'y connectent.
// Rien ne sort du réseau local. Les salons sont gardés dans un fichier temporaire pour survivre à un redémarrage.
//
// Lancement : node tools/relais-local/relais.mjs [--port 8787] [--no-open]
// Sous Windows : double-clic sur « Lancer-Quiz-Party-PC.bat » à la racine du jeu.

import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { exec } from 'node:child_process';

export const RELAIS_VERSION = '0.9.0'; // aligné sur la version du service Cloudflare (mêmes messages)
const HERE = path.dirname(fileURLToPath(import.meta.url));
const IDLE_MS = 6 * 3600 * 1000;
const MAX_MSG = 64 * 1024;
const MAX_UNITS = 12;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};
const COMPRESSIBLE = /^(text\/|application\/(json|manifest)|image\/svg)/;

// ---------- Adresses du PC sur le réseau local ----------
const VIRTUAL = /virtual|vmware|vbox|hyper-v|vethernet|wsl|docker|loopback|tailscale|zerotier|hamachi|bluetooth|vpn|tap|tun|utun|bridge|br-|veth/i;
/** Adresses IPv4 candidates, la plus probable en tête (Wi-Fi ou Ethernet de la box). */
export function lanAddresses(ifaces = os.networkInterfaces()) {
  const out = [];
  for (const [name, list] of Object.entries(ifaces)) {
    for (const a of list ?? []) {
      const fam = typeof a.family === 'number' ? (a.family === 4 ? 'IPv4' : 'IPv6') : a.family;
      if (fam !== 'IPv4' || a.internal) continue;
      const ip = a.address;
      if (ip.startsWith('169.254.')) continue; // pas d'adresse attribuée par la box
      let score = 0;
      if (ip.startsWith('192.168.')) score = 30;
      else if (ip.startsWith('10.')) score = 20;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) score = 15;
      else if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) score = 2; // réseaux privés virtuels (Tailscale…)
      else score = 5;
      if (VIRTUAL.test(name)) score -= 25;
      if (/wi-?fi|wlan|wireless|en0/i.test(name)) score += 5;
      out.push({ ip, name, score });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

// ---------- Petit serveur WebSocket (RFC 6455), sans dépendance ----------
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
class Ws {
  constructor(socket) {
    this.socket = socket; this.readyState = 1; this.buf = Buffer.alloc(0); this.frags = []; this.fragOp = 0;
    this.onmessage = null; this.onclose = null;
    socket.setNoDelay(true);
    socket.on('data', (d) => { this.buf = Buffer.concat([this.buf, d]); this.parse(); });
    socket.on('close', () => this.gone());
    socket.on('error', () => this.gone());
  }
  gone() { if (this.readyState === 3) return; this.readyState = 3; this.onclose?.(); }
  parse() {
    for (;;) {
      const b = this.buf;
      if (b.length < 2) return;
      const fin = (b[0] & 0x80) !== 0, op = b[0] & 0x0f, masked = (b[1] & 0x80) !== 0;
      let len = b[1] & 0x7f, off = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; const big = b.readBigUInt64BE(2); if (big > BigInt(MAX_MSG * 2)) return this.close(1009); len = Number(big); off = 10; }
      if (len > MAX_MSG * 2) return this.close(1009);
      if (!masked) return this.close(1002); // un client doit masquer ses trames
      if (b.length < off + 4 + len) return;
      const mask = b.subarray(off, off + 4); off += 4;
      const data = Buffer.from(b.subarray(off, off + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      this.buf = b.subarray(off + len);
      if (op === 0x8) { this.close(1000); return; }
      if (op === 0x9) { this.frame(0xA, data); continue; }
      if (op === 0xA) continue;
      if (op === 0x1 || op === 0x2) { this.frags = [data]; this.fragOp = op; }
      else if (op === 0x0) { this.frags.push(data); }
      else { this.close(1002); return; }
      if (fin) {
        const all = Buffer.concat(this.frags); this.frags = [];
        if (all.length > MAX_MSG) continue;
        if (this.fragOp === 0x1) this.onmessage?.(all.toString('utf8'));
      }
    }
  }
  frame(op, payload) {
    if (this.readyState !== 1) return;
    const len = payload.length;
    const head = len < 126 ? Buffer.from([0x80 | op, len]) : len < 65536 ? Buffer.from([0x80 | op, 126, len >> 8, len & 255]) : (() => { const h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(len), 2); return h; })();
    try { this.socket.write(Buffer.concat([head, payload])); } catch { this.gone(); }
  }
  send(text) { this.frame(0x1, Buffer.from(String(text), 'utf8')); }
  close(code = 1000) {
    if (this.readyState !== 1) return;
    const p = Buffer.alloc(2); p.writeUInt16BE(code, 0);
    this.frame(0x8, p); this.readyState = 2;
    setTimeout(() => { try { this.socket.end(); } catch {} this.gone(); }, 100);
  }
}

// ---------- Le relais ----------
export async function startRelais({ port = 8787, host = '0.0.0.0', root = path.resolve(HERE, '..', '..'), store = path.join(os.tmpdir(), 'quiz-party-relais', 'salons.json'), quiet = false } = {}) {
  const engines = path.join(root, 'js', 'live');
  const imp = (f) => import(pathToFileURL(path.join(engines, f)).href);
  const scene = await imp('scene-engine.js');
  const banc = await imp('banc-engine.js');
  const log = quiet ? () => {} : (...a) => console.log(...a);

  const isBanc = (s) => s?.kind === 'banc';
  const handle = (s, msg, ctx) => (isBanc(s) ? banc.handleBanc : scene.handle)(s, msg, ctx);
  const nextDeadline = (s) => (isBanc(s) ? banc.nextDeadlineBanc(s) : scene.nextDeadline(s));

  /** code → { state, sockets: Set<{ ws, token }>, timer } */
  const salons = new Map();

  // Sauvegarde sur disque (différée) : un redémarrage du PC ou du relais ne perd pas la partie.
  let saveTimer = null;
  function saveSoon() {
    if (!store) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        await fsp.mkdir(path.dirname(store), { recursive: true });
        const data = {}; for (const [code, x] of salons) if (x.state) data[code] = x.state;
        await fsp.writeFile(store + '.tmp', JSON.stringify(data));
        await fsp.rename(store + '.tmp', store);
      } catch (e) { log('⚠ Sauvegarde des salons impossible :', e.message); }
    }, 250);
  }
  try {
    const data = JSON.parse(await fsp.readFile(store, 'utf8'));
    for (const [code, s] of Object.entries(data)) {
      if (s && Date.now() - s.lastActivity < IDLE_MS) {
        for (const seat of s.seats ?? []) seat.connected = false;
        if (s.screen) s.screen.connected = false;
        salons.set(code, { state: s, sockets: new Set(), timer: null });
      }
    }
    for (const code of salons.keys()) schedule(code);
    if (salons.size) log(`↻ ${salons.size} salon(s) repris après redémarrage.`);
  } catch { /* pas de sauvegarde : premier lancement */ }

  function schedule(code) {
    const x = salons.get(code); if (!x?.state) return;
    clearTimeout(x.timer);
    const dl = nextDeadline(x.state);
    const idle = x.state.lastActivity + IDLE_MS;
    const at = dl != null ? Math.min(dl, idle) : idle;
    x.timer = setTimeout(() => alarm(code), Math.max(0, Math.min(at - Date.now(), 2 ** 31 - 1)));
  }
  function alarm(code) {
    const x = salons.get(code); if (!x?.state) return;
    if (Date.now() - x.state.lastActivity >= IDLE_MS) {
      for (const c of x.sockets) c.ws.close(4000);
      salons.delete(code); saveSoon(); return;
    }
    const last = x.state.lastActivity;
    x.state = handle(x.state, { type: 'tick' }, { now: Date.now() }).state;
    x.state.lastActivity = last;
    commit(code);
  }
  function commit(code) { saveSoon(); schedule(code); broadcast(code); }
  const isScreen = (s, token) => !isBanc(s) && !!s?.screen && !!token && token === s.hostToken;
  function sendView(x, c) {
    const s = x.state, now = Date.now();
    const seat = s.seats.findIndex(t => t.token === c.token);
    const view = isBanc(s) ? banc.viewForBanc(s, seat, now, c.token) : scene.viewFor(s, seat, now, { screen: isScreen(s, c.token) });
    c.ws.send(JSON.stringify({ type: 'view', view }));
  }
  function broadcast(code) { const x = salons.get(code); if (x) for (const c of x.sockets) sendView(x, c); }
  function apply(x, msg, token) { const r = handle(x.state, msg, { now: Date.now(), token }); x.state = r.state; return r; }

  function randomCode() { return [...crypto.randomBytes(4)].map(v => CODE_ALPHABET[v % CODE_ALPHABET.length]).join(''); }
  function createSalon(body) {
    let code = null;
    for (let i = 0; i < 20 && !code; i++) { const c = randomCode(); if (!salons.has(c)) code = c; }
    if (!code) return null;
    const units = body.units.map((u, i) => ({ id: String(u.id ?? `u${i}`).slice(0, 32), name: String(u.name ?? `Équipe ${i + 1}`).slice(0, 24), emblem: String(u.emblem ?? '●').slice(0, 4), color: /^#[0-9a-fA-F]{6}$/.test(u.color) ? u.color : '#FFC93C', members: Array.isArray(u.members) ? u.members.slice(0, 6).map(m => String(m).slice(0, 20)) : [] }));
    const settings = body.settings ?? {}, now = Date.now();
    const state = settings.kind === 'banc'
      ? banc.createBanc({ code, units, hostToken: body.hostToken, now, title: settings.title })
      : scene.createSalon({ code, seed: crypto.randomUUID(), units, settings, hostToken: body.hostToken, now });
    salons.set(code, { state, sockets: new Set(), timer: null });
    saveSoon(); schedule(code);
    return code;
  }

  const lan = () => lanAddresses().map(a => ({ ip: a.ip, name: a.name, url: `http://${a.ip}:${actualPort}` }));
  const corsFor = (origin) => ({ 'Access-Control-Allow-Origin': origin ?? '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' });
  function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsFor(res.reqOrigin) }); res.end(JSON.stringify(data)); }
  async function readBody(req) { const chunks = []; let n = 0; for await (const c of req) { n += c.length; if (n > MAX_MSG) throw new Error('trop gros'); chunks.push(c); } return Buffer.concat(chunks).toString('utf8'); }

  // Fichiers statiques, compressés une fois puis gardés en mémoire.
  const gzCache = new Map();
  async function serveFile(req, res, pathname) {
    let rel;
    try { rel = decodeURIComponent(pathname); } catch { res.writeHead(400); return res.end(); }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(root, '.' + rel);
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    if (rel.split('/').some(p => p.startsWith('.') && p !== '.nojekyll') || /node_modules/.test(rel)) { res.writeHead(404); return res.end(); }
    let st; try { st = await fsp.stat(file); } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('introuvable'); }
    if (st.isDirectory()) { res.writeHead(301, { Location: pathname.replace(/\/?$/, '/') }); return res.end(); }
    const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
    let body = await fsp.readFile(file);
    if (rel === '/index.html') {
      // Autorise la connexion WebSocket vers ce PC, quelle que soit l'adresse utilisée par le téléphone.
      const hostHdr = String(req.headers.host ?? '');
      let text = body.toString('utf8');
      if (/^[A-Za-z0-9.\-\[\]:]+$/.test(hostHdr)) text = text.replace("connect-src 'self'", `connect-src 'self' ws://${hostHdr} http://${hostHdr}`);
      // Marqueur lu par js/live/local.js : sans lui, le jeu n'interroge jamais /api/health.
      text = text.replace('<head>', `<head>\n  <meta name="qp-relais" content="${RELAIS_VERSION}">`);
      body = Buffer.from(text);
    }
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
    if (COMPRESSIBLE.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '') && body.length > 1024) {
      const key = `${file}|${st.mtimeMs}|${rel === '/index.html' ? req.headers.host : ''}`;
      let gz = gzCache.get(key);
      if (!gz) { gz = zlib.gzipSync(body, { level: 6 }); gzCache.set(key, gz); }
      body = gz; headers['Content-Encoding'] = 'gzip'; headers['Vary'] = 'Accept-Encoding';
    }
    headers['Content-Length'] = body.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    const p = url.pathname;
    res.reqOrigin = req.headers.origin ?? null;
    try {
      if (req.method === 'OPTIONS') { res.writeHead(204, corsFor(res.reqOrigin)); return res.end(); }
      if (p === '/api/health') return json(res, 200, { ok: true, version: RELAIS_VERSION, local: true, port: actualPort, lan: lan() });
      if (p === '/api/salons' && req.method === 'POST') {
        let body; try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: 'JSON invalide' }); }
        if (!Array.isArray(body?.units) || body.units.length < 1 || body.units.length > MAX_UNITS || typeof body.hostToken !== 'string' || body.hostToken.length < 16) return json(res, 400, { error: 'paramètres invalides' });
        const code = createSalon(body);
        if (!code) return json(res, 503, { error: 'aucun code libre, réessayez' });
        log(`🎪 Salon ${code} ouvert (${body.settings?.kind === 'banc' ? (body.settings?.title ?? 'réponses') : 'Tous en scène'}, ${body.units.length} pupitres).`);
        return json(res, 201, { code });
      }
      const m = p.match(/^\/api\/salons\/([A-Z]{4})(\/ws)?$/);
      if (m) {
        const s = salons.get(m[1])?.state;
        if (m[2]) return json(res, 426, { error: 'WebSocket attendu' });
        if (!s) return json(res, 200, { exists: false });
        return json(res, 200, { exists: true, kind: s.kind ?? 'scene', phase: s.phase, units: s.units.map(u => ({ name: u.name, emblem: u.emblem, color: u.color })), seats: s.seats.map(x => ({ taken: !!x.token, connected: x.connected })) });
      }
      if (p.startsWith('/api/')) return json(res, 404, { error: 'introuvable' });
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      return await serveFile(req, res, p);
    } catch (e) {
      log('⚠', e);
      if (!res.headersSent) json(res, 500, { error: 'erreur interne' }); else res.end();
    }
  });

  server.on('upgrade', (req, socket) => {
    const url = new URL(req.url, 'http://local');
    const m = url.pathname.match(/^\/api\/salons\/([A-Z]{4})\/ws$/);
    const x = m && salons.get(m[1]);
    const token = url.searchParams.get('token') ?? '';
    const key = req.headers['sec-websocket-key'];
    const refuse = (status, text) => { socket.end(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); };
    if (!key || String(req.headers.upgrade).toLowerCase() !== 'websocket') return refuse(400, 'Bad Request');
    if (!x?.state) return refuse(404, 'Not Found');
    if (token.length < 16 || token.length > 64) return refuse(400, 'Bad Request');
    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    const ws = new Ws(socket);
    const c = { ws, token };
    const code = m[1];
    x.sockets.add(c);
    const seat = x.state.seats.findIndex(t => t.token === token);
    if (seat >= 0 || isScreen(x.state, token)) apply(x, { type: 'connected', value: true }, token);
    commit(code);
    ws.onmessage = (raw) => {
      const y = salons.get(code); if (!y?.state) return;
      if (raw === '{"type":"ping"}') { ws.send('{"type":"pong"}'); return; }
      if (raw.length > MAX_MSG) return;
      let msg; try { msg = JSON.parse(raw); } catch { return; }
      if (!msg || typeof msg.type !== 'string' || msg.type === 'tick' || msg.type === 'connected') return;
      const r = apply(y, msg, token);
      if (r.error) ws.send(JSON.stringify({ type: 'error', error: r.error, ref: msg.ref ?? null }));
      else if (msg.ref) ws.send(JSON.stringify({ type: 'ack', ref: msg.ref }));
      commit(code);
    };
    ws.onclose = () => {
      const y = salons.get(code); if (!y) return;
      y.sockets.delete(c);
      if (!y.state) return;
      const still = [...y.sockets].some(o => o.token === token && o.ws.readyState === 1);
      if (!still && (y.state.seats.some(t => t.token === token) || isScreen(y.state, token))) {
        apply(y, { type: 'connected', value: false }, token);
        commit(code);
      }
    };
  });

  let actualPort = port;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => { actualPort = server.address().port; resolve(); });
  });

  return {
    port: actualPort, server, salons, lan,
    async close() {
      clearTimeout(saveTimer);
      for (const x of salons.values()) { clearTimeout(x.timer); for (const c of x.sockets) try { c.ws.socket.destroy(); } catch {} }
      await new Promise(r => server.close(r));
    },
  };
}

// ---------- Lancement en ligne de commande ----------
function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const port = Number(arg('--port') ?? process.env.PORT ?? 8787);
  const [maj] = process.versions.node.split('.').map(Number);
  if (maj < 18) { console.error(`Node.js ${process.versions.node} est trop ancien : installez la version LTS (https://nodejs.org).`); process.exit(1); }
  let r;
  try { r = await startRelais({ port }); }
  catch (e) {
    if (e.code === 'EADDRINUSE') {
      console.error(`\n⚠ Le port ${port} est déjà utilisé : le relais tourne peut-être déjà dans une autre fenêtre.`);
      console.error(`  Ouvrez http://localhost:${port}/ dans le navigateur, ou relancez avec un autre port : --port 8788\n`);
    } else console.error(e);
    process.exit(1);
  }
  const addrs = r.lan();
  const line = '─'.repeat(64);
  console.log(`\n${line}\n  🎉 QUIZ PARTY — relais local ${RELAIS_VERSION} prêt\n${line}`);
  console.log(`  Sur ce PC        : http://localhost:${r.port}/`);
  if (addrs.length) {
    console.log(`  Pour les téléphones (même Wi-Fi) : ${addrs[0].url}/   (${addrs[0].name})`);
    for (const a of addrs.slice(1)) console.log(`     autre adresse possible     : ${a.url}/   (${a.name})`);
  } else console.log('  ⚠ Aucune adresse réseau trouvée : ce PC est-il connecté au Wi-Fi ou à la box ?');
  console.log(`\n  Le jeu affiche le QR code à scanner. Laissez cette fenêtre ouverte pendant la partie.`);
  if (process.platform === 'win32') console.log(`  Windows : si une alerte du pare-feu apparaît, cochez « Réseaux privés » puis « Autoriser ».\n  Le Wi-Fi doit être réglé en réseau « Privé » (Paramètres → Réseau et Internet → Wi-Fi).`);
  console.log(`  Pour arrêter : fermez cette fenêtre ou appuyez sur Ctrl+C.\n${line}\n`);
  if (!args.includes('--no-open')) openBrowser(`http://localhost:${r.port}/`);
  const stop = async () => { console.log('\nArrêt du relais. À bientôt !'); await r.close(); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
