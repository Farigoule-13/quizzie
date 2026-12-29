// Écran « Pupitres » du Grand Pari (v1.0.0-rc.4) : QR code à scanner et état des téléphones.
import { h, btn, unitBadge } from '../dom.js';
import { app, go, saveSettings } from '../../app.js';
import { padsFor, padsLink, closePads } from '../../live/pads.js';
import { localNote } from '../../live/local.js';
import qrcode from '../../vendor/qrcode.js';

export function padsScreen() {
  const s = app.game?.state;
  const P = s?.meta ? padsFor(s.meta.gameId) : null;
  const back = () => go(app.params.back ?? 'game');
  if (!P) {
    return h('main', { class: 'screen' },
      h('h2', {}, '📱 Pupitres'),
      h('p', {}, 'Aucun salon de pupitres pour cette partie.'),
      h('div', { class: 'bottom' }, btn('Revenir à la partie', back, { cls: 'btn btn-primary', repeat: true })));
  }
  const v = P.view;
  const link = padsLink(P.code);
  const units = s.meta.units;
  const taken = v ? v.seats.filter(x => x.taken).length : 0;
  const status = ({ open: '🟢 connecté', connecting: '… connexion', closed: '🟠 reconnexion…', gone: '⛔ salon expiré' })[P.status] ?? P.status;
  return h('main', { class: 'screen pads-screen' },
    h('div', { class: 'row', style: { flexWrap: 'nowrap' } },
      h('h2', { class: 'grow' }, `📱 Pupitres · ${P.title}`), h('span', { class: 'small muted' }, status)),
    h('div', { class: 'tv-cols' },
      h('div', { class: 'spotlight stack tv-join' },
        h('p', { class: 'muted small' }, 'Code'),
        h('p', { class: 'big', style: { letterSpacing: '.25em' } }, P.code),
        qrSvg(link),
        h('p', {}, `Un téléphone par ${s.meta.config === 'solo' ? 'joueur' : 'équipe'} : scannez avec l’appareil photo, puis touchez votre nom.`),
        h('p', { class: 'small muted', style: { overflowWrap: 'anywhere' } }, link),
        localNote({ h, btn }, saveSettings)),
      h('div', { class: 'stack' },
        h('h3', {}, `Pupitres (${taken}/${units.length})`),
        h('div', { class: 'stack' }, units.map((u, i) => {
          const seat = v?.seats[i];
          return h('div', { class: 'card row' }, unitBadge(u), h('span', { class: 'grow' }),
            h('span', { class: 'small ' + (seat?.taken ? '' : 'muted') }, seat?.taken ? (seat.connected ? '✓ prêt' : '… déconnecté') : 'libre'));
        })),
        h('p', { class: 'small muted' }, s.meta.mode === 'grandpari'
          ? 'Un téléphone absent ? Pas grave : sa réponse se saisit sur la grille, aux doigts. On peut revenir ici à tout moment avec le bouton « QR » de la saisie.'
          : 'Un téléphone absent ? Pas grave : ce joueur répond sur cet appareil, avec les boutons habituels. On peut revenir ici à tout moment avec le bouton 📱 de la barre de jeu.'),
        P.error ? h('p', { class: 'small err' }, P.error) : null)),
    h('div', { class: 'bottom' },
      btn(app.params.first ? (taken === units.length ? 'Tout le monde est là : on joue !' : `Commencer quand même (${taken}/${units.length})`) : 'Revenir à la partie', back, { cls: 'btn btn-primary', repeat: true }),
      btn(s.meta.mode === 'grandpari' ? 'Jouer aux doigts (fermer les pupitres)' : 'Un seul téléphone (fermer les pupitres)', () => { closePads(); back(); }, { cls: 'btn btn-small btn-ghost', repeat: true })));
}

function qrSvg(text) {
  try {
    const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
    const n = qr.getModuleCount(), m = 2, size = n + m * 2;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`); svg.setAttribute('class', 'qr'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code des pupitres');
    const bg = document.createElementNS(ns, 'rect'); bg.setAttribute('width', size); bg.setAttribute('height', size); bg.setAttribute('fill', '#fff'); svg.append(bg);
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    const path = document.createElementNS(ns, 'path'); path.setAttribute('d', d); path.setAttribute('fill', '#000'); svg.append(path);
    return svg;
  } catch { return null; }
}
