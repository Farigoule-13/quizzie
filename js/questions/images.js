// Questions avec image (v1.0.0-rc.29). Une question porte « image » : l'identifiant neutre d'un dessin ou d'une photo.
//   data/images/vecteurs.json  dessins (drapeaux, silhouettes, équations, figures), tous dans un seul fichier
//   data/images/photos.json    photos et GIF présents dans data/images/photos/, avec auteur et licence
// Un dessin peut reprendre un fond commun (« @@france@@ »). Un dessin animé ou un GIF a une version fixe (rc.30).
// Une question dont l'image n'est pas installée est écartée de la banque : elle ne bloque jamais une partie.
//
// Téléphones reliés (Tous en scène, pupitres) : l'image ne passe pas par le service. L'énoncé transmis se termine par
// « ⟦identifiant⟧ » ; chaque téléphone retire ce repère et affiche l'image de sa propre copie du jeu. Le service connecté
// 0.9.0 convient donc sans redéploiement.
export const IMAGE_ID = /^(im|ph)-[a-z0-9]{4,20}$/;
const MARK = /\s*⟦((?:im|ph)-[a-z0-9]{4,20})⟧\s*$/;

/** Fréquence des images dans les tirages : part visée parmi les questions. */
export const IMAGE_LEVELS = [
  { id: 'aucune', label: 'Aucune', share: 0 },
  { id: 'quelques', label: 'Quelques-unes', share: 0.1 },
  { id: 'beaucoup', label: 'Beaucoup', share: 0.3 },
];
export const imageLevel = (id) => IMAGE_LEVELS.find(l => l.id === id) ?? IMAGE_LEVELS[1];

/** Catalogue : identifiant → { src, alt, photo, auteur, licence, licenceUrl, source }. */
export function buildImages(vecteurs, photos, base = './data/images/photos/') {
  const map = new Map();
  const list = (d) => (d?.images && typeof d.images === 'object' ? Object.entries(d.images) : []);
  const fond = (svg) => svg.replace(/@@(\w+)@@/g, (_, n) => vecteurs.fonds?.[n] ?? '');
  for (const [id, v] of list(vecteurs)) {
    if (IMAGE_ID.test(id) && typeof v?.svg === 'string' && v.svg.startsWith('<svg')) map.set(id, { id, get svg() { return fond(v.svg); }, anime: v.svg.includes('<animate'), alt: String(v.alt ?? 'Image à observer'), photo: false });
  }
  const url = (f, v) => `${base}${f}${v ? `?v=${encodeURIComponent(v)}` : ''}`;
  for (const [id, p] of list(photos)) {
    if (!IMAGE_ID.test(id)) continue;
    const src = typeof p?.data === 'string' && p.data.startsWith('data:image/') ? p.data
      : /^[\w-]+\.(jpe?g|webp|png|gif)$/i.test(p?.fichier ?? '') ? url(p.fichier, p.v) : null;
    const fixe = typeof p?.dataFixe === 'string' && p.dataFixe.startsWith('data:image/') ? p.dataFixe : /^[\w-]+\.jpg$/i.test(p?.fixe ?? '') ? url(p.fixe, p.v) : null;
    if (src) map.set(id, { id, src, fixe, anime: !!fixe, alt: fixe ? 'Animation à observer' : 'Image à reconnaître', photo: true, auteur: String(p.auteur ?? ''), licence: String(p.licence ?? ''), licenceUrl: String(p.licenceUrl ?? ''), source: String(p.source ?? '') });
  }
  return map;
}
/** Adresse d'une image. Un dessin est chargé comme image isolée : son contenu n'est jamais inséré dans la page. */
export function imageSrc(img, still = false) {
  if (img.photo) return still && img.fixe ? img.fixe : img.src;
  const svg = still ? img.svg.replace(/<animate[^>]*\/>/g, '') : img.svg;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Question jouable avec ce catalogue ? */
export const imageReady = (q, images) => !q.image || !!images?.has(q.image);

/** Énoncé envoyé aux téléphones, et lecture inverse : { text, image }. */
export const wireText = (q) => (q?.image ? `${q.question} ⟦${q.image}⟧` : q?.question ?? '');
export function readWire(text) {
  const s = String(text ?? ''), m = MARK.exec(s);
  return m ? { text: s.slice(0, m.index), image: m[1] } : { text: s, image: null };
}

/**
 * Place des images dans une liste de candidates déjà classée : environ `share` de la liste, au hasard, tant qu'il reste des
 * images jamais vues. Sans image, ou si la liste n'a que des images (thème « Drapeaux »), l'ordre ne change pas.
 */
export function mixImages(rng, ordered, share, seenEver = {}) {
  if (!(share > 0)) return ordered;
  const fresh = ordered.filter(q => q.image && !seenEver[q.id]);
  if (!fresh.length || fresh.length === ordered.length) return ordered;
  const set = new Set(fresh), rest = ordered.filter(q => !set.has(q));
  const out = [];
  let a = 0, b = 0;
  while (a < fresh.length && b < rest.length) out.push(rng() < share ? fresh[a++] : rest[b++]);
  return [...out, ...fresh.slice(a), ...rest.slice(b)];
}

/** Thèmes « En images » (à la carte, Roulette), construits à partir des images réellement installées. */
export const IMAGE_THEMES = [
  { id: 'im-tout', label: 'Tout en images', icon: '🖼️', description: 'Drapeaux, cartes, molécules, constellations, équations, animations et photos.', sous: null },
  { id: 'im-drapeaux', label: 'Drapeaux', icon: '🚩', description: 'Un drapeau s’affiche : à quel pays appartient-il ?', sous: 'Drapeaux en images' },
  { id: 'im-silhouettes', label: 'Pays en silhouette', icon: '🗾', description: 'Reconnaître un pays à la seule forme de ses frontières.', sous: 'Pays en silhouette' },
  { id: 'im-carte', label: 'Pays sur la carte', icon: '🗺️', description: 'Un pays en rouge parmi ses voisins : lequel est-ce ?', sous: 'Pays sur la carte' },
  { id: 'im-departements', label: 'Départements sur la carte', icon: '📍', description: 'Un département en rouge sur la carte de France : lequel ?', sous: 'Départements sur la carte' },
  { id: 'im-molecules', label: 'Molécules', icon: '⚗️', description: 'Caféine, vanilline, adrénaline : la molécule est dessinée, un indice aide à la nommer.', sous: 'Molécules en images' },
  { id: 'im-constellations', label: 'Constellations', icon: '✨', description: 'Des étoiles reliées par des traits : quelle constellation ?', sous: 'Constellations en images' },
  { id: 'im-mouvement', label: 'Sciences en mouvement', icon: '🎞️', description: 'Une animation tourne en boucle : mécanisme, phénomène ou algorithme à reconnaître.', sous: 'Sciences en mouvement' },
  { id: 'im-tableaux', label: 'Tableaux célèbres', icon: '🎨', description: 'Un tableau s’affiche : qui l’a peint ?', sous: 'Tableaux célèbres' },
  { id: 'im-animaux', label: 'Animaux en photo', icon: '🐾', description: 'Un animal parfois surprenant : comment s’appelle-t-il ?', sous: 'Animaux en photo' },
  { id: 'im-lieux', label: 'Où est-ce ?', icon: '📷', description: 'Une photo de monument ou de paysage : où a-t-elle été prise ?', sous: 'Où est-ce ?' },
  { id: 'im-equations', label: 'Équations célèbres', icon: '🧮', description: 'Une formule s’affiche : son nom, son auteur ou son utilité.', sous: 'Équations célèbres' },
];
export function imageCollections(questions) {
  const list = questions.filter(q => q.image);
  return { format: 'quiz-party/collections', collections: IMAGE_THEMES.map(t => ({ id: t.id, label: t.label, icon: t.icon, description: t.description, famille: 'En images',
    questions: list.filter(q => !t.sous || q.sousTheme === t.sous).map(q => q.id) })).filter(c => c.questions.length >= 12) };
}
