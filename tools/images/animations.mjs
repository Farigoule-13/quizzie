// Animations originales de Quiz Party, en SVG animé (SMIL). Sans animation, la première image reste lisible.
const I = '#17112F', B = '#1F5FD6', R = '#C81E3A', G = '#8B86A0', L = '#D5D0E6';
const n1 = (v) => +v.toFixed(1), T = Math.PI * 2;
const svg = (w, h, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${b}</svg>`;
const line = (a, b, c = I, w = 4) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const disc = (x, y, r, c, inner = '', extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${c}" ${extra}>${inner}</circle>`;
const anim = (attr, vals, dur, extra = '') => `<animate attributeName="${attr}" values="${vals.join(';')}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
const spin = (from, to, x, y, dur) => `<animateTransform attributeName="transform" type="rotate" from="${from} ${x} ${y}" to="${to} ${x} ${y}" dur="${dur}s" repeatCount="indefinite"/>`;
const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const path = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('');
function gear(x, y, teeth, r, color, turn, dur, phase = 0) {
  const pts = []; for (let i = 0; i < teeth; i++) for (const [d, k] of [[-.27, 0], [-.15, 1], [.15, 1], [.27, 0]]) { const a = (i + d) / teeth * T + phase, q = r + (k ? 8 : -7); pts.push([x + q * Math.cos(a), y + q * Math.sin(a)]); }
  return `<g><path d="${path(pts)}Z" fill="${color}" stroke="${I}" stroke-width="2"/>${disc(x, y, 9, '#fff', '', `stroke="${I}" stroke-width="3"`)}${disc(x + r * .62, y, 8, '#fff')}${spin(0, turn, x, y, dur)}</g>`;
}
function pendule2() { // pendule double : intégration de Runge-Kutta, longueurs et masses égales
  const g = 9.81; let s = [2.1, 2.4, 0, 0];
  const f = ([a, b, u, v]) => { const d = a - b, k = 3 - Math.cos(2 * d); // m1 = m2 = 1, l1 = l2 = 1
    return [u, v, (-3 * g * Math.sin(a) - g * Math.sin(a - 2 * b) - 2 * Math.sin(d) * (v * v + u * u * Math.cos(d))) / k, 2 * Math.sin(d) * (2 * u * u + 2 * g * Math.cos(a) + v * v * Math.cos(d)) / k]; };
  const add = (p, q, h) => p.map((x, i) => x + h * q[i]), out = [], h = .005;
  for (let i = 0; i <= 2400; i++) { if (i % 10 === 0) out.push([s[0], s[1]]); const a = f(s), b = f(add(s, a, h / 2)), c = f(add(s, b, h / 2)), d = f(add(s, c, h)); s = s.map((x, j) => x + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); }
  return out;
}
export const ANIMS = {
  newton: () => { const y = 200, r = 24, xs = [0, 1, 2, 3, 4].map(i => 132 + i * 48), k = 16, one = steps(k, t => t), D = 1.6;
    const left = one.map(t => (t < .25 ? 38 * Math.cos(t * T) : t > .75 ? 38 * Math.cos(t * T) : 0)), right = one.map(t => (t > .25 && t < .75 ? 38 * Math.cos(t * T) : 0));
    const ball = (x, v) => `<g>${line([x, 40], [x, y - r], G, 2.5)}${disc(x, y, r - .5, B, '', `stroke="${I}" stroke-width="2"`)}${v ? `<animateTransform attributeName="transform" type="rotate" values="${v.map(a => `${n1(a)} ${x} 40`).join(';')}" dur="${D}s" repeatCount="indefinite"/>` : ''}</g>`;
    return svg(456, 240, line([90, 38], [366, 38], I, 7) + ball(xs[1]) + ball(xs[2]) + ball(xs[3]) + ball(xs[0], left) + ball(xs[4], right)); },
  engrenages: () => svg(460, 290, gear(160, 145, 24, 120, '#DCE7FF', 360, 8) + gear(340, 145, 12, 60, '#FFE0E5', -720, 8, Math.PI / 12)),
  ellipse: () => { const a = 170, e = .62, b = a * Math.sqrt(1 - e * e), cx = 210, cy = 160, N = 60;
    const P = steps(N, t => { const M = t * T; let E = M; for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return [cx + a * Math.cos(E), cy + b * Math.sin(E)]; });
    return svg(420, 320, `<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${n1(b)}" fill="none" stroke="${L}" stroke-width="4"/>` + disc(cx + a * e, cy, 20, '#F2A900') + disc(P[0][0], P[0][1], 12, B, anim('cx', P.map(p => n1(p[0])), 6) + anim('cy', P.map(p => n1(p[1])), 6))); },
  doppler: () => { const N = 9, D = 4.5, v = 32, c = 58; let s = ''; // ondes émises tous les D/N ; la source avance moins vite qu'elles
    for (let i = 0; i < N; i++) { const t0 = i / N, x = 90 + v * D * t0, age = D * (1 - t0) * .55; s += `<circle cx="${n1(x)}" cy="150" r="${n1(c * age)}" fill="none" stroke="${B}" stroke-width="3"><animate attributeName="r" values="0;${n1(c * D)}" dur="${D}s" begin="${n1(-D * (1 - t0))}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;.8;0" dur="${D}s" begin="${n1(-D * (1 - t0))}s" repeatCount="indefinite"/></circle>`; }
    return svg(460, 300, s + `<g><rect x="72" y="137" width="36" height="26" rx="6" fill="${R}"/><animateTransform attributeName="transform" type="translate" from="0 0" to="${v * D} 0" dur="${D}s" repeatCount="indefinite"/></g>`); },
  eclipse: () => svg(460, 260, `<path d="M0 0H460V260H0Z" fill="#0B0820"/><path d="M95 72L460 100V160L95 188Z" fill="#2A2258"/>` + disc(95, 130, 58, '#2F7BE0') + `<path d="M95 72A58 58 0 0 1 95 188Z" fill="#0F2B66"/>`
    + disc(360, 30, 17, '#EDE9F7', anim('cy', [-20, 85, 105, 155, 175, 280], 7, 'keyTimes="0;.3;.38;.62;.7;1"') + anim('fill', ['#EDE9F7', '#EDE9F7', '#A33A22', '#A33A22', '#EDE9F7', '#EDE9F7'], 7, 'keyTimes="0;.3;.38;.62;.7;1"')) + [40, 90, 130, 170, 220].map(y => line([4, y], [26, y], '#FFC93C', 4)).join('')),
  stationnaire: () => { const f = (k) => path(steps(60, t => [30 + 400 * t, 110 - 75 * k * Math.sin(t * T * 1.5)])), v = steps(16, t => f(Math.cos(t * T)));
    return svg(460, 220, line([30, 110], [430, 110], L, 2) + `<path d="${v[0]}" fill="none" stroke="${R}" stroke-width="5">${anim('d', v, 1.8)}</path>` + [30, 430].map(x => `<rect x="${x - 10}" y="60" width="20" height="100" rx="4" fill="${I}"/>`).join('')); },
  bielle: () => { const c = [110, 120], r = 60, l = 170, N = 48, D = 3, P = steps(N, t => [c[0] + r * Math.cos(t * T), c[1] + r * Math.sin(t * T)]), X = P.map(p => p[0] + Math.sqrt(l * l - (p[1] - c[1]) ** 2));
    const a = (at, v) => anim(at, v.map(n1), D);
    return svg(460, 240, `<path d="M230 78H440M230 162H440" stroke="${I}" stroke-width="6"/>` + disc(c[0], c[1], 78, '#DCE7FF', '', `stroke="${I}" stroke-width="4"`) + `<line x1="${c[0]}" y1="${c[1]}" x2="${n1(P[0][0])}" y2="${n1(P[0][1])}" stroke="${B}" stroke-width="10" stroke-linecap="round">${a('x2', P.map(p => p[0]))}${a('y2', P.map(p => p[1]))}</line>`
      + `<rect x="${n1(X[0] - 24)}" y="84" width="72" height="72" rx="6" fill="${G}" stroke="${I}" stroke-width="3">${a('x', X.map(x => x - 24))}</rect>`
      + `<line x1="${n1(P[0][0])}" y1="${n1(P[0][1])}" x2="${n1(X[0])}" y2="120" stroke="${R}" stroke-width="10" stroke-linecap="round">${a('x1', P.map(p => p[0]))}${a('y1', P.map(p => p[1]))}${a('x2', X)}</line>` + disc(c[0], c[1], 8, I)); },
  brownien: () => { let k = 11; const rnd = () => ((k = (k * 48271) % 2147483647) / 2147483647), W = 380, H = 260; let s = '';
    const walk = (x, y, d, n, m) => { const o = [[x, y]]; for (let i = 1; i < n; i++) { x = Math.min(W - m, Math.max(m, x + (rnd() - .5) * d)); y = Math.min(H - m, Math.max(m, y + (rnd() - .5) * d)); o.push([x, y]); } return [...o, o[0]]; };
    for (let i = 0; i < 34; i++) { const p = walk(12 + rnd() * 356, 12 + rnd() * 236, 150, 14, 8); s += disc(p[0][0], p[0][1], 5, B, anim('cx', p.map(q => n1(q[0])), 9) + anim('cy', p.map(q => n1(q[1])), 9)); }
    const p = walk(190, 130, 46, 60, 60); return svg(W, H, s + `<polyline points="${p.slice(0, 60).map(q => q.map(n1).join(',')).join(' ')}" fill="none" stroke="#F4B6C0" stroke-width="2"/>` + disc(190, 130, 20, R, anim('cx', p.map(q => n1(q[0])), 14) + anim('cy', p.map(q => n1(q[1])), 14), `stroke="${I}" stroke-width="2"`)); },
  tri: () => { const a = [5, 8, 3, 7, 1, 6, 2, 4], F = [], arr = a.map((v, i) => i); const snap = (h) => F.push([arr.map(x => x), h]); snap(-1);
    for (let e = 7; e > 0; e--) for (let i = 0; i < e; i++) { snap(i); if (a[arr[i]] > a[arr[i + 1]]) { [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]]; snap(i); } } for (let i = 0; i < 6; i++) snap(-1);
    const D = F.length * .28; return svg(420, 240, a.map((v, id) => { const xs = F.map(f => 14 + f[0].indexOf(id) * 50), col = F.map(([o, h]) => (h >= 0 && (o[h] === id || o[h + 1] === id) ? R : B));
      return `<rect x="${xs[0]}" y="${226 - v * 26}" width="42" height="${v * 26}" rx="4" fill="${B}">${anim('x', xs, D)}${anim('fill', col, D, 'calcMode="discrete"')}</rect>`; }).join('') + line([8, 230], [412, 230], I, 3)); },
  cycloide: () => { const r = 38, x0 = 30, y0 = 170, turns = 1.6, N = 80, D = 6, P = steps(N, t => { const a = t * turns * T; return [x0 + r * (a - Math.sin(a)), y0 - r * (1 - Math.cos(a))]; }), C = steps(N, t => x0 + r * t * turns * T); const d = path(P);
    return svg(460, 200, line([5, y0 + 3], [455, y0 + 3], I, 3) + `<path d="${d}" pathLength="1" fill="none" stroke="${R}" stroke-width="5" stroke-dasharray="1" stroke-dashoffset="0">${anim('stroke-dashoffset', lens(P), D)}</path>` + `<circle cx="${n1(C[N])}" cy="${y0 - r}" r="${r}" fill="none" stroke="${B}" stroke-width="5">${anim('cx', C.map(n1), D)}</circle>` + disc(P[N][0], P[N][1], 9, R, anim('cx', P.map(p => n1(p[0])), D) + anim('cy', P.map(p => n1(p[1])), D))); },
  double: () => { const l = 72, c = [190, 150], S = pendule2(), A = S.map(([a]) => [c[0] + l * Math.sin(a), c[1] + l * Math.cos(a)]), Q = S.map(([, b], i) => [A[i][0] + l * Math.sin(b), A[i][1] + l * Math.cos(b)]), D = 12, a = (k, v) => anim(k, v.map(n1), D);
    return svg(380, 310, `<path d="${path(Q)}" pathLength="1" fill="none" stroke="#F4B6C0" stroke-width="2" stroke-dasharray="1" stroke-dashoffset=".6">${anim('stroke-dashoffset', lens(Q), D)}</path><line x1="190" y1="150" x2="${n1(A[0][0])}" y2="${n1(A[0][1])}" stroke="${I}" stroke-width="5">${a('x2', A.map(p => p[0]))}${a('y2', A.map(p => p[1]))}</line><line x1="${n1(A[0][0])}" y1="${n1(A[0][1])}" x2="${n1(Q[0][0])}" y2="${n1(Q[0][1])}" stroke="${I}" stroke-width="5">${a('x1', A.map(p => p[0]))}${a('y1', A.map(p => p[1]))}${a('x2', Q.map(p => p[0]))}${a('y2', Q.map(p => p[1]))}</line>`
      + disc(190, 150, 6, I) + disc(A[0][0], A[0][1], 13, B, a('cx', A.map(p => p[0])) + a('cy', A.map(p => p[1]))) + disc(Q[0][0], Q[0][1], 13, R, a('cx', Q.map(p => p[0])) + a('cy', Q.map(p => p[1])))); },
  lissajous: () => { const P = steps(160, t => [180 + 140 * Math.sin(3 * t * T + Math.PI / 2), 140 + 115 * Math.sin(2 * t * T)]), D = 9;
    return svg(360, 280, `<path d="${path(P)}" pathLength="1" fill="none" stroke="${B}" stroke-width="4" stroke-dasharray="1" stroke-dashoffset="0">${anim('stroke-dashoffset', lens(P), D)}</path>` + disc(P[0][0], P[0][1], 10, R, anim('cx', P.map(p => n1(p[0])), D) + anim('cy', P.map(p => n1(p[1])), D))); },
};
/** Part du tracé restant à dessiner quand le point atteint chaque position : le trait suit exactement le point. */
function lens(P) { let s = 0; const c = P.map((p, i) => (s += i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0)); return c.map(v => +(1 - v / s).toFixed(4)); }
