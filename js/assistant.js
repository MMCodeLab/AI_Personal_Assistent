(() => {
const DEF = { name: 'Assistente', voice: '', wake: 'ehi assistente', barge: false, wakeOn: false, about: '', persona: '', memOn: true, avatar: 'humanoid', hue: null, pcol: false, params: { density: 1, freq: 1, glow: 1, auto: true, lite: !!(navigator.deviceMemory && navigator.deviceMemory <= 3) }, colors: { listening: '#00d0ff', thinking: '#a070ff', speaking: '#ffb040' } };
let d = null; try { d = JSON.parse(localStorage.getItem('jv')); } catch (e) {}
d = d || {}; d.chats = d.chats || []; d.fb = d.fb || [];
d.cfg = { ...DEF, ...(d.cfg || {}), colors: { ...DEF.colors, ...((d.cfg || {}).colors || {}) }, params: { ...DEF.params, ...((d.cfg || {}).params || {}) } };
const save = () => { try { localStorage.setItem('jv', JSON.stringify(d)); } catch (e) {} };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const $ = s => document.querySelector(s);
const Store = { d, save, DEF,
  cur() { let c = d.chats.find(c => c.id === d.cur); if (!c) { c = { id: uid(), title: 'Nuova chat', ts: Date.now(), msgs: [] }; d.chats.unshift(c); d.cur = c.id; save(); } return c; },
  newChat() { d.cur = null; save(); },
  add(r, t) { const c = this.cur(); c.msgs.push({ r, t, ts: Date.now() }); if (r === 'user' && c.msgs.filter(m => m.r === 'user').length === 1) c.title = t.slice(0, 40); c.ts = Date.now(); save(); },
  last() { return d.chats.slice().sort((a, b) => b.ts - a.ts).find(c => c.msgs.length) || null; },
  memory() { return d.chats.filter(c => c.id !== d.cur && c.msgs.length).sort((a, b) => b.ts - a.ts).slice(0, 6).map(c => { const u = c.msgs.find(m => m.r === 'user'); return (u ? u.t : c.title).slice(0, 70); }).join(' | '); } };   // temi delle chat passate
const TXT = { listening: 'Attivo e in ascolto', thinking: 'Sto pensando…', speaking: 'Sto parlando…', idle: 'In pausa' };
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const DESK = matchMedia('(hover:hover) and (pointer:fine)').matches;
const FULL = DESK && !IOS;            // solo su computer: microfono aperto anche mentre parla (interruzione a voce)
const TTS = 'speechSynthesis' in window;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const STOP = /\b(fermati|ferma|stop|basta|zitto|zitta|silenzio|aspetta|un attimo)\b/;
const STOPONLY = /^(ok\s+|va bene\s+)?(fermati|ferma|stop|basta|zitto|zitta|silenzio|aspetta|un attimo)[\s.!]*$/;
const words = s => s.toLowerCase().replace(/[^a-zàèéìòù0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const lev = (a, b) => { const m = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i-1][j] + 1, m[i][j-1] + 1, m[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1)); return m[a.length][b.length]; };
const NOPERM = 'Permesso al microfono negato. Controllalo nelle impostazioni del browser (su iPhone anche Siri e Dettatura devono essere attivi).';
const ERR = { 'not-allowed': NOPERM, 'service-not-allowed': NOPERM, 'audio-capture': 'Non trovo il microfono.', 'network': 'Il riconoscimento vocale ha bisogno di internet.', 'language-not-supported': 'Lingua non supportata dal riconoscimento vocale.' };

const Assistant = {
  DESK, FULL, conv: false, micOn: false, sid: 0, rid: 0, sayW: new Set(), sayEnd: 0,
  dup() { return FULL && !!d.cfg.barge; },   // interruzione a voce: spenta di default (con le casse sente la sua stessa voce)
  status(s) { $('#status span').textContent = TXT[s || Avatar.getState()] || TXT.listening; },
  caption(t, live) {
    const el = $('#caption'); if (!el) return; clearTimeout(this.ct);
    const show = () => { el.textContent = (t || '').slice(-90); el.classList.remove('fade-up'); };
    if (!live && el.textContent.trim() && el.textContent !== t) { el.classList.add('fade-up'); this.ct = setTimeout(show, 750); } else show();
  },
  reset() { const c = d.chats.find(c => c.id === d.cur); this.caption(c && c.msgs.length ? '' : 'Come posso aiutarti oggi?', true); this.status(); this.onMsg && this.onMsg(true); },
  toListening() { Avatar.setState('listening'); this.status('listening'); },
  idle() { Avatar.setState('listening'); Avatar.setLevel(0); this.status('listening'); clearTimeout(this.rt); this.rt = setTimeout(() => this.rest(), 4000); },
  rest() { const i = $('#inp'); if (this.conv || this.micOn || document.body.dataset.v === 'lab' || (document.activeElement === i && i.value)) { this.rt = setTimeout(() => this.rest(), 4000); return; } Avatar.setState('idle'); this.status('idle'); },

  // ---------- voce: UNA sola voce, scelta una volta e bloccata ----------
  voiceScore(v) { const n = v.name.toLowerCase(); if (!v.lang.toLowerCase().startsWith('it')) return -1; let s = 0;
    if (/elsa/.test(n)) s += 200; else if (/cosimo/.test(n)) s += 150;
    if (/natural|neural|online/.test(n)) s += 50; if (/google/.test(n)) s += 30; if (/premium|enhanced|migliorata/.test(n)) s += 25;
    if (/isabella|diego|alice|federica|luca|paola/.test(n)) s += 10; if (v.localService === false) s += 5; return s; },
  voice() {
    if (this._v) return this._v; if (!TTS) return null;
    const vs = speechSynthesis.getVoices(); if (!vs.length) return null;
    let v = d.cfg.voice && vs.find(x => x.voiceURI === d.cfg.voice);
    if (!v) { v = vs.filter(x => this.voiceScore(x) >= 0).sort((a, b) => this.voiceScore(b) - this.voiceScore(a))[0]; if (v) { d.cfg.voice = v.voiceURI; save(); } }
    return this._v = v || null;
  },
  initVoice() {   // aspetta che l'elenco delle voci sia completo, poi sceglie e blocca
    if (!TTS) return Promise.resolve(null);
    return this.vp || (this.vp = new Promise(res => { let tm; const done = () => { speechSynthesis.removeEventListener('voiceschanged', on); res(this.voice()); };
      const on = () => { clearTimeout(tm); tm = setTimeout(done, 500); };
      speechSynthesis.addEventListener('voiceschanged', on); tm = setTimeout(done, speechSynthesis.getVoices().length ? 400 : 2500); }));
  },
  unlock() { if (this.unl || !TTS) return; this.unl = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} },   // iOS: la prima voce va avviata da un tocco
  stopSpeaking() { this.sid++; this.sayEnd = Date.now(); try { speechSynthesis.cancel(); } catch (e) {} clearInterval(this.anim); Avatar.setLevel(0); this.say = ''; },
  async speak(text) {
    if (!text) return; this.wakeStop(); const sid = ++this.sid; try { speechSynthesis.cancel(); } catch (e) {}
    this.say = text; this.sayW = new Set(words(text)); this.lastAct = Date.now();
    if (TTS) await this.initVoice(); if (sid !== this.sid) return;
    clearTimeout(this.rt); Avatar.setState('speaking'); this.status('speaking'); Avatar.setLevel(.6); this.spStart = Date.now();
    clearInterval(this.anim); this.anim = setInterval(() => Avatar.setLevel(.35 + Math.random() * .5), 120);
    const end = () => { if (sid !== this.sid) return; clearInterval(this.anim); Avatar.setLevel(0); this.say = ''; this.after(); };
    if (!TTS) return void setTimeout(end, Math.min(6000, text.length * 55));
    const u = new SpeechSynthesisUtterance(text); u.lang = 'it-IT'; u.rate = 1; u.pitch = 1; const v = this.voice(); if (v) u.voice = v;
    u.onend = end; u.onerror = end; setTimeout(() => { if (sid === this.sid) speechSynthesis.speak(u); }, 80);
  },
  after() { this.sayEnd = Date.now(); if (this.conv) { this.toListening(); if (!this.rec) setTimeout(() => this.conv && Avatar.getState() === 'listening' && this.startRec(), this.dup() ? 0 : 700); } else { this.idle(); setTimeout(() => this.wakeStart(), 800); } },   // fine del parlato: riascolta dopo una pausa (niente eco)

  // ---------- AI ----------
  async send(text) {
    text = (text || '').trim(); if (!text) return;
    this.unlock(); this.stopSpeaking(); if (this.ctl) { this.ctl.cancelled = true; this.ctl.abort(); }
    clearTimeout(this.rt); this.lastAct = Date.now(); this.cmds = []; Store.add('user', text); this.caption('', true); this.onMsg && this.onMsg(); Avatar.setState('thinking'); this.status('thinking');
    if (this.rec && !this.dup()) { try { this.rec.stop(); } catch (e) {} }   // telefoni: il microfono riparte quando ha finito di parlare
    const my = ++this.rid, hist = Store.cur().msgs.map(m => ({ role: m.r === 'ai' ? 'assistant' : 'user', content: m.t }));
    const reply = await this.think(hist); if (reply == null || my !== this.rid) return;
    Store.add('ai', reply); this.onMsg && this.onMsg(); if (this.cmds && this.cmds.length) { const l = this.cmds; this.cmds = []; this.onCmds && this.onCmds(l); } this.speak(reply);
  },
  async think(hist) {
    const url = (window.JARVIS || {}).WORKER_URL;
    if (!url) return 'Manca l’indirizzo del Worker: incollalo nel file js/config.js.';
    const context = window.Calendar ? await window.Calendar.aiContext() : '';   // solo se i permessi del calendario lo consentono
    const ctl = this.ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: d.cfg.name, context, about: d.cfg.about, persona: d.cfg.persona, recent: d.cfg.memOn ? Store.memory() : '', ui: this.uiState ? this.uiState() : '', messages: hist.slice(-20) }), signal: ctl.signal });
      clearTimeout(to); const j = await r.json();
      if (!r.ok || !j.reply) throw new Error(j.error || r.status);
      let txt = String(j.reply); this.cmds = [];
      txt = txt.replace(/\[(IMG|MOVE|SIZE|CLOSE|AVATAR|COLOR|GO|PANEL)\s*:?\s*([^\]]*)\]/gi, (m, c, a) => { this.cmds.push({ c: c.toUpperCase(), a: a.split('|').map(x => x.trim()) }); return ''; });   // comandi dell'AI per controllare l'app
      return txt.replace(/[*_`#>~]/g, '').trim();
    } catch (e) { clearTimeout(to); if (ctl.cancelled) return null; console.error(e); return 'Non riesco a raggiungere il mio cervello AI in questo momento. Riprova tra poco.'; }
  },

  // ---------- conversazione continua ----------
  toggleConv() {
    if (this.conv && Avatar.getState() === 'speaking' && !this.dup()) { this.stopSpeaking(); this.toListening(); this.startRec(); return; }   // telefono: un tocco lo interrompe
    this.conv ? this.stopConv() : this.startConv();
  },
  startConv() {
    if (!SR) { this.caption('Il riconoscimento vocale non è disponibile qui. Prova ad aprire l’app in Safari o Chrome (non dalla schermata Home).'); return; }
    this.unlock(); clearTimeout(this.rt); this.cT0 = Date.now(); this.conv = true; this.micOn = true; this.lastAct = Date.now(); this.fast = 0; this.okOnce = false;
    $('#mic').classList.add('on'); this.wakeStop(); this.onMode && this.onMode('voice'); this.toListening(); this.caption('Ti ascolto…');
    this.wd = setInterval(() => { if (this.conv && Avatar.getState() === 'listening' && Date.now() - this.lastAct > 90000) this.stopConv('Conversazione chiusa per inattività.'); }, 5000);
    if (FULL) this.tap().then(() => this.conv && this.startRec()); else { this.startRec(); this.tick(); }
  },
  stopConv(msg) {
    const was = this.conv; this.conv = false; this.micOn = false; clearInterval(this.wd); clearInterval(this.tk);
    if (this.rec) { const r = this.rec; this.rec = null; try { r.stop(); } catch (e) {} }
    $('#mic').classList.remove('on'); Avatar.setWave(null); if (!was) return;
    this.onMode && this.onMode('chat'); setTimeout(() => this.wakeStart(), 1000);
    this.stopSpeaking(); if (this.ctl) { this.ctl.cancelled = true; this.ctl.abort(); } this.rid++;
    this.idle(); if (msg) this.caption(msg);
  },
  leave() { this.stopConv(); this.stopSpeaking(); this.wakeStop(); },
  startRec() {
    if (this.rec || !this.conv) return; const r = new SR(); this.rec = r; this.t0 = Date.now();
    r.lang = 'it-IT'; r.interimResults = true; r.continuous = FULL; r.maxAlternatives = 1;
    r.onstart = () => { this.okOnce = true; };
    r.onspeechstart = r.onsoundstart = () => { this.lastIn = Date.now(); };
    r.onresult = e => this.onRes(e);
    r.onerror = e => this.onErr(e);
    r.onend = () => {
      if (this.rec === r) this.rec = null; if (!this.conv) return;
      if (!this.dup() && Avatar.getState() !== 'listening') return;          // telefono: riparte da solo a fine risposta
      this.fast = Date.now() - this.t0 < 700 ? this.fast + 1 : 0;
      if (this.fast > 6) return this.stopConv('Il microfono si ferma subito: riprova con il tasto.');
      setTimeout(() => this.conv && !this.rec && (this.dup() || Avatar.getState() === 'listening') && this.startRec(), 250);
    };
    try { r.start(); } catch (e) { this.rec = null; this.stopConv('Non riesco ad avviare il microfono: tocca di nuovo il tasto.'); }
  },
  onErr(e) {
    const c = e.error; if (c === 'no-speech' || c === 'aborted') return;
    if (c === 'network' && (this.nerr = (this.nerr || 0) + 1) < 3) return;
    if ((c === 'not-allowed' || c === 'service-not-allowed') && this.okOnce) return this.stopConv('Tocca il microfono per continuare a parlare.');   // iPhone: il riavvio automatico richiede un tocco
    this.stopConv(ERR[c] || 'Errore del microfono: ' + c);
  },
  onRes(e) {
    let interim = '', fin = '';
    for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; e.results[i].isFinal ? fin += t : interim += t; }
    const text = (fin || interim).trim(); if (!text) return;
    if (Date.now() - this.sayEnd < 5000 && Avatar.getState() !== 'speaking' && this.isEcho(text)) return;   // eco della sua voce: ignorato
    this.lastIn = this.lastAct = Date.now();
    if (Avatar.getState() === 'speaking') {                        // interruzione a voce (solo computer)
      const fresh = words(text).filter(w => !this.sayW.has(w)).length;   // parole che non sono l'eco della sua voce
      if (Date.now() - this.spStart < 700 || (!STOP.test(text.toLowerCase()) && fresh < 3)) return;
      this.stopSpeaking(); this.toListening();
    }
    if (!fin) { this.caption(text + '…', true); return; }          // sottotitolo in diretta
    if (STOPONLY.test(fin.toLowerCase().trim())) { this.caption('Ok.', true); return; }
    this.send(fin.trim());
  },
  tick() {   // linea sonora simulata quando non si può leggere il microfono (telefoni)
    clearInterval(this.tk); this.tk = setInterval(() => {
      if (!(Date.now() - (this.lastIn || 0) < 700 && Avatar.getState() === 'listening')) return Avatar.setWave(null);
      const t = performance.now() / 1000, L = .45 + Math.random() * .5, a = new Float32Array(96);
      for (let i = 0; i < 96; i++) a[i] = L * Math.sin(i * .9 + t * 24 + Math.sin(i * 2.3 + t * 7) * 2) * (.5 + .5 * Math.sin(t * 9 + i * .4));
      Avatar.setWave(a); }, 60);
  },
  async tap() {   // microfono aperto una sola volta e riusato (solo computer): la linea sonora segue la tua voce
    try {
      if (!this.an) { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); this.ms = s; this.ac = new (window.AudioContext || window.webkitAudioContext)();
        this.an = this.ac.createAnalyser(); this.an.fftSize = 1024; this.ac.createMediaStreamSource(s).connect(this.an); this.buf = new Uint8Array(1024); this.arr = new Float32Array(1024); }
      this.ms.getTracks().forEach(t => t.enabled = true); if (this.ac.state === 'suspended') this.ac.resume();
      const an = this.an, buf = this.buf, arr = this.arr;
      const loop = () => { if (!this.micOn) { this.ms.getTracks().forEach(t => t.enabled = false); Avatar.setWave(null); return; }
        an.getByteTimeDomainData(buf); let e = 0; for (let i = 0; i < buf.length; i++) { arr[i] = (buf[i] - 128) / 128; e += arr[i] * arr[i]; }
        const g = Math.sqrt(e / buf.length) < .02 ? 0 : 3; for (let i = 0; i < arr.length; i++) arr[i] = Math.max(-1, Math.min(1, arr[i] * g));
        Avatar.setWave(arr); requestAnimationFrame(loop); }; loop();
    } catch (e) {}
  },
  isEcho(text) { const w = words(text); if (!w.length || !this.sayW.size) return false; const hit = w.filter(x => this.sayW.has(x)).length; return hit / w.length >= (w.length <= 2 ? 1 : .6); },   // ha sentito la sua stessa voce?
  nameTokens() { return [...new Set([d.cfg.name, ...String(d.cfg.wake || '').split(',')].flatMap(s => words(s)).filter(w => !['ehi', 'hey', 'ei', 'ok', 'okay'].includes(w)))]; },
  heard(text) { const w = words(text), tk = this.nameTokens();   // c'è il suo nome? restituisce il resto della frase
    for (let i = 0; i < w.length; i++) if (tk.some(t => lev(w[i], t) <= (t.length >= 6 ? 2 : t.length >= 4 ? 1 : 0))) return w.slice(i + 1).join(' '); return null; },
  wakeStart() {   // chiamata a voce: solo computer, a pagina aperta
    if (!SR || !DESK || !d.cfg.wakeOn || this.conv || this.wrec || document.hidden || document.body.dataset.v !== 'chat' || ['speaking', 'thinking'].includes(Avatar.getState())) return;
    const r = new SR(); this.wrec = r; r.lang = 'it-IT'; r.continuous = true; r.interimResults = true;
    r.onresult = e => {
      if (this.conv || Avatar.getState() === 'speaking') return;
      let t = ''; for (let i = e.resultIndex; i < e.results.length; i++) t += e.results[i][0].transcript;
      if (Date.now() - this.sayEnd < 3000 && this.isEcho(t)) return;
      const rem = this.heard(t); if (rem == null) return;
      this.wtxt = rem; Avatar.setState('listening'); this.status('listening');
      if (!this.wt) this.wt = setTimeout(() => this.wakeFire(), 1300);
      if (e.results[e.results.length - 1].isFinal) this.wakeFire();
    };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { d.cfg.wakeOn = false; save(); this.wakeStop(); this.caption(NOPERM); } };
    r.onend = () => { if (this.wrec === r) this.wrec = null; setTimeout(() => this.wakeStart(), 400); };
    try { r.start(); } catch (e) { this.wrec = null; }
  },
  wakeStop() { clearTimeout(this.wt); this.wt = 0; if (this.wrec) { const r = this.wrec; this.wrec = null; r.onend = null; try { r.stop(); } catch (e) {} } },
  wakeFire() { clearTimeout(this.wt); this.wt = 0; const rem = (this.wtxt || '').trim(); this.wtxt = ''; this.wakeStop(); if (this.conv) return; this.startConv(); if (words(rem).length >= 2) this.send(rem); },
  demo(s) { if (s === 'speaking') return this.speak('Questa è una prova della mia voce, per vedere come vibra il volto.');
    if (s === 'idle') { Avatar.setState('idle'); return; }
    clearTimeout(this.rt); Avatar.setState(s); this.status(s); setTimeout(() => this.idle(), 5000); }
};
document.addEventListener('visibilitychange', () => document.hidden ? Assistant.wakeStop() : Assistant.wakeStart());
window.Store = Store; window.Assistant = Assistant;
})();
