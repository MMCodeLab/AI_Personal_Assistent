// 5 avatar procedurali 3D (Canvas 2D, proiezione prospettica leggera). Il 6° (umanoide a particelle) è nel motore di particles.js.
(() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const O = [0, 0, 0, 0], T3 = [0, 0, 0];
function camera(e) {
  const cY = Math.cos(e.rotY), sY = Math.sin(e.rotY), cX = Math.cos(e.rotX), sX = Math.sin(e.rotX), S = e.S, cx = e.cx, cy = e.cy;
  return (x, y, z, o) => { const x1 = x * cY + z * sY, z1 = -x * sY + z * cY, y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX, k = 1 / (1 + z2 * .22);
    o[0] = cx + x1 * S * k; o[1] = cy + y1 * S * k; o[2] = z2; o[3] = k; return o; };
}
const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.4, rgba(col, a * .35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.globalAlpha = 1; c.fillRect(x - r, y - r, r * 2, r * 2); };
const dot = (c, o, s) => { const z = s * o[3] + .4; c.fillRect(o[0] - z / 2, o[1] - z / 2, z, z); };
const ring = (a, R, tilt, w, out) => { const x = Math.cos(a) * R, y0 = Math.sin(a) * R, y = y0 * Math.cos(tilt), z = y0 * Math.sin(tilt); out[0] = x * Math.cos(w) + z * Math.sin(w); out[1] = y; out[2] = -x * Math.sin(w) + z * Math.cos(w); return out; };

// 1 — Nexus Core: orbita quantistica
const nexus = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, m = Math.floor(e.n * .5);
  glow(c, e.cx, e.cy, e.S * (.55 + a * .4), e.warm, clamp((.5 + a * .45) * gl, 0, 1) * v);
  glow(c, e.cx, e.cy, e.S * (1.15 + a * .3), e.col, .22 * gl * v);
  c.fillStyle = rgba(e.col, 1);
  for (let i = 0; i < m; i++) {
    const y = 1 - 2 * (i + .5) / m, r = Math.sqrt(1 - y * y), th = i * 2.39996 + t * .25, rad = .62 * (1 + a * .09 * Math.sin(t * 14 + i * 1.3));
    P(r * Math.cos(th) * rad, y * rad, r * Math.sin(th) * rad, O); c.globalAlpha = clamp(.22 + .3 * (1 - O[2]), .08, .8) * v; dot(c, O, 1.1);
  }
  for (let k = 0; k < 4; k++) {
    const tilt = .35 + k * .5, w = k * .8, R_ = 1 + k * .07, sp = (.8 + k * .25) * (k % 2 ? -1 : 1), cc = k % 2 ? e.warm : e.col, pts = Math.max(20, Math.floor(e.n * .05));
    c.fillStyle = rgba(cc, 1);
    for (let j = 0; j < pts; j++) { const q = ring(j / pts * TAU, R_, tilt, w, T3); P(q[0], q[1], q[2], O); c.globalAlpha = clamp(.18 + .25 * (1 - O[2]), .05, .6) * v; dot(c, O, 1); }
    const q = ring(t * sp * (1 + a * 1.2) + k, R_, tilt, w, T3); P(q[0], q[1], q[2], O); glow(c, O[0], O[1], 10 * O[3] + 4, cc, .95 * v);
  }
  c.globalAlpha = 1;
} };

// 2 — Geometric Matrix: sinapsi (icosaedro + nucleo interno)
const PH = (1 + Math.sqrt(5)) / 2, IV = [[-1,PH,0],[1,PH,0],[-1,-PH,0],[1,-PH,0],[0,-1,PH],[0,1,PH],[0,-1,-PH],[0,1,-PH],[PH,0,-1],[PH,0,1],[-PH,0,-1],[-PH,0,1]].map(v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
const IE = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (Math.hypot(IV[i][0] - IV[j][0], IV[i][1] - IV[j][1], IV[i][2] - IV[j][2]) < 1.2) IE.push([i, j]);
const ED = [...IE, ...IE.map(([i, j]) => [i + 12, j + 12]), ...IV.map((_, i) => [i, i + 12]), ...IV.map((_, i) => [i + 12, 24])];
const PX = new Float32Array(25), PY = new Float32Array(25), PK = new Float32Array(25);
const matrix = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, act = e.st === 'thinking' || e.st === 'speaking';
  for (let i = 0; i < 25; i++) { let x = 0, y = 0, z = 0;
    if (i < 12) { const s = .95 * (1 + a * .1 * Math.sin(t * 18 + i * 1.7)); x = IV[i][0] * s; y = IV[i][1] * s; z = IV[i][2] * s; }
    else if (i < 24) { const j = i - 12, s = .45 * (1 + a * .15 * Math.sin(t * 22 + j * 2.1)); x = IV[j][0] * s; y = IV[j][1] * s; z = IV[j][2] * s; }
    P(x, y, z, O); PX[i] = O[0]; PY[i] = O[1]; PK[i] = O[3]; }
  c.strokeStyle = rgba(e.col, 1); c.lineWidth = 1;
  ED.forEach(([i, j], n) => { c.globalAlpha = clamp(.14 + .4 * a + (n % 5 === 0 ? .1 : 0), 0, .8) * v; c.beginPath(); c.moveTo(PX[i], PY[i]); c.lineTo(PX[j], PY[j]); c.stroke(); });
  if (act) { c.fillStyle = '#fff'; ED.forEach(([i, j], n) => { if (n % 4) return; const f = (t * 1.4 + n * .37) % 1; c.globalAlpha = Math.sin(f * Math.PI) * v; c.fillRect(PX[i] + (PX[j] - PX[i]) * f - 1, PY[i] + (PY[j] - PY[i]) * f - 1, 2.4, 2.4); }); }
  for (let i = 0; i < 25; i++) glow(c, PX[i], PY[i], (i < 12 ? 11 : i < 24 ? 7 : 22 + a * 14) * PK[i] + 3, i < 12 || i === 24 ? e.warm : e.col, clamp((.6 + .3 * Math.sin(t * 2 + i)) * gl, 0, 1) * v);
  c.globalAlpha = 1;
} };

// 3 — Astral Resonance: nastri d'onda 3D + forma d'onda centrale
const wave = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, m = Math.floor(e.n / 3);
  for (let s = 0; s < 3; s++) {
    const cc = s === 2 ? e.warm : e.col, k = 3 + s, amp = .16 + a * .34 + .04 * Math.sin(t * 2 + s), ph = t * (.9 + s * .35) * (1 + a * .8) + s * 2.1; c.fillStyle = rgba(cc, 1);
    for (let j = 0; j < m; j++) { const u = j / m * TAU, rr = .78 + amp * Math.cos(k * u + ph);
      P(rr * Math.cos(u), amp * 1.3 * Math.sin(k * u + ph), rr * Math.sin(u), O); c.globalAlpha = clamp(.3 + .3 * (1 - O[2]), .1, .85) * v; dot(c, O, 1.3); }
  }
  c.strokeStyle = rgba(e.col, 1); c.lineWidth = 1.3; c.globalAlpha = .55 * v; c.beginPath();
  for (let i = 0; i <= 90; i++) { const x = (i / 90 - .5) * 2.8, env = Math.exp(-Math.pow(x / 1.0, 2)), h = env * (.04 + a * .4) * Math.sin(i * 1.1 + t * 9) * (.5 + .5 * Math.sin(i * .37 - t * 3)); P(x, h, 0, O); i ? c.lineTo(O[0], O[1]) : c.moveTo(O[0], O[1]); }
  c.stroke(); glow(c, e.cx, e.cy, e.S * .55, e.warm, .28 * e.p.glow * v); c.globalAlpha = 1;
} };

// 5 — Cybernetic Sentinel: maschera sfaccettata (low-poly)
const ML = 10, MM = 14, MV = [], MF = [];
for (let i = 0; i <= ML; i++) { const ph = (-.46 + .92 * i / ML) * Math.PI, sp = Math.sin(ph), cp = Math.cos(ph), tap = ph < 0 ? 1 - .42 * Math.pow(-sp, 1.3) : 1;
  for (let j = 0; j < MM; j++) { const th = j / MM * TAU, nose = Math.exp(-Math.pow((ph + .02) / .2, 2)) * Math.exp(-Math.pow(Math.sin(th) / .3, 2)) * Math.max(0, Math.cos(th));
    MV.push([cp * Math.sin(th) * .78 * tap, -sp * 1.12, -(cp * Math.cos(th) * .85 * tap + nose * .16)]); } }
for (let i = 0; i < ML; i++) for (let j = 0; j < MM; j++) { const j2 = (j + 1) % MM, f = [i * MM + j, i * MM + j2, (i + 1) * MM + j2, (i + 1) * MM + j]; f.z = 0; f.y = (MV[f[0]][1] + MV[f[2]][1]) / 2; MF.push(f); }
const MX = new Float32Array(MV.length), MY = new Float32Array(MV.length), MZ = new Float32Array(MV.length);
const mask = { draw(c, e) {
  const P = camera(e), t = e.t, a = e.act, v = e.vis, think = e.st === 'thinking', scan = think ? ((t * .5) % 1.4) * 2.4 - 1.2 : -9;
  for (let i = 0; i < MV.length; i++) { const s = 1 + a * .035 * Math.sin(t * 20 + i * 1.9); P(MV[i][0] * s, MV[i][1] * s, MV[i][2] * s, O); MX[i] = O[0]; MY[i] = O[1]; MZ[i] = O[2]; }
  MF.forEach(f => { f.z = (MZ[f[0]] + MZ[f[1]] + MZ[f[2]] + MZ[f[3]]) / 4; }); MF.sort((p, q) => q.z - p.z);
  c.lineWidth = .9; c.lineJoin = 'round';
  for (const f of MF) { const sh = clamp(.55 - f.z * .5, 0, 1), hot = Math.abs(f.y - scan) < .22;
    c.beginPath(); c.moveTo(MX[f[0]], MY[f[0]]); c.lineTo(MX[f[1]], MY[f[1]]); c.lineTo(MX[f[2]], MY[f[2]]); c.lineTo(MX[f[3]], MY[f[3]]); c.closePath();
    c.fillStyle = rgba(hot ? e.warm : e.col, (.05 + .22 * sh + (hot ? .25 : 0)) * v); c.globalAlpha = 1; c.fill();
    c.strokeStyle = rgba(e.col, (.18 + .45 * sh) * v); c.stroke(); }
  const eyeC = mixc(e.col, [255, 255, 255], .6);
  for (const s of [-1, 1]) { const th = s * .45, ph = .12; P(Math.cos(ph) * Math.sin(th) * .78, -Math.sin(ph) * 1.12, -Math.cos(ph) * Math.cos(th) * .85 - .02, O);
    glow(c, O[0], O[1], (9 + 12 * a) * O[3] + 6, eyeC, (O[2] < .3 ? 1 : .2) * e.p.glow * v); }
  c.globalAlpha = 1;
} };

// 6 — Prism Nebula: galassia a spirale con prismi
const NBN = 2600, nR = new Float32Array(NBN), nA = new Float32Array(NBN), nY = new Float32Array(NBN), nH = new Float32Array(NBN), BL = [[], [], []];
for (let k = 0; k < NBN; k++) { const r = Math.pow(Math.random(), .62) * 1.15; nR[k] = r; nA[k] = r * 5.4 + (k & 1) * Math.PI + (Math.random() - .5) * (.9 - r * .5); nY[k] = (Math.random() - .5) * .16 * (1 - r * .6); nH[k] = Math.random(); BL[r < .3 ? 0 : r < .7 ? 1 : 2].push(k); }
const nebula = { draw(c, e) {
  const e2 = { ...e, rotX: e.rotX + 1.05 }, P = camera(e2), t = e.t, a = e.act, v = e.vis, gl = e.p.glow, frac = clamp(e.n / 2200, .2, 1), violet = mixc(e.col, [150, 110, 255], .6), cols = [e.warm, e.col, violet];
  glow(c, e.cx, e.cy, e.S * 1.0, e.col, .16 * gl * v);
  for (let b = 0; b < 3; b++) { c.fillStyle = rgba(cols[b], 1); const L = BL[b], n = Math.floor(L.length * frac);
    for (let q = 0; q < n; q++) { const k = L[q], r = nR[k], ang = nA[k] + t * .35 / (.25 + r) * (1 + a * .5), rr = r * (1 + a * .07 * Math.sin(t * 13 + k));
      P(rr * Math.cos(ang), nY[k] + a * .04 * Math.sin(t * 9 + k), rr * Math.sin(ang), O); c.globalAlpha = (.25 + .6 * (1 - r * .6)) * v; dot(c, O, .6 + nH[k] * 1.2); } }
  glow(c, e.cx, e.cy, e.S * (.35 + a * .2), e.warm, clamp(.9 * gl, 0, 1) * v);
  for (let s = 0; s < 6; s++) { const ang = t * .3 * (s % 2 ? -1 : 1) + s * 1.05, rad = .55 + s * .1; P(Math.cos(ang) * rad, Math.sin(t * .7 + s) * .15, Math.sin(ang) * rad, O);
    const sz = (7 + s) * O[3], w = sz * .55 * Math.abs(Math.cos(t + s));
    c.beginPath(); c.moveTo(O[0], O[1] - sz); c.lineTo(O[0] + w, O[1]); c.lineTo(O[0], O[1] + sz); c.lineTo(O[0] - w, O[1]); c.closePath();
    c.fillStyle = rgba(violet, .22 * v); c.globalAlpha = 1; c.fill(); c.strokeStyle = rgba(e.col, .6 * v); c.lineWidth = 1; c.stroke(); }
  c.globalAlpha = 1;
} };

const PA = { nexus, matrix, wave, mask, nebula };
const hex2 = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
window.ProcAvatars = PA;
window.AVATARS = [
  { id: 'nexus', n: 'Nexus Core', s: 'Quantum Orb' }, { id: 'matrix', n: 'Geometric Matrix', s: 'Synapse' }, { id: 'wave', n: 'Astral Resonance', s: 'Waveform' },
  { id: 'humanoid', n: 'Prometheus Synth', s: 'Humanoid Particles' }, { id: 'mask', n: 'Cybernetic Sentinel', s: 'Faceted Mask' }, { id: 'nebula', n: 'Prism Nebula', s: 'Cosmic Matrix' }];
window.drawThumb = (cv, id, hex) => {   // anteprima statica per griglia / home
  const c = cv.getContext('2d'), s = cv.width; c.clearRect(0, 0, s, s);
  if (id === 'humanoid') { const im = new Image(); im.onload = () => { c.clearRect(0, 0, s, s); c.drawImage(im, im.width * .1, im.height * .08, im.width * .8, im.width * .8, 0, 0, s, s); }; im.src = window.REF_DATA || 'assets/reference.png'; return; }
  const e = { t: 1.7, dt: .016, cx: s / 2, cy: s / 2, S: s * .34, rotY: .6, rotX: .15, lv: .2, act: .2, st: 'listening', col: hex2(hex || '#00d0ff'), warm: [255, 176, 96], n: 700, p: { density: 1, freq: 1, glow: 1 }, vis: 1 };
  c.globalCompositeOperation = 'lighter'; PA[id].draw(c, e); c.globalAlpha = 1;
};
})();
