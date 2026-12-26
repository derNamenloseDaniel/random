// Draws the mascot, its seasonal versions and the wordmarks. No ids, no gradients, no fonts.
// node gen.js writes logo-<season>.svg, icon-<season>.svg (small, for the tab) and more. learn/logo/ has what the pages use, under English names (winter, newyear, spring, summer, autumn, halloween)
const fs = require('fs'), T = JSON.parse(fs.readFileSync(__dirname + '/text.json')), OUT = __dirname + '/../../logo/';
const N = '#152347', Y = '#ffd84d', G = '#97e851', GD = '#5fae22', W = '#fff';
const O = 12, I = 6.8; // stroke widths of the outer and the inner outline (half of it is visible)
const n = v => String(Math.round(v * 10) / 10).replace(/^(-?)0\./, '$1.').replace(/^-0$/, '0');
const p = (d, a) => `<path d="${d}"${a || ''}/>`;
const f = c => ` fill="${c}"`;
const s = (c, w, x = '') => ` fill="none" stroke="${c}" stroke-width="${n(w)}"${x}`;
const g = (c, a = '') => `<g${a}>${c}</g>`;
const CAP = ' stroke-linecap="round"', JOIN = ' stroke-linejoin="round"';
// A part has: o = path for the outlines, w = its own stroke width (0 = filled shape), c = coloured drawing, t = transform
const line = (d, w, c, x = '') => ({ o: d, w, c: p(d, s(c, w)) + x });
const shape = (d, c, x = '', t = '') => ({ o: d, w: 0, c: p(d, f(c)) + x, t });
const scaleOf = t => +((/scale\(([\d.]+)/.exec(t || '') || [0, 1])[1]);
const rim = (q, k) => (q.hole ? p(q.hole, f(N)) : '') + p(q.o, (q.w ? '' : f(N)) + ` stroke-width="${n(q.w + k / scaleOf(q.t))}"` + (q.t ? ` transform="${q.t}"` : ''));
const rims = (a, k) => g(a.map(q => rim(q, k)).join(''), ` fill="none" stroke="${N}"`);
const body = q => q.t ? g(q.c, ` transform="${q.t}"`) : q.c;
const circ = (x, y, r) => `M${n(x - r)},${n(y)}a${r},${r} 0 1 0 ${n(2 * r)},0a${r},${r} 0 1 0 ${n(-2 * r)},0z`;
const ell = (x, y, a, b) => `M${n(x - a)},${n(y)}a${a},${b} 0 1 0 ${n(2 * a)},0a${a},${b} 0 1 0 ${n(-2 * a)},0z`;

function pinPath(ty) { // head circle r 30 at (0,-50) and tip circle r 4 at (0,ty)
  const b = Math.acos(26 / (ty + 50)), S = Math.sin(b), C = Math.cos(b);
  return `M${n(-30 * S)},${n(-50 + 30 * C)}A30,30 0 1 1 ${n(30 * S)},${n(-50 + 30 * C)}L${n(4 * S)},${n(ty + 4 * C)}A4,4 0 0 1 ${n(-4 * S)},${n(ty + 4 * C)}z`;
}
const BOARD = 'M-31.8-86L0-98.2 31.8-86 0-73.8z', BAND = 'M-19-86v14a19,5 0 0 0 38,0v-14z';
const base = ty => [shape(pinPath(ty), Y), shape(BAND, GD), { o: BOARD, w: 5.2 }, { o: 'M31.2-85.8V-66', w: 4.4 }, { o: circ(31.2, -66, 5.4), w: 0 }];
const FACE = p(circ(0, -47, 18.8), f(W)) + p(ell(-7.6, -49.2, 4.2, 5.9) + ell(7.6, -49.2, 4.2, 5.9) + 'M-5.2-41.6a5.2,5.2 0 0 0 10.4,0z', f(N));
// 16 px: one pixel is 6.5 units, the eyes and the smile sit on whole pixels
const FACE_S = p(circ(0, -44.5, 23), f(W)) + p('M-13-52.8a3.3,3.3 0 0 1 6.6,0v6.6a3.3,3.3 0 0 1-6.6,0zM6.4-52.8a3.3,3.3 0 0 1 6.6,0v6.6a3.3,3.3 0 0 1-6.6,0zM-10-38h20q-2,7.5-10,7.5t-10-7.5z', f(N));

/** back: parts behind the pin; front: over everything; face: glasses; loose: drawings without an outline of the outer kind. */
function mascot({ back = [], face = '', front = [], loose = '' } = {}, { small = false, ty = -4 } = {}) {
  const B = base(ty), over = face + front.map(q => (q.flat ? '' : rims([q], I)) + body(q)).join('') + loose;
  return g((back.length ? g(rims(back, O) + back.map(body).join('')) : '')
    + g(rims([...B, ...front], O)
      + B[0].c
      + p(BAND, s(N, 8)) + B[1].c
      + p(BOARD, s(N, 5.2 + I)) + p(BOARD, ` fill="${G}" stroke="${G}" stroke-width="5.2"`)
      + p('M31.2-85.8V-66', s(G, 4.4)) + p(circ(31.2, -66, 5.4), f(G))
      + (small ? FACE_S : FACE))
    + (over ? g(over) : ''), JOIN);
}

// ---- seasons ----
const R = '#e63e4d', RD = '#b3263b', CR = '#fff1da';
const dash = (d, w, c, arr, off = 0) => p(d, s(c, w, ` stroke-dasharray="${arr}"${off ? ` stroke-dashoffset="${off}"` : ''}`));
/** A strip of cloth along a cubic curve P (4 points), width w: path(t0,t1) between the edges, k = part of the width. */
function cloth(P, w) {
  const at = t => { const u = 1 - t; return [0, 1].map(i => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]); };
  const dir = t => { const u = 1 - t, d = [0, 1].map(i => u * u * (P[1][i] - P[0][i]) + 2 * u * t * (P[2][i] - P[1][i]) + t * t * (P[3][i] - P[2][i])), l = Math.hypot(...d); return d.map(v => v / l); };
  const pt = (t, k) => { const [x, y] = at(t), [a, b] = dir(t); return [x - b * k * w / 2, y + a * k * w / 2]; };
  const S = q => n(q[0]) + ',' + n(q[1]);
  // one edge as quadratic pieces through exact points
  const edge = (a, b, k, m) => { let o = ''; for (let i = 0; i < m; i++) { const t0 = a + (b - a) * i / m, t1 = a + (b - a) * (i + 1) / m, e = pt(t1, k), q = pt((t0 + t1) / 2, k), z = pt(t0, k); o += 'Q' + S([2 * q[0] - (z[0] + e[0]) / 2, 2 * q[1] - (z[1] + e[1]) / 2]) + ' ' + S(e); } return o; };
  const strip = (a, b, m = 1) => 'M' + S(pt(a, -1)) + edge(a, b, -1, m) + 'L' + S(pt(b, 1)) + edge(b, a, 1, m) + 'z';
  return { at, dir, pt, S, edge, strip };
}
/** Cloth with stripes and a fringe of l at its end. */
function tail(P, w, c, c2, stripes, l = 4.5) {
  const q = cloth(P, w), [a, b] = q.dir(1), e = k => q.pt(1, k), out = (k, m = l) => { const [x, y] = e(k); return [x + a * m, y + b * m]; };
  const th = [-1, -1 / 3, 1 / 3, 1], S = q.S;
  let fr = 'M' + S(e(-1)) + 'L' + S(out(-1));
  for (let i = 0; i < 3; i++) fr += 'Q' + S(out((th[i] + th[i + 1]) / 2, l + 2.6)) + ' ' + S(out(th[i + 1]));
  fr += 'L' + S(e(1)) + 'z';
  const slit = [-1 / 3, 1 / 3].map(k => 'M' + S(out(k, 1.4)) + 'L' + S(out(k, l + .6))).join('');
  const all = 'M' + S(q.pt(0, -1)) + q.edge(0, 1, -1, 2) + fr.slice(fr.indexOf('L')).replace(/z$/, '') + q.edge(1, 0, 1, 2) + 'z';
  return { o: all, w: 0, c: p(all, f(c)) + p(stripes.map(([x, y]) => q.strip(x, y)).join('') + fr, f(c2)) + p(slit, s(N, 1.3, CAP)) };
}
/** Cloth or tube around the pin: rounded ends that seem to go on behind it. */
function wrapped(P, w, b, c, c2, stripes) {
  const q = cloth(P, w), S = q.S;
  const bulge = (t, k) => { const [x, y] = q.dir(t), e = r => { const m = q.pt(t, r); return [m[0] + x * k, m[1] + y * k]; }, z = t ? 1 : -1; return 'C' + S(e(-z)) + ' ' + S(e(z)) + ' ' + S(q.pt(t, z)); };
  const o = 'M' + S(q.pt(0, -1)) + q.edge(0, 1, -1, 4) + bulge(1, b) + q.edge(1, 0, 1, 4) + bulge(0, -b) + 'z';
  return { o, w: 0, c: p(o, f(c)) + (stripes.length ? p(stripes.map(([x, y]) => q.strip(x, y)).join(''), f(c2)) : '') };
}
function scarf(c, cd, c2, small) {
  const knot = 'M8.5-26Q14-29.5 19.5-26Q22-19.5 19-13.5Q14-11 9-14Q6-20 8.5-26z';
  const wrap = [[-25, -30.5], [-13, -15], [13, -15], [25, -30.5]];
  if (small) return { front: [wrapped(wrap.map(([x, y]) => [x, y + 3]), 12, 6, c, c2, []), shape('M7-18L20-20 27-7 14-5z', c)] };
  return {
    back: [tail([[14, -22], [23, -31], [29, -14], [39.5, -28]], 11, cd, c2, [[.76, .88]], 4)],
    front: [tail([[14, -20], [17, -14], [16, -11], [20, -6]], 10.5, c, c2, [[.5, .78]], 4),
      wrapped(wrap, 13, 6, c, c2, [[.05, .115], [.21, .275], [.37, .435], [.53, .595], [.885, .95]]),
      shape(knot, c, p('M11-23.5Q14-21.7 17.5-23.5M11.5-17Q14-18.6 16.8-17', s(cd, 1.5, CAP)))]
  };
}
const SNOW = 'M-27-88.3C-31-90.6-26.5-93-22-94.8L-4-101.8Q0-103.4 4-101.8L22-94.8C26.5-93 31-90.6 27-88.3C24-86 21-90 17-88.2C12.5-86 11.5-82.3 6.8-83.6C3-84.6 2-89-3-88C-8-87-9-82.8-14-84.6C-18-86-18.5-90-21.5-89C-23.5-88-25-86.8-27-88.3z';
const snow = { o: SNOW, w: 0, flat: true, c: p(SNOW, f('#a9d3ee') + ' transform="translate(0 1.6)"') + p(SNOW, f(W)) };

const petal = (r, d, k = 5) => Array.from({ length: k }, (_, i) => { const a = i * 2 * Math.PI / k - Math.PI / 2; return circ(d * Math.cos(a), d * Math.sin(a), r); }).join('');
const flower = (x, y, k, c, c2) => shape(petal(4.6, 5.4), c, p(circ(0, 0, 3.6), f(c2)), `translate(${x} ${y}) scale(${k})`);
const WING = 'M0,0C2-9 14-13 14-6C14-1 8 1 0,0C8 0 11 4 9 7C6 11 0 6 0,0zM0,0C-2-9-14-13-14-6C-14-1-8 1 0,0C-8 0-11 4-9 7C-6 11 0 6 0,0z';
const LEAF = 'M0-12L2.9-7.2 5.6-8.6 4.8-3.4 8.2-6 9.2-3.8 12.4-3.4 10.2-.4 11.6 1.2 5.6 4.8 6 7 0 6-6 7-5.6 4.8-11.6 1.2-10.2-.4-12.4-3.4-9.2-3.8-8.2-6-4.8-3.4-5.6-8.6-2.9-7.2z';
const leaf = (t, c, c2) => ({ o: LEAF + 'M0,5V12', w: 0, t, c: p('M0,5V12', s(c2, 2.4, CAP)) + p(LEAF, ` fill="${c}" stroke="${c}" stroke-width="1.6"`) + p('M0,8V-6M0,3L6-2M0,3L-6-2', s(c2, 1.3, CAP)) });
const ring = () => ({ front: [wrapped([[-28, -27.5], [-20, -15], [20, -15], [28, -27.5]], 11.5, 7, '#27cdc0', W, [[0, .1], [.225, .365], [.5 - .065, .565], [.635, .775], [.9, 1]])] });
const LENS = 'M1.8-56H17.2q2.4,0 2,2.6C18.4-46 15.4-42.8 10.4-42.8C5.4-42.8 2.4-46 1.4-53.4q-.2-2.6 .4-2.6zM-1.8-56H-17.2q-2.4,0-2,2.6C-18.4-46-15.4-42.8-10.4-42.8C-5.4-42.8-2.4-46-1.4-53.4q.2-2.6-.4-2.6z';
const glasses = p('M-30-54.5H30', s(N, 3.4)) + p(LENS, f(N)) + p('M6.6-52.5L10-46.8M11.4-52.5L13.4-49M-14.2-52.5L-10.8-46.8M-9.4-52.5L-7.4-49', s('#8fc0ff', 1.9, CAP));

const bit = (x, y, a, c, w = 5, h = 3.4) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx=".8" transform="translate(${x} ${y}) rotate(${a})" fill="${c}"/>`;
const PK = '#ff5fa2', OR = '#ff9f1c', CY = '#35d0f0', VI = '#a66bff';
const dot = (x, y, c) => `<circle cx="${x}" cy="${y}" r="2.3" fill="${c}"/>`;
const curl = (x, y, a, c) => p('M-6,0q2-5 4,0t4,0 4,0', s(c, 2.2, CAP) + ` transform="translate(${x} ${y}) rotate(${a})"`);
const confetti = [[-41, -63, 25, PK], [-36, -33, 60, G], [46, -86, 40, CY], [-33, -103, 35, CY], [41, -99, 20, OR], [31, -13, -35, PK]].map(a => bit(...a, 6.4, 4.4)).join('')
  + dot(-42, -48, OR) + dot(27, -105, PK) + dot(-28, -18, CY) + dot(47, -66, G) + dot(-43, -98, G) + dot(21, -3, OR) + curl(-38, -19, -50, OR) + curl(40, -6, 60, CY);
const horn = () => {
  const a = 'M14-34.6L26-29.5C36-25.5 45-31 44-40C43-48.5 32-48 32-41q.4,3.8 4.6,3.8';
  return [shape('M10.1-39.3L17.1-36.4 14.9-31.2 7.9-34.1z', CY), { o: a, w: 5.6, hole: circ(38, -39.5, 3.6), c: p(a, s(PK, 5.6)) + dash(a, 5.6, Y, '4 4', -4) }];
};
const party = [[-43, -56, 25, PK], [-38, -28, 60, CY], [45, -86, 40, OR], [-42, -103, 35, CY], [40, -28, 20, CY], [30, -12, -35, PK], [-28, -12, 15, OR], [42, -50, 0, PK]].map(a => bit(...a, 9, 7)).join('');

const pumpkin = () => ({
  o: ell(0, 0, 13, 8.8) + 'M-1-8l1-5 3 .5-1 5z', w: 0, t: 'translate(31 -8)',
  c: p('M-1.6-7l1-6 3.4.6-1.2 6z', f(GD)) + p(ell(-6, 0, 7, 8.4) + ell(6, 0, 7, 8.4), f('#f07a13')) + p(ell(0, 0, 7.4, 8.9), f('#ff9a2e'))
    + p('M-7-.8l2.6-4.4 2.6 4.4zM7-.8l-2.6-4.4-2.6 4.4zM-7,2q7,2.4 14,0q-1.6,5-7,5t-7-5z', f(N))
});
const BAT = 'M0-3L2.4-6 3.4-2.4C6-8 12-9 17-6C14.6-4 14.4-1 14.6 1.6C12-.6 10 0 8.6 2.4C6.6.8 4.6 1.4 3.6 3.6Q0,8-3.6 3.6C-4.6 1.4-6.6.8-8.6 2.4C-10 0-12-.6-14.6 1.6C-14.4-1-14.6-4-17-6C-12-9-6-8-3.4-2.4L-2.4-6z';
const bat = t => shape(BAT, '#9a6bff', p(circ(-1.7, 0, 1) + circ(1.7, 0, 1), f(W)), t);

const sc = scarf(R, RD, CR), glassesS = g(glasses, ' transform="translate(0 9) scale(1.15)"');
const LF = ['#f0642b', '#a8321c'], pm = t => ({ ...pumpkin(), t });
const SEASONS = {
  original: {},
  winter: { back: sc.back, front: [...sc.front, snow], small: { front: [...scarf(R, RD, CR, true).front, snow] } },
  silvester: { front: horn(), loose: confetti, small: { loose: party } },
  fruehling: {
    front: [flower(-23.5, -83, 1.1, '#ff8fc4', Y), shape(WING, '#ff8a3d', p('M0-5V6', s(N, 2.6, CAP)) + p(circ(-9, -6.5, 1.8) + circ(9, -6.5, 1.8), f(Y)), 'translate(31 -19) rotate(16) scale(.92)')],
    small: { front: [flower(-24, -80, 1.45, '#ff8fc4', Y)] }
  },
  sommer: { front: ring().front, face: glasses, small: { front: ring().front, face: glassesS } },
  herbst: {
    front: [leaf('translate(-22 -84) rotate(-28) scale(1.05)', ...LF), leaf('translate(33 -20) rotate(35) scale(.75)', '#ffa62b', '#c4631a')],
    small: { front: [leaf('translate(-25 -82) rotate(-28) scale(1.3)', ...LF)] }
  },
  halloween: { front: [pm('translate(31 -8)'), bat('translate(-24 -92) rotate(-14)')], small: { front: [pm('translate(29 -21) scale(1.1)'), bat('translate(-25 -90) rotate(-14) scale(1.1)')] } }
};
const svg = (vb, c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="Learnable maps">${c}</svg>\n`;
const rect = (y, c) => `<rect x="-104.5" y="${y}" width="882.1" height="104" rx="25" fill="${c}"/>`;
const bar = rect(-72, '#153f8c') + rect(-79, '#2563cf') + p(T[0], f(W)) + p(T[1], f(Y));
const files = {};
for (const [k, q] of Object.entries(SEASONS)) {
  const e = k === 'original' ? '' : '-' + k, m = mascot(q);
  files[`mascot${e}.svg`] = svg('-57 -111 114 120', m);
  files[`icon${e}.svg`] = svg('-58.5 -110 117 117', m);
  files[`icon-small${e}.svg`] = svg('-52 -108 104 104', mascot(q.small || q, { small: true, ty: -13 }));
  files[`logo${e}.svg`] = svg('-104.9 -95.6 882.9 128', bar + g(m, ' transform="translate(-56 17.8) scale(1.02)"'));
}
for (const [k, v] of Object.entries(files)) fs.writeFileSync(OUT + k, v);
if (require.main === module) console.log(Object.entries(files).map(([k, v]) => k + ' ' + v.length).join('\n'));
module.exports = Object.keys(SEASONS);
