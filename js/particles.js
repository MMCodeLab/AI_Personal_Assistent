(() => {
'use strict';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer:coarse)').matches;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const WK = IOS || /^((?!chrome|android).)*safari/i.test(navigator.userAgent);   // Safari/WebKit
const TOTAL = mobile ? 18000 : 32000, PBASE = mobile ? 1100 : 2200;
const cv = document.getElementById('stage'), ctx = cv.getContext('2d');
const fxc = document.getElementById('fx'), fc = fxc.getContext('2d');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = p => p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2;
const q = v => Math.min(15, Math.round(v / 17)) * 17;
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const rgb = c => `rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
const mix = (a, b, k) => [a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k, a[2]+(b[2]-a[2])*k];
const DEF = { listening: '#00d0ff', thinking: '#a070ff', speaking: '#ffb040' };
let colors = { ...DEF }, W, H, DPR, aspect = .75, drawN = TOTAL, mode = 'dispersed', modeT = 0, st = 'idle', running = true, looping = false;
let ins = { top: 70, bottom: 170, wy: 120 }, R = { x0: 0, y0: 0, rw: 1, rh: 1 };
let Rt = { ...R }, Rref = { ...R }, bi = 170, wb = 120, kind = 'humanoid', mact = 0, rotating = false, cYg = 1, sYg = 0, cXg = 1, sXg = 0;
const rot = { y: 0, x: 0 }, rotT = { y: 0, x: 0 }, P_ = { density: 1, freq: 1, glow: 1, auto: true, lite: false }, ENV = { p: P_ };   // rettangolo dell'avatar: si anima quando cambia modalità
let lv = 0, lvT = 0, vis = 0, spd = 1, cur = hex(DEF.listening), tgt = cur, tintA = 0, tintAT = 0;
const hx = new Float32Array(TOTAL), hy = new Float32Array(TOTAL), ph = new Float32Array(TOTAL), ux = new Float32Array(TOTAL), uy = new Float32Array(TOTAL),
  tx = new Float32Array(TOTAL), ty = new Float32Array(TOTAL), sz = new Float32Array(TOTAL), dl = new Float32Array(TOTAL), dir = new Float32Array(TOTAL),
  fw = new Float32Array(TOTAL), dust = new Uint8Array(TOTAL), ck = new Uint16Array(TOTAL), tz = new Float32Array(TOTAL);
const NB = 1331, bs = new Uint32Array(NB + 1), order = new Uint32Array(TOTAL),
  bcs = Array.from({ length: NB }, (_, k) => `rgb(${Math.round(((k / 121) | 0) * 25.5)},${Math.round((((k / 11) | 0) % 11) * 25.5)},${Math.round((k % 11) * 25.5)})`);   // particelle raggruppate per colore: molto più veloce su Safari

// rete di nodi nella testa (coordinate normalizzate sull'immagine)
const NODES = [[.44,.25],[.48,.24],[.53,.25],[.57,.27],[.41,.29],[.46,.30],[.51,.30],[.56,.31],[.60,.30],[.43,.34],[.49,.34],[.55,.35],[.40,.38],[.45,.385],[.50,.38],[.55,.385],[.60,.38],[.43,.42],[.48,.43],[.52,.43],[.57,.42],[.46,.465],[.50,.47],[.54,.465],[.44,.50],[.50,.51],[.56,.50],[.50,.545]];
{ let sd = 7; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 34; i++) { const a = rn() * 6.283, r = Math.sqrt(rn()); NODES.push([.5 + Math.cos(a) * r * .095, .385 + Math.sin(a) * r * .16]); } }
const EDGES = (() => { const s = new Set(), o = [];
  NODES.forEach((a, i) => NODES.map((b, j) => [j, Math.hypot((a[0]-b[0])*.75, a[1]-b[1])]).filter(x => x[0] !== i).sort((x, y) => x[1] - y[1]).slice(0, 3)
    .forEach(([j]) => { const k = Math.min(i, j) + '-' + Math.max(i, j); if (!s.has(k)) { s.add(k); o.push([i, j]); } }));
  return o; })();
const nb = new Float32Array(NODES.length);
const spr = c => { const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), r = g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0, `rgba(${c},1)`); r.addColorStop(.35, `rgba(${c},.35)`); r.addColorStop(1, `rgba(${c},0)`); g.fillStyle = r; g.fillRect(0,0,64,64); return s; };
const SW = spr('255,190,100'), SC = spr('90,200,255');
const BK = Array.from({ length: mobile ? 70 : 120 }, () => ({ u: -.1 + Math.random()*1.2, v: -.02 + Math.random()*1.05, r: 1.2 + Math.random()*2.2, p: Math.random()*6.28, w: Math.random() < .45 }));
const RINGS = [{cy:.33,rx:.36,ry:.09,tilt:-.35,s:.5,warm:0},{cy:.55,rx:.44,ry:.085,tilt:.25,s:-.42,warm:1},{cy:.42,rx:.30,ry:.13,tilt:.95,s:.7,warm:1},{cy:.80,rx:.42,ry:.05,tilt:-.08,s:.3,warm:0}].map((r, k) => ({ ...r, a: k*1.7, k }));
const waves = []; let lastWave = 0;
const WD = new Float32Array(96), WT = new Float32Array(96); let wTs = 0;

function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  for (const c of [cv, fxc]) { c.width = W * DPR; c.height = H * DPR; c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0); }
  layout();
}
function fit() { const rh0 = Math.max(100, H - ins.top - ins.bottom), rw = Math.min(W, rh0 * aspect) * .98, rh = rw / aspect; return { x0: (W - rw) / 2, y0: ins.top + (rh0 - rh) / 2, rw, rh }; }
function layout() {
  Rt = fit(); R = { ...Rt }; Rref = { ...Rt }; bi = ins.bottom; wb = ins.wy; const rw = R.rw, rh = R.rh;
  for (let i = 0; i < TOTAL; i++) {
    hx[i] = Math.random() * W; hy[i] = Math.random() * H; tx[i] = R.x0 + ux[i] * rw; ty[i] = R.y0 + uy[i] * rh;
    dl[i] = dust[i] ? .1 + Math.random() * .45 : clamp(uy[i], 0, 1) * .35 + Math.random() * .2;   // prima il volto, poi le spalle
  }
}
function sample(image) {
  const s = 480 / Math.max(image.width, image.height), w = Math.max(1, Math.round(image.width * s)), h = Math.max(1, Math.round(image.height * s));
  aspect = image.width / image.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, cdf = new Float32Array(w * h); let sum = 0;
  for (let i = 0; i < w * h; i++) { const l = (.2126*d[4*i] + .7152*d[4*i+1] + .0722*d[4*i+2]) / 255; sum += Math.pow(l, 1.8) + .0015; cdf[i] = sum; }
  const pick = r => { let lo = 0, hi = cdf.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cdf[m] < r ? lo = m + 1 : hi = m; } return lo; };
  const mk = (R_, G, B, l, dim) => { const m = Math.max(R_, G, B, 1), f = (.35 + .45*l) * dim / m, kq = v => Math.min(10, Math.round(v * f * 10)); return (kq(R_) * 11 + kq(G)) * 11 + kq(B); };
  for (let k = 0; k < TOTAL; k++) {
    dir[k] = Math.random() < .5 ? -1 : 1; ph[k] = Math.random() * 6.283;
    const isD = Math.random() < .14; dust[k] = isD ? 1 : 0;
    const i0 = pick(Math.random() * sum), px = i0 % w, py = (i0 / w) | 0;
    let u = (px + Math.random()) / w, v = (py + Math.random()) / h;
    const Rr = d[4*i0], G = d[4*i0+1], B = d[4*i0+2], l = (.2126*Rr + .7152*G + .0722*B) / 255;
    if (isD) { const a = Math.random() * 6.283, r = Math.pow(Math.random(), 1.6) * .14; u += Math.cos(a) * r * .8; v += Math.sin(a) * r; }
    ux[k] = u; uy[k] = v; ck[k] = mk(Rr, G, B, l, isD ? .8 : 1);
    sz[k] = isD ? .5 + Math.random() * 1.1 : .7 + l * 1.3 + Math.random() * .6;
    fw[k] = isD ? .4 : (v > .2 && v < .56 && Math.abs(u - .5) < .2 ? 1 : .22);
    const hz = Math.sqrt(Math.max(0, 1 - ((u - .5) / .12) ** 2 - ((v - .385) / .17) ** 2)), bz = Math.sqrt(Math.max(0, 1 - ((u - .5) / .45) ** 2 - ((v - .8) / .3) ** 2));
    tz[k] = isD ? (Math.random() - .5) * .25 : hz > 0 ? hz * .11 : bz > 0 ? bz * .09 : (Math.random() - .5) * .1;   // profondità per la rotazione 3D
  }
  bs.fill(0); for (let k = 0; k < TOTAL; k++) bs[ck[k] + 1]++; for (let b = 0; b < NB; b++) bs[b + 1] += bs[b];
  const fp = bs.slice(0, NB); for (let k = 0; k < TOTAL; k++) order[fp[ck[k]]++] = k;
  layout();
}
function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => { sample(im); res(); }; im.onerror = rej; im.src = src; }); }
function retarget() {
  const key = st === 'idle' ? 'listening' : st; tgt = hex(colors[key] || DEF.listening);
  tintAT = key === 'listening' ? (colors.listening === DEF.listening ? 0 : .45) : key === 'thinking' ? .5 : .3;
}

function fxDraw(t, dt) {
  fc.globalCompositeOperation = 'destination-out'; fc.globalAlpha = 1; fc.fillStyle = `rgba(0,0,0,${reduce || WK ? 1 : .24})`; fc.fillRect(0, 0, W, H);
  fc.globalCompositeOperation = 'lighter';
  const P = (u, v) => [R.x0 + u * R.rw, R.y0 + v * R.rh], cs = rgb(cur), warm = mix([255,176,96], cur, tintA * .8), speak = st === 'speaking', think = st === 'thinking';
  const NP = (u, v) => { const x = R.x0 + u * R.rw, y = R.y0 + v * R.rh; if (!rotating) return [x, y]; const zz = Math.sqrt(Math.max(0, 1 - ((u - .5) / .12) ** 2 - ((v - .385) / .17) ** 2)) * .11 * R.rw, c_ = R.x0 + R.rw * .5, d_ = R.y0 + R.rh * .4, dx = x - c_, dy = y - d_, x1 = dx * cYg + zz * sYg, z1 = -dx * sYg + zz * cYg; return [c_ + x1, d_ + dy * cXg - z1 * sXg]; };
  // bokeh
  for (const b of BK) { const x = R.x0 + (b.u + .02*Math.sin(t*.2 + b.p)) * R.rw, y = R.y0 + (b.v + .015*Math.cos(t*.17 + b.p)) * R.rh;
    fc.globalAlpha = (.15 + .3*Math.abs(Math.sin(t*.6 + b.p))) * (kind === 'humanoid' || kind === 'nebula' ? .3 + .7*vis : vis) * P_.glow; fc.drawImage(b.w ? SW : SC, x - b.r, y - b.r, b.r*2, b.r*2); }
  // linea sonora sotto il busto: dritta in silenzio, segue la voce quando c'è segnale
  { const ext = performance.now() - wTs < 200, n = WD.length, y = H - wb, x0 = W * .06, x1 = W * .94, hM = Math.min(30, H * .04);
    let sa = 0; for (let i = 0; i < n; i++) { let v = 0; if (ext) v = WT[i]; else if (speak) v = lv * Math.sin(i * .9 + t * 24 + Math.sin(i * 2.3 + t * 7) * 2) * (.5 + .5 * Math.sin(t * 9 + i * .4)); WD[i] += (v - WD[i]) * Math.min(1, dt * 25); sa += Math.abs(WD[i]); } mact = Math.min(1, sa / n * 2.4);
    for (const [lw, al] of [[5, .12], [1.5, .9]]) { fc.beginPath(); fc.lineWidth = lw; fc.strokeStyle = cs; fc.globalAlpha = al * (.5 + .5 * vis);
      for (let i = 0; i < n; i++) { const e = Math.pow(Math.sin(Math.PI * i / (n - 1)), .7), x = x0 + (x1 - x0) * i / (n - 1), yy = y - WD[i] * hM * e; i ? fc.lineTo(x, yy) : fc.moveTo(x, yy); }
      fc.stroke(); } }
  if (vis < .01 || kind !== 'humanoid') { fc.globalAlpha = 1; return; }
  // alone del volto
  const [fx0, fy0] = P(.5, .42), gw = R.rw * .42;
  fc.globalAlpha = clamp((.16 + .06*Math.sin(t*1.3) + lv*.3) * vis * P_.glow, 0, 1); fc.drawImage(SW, fx0 - gw/2, fy0 - gw/2, gw, gw);
  // onde d'urto quando parla forte
  if (speak && lv > .6 && t - lastWave > .4) { waves.push(t); lastWave = t; }
  for (let i = waves.length - 1; i >= 0; i--) { const a = (t - waves[i]) / 1.4; if (a > 1) { waves.splice(i, 1); continue; }
    fc.globalAlpha = (1 - a) * .35; fc.strokeStyle = cs; fc.lineWidth = 1.5; fc.beginPath(); fc.arc(fx0, R.y0 + R.rh*.4, R.rw * (.1 + .45*a), 0, 6.283); fc.stroke(); }
  // nodi + linee
  const N = NODES.length;
  for (let i = 0; i < N; i++) {
    let b;
    if (think) { const k = (t * 10) % N; let dd = Math.abs(i - k); dd = Math.min(dd, N - dd); b = .25 + Math.max(0, 1 - dd / 5); }
    else if (speak) b = .45 + lv*.6 + .25*Math.sin(t*9 + i*1.7);
    else b = .45 + .35*Math.sin(t*1.5 + i*.9);
    nb[i] = clamp(b, 0, 1) * vis;
  }
  fc.strokeStyle = rgb(mix([255,225,160], cur, tintA * .6)); fc.lineWidth = .7;
  for (const [i, j] of EDGES) { const a = NP(...NODES[i]), b = NP(...NODES[j]); fc.globalAlpha = .08 + .5 * (nb[i] + nb[j]) / 2; fc.beginPath(); fc.moveTo(a[0], a[1]); fc.lineTo(b[0], b[1]); fc.stroke(); }
  fc.fillStyle = '#fff';
  for (let i = 0; i < N; i++) { const [x, y] = NP(...NODES[i]), b = nb[i], hs = R.rw * .016 * (.6 + b);
    fc.globalAlpha = b * .7; fc.drawImage(SW, x - hs/2, y - hs/2, hs, hs); fc.globalAlpha = .35 + .65 * b; fc.fillRect(x - .8, y - .8, 1.6, 1.6); }
  if (think || speak) EDGES.forEach(([i, j], e) => { if (e % 3) return; const f = (t * 1.4 + e * .37) % 1, a = NP(...NODES[i]), b = NP(...NODES[j]);
    fc.globalAlpha = .9 * Math.sin(f * 3.1416) * vis; fc.fillRect(a[0] + (b[0] - a[0]) * f - 1, a[1] + (b[1] - a[1]) * f - 1, 2, 2); });
  // anelli orbitanti con scia
  spd += ((think ? 3.2 : speak ? 1.6 : 1) * P_.freq - spd) * Math.min(1, dt * 2);
  for (const r of RINGS) {
    r.a += r.s * spd * dt * (reduce ? .3 : 1);
    const cT = Math.cos(r.tilt), sT = Math.sin(r.tilt), rx = r.rx * R.rw, ry = r.ry * R.rw, cx = R.x0 + R.rw * .5, cy = R.y0 + R.rh * r.cy, dd = r.s > 0 ? 1 : -1, n = 150;
    fc.fillStyle = rgb(r.warm ? warm : cur);
    for (let j = 0; j < n; j++) {
      const a = r.a - dd * j * .016, ca = Math.cos(a), sa = Math.sin(a), off = Math.sin(j*12.9 + r.k*3) * 2.5, k = 1 - j / n;
      fc.globalAlpha = vis * k * k * (.45 + .35*sa) * .9; const s = .5 + 2.4 * k;
      fc.fillRect(cx + rx*ca*cT - ry*sa*sT + off, cy + rx*ca*sT + ry*sa*cT + off*.6, s, s);
    }
  }
  fc.globalAlpha = 1;
}

let last = performance.now(), acc = 0, frames = 0, warmT = 0;
function frame(now) {
  if (!running) { looping = false; return; }
  const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  acc += dt; frames++; warmT += dt;
  if (frames >= 60) { if (warmT > 2 && 60 / acc < 40 && drawN > TOTAL * .4) drawN = Math.floor(drawN * .85); acc = 0; frames = 0; }
  const k = Math.min(1, dt * 3), form = mode === 'forming' || mode === 'formed';
  lv += (lvT - lv) * Math.min(1, dt * 16); vis += ((form ? 1 : 0) - vis) * Math.min(1, dt * (form ? 2.2 : 2.5));
  cur = mix(cur, tgt, k); tintA += (tintAT - tintA) * k;
  const ke = Math.min(1, dt * 5); for (const q_ of ['x0', 'y0', 'rw', 'rh']) R[q_] += (Rt[q_] - R[q_]) * ke; bi += (ins.bottom - bi) * ke; wb += (ins.wy - wb) * ke;
  const sx = R.rw / Rref.rw, ox = R.x0 - sx * Rref.x0, oy = R.y0 - sx * Rref.y0;
  rot.y += (rotT.y - rot.y) * Math.min(1, dt * 8); rot.x += (rotT.x - rot.x) * Math.min(1, dt * 8);
  const ry = rot.y + (P_.auto && !reduce ? Math.sin(t * .35) * .2 : 0), rx = rot.x, warmC = mix([255, 176, 96], cur, tintA * .8);
  cYg = Math.cos(ry); sYg = Math.sin(ry); cXg = Math.cos(rx); sXg = Math.sin(rx); rotating = Math.abs(ry) > .005 || Math.abs(rx) > .005;
  ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
  const A = reduce ? 5 : 36, cx = R.x0 + R.rw * .5, cy = R.y0 + R.rh * .4, sp = reduce ? .3 : 1, speak = st === 'speaking';
  const amp = speak ? lv * 4.5 * sp : 0, scl = 1 + (speak ? lv * .014 * sp : 0) + (reduce ? 0 : .004 * Math.sin(t * 1.2));
  const scan = st === 'thinking' ? (t * .6 % 1.2) - .1 : -9, tm = t - modeT; let done = true;
  const act = Math.max(lv, mact), dur = reduce || P_.lite ? .6 : 1.0, proc = kind !== 'humanoid' && window.ProcAvatars && window.ProcAvatars[kind] && (mode !== 'dispersed' || kind === 'nebula');
  if (proc) { const e = ENV; e.t = t * P_.freq * (reduce ? .3 : 1); e.dt = dt; e.cx = R.x0 + R.rw * .5; e.cy = R.y0 + R.rh * .5; e.S = Math.min(R.rw, R.rh) * .42 * (.65 + .35 * ease(clamp(vis, 0, 1)));
    e.mode = mode; e.tm = tm; e.dur = dur; e.rotY = ry; e.rotX = rx; e.lv = lv; e.act = act; e.st = st; e.col = cur; e.warm = warmC; e.n = Math.floor(PBASE * P_.density * (P_.lite ? .5 : 1)); e.vis = clamp(vis, 0, 1); e.W = W; e.H = H;
    window.ProcAvatars[kind].draw(ctx, e); ctx.globalAlpha = 1; }   // avatar procedurale (3D)
  const frac = Math.min(drawN, TOTAL * P_.density * (P_.lite ? .5 : 1)) / TOTAL, mS = 1 / DPR;
  if (kind === 'humanoid') {   // solo Prometheus ha le particelle in standby (Nebula le disegna da sola)
  for (let b = 0; b < NB; b++) { const s0 = bs[b], e0 = s0 + Math.ceil((bs[b + 1] - s0) * frac); if (e0 <= s0) continue; ctx.fillStyle = bcs[b];
  for (let j = s0; j < e0; j++) { const i = order[j];
    const p_ = ph[i]; let dxp = 0, dyp = 0, fxp = 0, fyp = 0, x, y;
    if (mode !== 'formed') { const f = .15 + (p_ % 1) * .25;
      dxp = hx[i] + A*Math.sin(t*f + p_) + A*.6*Math.sin(t*f*2.3 + p_*1.7); dyp = hy[i] + A*Math.cos(t*f*.9 + p_) + A*.6*Math.cos(t*f*1.9 + p_*2.1); }
    if (mode !== 'dispersed') {
      fxp = cx + (sx * tx[i] + ox - cx) * scl; fyp = cy + (sx * ty[i] + oy - cy) * scl;
      if (rotating) { const zz = tz[i] * R.rw, dx = fxp - cx, dy = fyp - cy, x1 = dx * cYg + zz * sYg, z1 = -dx * sYg + zz * cYg; fxp = cx + x1; fyp = cy + dy * cXg - z1 * sXg; }
      if (dust[i]) { fxp += 12*sp*Math.sin(t*.25 + p_); fyp += 12*sp*Math.cos(t*.21 + p_*1.3); }
      else if (!reduce) { fxp += 2.2*Math.sin(t*1.3 + p_) + .7*Math.sin(t*7 + p_*5); fyp += 2.2*Math.cos(t*1.1 + p_*1.3) + .7*Math.cos(t*8 + p_*4); }
      if (amp > .01) { fxp += fw[i]*amp*Math.sin(t*47 + p_*7); fyp += fw[i]*amp*Math.cos(t*53 + p_*3);
        if (uy[i] > .465 && uy[i] < .53 && !dust[i]) fyp += lv*3.5*Math.sin(t*22 + ux[i]*9); }   // la bocca vibra
    }
    if (mode === 'dispersed') { x = dxp; y = dyp; }
    else if (mode === 'formed') { x = fxp; y = fyp; }
    else { const p = clamp((tm - dl[i]) / dur, 0, 1); if (p < 1) done = false; const e = ease(p);
      if (mode === 'forming') { const rem = 1 - e, a = reduce || P_.lite ? 0 : rem * 5 * dir[i], c = Math.cos(a), s = Math.sin(a), rx = dxp - fxp, ry = dyp - fyp;
        x = fxp + (rx*c - ry*s) * rem; y = fyp + (rx*s + ry*c) * rem; }
      else { x = fxp + (dxp - fxp) * e; y = fyp + (dyp - fyp) * e; } }
    let s = sz[i]; if (scan > -1) { const dd = Math.abs(uy[i] - scan); if (dd < .05) s *= 1 + 1.4 * (1 - dd / .05); }
    if (s < mS) s = mS; ctx.fillRect(Math.round(x * DPR) / DPR, Math.round(y * DPR) / DPR, s, s);   // pixel pieni: niente sfocatura su Retina
  } }
  }
  if (proc) { const nb = kind === 'nebula', ft = tm > dur + .7; if (mode === 'forming' && (nb ? ft : vis > .9)) mode = 'formed'; if (mode === 'dispersing' && (nb ? ft : vis < .04)) mode = 'dispersed'; }
  else { if (done && mode === 'forming') mode = 'formed'; if (done && mode === 'dispersing') mode = 'dispersed'; }
  if (tintA > .01 && !proc) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(${cur[0]|0},${cur[1]|0},${cur[2]|0},${tintA})`; ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'source-over';
  fxDraw(t, dt);
  requestAnimationFrame(frame);
}
addEventListener('resize', resize);
const form_ = () => { if (mode === 'dispersed' || mode === 'dispersing') { mode = 'forming'; modeT = performance.now() / 1000; } };
const disp_ = () => { if (mode === 'forming' || mode === 'formed') { mode = 'dispersing'; modeT = performance.now() / 1000; } };
window.Avatar = {
  async init(src) { resize(); await loadImage(src); looping = true; requestAnimationFrame(frame); },
  setState(s) { st = s; s === 'idle' ? disp_() : form_(); retarget(); },
  getState: () => st, setLevel(v) { lvT = clamp(v, 0, 1); },
  setKind(k) { kind = k; }, getKind: () => kind, setParams(p) { Object.assign(P_, p); }, getParams: () => P_,
  rotate(dy, dx) { rotT.y += dy; rotT.x = clamp(rotT.x + dx, -1.1, 1.1); }, resetRot() { rotT.y = Math.round(rot.y / 6.2832) * 6.2832; rotT.x = 0; }, getRot: () => rot,
  info: () => ({ hz: Math.round(428 * P_.freq * (1 + Math.max(lv, mact) * .2)), act: Math.max(lv, mact) }),
  setWave(a) { if (!a) { wTs = 0; return; } for (let i = 0; i < 96; i++) WT[i] = a[Math.floor(i * a.length / 96)]; wTs = performance.now(); },
  setColors(c) { colors = { ...colors, ...c }; retarget(); },
  setInsets(i, snap) { ins = { ...ins, ...i }; Rt = fit(); if (snap) layout(); },
  run(b) { running = b; if (b && !looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); } }
};
})();
