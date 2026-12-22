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

// ===== Nexus: sfera di vetro, nucleo ambra a raggi, molti anelli ciano/ambra con scia =====
const NF = Array.from({ length: 18 }, () => ({ a0: rn() * TAU, len: 1.2 + rn() * 2.4, R: .5 + rn() * .42, tilt: rn() * 3.14, w: rn() * 3.14, vio: rn() < .35, ph: rn() * 6 }));
const NRG = [{ tilt: .35, w: .2, R: 1.02, amb: 0, sp: .9 }, { tilt: 1.1, w: 1, R: 1.12, amb: 0, sp: -.7 }, { tilt: .7, w: 2.1, R: 1.3, amb: 1, sp: .6 }, { tilt: 1.45, w: .4, R: 1.18, amb: 1, sp: -.8 }, { tilt: .2, w: 2.8, R: 1.35, amb: 0, sp: .5 }, { tilt: .95, w: 2.6, R: 1.08, amb: 1, sp: .75 }];
const NS = Array.from({ length: 26 }, () => ({ a: rn() * TAU, b: Math.acos(2 * rn() - 1), r: .7 + rn() * .8, ph: rn() * 6, amb: rn() < .5 }));
const nexus = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, S = e.S, R0 = S * .97;
  const g = c.createRadialGradient(e.cx, e.cy, S * .2, e.cx, e.cy, R0);
  g.addColorStop(0, rgba(e.col, .02 * v)); g.addColorStop(.78, rgba(e.col, .12 * gl * v)); g.addColorStop(.95, rgba(e.col, clamp(.4 * gl, 0, 1) * v)); g.addColorStop(1, rgba(e.col, .06 * v));
  c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(e.cx, e.cy, R0, 0, TAU); c.fill(); c.strokeStyle = rgba(e.col, .5 * v); c.lineWidth = 1.4; c.stroke();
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

// ===== Sentinel: maschera metallica sfaccettata (testa, collo, spalle) con ombreggiatura piatta e dettagli ambra =====
const SM = 16, hp = (ph, th) => {
  const sp = Math.sin(ph), cp = Math.cos(ph), sn = Math.sin(th), fr = Math.pow(Math.max(0, Math.cos(th)), 1.6), tap = ph < 0 ? 1 - .38 * Math.pow(-sp, 1.2) : 1, g = (x, m, w) => Math.exp(-Math.pow((x - m) / w, 2));
  let x = cp * sn * .74 * tap, y = -sp * 1.12, z = -cp * Math.cos(th) * .82 * tap;
  z -= .09 * g(ph, .3, .1) * fr; z += .05 * g(ph, .17, .07) * g(Math.abs(th), .5, .14); z -= .22 * g(ph, -.02, .26) * g(sn, 0, .2) * fr * (1 + .5 * g(ph, -.12, .08));
  x *= 1 + .06 * g(ph, -.05, .15) * Math.abs(sn); z -= .06 * g(ph, -.36, .08) * fr; return [x, y, z];
};
const SR = []; for (let i = 0; i <= 11; i++) { const ph = 1.38 - i * 2.45 / 11, row = []; for (let j = 0; j < SM; j++) { const p = hp(ph, j / SM * TAU); row.push([p[0] + (rn() - .5) * .05, p[1] + (rn() - .5) * .04, p[2] + (rn() - .5) * .05]); } SR.push(row); }
[[1.2, .3, .24], [1.5, .34, .27], [1.78, .9, .42], [2.0, 1.25, .55]].forEach(([y, r, zr]) => { const row = []; for (let j = 0; j < SM; j++) { const th = j / SM * TAU; row.push([r * Math.sin(th) + (rn() - .5) * .04, y, -zr * Math.cos(th)]); } SR.push(row); });
const SV = SR.flat(), SFc = [], VX = new Float32Array(SV.length), VY = new Float32Array(SV.length), VZ = new Float32Array(SV.length), WX = new Float32Array(SV.length), WY = new Float32Array(SV.length);
for (let r = 0; r < SR.length - 1; r++) for (let j = 0; j < SM; j++) { const j2 = (j + 1) % SM, id = [r * SM + j, r * SM + j2, (r + 1) * SM + j2, (r + 1) * SM + j];
  const x = id.reduce((s, k) => s + SV[k][0], 0) / 4, y = id.reduce((s, k) => s + SV[k][1], 0) / 4, z = id.reduce((s, k) => s + SV[k][2], 0) / 4, fr = z < -.22, ax = Math.abs(x);
  SFc.push({ id, z: 0, cy: y, acc: (fr && y > -.45 && y < -.2 && ax > .1) || (fr && y > 0 && y < .4 && ax > .36 && ax < .6) || (y > .55 && y < 1.05 && ax > .25) || (r >= 11 && ax > .55), crown: y < -.7 && ax < .32 && z < -.15 }); }
const EYES = [hp(.17, .5), hp(.17, -.5)], CHIN = hp(-.9, 0), CROWN = hp(1.15, 0);
const mask = { draw(c, e) {
  const prev = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
  const K = e.S * .62, P = camera({ ...e, S: K, cy: e.cy - .45 * K }), t = e.t, a = e.act, v = e.vis, scan = e.st === 'thinking' ? ((t * .5) % 1.6) * 2.4 - 1.0 : -9;
  for (let i = 0; i < SV.length; i++) { const s = 1 + a * .03 * Math.sin(t * 20 + i * 1.9); P(SV[i][0] * s, SV[i][1] * s, SV[i][2] * s, O); VX[i] = O[0]; VY[i] = O[1]; VZ[i] = O[2]; WX[i] = O[4]; WY[i] = O[5]; }
  for (const f of SFc) f.z = (VZ[f.id[0]] + VZ[f.id[1]] + VZ[f.id[2]] + VZ[f.id[3]]) / 4;
  SFc.sort((p, q) => q.z - p.z); c.lineJoin = 'round'; c.globalAlpha = v;
  for (const f of SFc) { const [i0, i1, i2, i3] = f.id, ux = WX[i1] - WX[i0], uy = WY[i1] - WY[i0], uz = VZ[i1] - VZ[i0], vx = WX[i3] - WX[i0], vy = WY[i3] - WY[i0], vz = VZ[i3] - VZ[i0];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
    const lam = clamp((nx * -.3 + ny * -.5 + nz * -.8) / nl, 0, 1), k = Math.pow(lam, .8) + (f.crown ? .25 : 0) + (Math.abs(f.cy - scan) < .22 ? .3 : 0);
    c.fillStyle = `rgb(${14 + 100 * k | 0},${34 + 140 * k | 0},${60 + 150 * k | 0})`; c.beginPath(); c.moveTo(VX[i0], VY[i0]); c.lineTo(VX[i1], VY[i1]); c.lineTo(VX[i2], VY[i2]); c.lineTo(VX[i3], VY[i3]); c.closePath(); c.fill();
    c.strokeStyle = f.acc ? rgba(e.warm, .95) : rgba(e.col, .55); c.lineWidth = f.acc ? 1.8 : .8; c.stroke(); }
  c.globalAlpha = 1; const ec = mixc(e.col, [255, 255, 255], .6);
  for (const p of EYES) { P(p[0], p[1], p[2], O); if (O[2] > .35) continue; const rr = .13 * K * O[3];
    glow(c, O[0], O[1], rr * (2.6 + a * 1.5), ec, clamp(.9 * e.p.glow, 0, 1) * v); c.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * TAU, x = O[0] + Math.cos(an) * rr * 1.5, y = O[1] + Math.sin(an) * rr * .8; k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath(); c.fillStyle = rgba(ec, .95 * v); c.fill(); c.strokeStyle = rgba(e.col, v); c.lineWidth = 1.2; c.stroke(); }
  for (const p of [CHIN, CROWN]) { P(p[0], p[1], p[2], O); if (O[2] < .35) glow(c, O[0], O[1], 8 * O[3] + 3, e.col, .9 * v); }
  c.globalAlpha = 1; c.globalCompositeOperation = prev;
} };

// ===== Nebula: galassia a 3 bracci con colori ciano/blu/viola/rosa/ambra e cristalli di prisma =====
const NBN = 4200, nR = new Float32Array(NBN), nA = new Float32Array(NBN), nY = new Float32Array(NBN), nS = new Float32Array(NBN), nAl = new Float32Array(NBN), NC = [[], [], [], [], []];
const PAL = [[255, 214, 140], [90, 225, 255], [100, 140, 255], [176, 116, 255], [255, 150, 214]];
for (let k = 0; k < NBN; k++) { const hz = rn() < .12, r = Math.pow(rn(), hz ? .8 : .6) * 1.2, arm = k % 3, g = rn() + rn() + rn() - 1.5;
  nR[k] = r; nA[k] = hz ? rn() * TAU : r * 5 + arm * TAU / 3 + g * (.22 + .3 * r); nY[k] = (rn() - .5) * .12 * (1 - r * .5); nS[k] = hz ? .5 : .6 + rn() * 1.3; nAl[k] = hz ? .25 : .35 + .55 * (1 - r * .5);
  NC[r < .16 ? 0 : (Math.floor(r * 3.2 + arm * .8 + rn() * 1.2) % 4) + 1].push(k); }
const CR = Array.from({ length: 12 }, () => ({ r: .25 + rn() * .85, a: rn() * TAU, h: (rn() - .5) * .25, s: 12 + rn() * 24, rot: rn() * TAU, sp: (rn() - .5) * 1.2, v: Array.from({ length: 4 + Math.floor(rn() * 3) }, () => .6 + rn() * .4) }));
const nebula = { draw(c, e) {
  const P = camera({ ...e, rotX: e.rotX + .35 }), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, frac = clamp(e.n / 2200, .25, 1);
  glow(c, e.cx, e.cy, e.S * 1.15, mixc(e.col, VIO, .5), .16 * gl * v);
  for (let b = 0; b < 5; b++) { c.fillStyle = rgba(mixc(PAL[b], e.col, .25), 1); const L = NC[b], n = Math.floor(L.length * frac);
    for (let q = 0; q < n; q++) { const k = L[q], r = nR[k], ang = nA[k] + t * .32 / (.22 + r) * (1 + a * .5), rr = r * (1 + a * .06 * Math.sin(t * 13 + k));
      P(rr * Math.cos(ang), nY[k] + a * .03 * Math.sin(t * 9 + k), rr * Math.sin(ang), O); c.globalAlpha = nAl[k] * v * (b === 0 ? 1.2 : 1); dot(c, O, nS[k]); } }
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
  { id: 'humanoid', n: 'Prometheus', s: 'Humanoid Particles' }, { id: 'mask', n: 'Sentinel', s: 'Faceted Mask' }, { id: 'nebula', n: 'Nebula', s: 'Cosmic Matrix' }];
window.drawThumb = (cv, id, hex) => {
  const c = cv.getContext('2d'), s = cv.width; c.clearRect(0, 0, s, s);
  if (id === 'humanoid') { const im = new Image(); im.onload = () => { c.clearRect(0, 0, s, s); c.drawImage(im, im.width * .1, im.height * .08, im.width * .8, im.width * .8, 0, 0, s, s); }; im.src = window.REF_DATA || 'assets/reference.png'; return; }
  const e = { t: 1.7, dt: .016, cx: s / 2, cy: s / 2, S: s * .34, rotY: .6, rotX: .15, lv: .2, act: .2, st: 'listening', col: hex2(hex || '#00d0ff'), warm: [255, 176, 96], n: 700, p: { density: 1, freq: 1, glow: 1 }, vis: 1 };
  c.globalCompositeOperation = 'lighter'; PA[id].draw(c, e); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
};
})();
