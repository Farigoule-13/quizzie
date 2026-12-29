// Relais local (v1.0.0-rc.4) : quand le jeu est servi par tools/relais-local/relais.mjs sur un PC,
// le service connecté est ce même PC. Les téléphones du même Wi-Fi chargent le jeu depuis le PC
// (adresse réseau local dans le QR code) et s'y connectent, sans Internet ni service en ligne.
import { app } from '../app.js';

/** Adresse locale ou IP : le seul cas où l'on interroge /api/health (aucune requête en ligne sur GitHub Pages). */
export function isLocalHost(hostname) {
  // Toute adresse IP en chiffres convient : un site public (GitHub Pages) n'est jamais servi ainsi.
  return hostname === 'localhost' || hostname === '[::1]' || hostname.endsWith('.local') || hostname.endsWith('.localhost')
    || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
}

/**
 * Détecte le relais. Renseigne app.local = { base, version, lan: [{ ip, name, url }] } ou null.
 * N'échoue jamais : sans relais, le jeu reste sur le service configuré.
 */
export async function detectLocal({ timeoutMs = 1500 } = {}) {
  app.local = null;
  if (typeof location === 'undefined' || location.protocol !== 'http:' && location.protocol !== 'https:') return null;
  if (!isLocalHost(location.hostname)) return null;
  if (typeof document !== 'undefined' && !document.querySelector('meta[name="qp-relais"]')) return null; // page non servie par le relais
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(`${location.origin}/api/health`, { cache: 'no-store', signal: ctl.signal });
    const h = r.ok ? await r.json() : null;
    if (h?.ok && h.local) app.local = { base: location.origin, version: h.version, lan: Array.isArray(h.lan) ? h.lan : [], port: h.port };
  } catch { /* pas de relais */ } finally { clearTimeout(t); }
  return app.local;
}

/** Origine à mettre dans les QR codes : l'adresse réseau du PC choisie (jamais « localhost », illisible par un téléphone). */
export function publicOrigin() {
  const L = app.local;
  if (!L) return location.origin;
  if (!isLoopback(location.hostname)) return location.origin; // déjà ouvert par l'adresse réseau
  const pick = L.lan.find(a => a.ip === app.settings.localIp) ?? L.lan[0];
  return pick ? pick.url : location.origin;
}

export const isLoopback = (h) => h === 'localhost' || h === '127.0.0.1' || h === '[::1]';

/** Plusieurs adresses possibles (VPN, machine virtuelle…) : passe à la suivante. */
export function nextLocalIp() {
  const L = app.local; if (!L || L.lan.length < 2) return null;
  const i = Math.max(0, L.lan.findIndex(a => a.ip === app.settings.localIp));
  return L.lan[(i + 1) % L.lan.length].ip;
}

/** Encadré sous un QR code du relais local : Wi-Fi commun, adresse lisible, changement d'adresse si besoin. */
export function localNote({ h, btn }, saveSettings) {
  const L = app.local;
  if (!L) return null;
  const origin = publicOrigin();
  const many = isLoopback(location.hostname) && L.lan.length > 1;
  const current = L.lan.find(a => a.url === origin);
  return h('div', { class: 'stack small', style: { gap: '4px' } },
    h('p', {}, `📶 Relais local : les téléphones doivent être sur le même Wi-Fi que ce PC. Adresse : ${origin.replace(/^http:\/\//, '')}`),
    !L.lan.length && isLoopback(location.hostname) ? h('p', { class: 'warn' }, 'Ce PC n’a pas d’adresse sur le réseau local : vérifiez qu’il est connecté au Wi-Fi ou à la box, puis relancez le relais.') : null,
    many ? btn(`Le QR code ne marche pas ? Essayer une autre adresse (${current ? current.name : '?'})`, async () => { await saveSettings({ localIp: nextLocalIp() }); app.render(); }, { cls: 'btn btn-small btn-ghost', repeat: true }) : null);
}
