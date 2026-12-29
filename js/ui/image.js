// Affichage d'une image de question, et agrandissement au toucher.
import { h, btn } from './dom.js';
import { app } from '../app.js';
import { imageSrc } from '../questions/images.js';

const ofId = (id) => (id ? app.images?.get(id) ?? null : null);
/** « Réduire les animations » (jeu ou téléphone) : la version fixe est affichée d'emblée. */
const calm = () => !!app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
const failed = (el) => el.replaceWith(h('p', { class: 'banner danger' }, 'Image indisponible hors ligne. Passez cette question, ou contestez-la à la correction.'));

/** Image d'une question (`ref` : question ou identifiant). `small` : vignette de correction, avec le crédit de la photo. */
export function qImage(ref, { small = false } = {}) {
  const id = typeof ref === 'string' ? ref : ref?.image;
  if (!id) return null;
  const img = ofId(id);
  if (!img) return h('p', { class: 'q-image banner danger' }, 'Image absente de cette version du jeu : rechargez la page.');
  const pic = h('img', { src: imageSrc(img, calm()), alt: img.alt, decoding: 'async', draggable: 'false' });
  const box = btn(pic, () => zoom(img), { cls: 'q-image' + (small ? ' small' : '') + (img.photo ? ' photo' : ''), repeat: true, 'aria-label': `${img.alt}. Agrandir`, 'data-image': id });
  pic.addEventListener('error', () => failed(box));
  return small ? h('div', { class: 'q-image-box' }, box, credit(img)) : box;
}
/** Crédit : seulement à la correction, car le nom du fichier ou de l'auteur peut donner la réponse. */
function credit(img) {
  if (!img.photo || !(img.auteur || img.licence)) return null;
  return h('p', { class: 'small muted' }, `Image : ${[img.auteur, img.licence].filter(Boolean).join(' · ')}`, img.source ? [' · ', h('a', { href: img.source, target: '_blank', rel: 'noopener' }, 'source')] : null);
}

function zoom(img) {
  closeZoom();
  const prev = document.activeElement;
  const close = () => { box.remove(); prev?.focus?.({ preventScroll: true }); };
  let still = calm();
  const pic = h('img', { src: imageSrc(img, still), alt: img.alt });
  const label = () => (still ? '▶ Animer' : '⏸ Figer');
  const pause = img.anime ? btn(label(), (e) => { e?.stopPropagation?.(); still = !still; pic.src = imageSrc(img, still); pause.textContent = label(); }, { cls: 'btn', repeat: true }) : null;
  const box = h('div', { class: 'overlay img-zoom', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Image agrandie', onclick: close },
    pic, h('div', { class: 'row zoom-actions', onclick: (e) => e.stopPropagation() }, pause, btn('Fermer', close, { cls: 'btn', repeat: true })));
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') { e.preventDefault(); const l = [...box.querySelectorAll('button')]; l[(l.indexOf(document.activeElement) + 1) % l.length].focus(); }
  });
  document.body.append(box);
  [...box.querySelectorAll('button')].at(-1).focus();
}
/** Un changement d'écran (chrono écoulé, question suivante) ferme l'image agrandie. */
export const closeZoom = () => document.querySelector('.img-zoom')?.remove();

/** Met les photos en cache après le démarrage, une par une, pour jouer hors ligne. */
export async function warmPhotos() {
  if (navigator.connection?.saveData || !navigator.serviceWorker) return;
  await navigator.serviceWorker.ready;
  for (const img of app.images?.values() ?? []) {
    if (!img.photo || img.src.startsWith('data:')) continue;
    try { for (const u of [img.src, img.fixe]) if (u && !await caches.match(u)) await fetch(u, { priority: 'low' }); } catch { return; } // hors ligne : on réessaiera au prochain lancement
  }
}
