(() => {
const $ = s => document.querySelector(s), g = id => document.getElementById(id), S = Store, d = S.d, B = document.body, A = window.AVATARS;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hm = ts => new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const hsl = (h, s, l) => { h = (h % 360 + 360) % 360; s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
const cur = () => A.find(x => x.id === d.cfg.avatar) || A[3];
const thumbs = r => r.querySelectorAll('canvas[data-th]').forEach(cv => drawThumb(cv, cv.dataset.th, d.cfg.colors.listening));
function applyAvatar() { Avatar.setKind(d.cfg.avatar); Avatar.setParams(d.cfg.params); Avatar.setColors({ ...d.cfg.colors }); g('coreName').textContent = 'CORE-0' + (A.indexOf(cur()) + 1); }
function applyPanel() { g('panel').classList.toggle('col', !!d.cfg.pcol); g('ptxt').textContent = (d.cfg.pcol ? '▼ ' : '▲ ') + 'PREVIOUS CONVERSATION'; }

// ---- geometria: l'avatar sta sopra al pannello messaggi, mai coperto ----
function insets(snap) {
  const H = innerHeight, v = B.dataset.v; if (v === 'home') return;
  const top = $('#sub').getBoundingClientRect().bottom + 4; let bottom, wy;
  if (v === 'lab') { const lt = g('labbody').getBoundingClientRect().top; bottom = H - lt + 10; wy = H - lt + 6; }
  else { const pn = g('panel'), wb = g('wavebar').getBoundingClientRect(), pt = pn.classList.contains('empty') ? wb.top : pn.getBoundingClientRect().top; bottom = H - pt + 4; wy = H - (wb.top + 12); }
  Avatar.setInsets({ top, bottom, wy }, snap);
  const hh = Math.max(60, H - bottom - top), r = Math.min(innerWidth * .96, hh) * .98, s = g('orbits').style;
  s.width = s.height = r + 'px'; s.left = (innerWidth - r) / 2 + 'px'; s.top = top + hh / 2 - r / 2 + 'px';
  B.style.setProperty('--ot', top + 'px'); B.style.setProperty('--ob', bottom + 'px');
}
function go(v) {
  const prev = B.dataset.v; B.dataset.v = v; if (v !== 'chat') Assistant.leave();
  if (prev === 'lab' && v !== 'lab') { Avatar.setKind(d.cfg.avatar); Avatar.setParams(d.cfg.params); }
  Avatar.run(v !== 'home'); close();
  $('#title').textContent = v === 'chat' ? d.cfg.name.toUpperCase() + ' // LINKED' : v === 'home' ? 'A.I. SYSTEM ONLINE' : 'AVATAR LAB';
  $('#modeTxt').textContent = v === 'lab' ? 'ANTEPRIMA // 3D' : B.dataset.m === 'voice' ? 'LIVE SESSION // VOICE MODE' : 'LIVE SESSION // CHAT MODE';
  document.querySelectorAll('#nav [data-n]').forEach(b => b.classList.toggle('on', b.dataset.n === v));
  if (v === 'chat') { Assistant.status(); renderMsgs(true); Assistant.wakeStart(); }
  else if (v === 'home') { $('#status span').textContent = 'CORE STATUS: 100%'; renderHome(); }
  else { Avatar.setState('listening'); Assistant.status('listening'); renderLab(); insets(); }
}

// ---- messaggi (pannello comprimibile) ----
const M = g('msgs'); let shown = 0, shownId = null;
const bub = m => `<div class="m ${m.r}">${esc(m.t)}<small>${hm(m.ts)}</small></div>`;
function renderMsgs(full) {
  const c = d.chats.find(x => x.id === d.cur), all = c ? c.msgs : [], voice = B.dataset.m === 'voice';
  g('panel').classList.toggle('empty', !all.length);
  if (voice || full || shownId !== d.cur || shown > all.length) M.innerHTML = (voice ? all.slice(-4) : all).map(bub).join('');
  else all.slice(shown).forEach(m => M.insertAdjacentHTML('beforeend', bub(m)));
  shown = all.length; shownId = d.cur; M.scrollTop = M.scrollHeight; insets();
}
g('ptog').onclick = () => { d.cfg.pcol = !d.cfg.pcol; S.save(); applyPanel(); insets(); };

// ---- sheet ----
function sheet(title, html, bind) { g('sp').innerHTML = `<div class="sh"><h3>${title}</h3><button class="ib" id="sx">×</button></div>${html}`; g('sheet').classList.add('on'); g('sx').onclick = close; bind && bind(g('sp')); }
function close() { g('sheet').classList.remove('on'); }
g('sheet').onclick = e => { if (e.target.id === 'sheet') close(); };
function chatsSheet() {
  const l = d.chats.filter(c => c.msgs.length).sort((a, b) => b.ts - a.ts);
  sheet('Cronologia chat', '<button class="btn" id="nc">+ Nuova chat</button>' + (l.map(c => `<button class="item" data-id="${c.id}"><b>${esc(c.title)}</b><small>${new Date(c.ts).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })} · ${c.msgs.length} messaggi</small></button>`).join('') || '<p class="mut">Nessuna chat salvata.</p>'), p => {
    g('nc').onclick = () => { S.newChat(); close(); go('chat'); Assistant.reset(); }; p.querySelectorAll('.item').forEach(b => b.onclick = () => openChat(b.dataset.id)); });
}
function openChat(id) {
  const c = d.chats.find(x => x.id === id); if (!c) return;
  sheet(esc(c.title), c.msgs.map(m => `<div class="b ${m.r}" style="max-width:100%;margin-bottom:6px">${esc(m.t)}</div>`).join('') + '<div class="row"><button class="btn" id="co">Continua questa chat</button><button class="btn dng" id="cd">Elimina</button></div>', () => {
    g('co').onclick = () => { d.cur = id; S.save(); close(); go('chat'); Assistant.reset(); };
    g('cd').onclick = () => { d.chats = d.chats.filter(x => x.id !== id); if (d.cur === id) d.cur = null; S.save(); if (B.dataset.v === 'home') renderHome(); chatsSheet(); }; });
}
function setSheet() {
  const dsk = Assistant.DESK ? `<label class="chk"><input type="checkbox" id="won"${d.cfg.wakeOn ? ' checked' : ''}> Rispondi quando mi chiami a voce (solo computer, a pagina aperta)</label><label class="chk"><input type="checkbox" id="bg"${d.cfg.barge ? ' checked' : ''}> Interrompimi a voce mentre parlo (meglio con le cuffie)</label>` : '<p class="mut">Chiamata a voce e interruzione a voce: solo su computer.</p>';
  sheet('Impostazioni', `<label>Nomi con cui chiamarmi (separati da virgola)<input id="wk" value="${esc(d.cfg.wake)}"></label>${dsk}<label>Cosa deve sapere di te<textarea id="ab" rows="2" placeholder="Es.: mi chiamo Marco, studio al liceo…">${esc(d.cfg.about)}</textarea></label><label>Come deve comportarsi<textarea id="pe" rows="2" placeholder="Es.: risposte brevi e simpatiche">${esc(d.cfg.persona)}</textarea></label><label class="chk"><input type="checkbox" id="mem"${d.cfg.memOn ? ' checked' : ''}> Ricorda i temi delle chat passate</label><p class="mut">Prova gli stati dell’avatar</p><div>` +
    [['listening', 'Ascolto'], ['thinking', 'Pensa'], ['speaking', 'Parla'], ['idle', 'Disperdi']].map(([k, n]) => `<button class="btn" data-t="${k}">${n}</button>`).join('') +
    '</div><label style="margin-top:14px">Feedback<textarea id="fb" rows="3" placeholder="Cosa miglioreresti?"></textarea></label><button class="btn" id="fs">Invia feedback</button><button class="btn" id="ex">Esporta chat</button><button class="btn dng" id="fx">Cancella tutti i dati</button>', p => {
    g('wk').oninput = e => { d.cfg.wake = e.target.value; S.save(); };
    g('ab').oninput = e => { d.cfg.about = e.target.value; S.save(); }; g('pe').oninput = e => { d.cfg.persona = e.target.value; S.save(); }; g('mem').onchange = e => { d.cfg.memOn = e.target.checked; S.save(); };
    if (g('won')) { g('won').onchange = e => { d.cfg.wakeOn = e.target.checked; S.save(); e.target.checked ? Assistant.wakeStart() : Assistant.wakeStop(); }; g('bg').onchange = e => { d.cfg.barge = e.target.checked; S.save(); }; }
    p.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { close(); go('chat'); Assistant.demo(b.dataset.t); });
    g('fs').onclick = () => { const t = g('fb').value.trim(); if (!t) return; d.fb.push({ t, ts: Date.now() }); S.save(); g('fb').value = ''; g('fs').textContent = 'Grazie! Salvato'; };
    g('ex').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d.chats, null, 1)], { type: 'application/json' })); a.download = 'chat.json'; a.click(); };
    g('fx').onclick = wipe; });
}
function wipe() { if (confirm('Cancellare chat, impostazioni, calendario e feedback?')) { localStorage.removeItem('jv'); localStorage.removeItem('jv.cal'); location.reload(); } }
function secSheet() {
  const cs = Calendar.state();
  sheet('Sicurezza e privacy', `<p class="kv">MICROFONO: <b>solo quando premi il tasto${d.cfg.wakeOn ? ' (e chiamata a voce attiva)' : ''}</b></p><p class="kv">CHAT: <b>salvate solo su questo dispositivo</b></p><p class="kv">CALENDARIO: <b>${cs.connected && cs.perms.read ? 'lettura consentita all’AI' : 'nessun accesso'}</b></p><p class="kv">CHIAVE API: <b>solo sul server (Worker), mai nell’app</b></p><button class="btn dng" id="sw2">Cancella tutti i dati</button>`, () => { g('sw2').onclick = wipe; });
}

// ---- calendario: stato connessione + permessi (cosa può leggere l'AI) ----
function calHTML() {
  const s = Calendar.state(), on = s.connected, ad = on && Calendar.adapter();
  if (!on) return '<p class="mut">Collega un calendario: l’AI vedrà solo ciò che consenti tu.</p><button class="btn" data-cal="mock">Collega calendario demo</button><button class="btn" data-cal="google">Google Calendar</button>';
  const sw = (k, t, soon) => `<div class="sw-row${soon ? ' soon' : ''}"><span>${t}${soon ? ' <em>PRESTO</em>' : ''}</span><label class="sw"><input type="checkbox" data-perm="${k}"${s.perms[k] ? ' checked' : ''}${soon ? ' disabled' : ''}><i></i></label></div>`;
  return `<p class="kv">CALENDARIO COLLEGATO: <b>${esc(ad.name)}</b></p><p class="kv">VISIBILITÀ AI: <b class="ok">${s.perms.read ? 'SOLA LETTURA' : 'NESSUNA'}</b></p><div class="evs mut">…</div>` +
    sw('read', 'L’AI può leggere gli eventi') + sw('write', 'L’AI può creare/modificare eventi', 1) + sw('remind', 'Promemoria automatici', 1) +
    '<p class="kv">CALENDARI VISIBILI ALL’AI</p>' + ad.calendars().map(c => `<div class="sw-row"><span>${esc(c.name)}</span><label class="sw"><input type="checkbox" data-cid="${c.id}"${s.cals[c.id] ? ' checked' : ''}><i></i></label></div>`).join('') + '<button class="btn dng" data-cal="off">Scollega</button>';
}
function calBind(root, redraw) {
  root.querySelectorAll('[data-cal]').forEach(b => b.onclick = async () => { try { b.dataset.cal === 'off' ? await Calendar.disconnect() : await Calendar.connect(b.dataset.cal); } catch (e) { alert(e.message); } redraw(); });
  root.querySelectorAll('[data-perm]').forEach(i => i.onchange = () => { Calendar.setPerm(i.dataset.perm, i.checked); redraw(); });
  root.querySelectorAll('[data-cid]').forEach(i => i.onchange = () => { Calendar.setCal(i.dataset.cid, i.checked); redraw(); });
  const ev = root.querySelector('.evs'); if (ev) Calendar.upcoming(4).then(l => ev.innerHTML = l.length ? l.map(x => `<div class="ev"><i></i>${esc(Calendar.fmt(x.start))} · ${esc(x.title)}</div>`).join('') : 'Nessun evento visibile all’AI.');
}
function calMount(el) { const draw = () => { el.innerHTML = calHTML(); calBind(el, draw); }; draw(); }
function calSheet() { sheet('Calendario e permessi', '<div id="cs"></div>', () => calMount(g('cs'))); }

// ---- Home HUD ----
function renderHome() {
  const chats = d.chats.filter(c => c.msgs.length).sort((a, b) => b.ts - a.ts), c = chats[0], u = c && c.msgs.filter(m => m.r === 'user').pop(), a = c && c.msgs.filter(m => m.r === 'ai').pop(), cu = cur();
  const T = (id, ic, t) => `<button data-tile="${id}"><svg viewBox="0 0 24 24">${ic}</svg><span>${t}</span></button>`;
  g('home').innerHTML = `<div class="c1"><div class="pn hh"><canvas id="hOrb" width="176" height="176"></canvas><div class="ht"><b>A.I. SYSTEM ONLINE</b><small>CORE STATUS: 100%</small><small class="ac">${esc(cu.n.toUpperCase())}</small></div>
    <div class="sel"><b>AVATAR / CORE CONFIG</b><div class="car">${A.map(x => `<button class="th${x.id === cu.id ? ' on' : ''}" data-av="${x.id}"><canvas width="112" height="112" data-th="${x.id}"></canvas></button>`).join('')}</div><button class="bar" data-go="lab">PERSONALIZZA AVATAR</button></div></div>
    <p class="vl">VOICE ASSISTANT: ACTIVE | MULTI-MODAL SYNC</p>
    <div class="pn"><div class="ph"><b>ULTIMA CONVERSAZIONE</b><small>${c ? 'RECENTE · ' + hm(c.ts) : '—'}</small></div>
      ${c ? `<div class="b user" style="max-width:100%;margin-bottom:6px">${esc(u ? u.t : '—')}</div><div class="b ai" style="max-width:100%">${esc(a ? a.t : '—')}</div>` : '<p class="mut">Nessuna chat ancora: parla o scrivi all’assistente.</p>'}
      <div class="play"><button class="pl" id="hPlay">▶</button>ASCOLTA L’ULTIMA RISPOSTA</div>
      <div class="acts"><button class="btn" id="hCont">CONTINUA CHAT</button><button class="btn" id="hHist">SFOGLIA CRONOLOGIA</button></div>
      <div class="strip">${chats.slice(0, 14).map(x => `<button class="cth" data-c="${x.id}"><b>${esc(x.title)}</b><small>${hm(x.ts)} · ${x.msgs.length} msg</small></button>`).join('')}</div></div></div><div class="c2">
    <div class="pn"><div class="ph"><b>CALENDAR SYNC &amp; PERMISSIONS</b></div><div id="hCal"></div></div>
    <div class="pn" id="hDesk"><div class="ph"><b>CROSS-PLATFORM &amp; DESKTOP LINK</b></div><p class="kv">DESKTOP CLIENT: <b>NON COLLEGATO</b></p>
      ${['Desktop mirror', 'Shared clipboard', 'External compute sync'].map(t => `<div class="sw-row soon"><span>${t} <em>PRESTO</em></span><label class="sw"><input type="checkbox" disabled><i></i></label></div>`).join('')}
      <button class="btn" data-tile="set">IMPOSTAZIONI E PREFERENZE</button><p class="mut" style="margin-top:6px">Su computer: barra spaziatrice = avvia/chiudi conversazione.</p></div>
    <div class="t6">${T('chats', '<path d="M4 5h16v11H9l-5 4z"/>', 'CHAT HISTORY')}${T('lab', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', 'AVATAR LAB')}${T('cal', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', 'CALENDAR')}${T('desk', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', 'DESKTOP SYNC')}${T('set', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', 'CORE CONFIG')}${T('sec', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z"/>', 'SECURITY')}</div></div>`;
  const h = g('home'); thumbs(h); drawThumb(g('hOrb'), cu.id, d.cfg.colors.listening); calMount(g('hCal'));
  h.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { d.cfg.avatar = b.dataset.av; S.save(); applyAvatar(); renderHome(); });
  h.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  h.querySelectorAll('[data-c]').forEach(b => b.onclick = () => openChat(b.dataset.c));
  h.querySelectorAll('[data-tile]').forEach(b => b.onclick = () => ({ chats: chatsSheet, lab: () => go('lab'), cal: calSheet, desk: () => g('hDesk').scrollIntoView({ behavior: 'smooth' }), set: setSheet, sec: secSheet })[b.dataset.tile]());
  g('hHist').onclick = chatsSheet; g('hCont').onclick = () => { if (c) { d.cur = c.id; S.save(); } go('chat'); Assistant.reset(); };
  g('hPlay').onclick = () => { if (a) { go('chat'); Assistant.speak(a.t); } };
}

// ---- Avatar Lab: 6 core, parametri live, rotazione 3D ----
function renderLab() {
  let sel = d.cfg.avatar; const p = d.cfg.params, sl = (k, t, mn, mx) => `<label>${t}<input type="range" data-p="${k}" min="${mn}" max="${mx}" step=".05" value="${p[k]}"></label>`;
  g('lab').innerHTML = `<div id="labbody"><h3 class="lt">AVATAR SELECTION MENU</h3><div class="grid6">${A.map((x, i) => `<button class="card6${x.id === sel ? ' on' : ''}${x.id === d.cfg.avatar ? ' act' : ''}" data-av="${x.id}"><small>AVATAR 0${i + 1}</small><canvas width="132" height="132" data-th="${x.id}"></canvas><b>${x.n}</b><em>${x.s}</em><span class="st">${x.id === d.cfg.avatar ? 'ACTIVE CORE' : 'STANDBY'}</span></button>`).join('')}</div>
    <div class="pn"><div class="ph"><b>CUSTOMIZE AVATAR PARAMETERS</b></div>${sl('density', 'Particle density', .3, 1)}${sl('freq', 'Frequency', .4, 2.2)}${sl('glow', 'Response glow', 0, 1.6)}
      <label>Color spectrum<input type="range" id="hue" class="spec" min="0" max="360" value="${d.cfg.hue == null ? 190 : d.cfg.hue}"></label>
      <label class="chk"><input type="checkbox" id="auto"${p.auto ? ' checked' : ''}> Auto-orbita 3D</label><label class="chk"><input type="checkbox" id="lite"${p.lite ? ' checked' : ''}> Modalità leggera (GPU deboli)</label></div>
    <div class="acts"><button class="btn pri" id="lOk">CONFIRM SELECTION</button><button class="btn" id="lTest">TEST VOICE SYNC</button><button class="btn" id="lRst">RESET 3D</button><button class="btn" id="lCal">CALIBRATE HUD</button></div>
    <details><summary>AVANZATE · NOME E COLORI PER STATO</summary><label>Nome<input id="fn" maxlength="20" value="${esc(d.cfg.name)}"></label>
      ${[['listening', 'Ascolto'], ['thinking', 'Sta cercando / pensa'], ['speaking', 'Parla']].map(([k, n]) => `<div class="row"><span>${n}</span><input type="color" data-k="${k}" value="${d.cfg.colors[k]}"></div>`).join('')}<button class="btn" id="fr">Ripristina colori</button></details></div>`;
  const L = g('lab'); thumbs(L);
  L.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { sel = b.dataset.av; Avatar.setKind(sel); L.querySelectorAll('.card6').forEach(x => x.classList.toggle('on', x.dataset.av === sel)); });
  L.querySelectorAll('[data-p]').forEach(i => i.oninput = () => { d.cfg.params[i.dataset.p] = +i.value; Avatar.setParams(d.cfg.params); S.save(); });
  g('auto').onchange = e => { d.cfg.params.auto = e.target.checked; Avatar.setParams(d.cfg.params); S.save(); };
  g('lite').onchange = e => { d.cfg.params.lite = e.target.checked; Avatar.setParams(d.cfg.params); S.save(); };
  g('hue').oninput = e => { const h = +e.target.value; d.cfg.hue = h; d.cfg.colors = { listening: hsl(h, 100, 55), thinking: hsl(h + 75, 100, 66), speaking: hsl(h - 150, 100, 58) }; Avatar.setColors({ ...d.cfg.colors }); S.save(); };
  g('lOk').onclick = () => { d.cfg.avatar = sel; S.save(); applyAvatar(); renderLab(); g('lOk').textContent = 'SALVATO ✓'; };
  g('lTest').onclick = () => Assistant.demo('speaking'); g('lRst').onclick = () => Avatar.resetRot(); g('lCal').onclick = () => insets(true);
  g('fn').oninput = e => { d.cfg.name = e.target.value || 'Assistente'; S.save(); g('inp').placeholder = 'Chiedi qualcosa a ' + d.cfg.name + '…'; };
  L.querySelectorAll('input[type=color]').forEach(i => i.oninput = () => { d.cfg.colors[i.dataset.k] = i.value; d.cfg.hue = null; S.save(); Avatar.setColors({ ...d.cfg.colors }); });
  g('fr').onclick = () => { d.cfg.colors = { ...S.DEF.colors }; d.cfg.hue = null; S.save(); Avatar.setColors({ ...d.cfg.colors }); renderLab(); };
}

// ---- gesti: orbita 3D (trascina), niente zoom, tastiera, scorciatoia spazio (solo computer) ----
const OR = g('orbit'); let od = null;
OR.addEventListener('pointerdown', e => { od = { x: e.clientX, y: e.clientY, id: e.pointerId }; OR.setPointerCapture(e.pointerId); });
OR.addEventListener('pointermove', e => { if (od && e.pointerId === od.id) { Avatar.rotate((e.clientX - od.x) * .009, (e.clientY - od.y) * .006); od.x = e.clientX; od.y = e.clientY; } });
['pointerup', 'pointercancel'].forEach(t => OR.addEventListener(t, () => { od = null; }));
g('rst').onclick = () => Avatar.resetRot();
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault()));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
let lt = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lt < 300 && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) e.preventDefault(); lt = n; }, { passive: false });
const vv = window.visualViewport;
if (vv) { const kb = () => { document.documentElement.style.setProperty('--kb', Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px'); if (document.activeElement && document.activeElement.id === 'inp') scrollTo(0, 0); }; vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
addEventListener('keydown', e => {
  if (!Assistant.DESK || e.code !== 'Space' || e.repeat || B.dataset.v !== 'chat' || g('sheet').classList.contains('on')) return;
  const t = e.target; if (t && (/INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName) || t.isContentEditable)) return;
  e.preventDefault(); Assistant.toggleConv();
});
addEventListener('resize', () => insets());

// ---- navigazione e form ----
g('homeBtn').onclick = () => go(B.dataset.v === 'home' ? 'chat' : 'home');
document.querySelectorAll('#nav [data-n]').forEach(b => b.onclick = () => ({ chat: () => go('chat'), lab: () => go('lab'), cal: calSheet, sys: setSheet })[b.dataset.n]());
g('coreBadge').onclick = () => go('lab'); g('gear').onclick = setSheet;
g('mic').onclick = () => { if (B.dataset.v !== 'chat') go('chat'); Assistant.toggleConv(); };
g('form').onsubmit = e => { e.preventDefault(); const i = g('inp'), t = i.value; i.value = ''; if (B.dataset.v !== 'chat') go('chat'); Assistant.send(t); };
setInterval(() => {   // telemetria HUD
  const v = B.dataset.v; if (v === 'home') return; const i = Avatar.info(), r = Avatar.getRot(), st = Avatar.getState();
  g('tHz').textContent = i.hz + ' Hz'; g('tRot').textContent = d.cfg.params.auto ? 'AUTO-ORBIT' : Math.abs(r.x) + Math.abs(r.y) > .06 ? 'MANUALE' : 'FISSO';
  const el = Assistant.conv ? Math.floor((Date.now() - Assistant.cT0) / 1000) : 0;
  g('tL').textContent = Assistant.conv ? `${String(el / 60 | 0).padStart(2, '0')}:${String(el % 60).padStart(2, '0')} / LIVE` : '00:00 / STANDBY';
  g('tR').textContent = { speaking: 'RISPONDE', thinking: 'ELABORA', listening: 'IN ASCOLTO' }[st] || 'STANDBY';
}, 500);

// ---- immagini a particelle (Wikipedia, nessuna chiave): si formano, si trascinano e l'AI può spostarle ----
const HOLO = g('holo'), HL = [], BCS = Array.from({ length: 216 }, (_, k) => `rgb(${(k / 36 | 0) * 51},${((k / 6 | 0) % 6) * 51},${(k % 6) * 51})`);
let hn = 0, hRaf = 0; const cl = (v, a, b) => Math.min(b, Math.max(a, v));
const PP = { centro: [.5, .5], sinistra: [.27, .5], destra: [.73, .5], alto: [.5, .27], basso: [.5, .73], 'alto-sinistra': [.27, .27], 'alto-destra': [.73, .27], 'basso-sinistra': [.27, .73], 'basso-destra': [.73, .73] };
const SZ = { piccola: .6, media: 1, grande: 1.4 };
const area = () => { const t = parseFloat(B.style.getPropertyValue('--ot')) || 90, b = parseFloat(B.style.getPropertyValue('--ob')) || 300; return { y: t, w: innerWidth, h: Math.max(120, innerHeight - b - t) }; };
function hPos(it, pos) { const k = String(pos || '').toLowerCase().trim(), f = PP[k] || PP.centro, A_ = area(); it.pos = PP[k] ? k : 'centro'; it.cx = f[0] * A_.w; it.cy = A_.y + f[1] * A_.h; }
function hPlace(it, anim) {
  const A_ = area(), base = Math.min(A_.w * .62, A_.h * .72, 380) * (HL.filter(x => !x.out).length > 1 ? .72 : 1) * it.k; let w = base, h = base / it.asp; if (h > A_.h * .85) { h = A_.h * .85; w = h * it.asp; }
  const el = it.el; el.style.transition = anim ? 'left .6s cubic-bezier(.2,.8,.2,1),top .6s cubic-bezier(.2,.8,.2,1),width .5s,height .5s' : 'none';
  el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.left = it.cx - w / 2 + 'px'; el.style.top = it.cy - h / 2 + 'px'; it.w = w;
}
function hRun() { if (!hRaf) hRaf = requestAnimationFrame(hLoop); }
function hLoop(now) {
  hRaf = 0; if (!HL.length) return; if (B.dataset.v !== 'chat') { hRaf = requestAnimationFrame(hLoop); return; }
  const t = now / 1000, scan = ((t * .45) % 1.4) - .2;
  for (const it of HL) {
    const c = it.ctx, tm = t - it.t0, to = it.out ? t - it.out : 0; if (it.out && to > 1.6) { it.dead = true; continue; }
    c.clearRect(0, 0, it.CW, it.CH); c.globalCompositeOperation = 'lighter'; const sf = Math.max(1.1, it.CW / it.w);
    for (let b = 0; b < 216; b++) { const s0 = it.bs[b], e0 = it.bs[b + 1]; if (e0 <= s0) continue; c.fillStyle = BCS[b];
      for (let j = s0; j < e0; j++) { const i = it.order[j]; let p = cl((tm - it.dl[i]) / 1.5, 0, 1); p = p * p * (3 - 2 * p); if (it.out) p *= 1 - cl((to - it.dl[i] * .3) / 1.1, 0, 1);
        const rem = 1 - p, an = rem * 4 * it.dir[i], cs = Math.cos(an), sn = Math.sin(an), tx = it.u[i] * it.CW, ty = it.v[i] * it.CH, rx = it.sx[i] - tx, ry = it.sy[i] - ty, sh = p > .99 ? 1 : 0;
        const s = it.sz[i] * sf * (1 + (Math.abs(it.v[i] - scan) < .04 ? 1.2 : 0));
        c.fillRect(tx + (rx * cs - ry * sn) * rem + sh * Math.sin(t * 1.4 + i) * .9, ty + (rx * sn + ry * cs) * rem + sh * Math.cos(t * 1.2 + i * 1.3) * .9, s, s); } }
  }
  let rm = false; for (let k = HL.length - 1; k >= 0; k--) if (HL[k].dead) { HL[k].el.remove(); HL.splice(k, 1); rm = true; }
  if (rm) { HL.forEach(x => hPlace(x, true)); B.classList.toggle('holo', HL.some(x => !x.out)); }
  if (HL.length) hRaf = requestAnimationFrame(hLoop);
}
async function wikiImg(q) { for (const lang of ['it', 'en']) { try {
  const j = await (await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=6&prop=pageimages&piprop=thumbnail&pithumbsize=700&format=json&origin=*`)).json();
  const p = Object.values((j.query || {}).pages || {}).filter(x => x.thumbnail).sort((a, b) => a.index - b.index)[0]; if (p) return p; } catch (e) {} } return null; }
async function holoAdd(q, pos, size) {
  const p = await wikiImg(q); if (!p) return; const im = new Image(); im.crossOrigin = 'anonymous';
  await new Promise(ok => { im.onload = ok; im.onerror = ok; im.src = p.thumbnail.source; }); if (!im.naturalWidth) return;
  const asp = cl(im.naturalWidth / im.naturalHeight, .45, 2.4), CW = 400, CH = Math.round(CW / asp), sw = 150, sh = Math.round(sw / asp), oc = document.createElement('canvas'); oc.width = sw; oc.height = sh;
  const og = oc.getContext('2d', { willReadFrequently: true }); og.drawImage(im, 0, 0, sw, sh); let px_; try { px_ = og.getImageData(0, 0, sw, sh).data; } catch (e) { return; }
  const N = Assistant.DESK ? 9000 : 4500, cdf = new Float32Array(sw * sh); let sum = 0;
  for (let i = 0; i < sw * sh; i++) { const l = (.2126 * px_[4 * i] + .7152 * px_[4 * i + 1] + .0722 * px_[4 * i + 2]) / 255; sum += (l * l * .8 + .06) * (px_[4 * i + 3] / 255); cdf[i] = sum; } if (!sum) return;
  const it = { n: ++hn, title: p.title, asp, CW, CH, k: SZ[(size || '').toLowerCase()] || 1, u: new Float32Array(N), v: new Float32Array(N), sx: new Float32Array(N), sy: new Float32Array(N), dl: new Float32Array(N), dir: new Float32Array(N), sz: new Float32Array(N), key: new Uint8Array(N), t0: performance.now() / 1000, out: 0 };
  const lv = n => Math.min(5, Math.round(n / 51));
  for (let k = 0; k < N; k++) { let lo = 0, hi = cdf.length - 1; const r = Math.random() * sum; while (lo < hi) { const m = (lo + hi) >> 1; cdf[m] < r ? lo = m + 1 : hi = m; }
    const R = px_[4 * lo] * .7 + 33, G = px_[4 * lo + 1] * .7 + 65, Bl = px_[4 * lo + 2] * .7 + 77, an = Math.random() * 6.283, rad = CW * (.7 + Math.random() * .9);
    it.u[k] = (lo % sw + Math.random()) / sw; it.v[k] = ((lo / sw | 0) + Math.random()) / sh; it.key[k] = lv(R) * 36 + lv(G) * 6 + lv(Bl); it.sz[k] = .9 + (R + G + Bl) / 765 * 1.4;
    it.sx[k] = CW / 2 + Math.cos(an) * rad; it.sy[k] = CH / 2 + Math.sin(an) * rad * .8; it.dl[k] = it.v[k] * .9 + Math.random() * .3; it.dir[k] = Math.random() < .5 ? -1 : 1; }
  it.bs = new Uint32Array(217); for (let k = 0; k < N; k++) it.bs[it.key[k] + 1]++; for (let b = 0; b < 216; b++) it.bs[b + 1] += it.bs[b];
  const fp = it.bs.slice(0, 216); it.order = new Uint32Array(N); for (let k = 0; k < N; k++) it.order[fp[it.key[k]]++] = k;
  it.el = document.createElement('div'); it.el.className = 'hitem'; it.el.innerHTML = `<canvas width="${CW}" height="${CH}"></canvas><small>${it.n} · ${esc(p.title.toUpperCase())}</small><button class="hx" aria-label="Chiudi">×</button><b class="cn a"></b><b class="cn b"></b><b class="cn c"></b><b class="cn d"></b>`;
  it.cv = it.el.querySelector('canvas'); it.ctx = it.cv.getContext('2d'); HOLO.appendChild(it.el);
  it.el.addEventListener('pointerdown', e => { if (e.target.closest('.hx')) return; it.drag = { dx: e.clientX - it.cx, dy: e.clientY - it.cy }; it.el.setPointerCapture(e.pointerId); });
  it.el.addEventListener('pointermove', e => { if (!it.drag) return; it.cx = cl(e.clientX - it.drag.dx, 20, innerWidth - 20); it.cy = cl(e.clientY - it.drag.dy, 60, innerHeight - 80); it.pos = 'libera'; hPlace(it, false); });
  ['pointerup', 'pointercancel'].forEach(t => it.el.addEventListener(t, () => { it.drag = null; })); it.el.querySelector('.hx').onclick = () => holoClose(String(it.n));
  const act = HL.filter(x => !x.out); if (!pos && act.length === 1 && act[0].pos === 'centro') { hPos(act[0], 'sinistra'); pos = 'destra'; }
  HL.push(it); hPos(it, pos); HL.forEach(x => hPlace(x, x !== it)); B.classList.add('holo'); hRun();
}
const holoGet = n => HL.find(x => x.n === n && !x.out) || [...HL].reverse().find(x => !x.out);
function holoClose(a) { const all = !a || /tutt|all/i.test(a), n = parseInt(a); HL.forEach(it => { if ((all || it.n === n) && !it.out) { it.out = performance.now() / 1000; it.el.style.transition = 'opacity 1.2s ease .3s'; it.el.style.opacity = '0'; } }); HL.filter(x => !x.out).forEach(x => hPlace(x, true)); B.classList.toggle('holo', HL.some(x => !x.out)); }
const COLORS = { rosso: 0, arancione: 25, ambra: 38, giallo: 52, verde: 130, turchese: 170, ciano: 190, azzurro: 200, blu: 225, viola: 270, magenta: 300, fucsia: 310, rosa: 330 };
function setHue(h) { d.cfg.hue = h; d.cfg.colors = { listening: hsl(h, 100, 55), thinking: hsl(h + 75, 100, 66), speaking: hsl(h - 150, 100, 58) }; Avatar.setColors({ ...d.cfg.colors }); S.save(); }
function runCmd({ c, a }) {   // l'AI controlla l'app con questi comandi
  const al = (a[0] || '').toLowerCase(), num = parseInt(a[0]), arg = isNaN(num) ? [0, a[0], a[1]] : [num, a[1], a[2]];
  if (c === 'IMG') holoAdd(a[0], a[1], a[2]);
  else if (c === 'MOVE') { const it = holoGet(arg[0]); if (it) { hPos(it, arg[1]); hPlace(it, true); } }
  else if (c === 'SIZE') { const it = holoGet(arg[0]); if (it) { it.k = SZ[String(arg[1]).toLowerCase()] || 1; hPlace(it, true); } }
  else if (c === 'CLOSE') holoClose(a[0]);
  else if (c === 'AVATAR') { const x = A.find(v => v.id === al || v.n.toLowerCase().includes(al)); if (x && al) { d.cfg.avatar = x.id; S.save(); applyAvatar(); } }
  else if (c === 'COLOR') { if (/original|predefin|default/.test(al)) { d.cfg.colors = { ...S.DEF.colors }; d.cfg.hue = null; Avatar.setColors({ ...d.cfg.colors }); S.save(); } else if (COLORS[al] != null) setHue(COLORS[al]); }
  else if (c === 'GO') go(['chat', 'home', 'lab'].includes(al) ? al : 'chat');
  else if (c === 'PANEL') { d.cfg.pcol = /nascond|chiud/.test(al); S.save(); applyPanel(); insets(); }
}
Assistant.uiState = () => 'Immagini aperte: ' + (HL.filter(x => !x.out).map(x => `${x.n}=${x.title} (${x.pos})`).join('; ') || 'nessuna') + '. Avatar attuale: ' + cur().n + '.';
addEventListener('resize', () => HL.forEach(x => { if (x.pos !== 'libera') hPos(x, x.pos); hPlace(x, false); }));
// ---- avvio: ogni apertura = chat nuova (le precedenti restano in cronologia) ----
d.cur = null; S.save();
Assistant.onMsg = renderMsgs; Assistant.onCmds = l => l.forEach(runCmd);
Assistant.onMode = m => { B.dataset.m = m; $('#modeTxt').textContent = B.dataset.v === 'lab' ? 'ANTEPRIMA // 3D' : m === 'voice' ? 'LIVE SESSION // VOICE MODE' : 'LIVE SESSION // CHAT MODE'; insets(); renderMsgs(true); };
applyAvatar(); applyPanel(); $('#title').textContent = d.cfg.name.toUpperCase() + ' // LINKED'; g('inp').placeholder = 'Chiedi qualcosa a ' + d.cfg.name + '…';
Avatar.init(window.REF_DATA || 'assets/reference.png').then(() => { go('chat'); insets(true); Assistant.reset(); Assistant.wakeStart(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); }); }   // nuova versione = ricarica da sola
Assistant.initVoice();
})();
