// Figures des questions scolaires, dessinées en SVG (création originale pour Quiz Party). Fond blanc ajouté par le jeu.
const C = { ink: '#17112F', blue: '#1F5FD6', red: '#C81E3A', grid: '#D5D0E6', fill: '#DCE7FF' };
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
const line = (a, b, c = C.ink, w = 4, extra = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const txt = (x, y, t, c = C.ink, size = 24) => `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="bold" fill="${c}" text-anchor="middle">${t}</text>`;
const poly = (pts, stroke, fill) => `<polygon points="${pts.map(p => p.map(v => +v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>`;
const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Repère : x de x0 à x1, y de y0 à y1, 40 px par unité. */
function axes(x0, x1, y0, y1, draw) {
  const u = 40, m = 30, w = (x1 - x0) * u + 2 * m, ht = (y1 - y0) * u + 2 * m, X = x => m + (x - x0) * u, Y = y => ht - m - (y - y0) * u;
  let b = '';
  for (let x = x0; x <= x1; x++) b += line([X(x), Y(y0)], [X(x), Y(y1)], C.grid, 1.5);
  for (let y = y0; y <= y1; y++) b += line([X(x0), Y(y)], [X(x1), Y(y)], C.grid, 1.5);
  b += line([X(x0), Y(0)], [X(x1), Y(0)], C.ink, 3) + line([X(0), Y(y0)], [X(0), Y(y1)], C.ink, 3);
  b += `<path d="M${X(x1) + 12} ${Y(0)}l-14 -7v14z M${X(0)} ${Y(y1) - 12}l-7 14h14z" fill="${C.ink}"/>`;
  for (let x = x0; x <= x1; x++) if (x) b += txt(X(x), Y(0) + 22, String(x).replace('-', '−'), C.ink, 17);
  for (let y = y0; y <= y1; y++) if (y) b += txt(X(0) - 15, Y(y) + 6, String(y).replace('-', '−'), C.ink, 17);
  b += txt(X(0) - 13, Y(0) + 21, '0', C.ink, 17);
  return svg(w, ht, b + draw(X, Y));
}
const droite = (x0, x1, y0, y1, a, c, from, to) => axes(x0, x1, y0, y1, (X, Y) => line([X(from), Y(a * from + c)], [X(to), Y(a * to + c)], C.red, 5));

function trigo(kind) {
  const A = [50, 230], B = [370, 230], S = [370, 50]; // angle en A, angle droit en B
  const col = { cos: ['blue', 'ink', 'red'], sin: ['ink', 'blue', 'red'], tan: ['red', 'blue', 'ink'] }[kind].map(k => C[k]);
  const w = k => (k === C.ink ? 4 : 9);
  return svg(420, 280, line(A, B, col[0], w(col[0])) + line(B, S, col[1], w(col[1])) + line(A, S, col[2], w(col[2]))
    + `<path d="M346 230v-24h24" fill="none" stroke="${C.ink}" stroke-width="3"/><path d="M110 230A60 60 0 0 0 102.3 200.6" fill="none" stroke="${C.ink}" stroke-width="5"/>`);
}
const forme = [[0, 0], [70, 0], [70, 26], [28, 26], [28, 100], [0, 100]]; // un « L » retourné
const signal = (d, extra = '') => svg(460, 230, `${line([40, 20], [40, 200], C.ink, 3)}${line([40, 200], [440, 200], C.ink, 3)}<path d="M440 200l-12 -6v12z M40 12l-6 12h12z" fill="${C.ink}"/>${txt(430, 223, 't', C.ink, 19)}<path d="${d}" fill="none" stroke="${C.red}" stroke-width="5" stroke-linejoin="round"/>${extra}`);

export const FIGURES = {
  thales: () => { const A = [210, 30], B = [40, 270], D = [400, 270], t = .55, M = mid(A, B, t), N = mid(A, D, t);
    return svg(440, 320, line(A, B) + line(A, D) + line(M, N, C.blue, 5) + line(B, D, C.blue, 5) + txt(210, 22, 'A') + txt(M[0] - 20, M[1] + 6, 'M') + txt(N[0] + 20, N[1] + 6, 'N') + txt(30, 300, 'B') + txt(410, 300, 'C')); },
  papillon: () => { const A = [220, 130], B = [60, 290], D = [400, 290], M = [220 + 160 * .6, 130 - 160 * .6], N = [220 - 180 * .6, 130 - 160 * .6];
    return svg(460, 330, line(B, M) + line(D, N) + line(M, N, C.blue, 5) + line(B, D, C.blue, 5) + txt(250, 138, 'A') + txt(M[0] + 20, M[1] + 4, 'M') + txt(N[0] - 20, N[1] + 4, 'N') + txt(48, 320, 'B') + txt(412, 320, 'C')); },
  'trigo-cos': () => trigo('cos'), 'trigo-sin': () => trigo('sin'), 'trigo-tan': () => trigo('tan'),
  'droite-lineaire': () => droite(-3, 3, -3, 3, 1.5, 0, -2, 2),
  'droite-ordonnee': () => droite(-2, 5, -1, 5, -1, 3, -1.8, 4),
  'droite-pente': () => droite(-3, 3, -3, 5, 2, 1, -2, 2),
  'courbe-image': () => axes(-3, 3, -1, 5, (X, Y) => { let d = ''; for (let x = -2.2; x <= 2.201; x += .1) d += `${d ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(x * x).toFixed(1)}`; return `<path d="${d}" fill="none" stroke="${C.red}" stroke-width="5"/>`; }),
  rotation: () => { const O = [215, 215], a = forme.map(([x, y]) => [O[0] + 40 + x, O[1] - 160 + y]); // quart de tour autour de O
    const b = a.map(([x, y]) => [O[0] + (y - O[1]), O[1] - (x - O[0])]);
    return svg(360, 260, poly(a, C.blue, C.fill) + poly(b, C.red, '#FFE0E5') + `<circle cx="${O[0]}" cy="${O[1]}" r="6" fill="${C.ink}"/>` + txt(O[0] + 20, O[1] + 24, 'O')); },
  homothetie: () => { const O = [30, 250], s = [[0, 0], [56, 0], [56, 24], [25, 24], [25, 80], [0, 80]].map(([x, y]) => [100 + x, 130 + y]), g = s.map(([x, y]) => [O[0] + 2 * (x - O[0]), O[1] + 2 * (y - O[1])]);
    return svg(360, 290, [0, 1, 4].map(i => line(O, g[i], C.grid, 2.5, 'stroke-dasharray="7 7"')).join('') + poly(g, C.red, '#FFE0E5') + poly(s, C.blue, C.fill) + `<circle cx="${O[0]}" cy="${O[1]}" r="6" fill="${C.ink}"/>` + txt(O[0], O[1] + 30, 'O')); },
  atome: () => { const c = [180, 150]; let b = `<circle cx="180" cy="150" r="125" fill="none" stroke="${C.grid}" stroke-width="3"/><circle cx="180" cy="150" r="72" fill="none" stroke="${C.grid}" stroke-width="3"/>`;
    for (const [r, n, o] of [[72, 2, 0], [125, 4, .8]]) for (let i = 0; i < n; i++) { const t = o + i * 2 * Math.PI / n; b += `<circle cx="${(c[0] + r * Math.cos(t)).toFixed(1)}" cy="${(c[1] + r * Math.sin(t)).toFixed(1)}" r="11" fill="${C.blue}"/>`; }
    // 6 protons, 6 neutrons, 6 électrons : un atome de carbone, électriquement neutre
    [...Array(9)].map((_, i) => [23 * Math.cos(i * .698), 23 * Math.sin(i * .698)]).concat([0, 1, 2].map(i => [10 * Math.cos(i * 2.094 + .3), 10 * Math.sin(i * 2.094 + .3)])).forEach(([x, y], i) => { b += `<circle cx="${(180 + x).toFixed(1)}" cy="${(150 + y).toFixed(1)}" r="10" fill="${i % 2 ? '#8B86A0' : C.red}" stroke="#fff" stroke-width="1.5"/>`; });
    return svg(360, 300, b); },
  'signal-numerique': () => signal('M40 160H90V60H150V160H180V60H210V160H290V60H350V160H380V60H420'),
  'signal-analogique': () => { let d = ''; for (let x = 0; x <= 380; x += 5) d += `${d ? 'L' : 'M'}${40 + x} ${(110 + 38 * Math.sin(x / 34) + 24 * Math.sin(x / 15 + 1)).toFixed(1)}`; return signal(d); },
  'signal-periode': () => { const P = 120; let d = '', e = ''; for (let x = 0; x <= 380; x += 4) d += `${d ? 'L' : 'M'}${40 + x} ${(105 - 60 * Math.sin(2 * Math.PI * x / P)).toFixed(1)}`;
    e = line([70, 32], [190, 32], C.blue, 4) + line([70, 24], [70, 45], C.blue, 3) + line([190, 24], [190, 45], C.blue, 3) + txt(130, 24, '2 ms', C.blue, 22); return signal(d, e); },
};
