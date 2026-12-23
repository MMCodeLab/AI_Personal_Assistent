// 5 avatar procedurali 3D (Canvas 2D). Il 6° (Prometheus, umanoide a particelle) è nel motore di particles.js.
(() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const O = [0, 0, 0, 0, 0, 0], T3 = [0, 0, 0], VIO = [170, 110, 255];
let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
function camera(e) {
  const cY = Math.cos(e.rotY), sY = Math.sin(e.rotY), cX = Math.cos(e.rotX), sX = Math.sin(e.rotX), S = e.S, cx = e.cx, cy = e.cy;
  return (x, y, z, o) => { const x1 = x * cY + z * sY, z1 = -x * sY + z * cY, y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX, k = 1 / (1 + z2 * .22);
    o[0] = cx + x1 * S * k; o[1] = cy + y1 * S * k; o[2] = z2; o[3] = k; o[4] = x1; o[5] = y1; return o; };
}
const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.4, rgba(col, a * .35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.globalAlpha = 1; c.fillRect(x - r, y - r, r * 2, r * 2); };
const dot = (c, o, s) => { const z = s * o[3] + .4; c.fillRect(o[0] - z / 2, o[1] - z / 2, z, z); };
const ring = (a, R, tilt, w, out) => { const x = Math.cos(a) * R, y0 = Math.sin(a) * R, y = y0 * Math.cos(tilt), z = y0 * Math.sin(tilt); out[0] = x * Math.cos(w) + z * Math.sin(w); out[1] = y; out[2] = -x * Math.sin(w) + z * Math.cos(w); return out; };

function bubble(c, e, R0) {   // bolla di vetro che vibra con la voce
  const t = e.t, a = e.act, v = e.vis, gl = e.p.glow, am = .006 + a * .05, rr = (th, L) => R0 * (1 + L * .012 + am * Math.sin(5 * th + t * (3 + L) + L) + am * .6 * Math.sin(8 * th - t * 4.3));
  const path = L => { c.beginPath(); for (let j = 0; j <= 96; j++) { const th = j / 96 * TAU, r = rr(th, L), x = e.cx + Math.cos(th) * r, y = e.cy + Math.sin(th) * r; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
  const bg = c.createRadialGradient(e.cx, e.cy, R0 * .5, e.cx, e.cy, R0); bg.addColorStop(0, rgba(e.col, .02 * v)); bg.addColorStop(.8, rgba(VIO, .08 * gl * v)); bg.addColorStop(1, rgba(e.col, clamp(.32 * gl, 0, 1) * v));
  c.globalAlpha = 1; path(0); c.fillStyle = bg; c.fill();
  for (let L = 0; L < 3; L++) { path(L); c.strokeStyle = rgba(L === 0 ? e.col : L === 1 ? VIO : [255, 150, 214], (.55 - L * .13) * v); c.lineWidth = 1.7 - L * .4; c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,' + .35 * v + ')'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(e.cx, e.cy, R0 * .94, 3.5, 4.4); c.stroke(); c.lineCap = 'butt';
}
// ===== Nexus: sfera di vetro, nucleo ambra a raggi, molti anelli ciano/ambra con scia =====
const NF = Array.from({ length: 18 }, () => ({ a0: rn() * TAU, len: 1.2 + rn() * 2.4, R: .5 + rn() * .42, tilt: rn() * 3.14, w: rn() * 3.14, vio: rn() < .35, ph: rn() * 6 }));
const NRG = [{ tilt: .35, w: .2, R: 1.02, amb: 0, sp: .9 }, { tilt: 1.1, w: 1, R: 1.12, amb: 0, sp: -.7 }, { tilt: .7, w: 2.1, R: 1.3, amb: 1, sp: .6 }, { tilt: 1.45, w: .4, R: 1.18, amb: 1, sp: -.8 }, { tilt: .2, w: 2.8, R: 1.35, amb: 0, sp: .5 }, { tilt: .95, w: 2.6, R: 1.08, amb: 1, sp: .75 }];
const NS = Array.from({ length: 26 }, () => ({ a: rn() * TAU, b: Math.acos(2 * rn() - 1), r: .7 + rn() * .8, ph: rn() * 6, amb: rn() < .5 }));
const nexus = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, S = e.S, R0 = S * .97;
  bubble(c, e, R0);
  c.lineWidth = .9;
  NF.forEach((f, i) => { c.strokeStyle = rgba(f.vio ? VIO : e.col, .38 * v); c.beginPath();
    for (let j = 0; j <= 22; j++) { const s = f.a0 + j / 22 * f.len + t * .15 * (i % 2 ? 1 : -1), r_ = f.R * (1 + .06 * Math.sin(j * .9 + t * 2 + f.ph) + a * .06 * Math.sin(t * 14 + j)), q = ring(s, r_, f.tilt, f.w, T3); P(q[0], q[1], q[2], O); j ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); }
    c.stroke(); });
  const cr = S * (.3 + a * .18); glow(c, e.cx, e.cy, cr * 2.4, e.warm, clamp(.6 * gl, 0, 1) * v); glow(c, e.cx, e.cy, cr * .8, [255, 245, 220], .95 * v);
  c.lineWidth = 1; for (let k = 0; k < 28; k++) { const an = k / 28 * TAU + t * .2, L = S * (.18 + .1 * ((k * 7) % 5) / 5 + a * .22), x0 = e.cx + Math.cos(an) * cr * .3, y0 = e.cy + Math.sin(an) * cr * .3;
    c.strokeStyle = rgba(e.warm, .5 * v); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(an) * L, y0 + Math.sin(an) * L); c.stroke(); }
  NRG.forEach((r, k) => { const cc = r.amb ? e.warm : e.col, head = t * r.sp * (1 + a * 1.2) + k * 1.3, dir = r.sp > 0 ? 1 : -1;
    c.strokeStyle = rgba(cc, (r.amb ? .22 : .3) * v); c.lineWidth = 1; c.beginPath();
    for (let j = 0; j <= 72; j++) { const q = ring(j / 72 * TAU, r.R, r.tilt, r.w, T3); P(q[0], q[1], q[2], O); j ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); } c.stroke();
    for (let j = 0; j < 30; j++) { let q = ring(head - dir * j * .05, r.R, r.tilt, r.w, T3); P(q[0], q[1], q[2], O); const x0 = O[0], y0 = O[1]; q = ring(head - dir * (j + 1) * .05, r.R, r.tilt, r.w, T3); P(q[0], q[1], q[2], O);
      const f = 1 - j / 30; c.strokeStyle = rgba(cc, f * f * (r.amb ? .95 : .7) * v); c.lineWidth = (r.amb ? 3.2 : 1.8) * f + .4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(O[0], O[1]); c.stroke(); }
    const q = ring(head, r.R, r.tilt, r.w, T3); P(q[0], q[1], q[2], O); glow(c, O[0], O[1], 9 * O[3] + 3, cc, .9 * v); });
  NS.forEach(s => { const an = s.a + t * .1; P(Math.sin(s.b) * Math.cos(an) * s.r, Math.cos(s.b) * s.r, Math.sin(s.b) * Math.sin(an) * s.r, O);
    c.fillStyle = rgba(s.amb ? e.warm : e.col, 1); c.globalAlpha = (.3 + .6 * Math.abs(Math.sin(t * 1.3 + s.ph))) * v; dot(c, O, 1.8); });
  c.globalAlpha = 1;
} };

// ===== Geometric Matrix: reticolo icosaedrico a 3 livelli, nodi ambra interni, anello equatoriale =====
const PH = (1 + Math.sqrt(5)) / 2, IV = [[-1,PH,0],[1,PH,0],[-1,-PH,0],[1,-PH,0],[0,-1,PH],[0,1,PH],[0,-1,-PH],[0,1,-PH],[PH,0,-1],[PH,0,1],[-PH,0,-1],[-PH,0,1]].map(v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
const IE = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (Math.hypot(IV[i][0] - IV[j][0], IV[i][1] - IV[j][1], IV[i][2] - IV[j][2]) < 1.2) IE.push([i, j]);
const MED = []; IE.forEach(([i, j]) => { MED.push([i, j, 0], [i + 12, j + 12, 1], [i + 24, j + 24, 2]); }); IV.forEach((_, i) => { MED.push([i, i + 12, 3], [i + 12, i + 24, 3], [i + 24, 36, 3]); });
const PX = new Float32Array(37), PY = new Float32Array(37), PK = new Float32Array(37), MDUST = Array.from({ length: 70 }, () => ({ a: rn() * TAU, r: 1.22 + rn() * .16, h: (rn() - .5) * .06 }));
const matrix = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, act = e.st === 'thinking' || e.st === 'speaking', SC = [.98, .6, .24];
  for (let i = 0; i < 36; i++) { const L = (i / 12) | 0, j = i % 12, s = SC[L] * (1 + a * .09 * Math.sin(t * 18 + i * 1.7)); P(IV[j][0] * s, IV[j][1] * s, IV[j][2] * s, O); PX[i] = O[0]; PY[i] = O[1]; PK[i] = O[3]; }
  P(0, 0, 0, O); PX[36] = O[0]; PY[36] = O[1]; PK[36] = O[3];
  c.globalAlpha = 1; c.strokeStyle = rgba(e.col, .6 * v); c.lineWidth = 1.5; c.beginPath();
  for (let j = 0; j <= 140; j++) { const an = j / 140 * TAU, q = ring(an, 1.3, .12, t * .1, T3); P(q[0], q[1], q[2], O); j ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); } c.stroke();
  c.fillStyle = rgba(e.col, 1); MDUST.forEach(d => { const q = ring(d.a + t * .08, d.r, .12, t * .1, T3); P(q[0], q[1] + d.h, q[2], O); c.globalAlpha = .5 * v; dot(c, O, 1.1); });
  const ST = [[2.2, .85], [1.2, .42], [.9, .45], [.7, .22]];
  c.strokeStyle = rgba(e.col, 1); c.lineWidth = 5; MED.forEach(([i, j, ty]) => { if (ty) return; c.globalAlpha = .1 * gl * v; c.beginPath(); c.moveTo(PX[i], PY[i]); c.lineTo(PX[j], PY[j]); c.stroke(); });
  MED.forEach(([i, j, ty], n) => { c.strokeStyle = rgba(ty === 2 ? e.warm : e.col, 1); c.lineWidth = ST[ty][0]; c.globalAlpha = clamp(ST[ty][1] + .3 * a, 0, 1) * v; c.beginPath(); c.moveTo(PX[i], PY[i]); c.lineTo(PX[j], PY[j]); c.stroke(); });
  if (act) { c.fillStyle = '#fff'; MED.forEach(([i, j, ty], n) => { if (ty > 1 || n % 3) return; const f = (t * 1.4 + n * .37) % 1; c.globalAlpha = Math.sin(f * Math.PI) * v; c.fillRect(PX[i] + (PX[j] - PX[i]) * f - 1, PY[i] + (PY[j] - PY[i]) * f - 1, 2.6, 2.6); }); }
  for (let i = 0; i < 37; i++) { const L = i < 12 ? 0 : i < 24 ? 1 : i < 36 ? 2 : 3, k = PK[i], pul = .75 + .25 * Math.sin(t * 2 + i);
    if (L === 0) { glow(c, PX[i], PY[i], 12 * k + 3, e.col, clamp(pul * gl, 0, 1) * v); c.strokeStyle = rgba(e.col, .55 * v); c.lineWidth = 1; c.beginPath(); c.arc(PX[i], PY[i], 8 * k, 0, TAU); c.stroke(); }
    else if (L === 1) glow(c, PX[i], PY[i], 15 * k + 4, e.warm, clamp(pul * gl, 0, 1) * v);
    else if (L === 2) glow(c, PX[i], PY[i], 6 * k + 2, e.warm, .8 * v);
    else glow(c, PX[i], PY[i], (30 + a * 18) * k, e.warm, clamp(.9 * gl, 0, 1) * v); }
  c.globalAlpha = 1;
} };

// ===== Astral: anello di onde annidate + anello ciano + nastro dorato + onda orizzontale =====
const WG = [[-.95, .32, 1], [-.5, .28, 1.4], [.5, .28, 1.4], [.95, .32, 1]];
const wave = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, amp = .045 + a * .2 + .015 * Math.sin(t * 2), K = clamp(Math.floor(e.n / 55), 10, 26), N = 80;
  const curve = (fn, lw, col, al) => { c.strokeStyle = rgba(col, al); c.lineWidth = lw; c.beginPath(); for (let j = 0; j <= N; j++) { const q = fn(j / N * TAU); P(q[0], q[1], q[2], O); j ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); } c.stroke(); };
  c.globalAlpha = 1;
  for (let k = 0; k < K; k++) { const f = k / (K - 1), r0 = .72 + f * .2, ph = t * (.8 + f * .5) + k * .35, m = 5 + (k % 3);
    curve(u => { const rr = r0 + amp * (1 + f) * Math.sin(m * u + ph) + .04 * Math.sin(3 * u - t); T3[0] = rr * Math.cos(u); T3[1] = amp * 1.6 * f * Math.cos(m * u + ph * 1.3); T3[2] = rr * Math.sin(u); return T3; }, .8, e.col, (.1 + .14 * (1 - Math.abs(f - .5) * 1.4)) * v); }
  const bright = (lw, al) => curve(u => { const rr = .92 + .05 * Math.sin(4 * u + t * 1.2) + amp * .5 * Math.sin(7 * u - t * 2); T3[0] = rr * Math.cos(u); T3[1] = amp * .8 * Math.sin(5 * u + t); T3[2] = rr * Math.sin(u); return T3; }, lw, e.col, al * v);
  bright(6, .14 * gl); bright(2.2, .9);
  for (let s = -1; s <= 1; s++) { const gd = (lw, al) => curve(u => { T3[0] = 1.05 * Math.cos(u) * (1 + .12 * Math.sin(2 * u + t * .5)) + s * .02; T3[1] = .5 * Math.sin(2 * u + t * .6) + .22 * a * Math.sin(5 * u + t * 3) + s * .03; T3[2] = .85 * Math.sin(u); return T3; }, lw, e.warm, al * v);
    if (s === 0) gd(8, .12 * gl); gd(s === 0 ? 2.8 : 1.2, s === 0 ? .95 : .5); }
  for (let q = 0; q < 14; q++) { const f = q / 13, A = (.03 + a * .34) * (1 - f * .6), k = 6 + q * .7, ph = t * (2 + f * 2) + q; c.strokeStyle = rgba(q % 5 === 0 ? e.warm : e.col, (.18 + .2 * (1 - f)) * v); c.lineWidth = .8; c.beginPath();
    for (let j = 0; j <= 80; j++) { const x = (j / 80 - .5) * 2.9; let env = .06; for (const [gx, gw, gk] of WG) env += gk * Math.exp(-Math.pow((x - gx) / gw, 2)); P(x, env * A * Math.sin(k * x + ph) * 2.4, 0, O); j ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); } c.stroke(); }
  glow(c, e.cx, e.cy, e.S * .22, e.warm, clamp(.6 * gl, 0, 1) * v); c.globalAlpha = 1;
} };

// ===== Sentinel: fenice di cristallo con ali spiegate (ciano / oro) =====
const PF = [];
for (const sg of [1, -1]) for (let row = 0; row < 3; row++) { const n = [11, 9, 7][row];
  for (let k = 0; k < n; k++) { const f = k / (n - 1); PF.push({ sg, row, s: [.15, .1, .05][row] + f * [.5, .4, .3][row], a: .3 - f * 1.4 - row * .06, L: (.5 + .6 * Math.sin(f * 1.4)) * [1, .8, .52][row], w: [.075, .065, .05][row], gold: row === 0 ? k % 2 === 0 : row === 1 && k % 3 === 0 }); } }
const PT = Array.from({ length: 7 }, (_, k) => ({ a: Math.PI / 2 + (k - 3) * .11, L: 1.02 - Math.abs(k - 3) * .13, w: .06, gold: k % 2 === 0 }));
const PEM = Array.from({ length: 34 }, () => ({ x: (rn() - .5) * 2.6, s: rn(), sp: .08 + rn() * .12 }));
const mask = { draw(c, e) {
  const K = e.S * .58, P = camera({ ...e, S: K }), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, flap = Math.sin(t * 1.3) * .035 + a * .1 * Math.sin(t * 9);
  const feather = (bx, by, ang, L, w, sg, row, gold, al) => {
    const dx = Math.cos(ang) * sg, dy = Math.sin(ang), nx = -dy, ny = dx, pts = [[bx, by], [bx + dx * L * .4 + nx * w, by + dy * L * .4 + ny * w], [bx + dx * L, by + dy * L], [bx + dx * L * .4 - nx * w, by + dy * L * .4 - ny * w]];
    c.beginPath(); for (let i = 0; i < 4; i++) { P(pts[i][0], pts[i][1], -.1 * Math.abs(pts[i][0]) - row * .025, O); i ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); } c.closePath();
    const col = gold ? e.warm : e.col; c.globalAlpha = 1; c.fillStyle = rgba(col, .17 * al * v); c.fill(); c.strokeStyle = rgba(col, .85 * al * v); c.lineWidth = gold ? 1.5 : 1.1; c.stroke(); };
  const poly = (pts, col, lw) => { c.beginPath(); pts.forEach((p, i) => { P(p[0], p[1], 0, O); i ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); }); c.closePath(); c.globalAlpha = 1; c.fillStyle = rgba(col, .2 * v); c.fill(); c.strokeStyle = rgba(col, .9 * v); c.lineWidth = lw; c.stroke(); };
  for (const f of PF) feather(f.sg * (.08 + .5 * f.s), -.02 - .28 * f.s, f.a + flap * (1 + f.s) - a * .05, f.L * (1 + a * .05), f.w, f.sg, f.row, f.gold, 1);
  for (const q of PT) feather(0, .3, q.a + flap * .3, q.L * (1 + a * .04), q.w, 1, 0, q.gold, .9);
  poly([[0, -.4], [.11, -.08], [0, .4], [-.11, -.08]], e.col, 1.4); poly([[0, -.4], [.06, -.12], [0, .1], [-.06, -.12]], e.warm, 1);
  poly([[0, -.66], [.06, -.52], [0, -.4], [-.06, -.52]], e.col, 1.3); poly([[.02, -.62], [.15, -.55], [.03, -.54]], e.warm, 1.4);
  [[-2.4, .32], [-2.1, .27], [-1.8, .2]].forEach(([an, L]) => feather(-.02, -.62, an, L, .035, 1, 0, true, 1));
  P(0, -.05, 0, O); glow(c, O[0], O[1], K * (.55 + a * .35), e.warm, clamp(.8 * gl, 0, 1) * v); glow(c, O[0], O[1], K * .16, [255, 250, 230], .95 * v);
  c.fillStyle = rgba(e.warm, 1); PEM.forEach(s => { const fr = (t * s.sp + s.s) % 1; P(s.x * (.45 + fr * .2), 1.1 - fr * 2.3, 0, O); c.globalAlpha = (1 - fr) * .7 * v; dot(c, O, 1.6); });
  c.globalAlpha = 1;
} };

// ===== Nebula: galassia a 3 bracci con colori ciano/blu/viola/rosa/ambra e cristalli di prisma =====
const NBN = 4200, nR = new Float32Array(NBN), nA = new Float32Array(NBN), nY = new Float32Array(NBN), nS = new Float32Array(NBN), nAl = new Float32Array(NBN), NC = [[], [], [], [], []];
const PAL = [[255, 214, 140], [90, 225, 255], [100, 140, 255], [176, 116, 255], [255, 150, 214]];
for (let k = 0; k < NBN; k++) { const hz = rn() < .12, r = Math.pow(rn(), hz ? .8 : .6) * 1.2, arm = k % 3, g = rn() + rn() + rn() - 1.5;
  nR[k] = r; nA[k] = hz ? rn() * TAU : r * 5 + arm * TAU / 3 + g * (.22 + .3 * r); nY[k] = (rn() - .5) * .12 * (1 - r * .5); nS[k] = hz ? .5 : .6 + rn() * 1.3; nAl[k] = hz ? .25 : .35 + .55 * (1 - r * .5);
  NC[r < .16 ? 0 : (Math.floor(r * 3.2 + arm * .8 + rn() * 1.2) % 4) + 1].push(k); }
const CR = Array.from({ length: 12 }, () => ({ r: .25 + rn() * .85, a: rn() * TAU, h: (rn() - .5) * .25, s: 12 + rn() * 24, rot: rn() * TAU, sp: (rn() - .5) * 1.2, v: Array.from({ length: 4 + Math.floor(rn() * 3) }, () => .6 + rn() * .4) }));
const nHx = new Float32Array(NBN), nHy = new Float32Array(NBN), nDl = new Float32Array(NBN), nDr = new Float32Array(NBN);
for (let k = 0; k < NBN; k++) { nHx[k] = rn(); nHy[k] = rn(); nDl[k] = nR[k] * .35 + rn() * .25; nDr[k] = rn() < .5 ? -1 : 1; }
const nebula = { draw(c, e) {
  const P = camera({ ...e, rotX: e.rotX + .35 }), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, frac = clamp(e.n / 2200, .25, 1), md = e.mode || 'formed', tm = e.tm || 0, dur = e.dur || 1, W = e.W || 400, H = e.H || 400;
  glow(c, e.cx, e.cy, e.S * 1.15, mixc(e.col, VIO, .5), .16 * gl * v);
  for (let b = 0; b < 5; b++) { c.fillStyle = rgba(mixc(PAL[b], e.col, .25), 1); const L = NC[b], n = Math.floor(L.length * frac);
    for (let q = 0; q < n; q++) { const k = L[q], r = nR[k], ang = nA[k] + t * .32 / (.22 + r) * (1 + a * .5), rr = r * (1 + a * .06 * Math.sin(t * 13 + k));
      P(rr * Math.cos(ang), nY[k] + a * .03 * Math.sin(t * 9 + k), rr * Math.sin(ang), O);
      let x = O[0], y = O[1], f = 1;
      if (md !== 'formed') {   // stessa animazione di Prometheus: particelle sparse -> spirale -> galassia
        const p = md === 'dispersed' ? 0 : clamp((tm - nDl[k]) / dur, 0, 1), s = p * p * (3 - 2 * p); f = md === 'forming' ? s : md === 'dispersing' ? 1 - s : 0;
        const hx = nHx[k] * W + 30 * Math.sin(t * .3 + k), hy = nHy[k] * H + 30 * Math.cos(t * .27 + k * 1.3);
        if (f <= 0) { x = hx; y = hy; } else { const rem = 1 - f, an = rem * 5 * nDr[k], cs = Math.cos(an), sn = Math.sin(an), rx = hx - x, ry = hy - y; x += (rx * cs - ry * sn) * rem; y += (rx * sn + ry * cs) * rem; } }
      const z = nS[k] * O[3] + .4; c.globalAlpha = nAl[k] * (.5 + .5 * f) * (b === 0 ? 1.2 : 1); c.fillRect(x - z / 2, y - z / 2, z, z); } }
  glow(c, e.cx, e.cy, e.S * (.45 + a * .2), e.warm, clamp(.95 * gl, 0, 1) * v); glow(c, e.cx, e.cy, e.S * .16, [255, 250, 230], .95 * v);
  CR.forEach(s => { const an = s.a + t * .08 / (s.r + .3); P(Math.cos(an) * s.r, s.h + Math.sin(t * .6 + s.a) * .05, Math.sin(an) * s.r, O); const sz = s.s * (e.S / 150) * O[3], rot = s.rot + t * s.sp, n = s.v.length;
    c.beginPath(); s.v.forEach((rv, k) => { const ag = rot + k / n * TAU, px = O[0] + Math.cos(ag) * sz * rv, py = O[1] + Math.sin(ag) * sz * rv * .8; k ? c.lineTo(px, py) : c.moveTo(px, py); }); c.closePath();
    c.globalAlpha = 1; c.fillStyle = 'rgba(170,215,255,' + .1 * v + ')'; c.fill(); c.strokeStyle = 'rgba(255,255,255,' + .5 * v + ')'; c.lineWidth = 1; c.stroke(); });
  c.globalAlpha = 1;
} };

const PA = { nexus, matrix, wave, mask, nebula };
const hex2 = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
window.ProcAvatars = PA;
window.AVATARS = [
  { id: 'nexus', n: 'Nexus', s: 'Quantum Orb' }, { id: 'matrix', n: 'Geometric Matrix', s: 'Synapse' }, { id: 'wave', n: 'Astral', s: 'Waveform' },
  { id: 'humanoid', n: 'Prometheus', s: 'Humanoid Particles' }, { id: 'mask', n: 'Sentinel', s: 'Phoenix' }, { id: 'nebula', n: 'Nebula', s: 'Cosmic Matrix' }];
window.drawThumb = (cv, id, hex) => {
  const c = cv.getContext('2d'), s = cv.width; c.clearRect(0, 0, s, s);
  if (id === 'humanoid') { const im = new Image(); im.onload = () => { c.clearRect(0, 0, s, s); c.drawImage(im, im.width * .1, im.height * .08, im.width * .8, im.width * .8, 0, 0, s, s); }; im.src = window.REF_DATA || 'assets/reference.png'; return; }
  const e = { t: 1.7, dt: .016, cx: s / 2, cy: s / 2, S: s * .29, rotY: .35, rotX: .15, lv: .2, act: .2, st: 'listening', col: hex2(hex || '#00d0ff'), warm: [255, 176, 96], n: 700, p: { density: 1, freq: 1, glow: 1 }, vis: 1 };
  c.globalCompositeOperation = 'lighter'; PA[id].draw(c, e); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
};
})();
