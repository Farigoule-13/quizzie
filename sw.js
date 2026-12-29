// Service worker de Quiz Party : jeu utilisable hors ligne après un premier chargement réussi.
// Les sauvegardes (IndexedDB) ne sont jamais touchées : seuls les caches de fichiers changent avec la version.
const VERSION = '1.0.0-rc.31';
const CACHE = `quizparty-${VERSION}`;
const PHOTOS = 'qp-photos'; // photos des questions : gardées d'une version à l'autre (adresse versionnée par ?v=)
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './css/tokens.css', './css/base.css', './css/components.css', './css/screens.css', './css/print.css', './css/desktop.css', './js/ui/desktop.js',
  './js/main.js', './js/app.js', './js/config.js',
  './js/core/rng.js', './js/core/text.js', './js/core/engine.js', './js/core/common.js', './js/core/game.js', './js/core/soiree.js',
  './js/modes/registry.js', './js/modes/apero.js', './js/modes/risque.js',
  './js/roster/people.js', './js/roster/teams.js',
  './js/questions/validator.js', './js/questions/bank.js', './js/questions/draw.js',
  './js/storage/db.js', './js/fx/audio.js',
  './js/ui/dom.js', './js/ui/screens/setup.js', './js/ui/screens/play.js', './js/ui/screens/misc.js', './js/ui/screens/shared.js', './js/ui/screens/gp.js', './js/ui/screens/live.js', './js/ui/screens/relais.js', './js/core/relais.js', './js/ui/screens/duel.js', './js/core/duel.js', './js/questions/duelThemes.js', './js/questions/csv.js', './js/ui/screens/editor.js', './js/ui/screens/cards.js', './js/core/options.js', './js/core/stats.js', './js/ui/screens/stats.js',
  './js/live/client.js', './js/live/session.js', './js/live/local.js', './js/live/pads.js', './js/ui/screens/pads.js', './js/vendor/qrcode.js',
  './assets/fonts/unbounded-latin-700-normal.woff2', './assets/fonts/unbounded-latin-900-normal.woff2',
  './assets/fonts/atkinson-hyperlegible-next-latin-400-normal.woff2', './assets/fonts/atkinson-hyperlegible-next-latin-700-normal.woff2',
  './assets/icons/icon.svg', './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/icon-maskable-512.png',
  './js/questions/categories.js', './js/ui/screens/categories.js', './js/dev/banc.js', './js/dev/binom.js', './js/ui/screens/dev.js', './js/live/banc-engine.js', './js/live/turnpads.js', './js/live/tour.js', './js/core/simul.js', './js/ui/screens/tour.js', './js/core/oral.js', './js/modes/roulette.js', './js/questions/answer.js', './js/questions/carte.js', './js/questions/context.js', './js/ui/screens/roulette.js', './js/ui/screens/carte.js',
  './js/questions/images.js', './js/ui/image.js', './data/images/vecteurs.json', './data/images/photos.json',
  './js/modes/scolaire.js', './js/modes/scolaireCash.js', './js/questions/school.js', './js/ui/screens/scolaire.js', './data/scolaire/index.json',
  './data/questions/index.json', './data/questions/categories.json', './data/questions/themes-transversaux.json', './data/questions/groupes-precis.json', './data/questions/echantillon-validation.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: 'reload' : on ignore le cache HTTP du navigateur (GitHub Pages garde les fichiers 10 min),
    // sinon la nouvelle version pourrait enregistrer d'anciens fichiers.
    await cache.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    // Paquets de questions listés dans les manifestes (soirée, puis scolaire).
    for (const dir of ['./data/questions/', './data/scolaire/']) {
      try {
        const idx = await (await fetch(`${dir}index.json`, { cache: 'no-cache' })).json();
        await cache.addAll((idx.paquets ?? []).map(p => new Request(new URL(p.fichier, new URL(dir, self.registration.scope)).href, { cache: 'reload' })));
      } catch { /* hors ligne pendant l'installation : les paquets seront mis en cache au premier usage */ }
    }
    // Activation immédiate (v1.0.0-rc.6) : sans elle, la nouvelle version attendait la fermeture de tous les onglets,
    // et un simple rechargement gardait l'ancien code avec les nouvelles questions. Une page déjà ouverte n'est pas
    // touchée : tous les modules sont importés au démarrage (aucun import dynamique), elle garde son code en mémoire.
    // main.js recharge la page dès qu'aucune partie n'est en cours.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('quizparty-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (new URL(req.url).pathname.includes('/api/')) return; // relais local : toujours le réseau, jamais le cache
  if (new URL(req.url).pathname.includes('/data/images/photos/')) { // photo : cache d'abord, elle ne change pas à adresse égale
    event.respondWith((async () => {
      const cache = await caches.open(PHOTOS), hit = await cache.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok) await cache.put(req, res.clone()); return res; } catch { return Response.error(); }
    })());
    return;
  }
  const isData = new URL(req.url).pathname.includes('/data/');
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (isData) {
      // Données : réseau d'abord (questions à jour), cache sinon.
      try { const res = await fetch(req); if (res.ok) cache.put(req, res.clone()); return res; }
      catch { return cached ?? Response.error(); }
    }
    if (cached) return cached;
    try { const res = await fetch(req, { cache: 'no-cache' }); if (res.ok) cache.put(req, res.clone()); return res; }
    catch { return (await cache.match('./index.html')) ?? Response.error(); }
  })());
});
