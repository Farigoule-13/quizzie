#!/usr/bin/env node
// Fabrique les questions images et leurs dessins à partir des fiches (v1.0.0-rc.30).
//   pip install rdkit ; npm install mathjax-full@3 flag-icons world-atlas d3-geo topojson-client d3-celestial @svg-maps/france.departments   (dans un dossier de travail, jamais dans le dépôt)
//   node tools/images/construire.mjs DOSSIER_DE_TRAVAIL
// Produit data/images/vecteurs.json, data/questions/images/*.json, data/scolaire/images.json et tools/photos/lieux.js.
// Les identifiants sont neutres (empreinte de la fiche) : ni le nom du fichier ni le code ne donnent la réponse.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { DRAPEAUX, SILHOUETTES, EQUATIONS, PHOTOS } from './fiches-soiree.mjs';
import { PREPA, TROISIEME } from './fiches-scolaires.mjs';
import { FIGURES } from './figures.mjs';
import { DRAPEAUX_2, DEPARTEMENTS, CARTE, CONSTELLATIONS, MOLECULES, ANIMATIONS, A_CHOISIR, CHIMIE } from './fiches-extension.mjs';
import { ANIMS } from './animations.mjs';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WORK = path.resolve(process.argv[2] ?? '.');
const require = createRequire(path.join(WORK, 'package.json'));
const imp = async (n) => import(require.resolve(n));
const mod = (p) => path.join(WORK, 'node_modules', p);
const DATE = '2026-12-25';

const typo = (s) => s.trim().replace(/'/g, '’').replace(/« /g, '« ').replace(/ »/g, ' »').replace(/ ([?!:;%])/g, ' $1');
const list = (s) => s.split(';').map(typo).filter(Boolean);
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);
const rows = (t) => t.trim().split('\n');
/** Découpe en gardant les « | » de LaTeX : `left` champs au début, `right` à la fin, le reste au milieu. */
function cut(row, left, right) { const f = row.split('|'); return [...f.slice(0, left), f.slice(left, f.length - right).join('|'), ...f.slice(f.length - right)]; }

const vecteurs = {}, fonds = {}, out = { hg: [], sn: [], cg: [], sc: [] };
const seen = new Set();
function add(to, kind, key, image, f) {
  const id = `qp-im-${hash(`${kind}:${key}:${f.question}`)}`;
  if (seen.has(id)) throw new Error(`doublon : ${kind} ${key}`);
  seen.add(id);
  const choix = [typo(f.reponse), ...list(f.leurres)];
  if (choix.length !== 4 || new Set(choix).size !== 4) throw new Error(`choix : ${kind} ${key} ${choix}`);
  if (f.explication.length > 200) throw new Error(`explication trop longue (${f.explication.length}) : ${key}`);
  if (f.explication.length < 10 || !f.question.trim().endsWith('?')) throw new Error(`texte : ${key}`);
  const at = parseInt(hash(id), 16) % 4; // place de la solution : répartie, et stable d'une fabrication à l'autre
  const [sol, ...rest] = choix; rest.splice(at, 0, sol);
  to.push({ id, type: 'qcm', theme: f.theme, niveau: Number(f.niveau), sousTheme: f.sousTheme, question: typo(f.question), choix: rest, solution: at, image, explication: typo(f.explication),
    oralOk: true, variantes: list(f.variantes), typeReponse: f.type, tags: ['connaissance-ia', 'image', 'a-relire'], origine: { source: 'quiz-party', ref: `images-v1.0.0:${kind}`, modifie: false }, ...(f.extra ?? {}) });
}
const vec = (kind, key, svg, alt) => { const id = `im-${hash(`${kind}/${key}`)}`; vecteurs[id] = { alt, svg: svg.replace(/\s*\n\s*/g, ' ').trim() }; return id; };

// ---------- Drapeaux (flag-icons, MIT) ----------
for (const r of [...rows(DRAPEAUX), ...rows(DRAPEAUX_2)]) {
  const [code, reponse, niveau, leurres, variantes, explication] = r.split('|');
  let s = fs.readFileSync(mod(`flag-icons/flags/${code === 'ch' ? '1x1' : '4x3'}/${code}.svg`), 'utf8');
  s = s.replace(/ id="flag-icons-[^"]*"/, ''); // sinon le code du pays se lirait dans l'image
  const [, vw, vh] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(s); // liseré : sinon, un drapeau blanc se confond avec le fond
  if (code !== 'np') s = s.replace(/<\/svg>\s*$/, `<rect x="2" y="2" width="${vw - 4}" height="${vh - 4}" fill="none" stroke="#8a8a8a" stroke-width="4"/></svg>`);
  if (s.length > 15000) console.warn(`drapeau lourd : ${code} ${s.length}`);
  add(out.hg, 'drapeau', code, vec('drapeau', code, s, 'Drapeau à reconnaître'), { theme: 'histoire-geo', sousTheme: 'Drapeaux en images', question: 'Quel pays a ce drapeau ?', reponse, niveau, leurres, variantes, explication, type: 'lieu' });
}

// ---------- Silhouettes (Natural Earth, domaine public) ----------
const { geoPath, geoMercator, geoStereographic, geoCentroid, geoArea, geoDistance } = await imp('d3-geo');
const { feature } = await imp('topojson-client');
const topo = JSON.parse(fs.readFileSync(mod('world-atlas/countries-50m.json'), 'utf8'));
const countries = new Map(); // un même code peut désigner un territoire minuscule (Australie) : on garde le plus grand
for (const f of feature(topo, topo.objects.countries).features) { const k = Number(f.id), o = countries.get(k); if (!o || geoArea(f) > geoArea(o)) countries.set(k, f); }
for (const r of rows(SILHOUETTES)) {
  const [iso, reponse, niveau, leurres, variantes, explication, max] = r.split('|');
  const f = countries.get(Number(iso));
  if (!f) throw new Error(`pays absent : ${iso} ${reponse}`);
  const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(c => ({ type: 'Polygon', coordinates: c }));
  polys.sort((a, b) => geoArea(b) - geoArea(a));
  const main = geoCentroid(polys[0]), big = geoArea(polys[0]);
  const keep = polys.filter(p => geoDistance(geoCentroid(p), main) * 180 / Math.PI <= Number(max) && geoArea(p) > big / 4000);
  const geo = { type: 'MultiPolygon', coordinates: keep.map(p => p.coordinates) };
  const proj = geoMercator().rotate([-main[0], 0]).fitExtent([[12, 12], [388, 388]], geo);
  const p = geoPath(proj).digits(1), [[x0, y0], [x1, y1]] = p.bounds(geo);
  const w = Math.ceil(x1 - x0 + 24), h = Math.ceil(y1 - y0 + 24);
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${Math.floor(x0 - 12)} ${Math.floor(y0 - 12)} ${w} ${h}" width="${w}" height="${h}"><path d="${p(geo)}" fill="#5B45C9" stroke="#17112F" stroke-width="1.5" stroke-linejoin="round" fill-rule="evenodd"/></svg>`;
  add(out.hg, 'silhouette', iso, vec('silhouette', iso, s, 'Silhouette d’un pays, sans échelle ni voisins'), { theme: 'histoire-geo', sousTheme: 'Pays en silhouette', question: 'Quel pays a cette silhouette ?', reponse, niveau, leurres, variantes, explication, type: 'lieu' });
}

// ---------- Pays sur la carte : le pays en rouge au milieu de ses voisins ----------
for (const r of rows(CARTE)) {
  const [iso, reponse, niveau, leurres, variantes, explication, half] = r.split('|');
  const f = countries.get(Number(iso)); if (!f) throw new Error(`pays absent : ${iso} ${reponse}`);
  const S = 400, c = geoCentroid(f), k = S / 2 / Math.tan(Number(half) * Math.PI / 180);
  const proj = geoMercator().rotate([-c[0], 0]).center([0, c[1]]).scale(k * Math.cos(c[1] * Math.PI / 180)).translate([S / 2, S / 2]).clipExtent([[-4, -4], [S + 4, S + 4]]);
  const p = geoPath(proj).digits(0), d = (x) => (p(x) ?? '').replace(/M[-\d.]+,[-\d.]+(L[-\d.]+,[-\d.]+){0,2}Z/g, ''); // miettes d'îles
  const others = [...countries.values()].filter(x => x !== f).map(d).filter(Boolean).join('');
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}"><path d="M0 0H${S}V${S}H0Z" fill="#CFE3F7"/><path d="${others}" fill="#EFEBDD" stroke="#8B86A0" stroke-width="1.2"/><path d="${d(f)}" fill="#D7263D" stroke="#17112F" stroke-width="2.5"/></svg>`;
  add(out.hg, 'carte', iso, vec('carte', iso, s, 'Carte : un pays est coloré en rouge parmi ses voisins'), { theme: 'histoire-geo', sousTheme: 'Pays sur la carte', question: 'Quel pays est en rouge sur cette carte ?', reponse, niveau, leurres, variantes, explication, type: 'lieu' });
}

// ---------- Départements (@svg-maps/france.departments, CC BY 4.0) : le fond n'est stocké qu'une fois ----------
const depts = (await import(mod('@svg-maps/france.departments/index.js'))).default ?? null;
const deptOf = new Map(depts.locations.map(l => [l.id.toUpperCase(), l]));
const short = (d) => d.replace(/-?\d+\.\d+/g, v => String(+(+v).toFixed(1)));
fonds.france = `<g fill="#EFEBDD" stroke="#8B86A0" stroke-width="1">${depts.locations.map(l => `<path d="${short(l.path)}"/>`).join('')}</g>`;
for (const r of rows(DEPARTEMENTS)) {
  const [code, reponse, niveau, leurres, variantes, explication] = r.split('|');
  const l = deptOf.get(code.toUpperCase()); if (!l || !reponse.endsWith(l.name)) throw new Error(`département : ${code} ${l?.name} / ${reponse}`);
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${depts.viewBox}" width="430" height="410">@@france@@<path d="${short(l.path)}" fill="#D7263D" stroke="#17112F" stroke-width="2.5"/></svg>`;
  add(out.hg, 'departement', code, vec('departement', code, s, 'Carte de France : un département est coloré en rouge'), { theme: 'histoire-geo', sousTheme: 'Départements sur la carte', question: 'Quel département est en rouge sur cette carte ?', reponse, niveau, leurres, variantes, explication, type: 'lieu' });
}

// ---------- Constellations (d3-celestial, BSD) ----------
const sky = (f) => JSON.parse(fs.readFileSync(mod(`d3-celestial/data/${f}`), 'utf8')).features;
const lignes = new Map(sky('constellations.lines.json').map(f => [f.id, f])), etoiles = sky('stars.6.json');
for (const r of rows(CONSTELLATIONS)) {
  const [code, reponse, niveau, leurres, variantes, explication] = r.split('|');
  const f = lignes.get(code); if (!f) throw new Error(`constellation : ${code}`);
  const c = geoCentroid(f), proj = geoStereographic().rotate([-c[0], -c[1]]).reflectX(true).fitExtent([[45, 45], [375, 375]], f); // vue depuis la Terre : l'est est à gauche
  const b = geoPath(proj).bounds(f), y0 = Math.floor(b[0][1] - 45), H = Math.ceil(b[1][1] - b[0][1] + 90), x0 = Math.floor(b[0][0] - 45), W = Math.ceil(b[1][0] - b[0][0] + 90);
  const onLine = new Set(f.geometry.coordinates.flat().map(p => p.map(v => v.toFixed(1)).join()));
  const st = etoiles.filter(e => geoDistance(e.geometry.coordinates, c) < 1).map(e => [proj(e.geometry.coordinates), e.properties.mag, onLine.has(e.geometry.coordinates.map(v => v.toFixed(1)).join())]).filter(([p, m, on]) => p[0] > x0 && p[0] < x0 + W && p[1] > y0 && p[1] < y0 + H && (on || m < 4.6));
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${W} ${H}" width="${W}" height="${H}"><path d="M${x0} ${y0}h${W}v${H}h-${W}z" fill="#0B0820"/><path d="${geoPath(proj).digits(1)(f)}" fill="none" stroke="#8FA8FF" stroke-width="2.5" stroke-linejoin="round"/>${st.map(([p, m, on]) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${Math.max(on ? 3 : 1.4, 8.2 - 1.45 * m).toFixed(1)}" fill="${on ? '#FFF6D8' : '#B9B4D8'}"/>`).join('')}</svg>`;
  add(out.sn, 'constellation', code, vec('constellation', code, s, 'Constellation : étoiles reliées par des traits'), { theme: 'sciences-nature', sousTheme: 'Constellations en images', question: 'Quelle constellation reconnaissez-vous ?', reponse, niveau, leurres, variantes, explication, type: 'mot' });
}

// ---------- Molécules (RDKit, BSD) ----------
const chimie = rows(CHIMIE).map(r => r.split('|')), molecules = rows(MOLECULES).map(r => r.split('|'));
const dessins = JSON.parse(execFileSync('python3', [fileURLToPath(new URL('./molecules.py', import.meta.url))], { input: JSON.stringify([...new Set([...molecules.map(m => m[0]), ...chimie.map(m => m[2])])]), maxBuffer: 1e8 }));
const CUBANE = 'C12C3C4C1C5C2C3C45'; // RDKit l'aplatit : cube dessiné en perspective
dessins[CUBANE].svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 190" width="190" height="190"><path d="M20 65H125V170H20ZM65 20H170V125H65ZM20 65L65 20M125 65L170 20M125 170L170 125M20 170L65 125" fill="none" stroke="#000" stroke-width="4" stroke-linejoin="round"/></svg>`;
const molVec = (smiles) => vec('molecule', smiles, dessins[smiles].svg, `Molécule à reconnaître, formule brute ${dessins[smiles].brute}`);
for (const [smiles, niveau, question, reponse, leurres, variantes, explication] of molecules)
  add(out.sn, 'molecule', smiles, molVec(smiles), { theme: 'sciences-nature', sousTheme: 'Molécules en images', question, reponse, niveau, leurres, variantes, explication, type: 'mot' });

// ---------- Animations originales ----------
for (const r of rows(ANIMATIONS)) {
  const [nom, niveau, question, reponse, leurres, variantes, explication] = r.split('|');
  add(out.sn, 'animation', nom, vec('animation', nom, ANIMS[nom](), 'Animation à observer'), { theme: 'sciences-nature', sousTheme: 'Sciences en mouvement', question, reponse, niveau, leurres, variantes, explication, type: 'mot' });
}

// ---------- Équations (rendu MathJax) ----------
const mj = async (p) => import(mod(`mathjax-full/js/${p}`));
const { mathjax } = (await mj('mathjax.js')).default, { TeX } = (await mj('input/tex.js')).default, { SVG } = (await mj('output/svg.js')).default;
const { liteAdaptor } = (await mj('adaptors/liteAdaptor.js')).default, { RegisterHTMLHandler } = (await mj('handlers/html.js')).default, { AllPackages } = (await mj('input/tex/AllPackages.js')).default;
const adaptor = liteAdaptor(); RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', { InputJax: new TeX({ packages: AllPackages.filter(p => p !== 'noerrors' && p !== 'noundefined') }), OutputJax: new SVG({ fontCache: 'none' }) });
function tex(src) {
  let s = adaptor.innerHTML(doc.convert(src, { display: true }));
  if (/merror|data-mjx-error/.test(s)) throw new Error(`LaTeX : ${src}`);
  const [, x, y, w, h] = /viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/.exec(s).map(Number);
  const m = 250, W = w + 2 * m, H = h + 2 * m, k = 0.034; // 34 px par cadratin
  s = s.replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x - m} ${y - m} ${W} ${H}" width="${Math.round(W * k)}" height="${Math.round(H * k)}">`);

  return s.replace(/ data-[\w-]+="[^"]*"/g, '').replace(/currentColor/g, '#17112F');
}
const texVec = (src) => vec('equation', src, tex(src), `Formule à reconnaître, en LaTeX : ${src}`);
for (const r of rows(EQUATIONS)) {
  const [niveau, src, question, reponse, leurres, variantes, explication] = cut(r, 1, 5);
  add(out.sn, 'equation', src, texVec(src), { theme: 'sciences-nature', sousTheme: 'Équations célèbres', question, reponse, niveau, leurres, variantes, explication, type: /^(Quel (savant|math|phys|astro)|Qui |À quel savant|Sur la tombe)/.test(question) ? 'personne' : 'mot' });
}

// ---------- Scolaire ----------
// Les périodes anciennes ajoutées en rc.31 n'ont été relues que pour les textes : un dessin garde le programme en vigueur.
const actuelles = (q) => q.filieres.filter(f => f.endsWith('-'));
const school = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/scolaire', f), 'utf8')).questions;
const items = new Map(school('prepa.json').map(q => [q.item, q])), notions = new Map(school('3e.json').map(q => [q.notion, q]));
for (const r of rows(PREPA)) {
  const [item, niveau, src, question, reponse, leurres, variantes, explication] = cut(r, 2, 5);
  const q = items.get(item); if (!q) throw new Error(`item inconnu : ${item}`);
  add(out.sc, 'prepa', src, texVec(src), { theme: 'sciences-nature', sousTheme: q.sousTheme, question, reponse, niveau, leurres, variantes, explication, type: 'mot',
    extra: { classe: 'prepa', matiere: q.matiere, chapitre: q.chapitre, notion: q.notion, programme: q.programme, source: q.source, item, filieres: actuelles(q) } });
}
for (const [item, niveau, smiles, question, reponse, leurres, variantes, explication] of chimie) {
  const q = items.get(item); if (!q) throw new Error(`item inconnu : ${item}`);
  add(out.sc, 'chimie', smiles, molVec(smiles), { theme: 'sciences-nature', sousTheme: q.sousTheme, question, reponse, niveau, leurres, variantes, explication, type: 'mot',
    extra: { classe: 'prepa', matiere: q.matiere, chapitre: q.chapitre, notion: q.notion, programme: q.programme, source: q.source, item, filieres: actuelles(q) } });
}
const figure = (n) => { if (!FIGURES[n]) throw new Error(`figure inconnue : ${n}`); return vec('figure', n, FIGURES[n](), 'Figure à observer'); };
for (const r of rows(TROISIEME)) {
  const [notion, matiere, niveau, image, question, reponse, leurres, variantes, explication] = cut(r, 3, 5);
  const q = notions.get(notion) ?? notions.get(notion.replace(/’/g, '\'')) ?? (notion === 'Homothétie' ? notions.get('Rotation') : null);
  if (!q || q.matiere !== matiere) throw new Error(`notion inconnue : ${notion}`);
  add(out.sc, '3e', `${image}/${question}`, image.startsWith('$') ? texVec(image.slice(1, -1)) : figure(image), { theme: 'sciences-nature', sousTheme: q.sousTheme, question, reponse, niveau, leurres, variantes, explication, type: /^\d|^−/.test(reponse) ? 'nombre' : 'mot',
    extra: { classe: '3e', matiere, chapitre: q.chapitre, notion, programme: q.programme } });
}

// ---------- Photographies : questions prêtes, images à choisir avec tools/photos/index.html ----------
const lieux = [];
for (const r of rows(PHOTOS)) {
  const [reponse, niveau, nom, page, recherche, leurres, variantes, explication] = r.split('|');
  const image = `ph-${hash(`photo/${nom}`)}`;
  add(out.hg, 'photo', nom, image, { theme: 'histoire-geo', sousTheme: 'Où est-ce ?', question: 'Où a été prise cette photographie ?', reponse, niveau, leurres, variantes, explication, type: 'lieu' });
  lieux.push({ id: image, serie: 'lieu', nom: typo(nom), lieu: typo(reponse), niveau: Number(niveau), page, recherche });
}
const SERIES = { tableau: [out.cg, 'culture-generale', 'Tableaux célèbres', 'personne'], animal: [out.sn, 'sciences-nature', 'Animaux en photo', 'mot'], gif: [out.sn, 'sciences-nature', 'Sciences en mouvement', 'mot'] };
for (const r of rows(A_CHOISIR)) {
  const [serie, reponse, niveau, nom, page, recherche, fichier, question, leurres, variantes, explication] = r.split('|');
  const [to, theme, sousTheme, type] = SERIES[serie], image = `ph-${hash(`${serie}/${nom}`)}`;
  add(to, serie, nom, image, { theme, sousTheme, question, reponse, niveau, leurres, variantes, explication, type });
  lieux.push({ id: image, serie, nom: typo(nom), lieu: typo(reponse), niveau: Number(niveau), page, recherche, ...(fichier ? { fichier } : {}) });
}

// ---------- Écriture ----------
const write = (f, d) => { const p = path.join(ROOT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); console.log(`${f} : ${(fs.statSync(p).size / 1024).toFixed(0)} Ko`); };
const pack = (id, nom, questions) => JSON.stringify({ format: 'quiz-party/questions', formatVersion: 1, paquet: { id, nom, langue: 'fr', version: '1.0.0', prive: false, licence: 'CC-BY-SA-4.0',
  attribution: 'Quiz Party, questions originales rédigées avec assistance IA, à relire. Crédits des images : data/images/CREDITS.md. https://creativecommons.org/licenses/by-sa/4.0/', sourceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', importeLe: DATE }, questions }, null, 1) + '\n';
write('data/images/vecteurs.json', JSON.stringify({ format: 'quiz-party/images', formatVersion: 1, fonds, images: vecteurs }, null, 0).replace(/\},"im-/g, '},\n"im-') + '\n');
write('data/questions/images/histoire-geo.json', pack('images-histoire-geo', 'Images · lieux et drapeaux', out.hg));
write('data/questions/images/sciences-nature.json', pack('images-sciences-nature', 'Images · sciences', out.sn));
write('data/questions/images/culture-generale.json', pack('images-culture-generale', 'Images · tableaux', out.cg));
write('data/scolaire/images.json', pack('quiz-party-scolaire-images', 'Scolaire · équations et figures', out.sc));
write('tools/photos/lieux.js', `// Fichier produit par tools/images/construire.mjs : ne pas le modifier à la main.\nwindow.LIEUX = ${JSON.stringify(lieux, null, 1)};\n`);
const lv = (a) => [1, 2, 3].map(n => a.filter(q => q.niveau === n).length).join('/');
console.log(`soirée : ${out.hg.length + out.sn.length + out.cg.length} (${lv([...out.hg, ...out.sn, ...out.cg])}), dont ${lieux.length} photos ; scolaire : ${out.sc.length} (${lv(out.sc)})`);
