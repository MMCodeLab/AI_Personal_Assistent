(() => {
const $ = s => document.querySelector(s), g = id => document.getElementById(id), S = Store, d = S.d, B = document.body;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function insets() { const dk = $('#dock').getBoundingClientRect(); Avatar.setInsets({ top: $('#top').offsetHeight, bottom: innerHeight - dk.top + 44 }); }
function go(v) {
  B.dataset.v = v; if (v !== 'chat') Assistant.leave(); Avatar.run(v === 'chat'); $('#title').textContent = v === 'chat' ? d.cfg.name.toUpperCase() : 'HOME';
  if (v === 'chat') { Assistant.status(); insets(); } else { $('#status span').textContent = 'Benvenuto'; renderHome(); }
}
function renderHome() {
  const c = S.last(), m = c ? c.msgs.slice(-8) : [];
  const col = r => m.filter(x => x.r === r).slice(-4).map(x => `<div class="b ${r}">${esc(x.t)}</div>`).join('') || '<p class="mut">—</p>';
  g('last').innerHTML = c ? `<div class="lh"><span>Ultima chat · ${esc(c.title)}</span><span>${new Date(c.ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</span></div><div class="col"><h4>Tu</h4>${col('user')}</div><div class="col"><h4>${esc(d.cfg.name)}</h4>${col('ai')}</div>` : '<p class="mut">Nessuna chat ancora. Scrivi o parla con l’assistente!</p>';
  g('last').onclick = () => c && openChat(c.id);
  g('nchat').textContent = d.chats.filter(c => c.msgs.length).length + ' chat'; g('tAv').style.backgroundImage = `url(${window.REF_DATA})`;
}
function sheet(title, html, bind) { g('sp').innerHTML = `<div class="sh"><h3>${title}</h3><button class="ib" id="sx">×</button></div>${html}`; g('sheet').classList.add('on'); g('sx').onclick = close; bind && bind(g('sp')); }
function close() { g('sheet').classList.remove('on'); }
g('sheet').onclick = e => { if (e.target.id === 'sheet') close(); };

function avatarSheet() {
  const c = d.cfg.colors, L = { listening: 'Ascolto', thinking: 'Sta cercando / pensa', speaking: 'Parla' };
  sheet('Avatar', `<label>Nome<input id="fn" maxlength="20" value="${esc(d.cfg.name)}"></label>` +
    Object.keys(L).map(k => `<div class="row"><span>${L[k]}</span><input type="color" data-k="${k}" value="${c[k]}"><button class="btn" data-t="${k}">Prova</button></div>`).join('') +
    '<button class="btn" id="fr">Ripristina colori</button>', p => {
    g('fn').oninput = e => { d.cfg.name = e.target.value || 'Jarvis'; S.save(); };
    p.querySelectorAll('input[type=color]').forEach(i => i.oninput = () => { d.cfg.colors[i.dataset.k] = i.value; S.save(); Avatar.setColors({ ...d.cfg.colors }); });
    p.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { close(); go('chat'); Assistant.demo(b.dataset.t); });
    g('fr').onclick = () => { d.cfg.colors = { ...S.DEF.colors }; S.save(); Avatar.setColors({ ...d.cfg.colors }); avatarSheet(); };
  });
}
function chatsSheet() {
  const l = d.chats.filter(c => c.msgs.length).sort((a, b) => b.ts - a.ts);
  sheet('Chat', '<button class="btn" id="nc">+ Nuova chat</button>' + (l.map(c => `<button class="item" data-id="${c.id}"><b>${esc(c.title)}</b><small>${new Date(c.ts).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })} · ${c.msgs.length} messaggi</small></button>`).join('') || '<p class="mut">Nessuna chat salvata.</p>'), p => {
    g('nc').onclick = () => { S.newChat(); close(); go('chat'); Assistant.reset(); }; p.querySelectorAll('.item').forEach(b => b.onclick = () => openChat(b.dataset.id)); });
}
function openChat(id) {
  const c = d.chats.find(x => x.id === id); if (!c) return;
  sheet(esc(c.title), c.msgs.map(m => `<div class="b ${m.r}">${esc(m.t)}</div>`).join('') + '<div class="row"><button class="btn" id="co">Continua questa chat</button><button class="btn dng" id="cd">Elimina</button></div>', () => {
    g('co').onclick = () => { d.cur = id; S.save(); close(); go('chat'); Assistant.reset(); };
    g('cd').onclick = () => { d.chats = d.chats.filter(x => x.id !== id); if (d.cur === id) d.cur = null; S.save(); renderHome(); chatsSheet(); }; });
}
function calSheet() { sheet('Calendario', '<p class="mut">Qui vedrai gli impegni della giornata quando collegheremo il calendario.</p><button class="btn" disabled>Collega calendario (presto)</button>'); }
function setSheet() {
  sheet('Impostazioni', `<label>Parola di attivazione<input id="wk" value="${esc(d.cfg.wake)}"></label><p class="mut">Prova gli stati dell’avatar</p><div>` +
    [['listening', 'Ascolto'], ['thinking', 'Pensa'], ['speaking', 'Parla'], ['idle', 'Disperdi']].map(([k, n]) => `<button class="btn" data-t="${k}">${n}</button>`).join('') +
    `</div><label style="margin-top:14px">Feedback<textarea id="fb" rows="3" placeholder="Cosa miglioreresti?"></textarea></label><button class="btn" id="fs">Invia feedback</button><button class="btn dng" id="fx">Cancella tutti i dati</button>`, p => {
    g('wk').oninput = e => { d.cfg.wake = e.target.value; S.save(); };
    p.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { close(); go('chat'); Assistant.demo(b.dataset.t); });
    g('fs').onclick = () => { const t = g('fb').value.trim(); if (!t) return; d.fb.push({ t, ts: Date.now() }); S.save(); g('fb').value = ''; g('fs').textContent = 'Grazie! Salvato'; };
    g('fx').onclick = () => { if (confirm('Cancellare chat, impostazioni e feedback?')) { localStorage.removeItem('jv'); location.reload(); } }; });
}
document.querySelectorAll('.tile').forEach(t => t.onclick = () => ({ avatar: avatarSheet, chats: chatsSheet, cal: calSheet, set: setSheet })[t.dataset.k]());
g('homeBtn').onclick = () => go(B.dataset.v === 'chat' ? 'home' : 'chat');
g('form').onsubmit = e => { e.preventDefault(); const i = g('inp'), t = i.value; i.value = ''; Assistant.send(t); };
g('mic').onclick = () => Assistant.toggleConv();
addEventListener('resize', () => B.dataset.v === 'chat' && insets());
Avatar.setColors({ ...d.cfg.colors }); $('#title').textContent = d.cfg.name.toUpperCase();
Avatar.init(window.REF_DATA || 'assets/reference.png').then(() => { insets(); Assistant.reset(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
// ---- telefono: niente zoom, tastiera, scorciatoia spazio (solo computer) ----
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
Assistant.initVoice();
})();
