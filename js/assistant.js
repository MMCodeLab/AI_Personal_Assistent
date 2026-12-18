(() => {
const DEF = { name: 'Jarvis', voice: '', wake: 'ehi jarvis', colors: { listening: '#00d0ff', thinking: '#a070ff', speaking: '#ffb040' } };
let d = null; try { d = JSON.parse(localStorage.getItem('jv')); } catch (e) {}
d = d || {}; d.chats = d.chats || []; d.fb = d.fb || [];
d.cfg = { ...DEF, ...(d.cfg || {}), colors: { ...DEF.colors, ...((d.cfg || {}).colors || {}) } };
const save = () => { try { localStorage.setItem('jv', JSON.stringify(d)); } catch (e) {} };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
const Store = { d, save, DEF,
  cur() { let c = d.chats.find(c => c.id === d.cur); if (!c) { c = { id: uid(), title: 'Nuova chat', ts: Date.now(), msgs: [] }; d.chats.unshift(c); d.cur = c.id; save(); } return c; },
  newChat() { d.cur = null; save(); },
  add(r, t) { const c = this.cur(); c.msgs.push({ r, t, ts: Date.now() }); if (r === 'user' && c.msgs.filter(m => m.r === 'user').length === 1) c.title = t.slice(0, 40); c.ts = Date.now(); save(); },
  last() { return d.chats.slice().sort((a, b) => b.ts - a.ts).find(c => c.msgs.length) || null; } };
const TXT = { listening: 'Attivo e in ascolto', thinking: 'Sto pensando…', speaking: 'Sto parlando…', idle: 'In pausa' };
let sim = null;
const Assistant = {
  status(s) { $('#status span').textContent = TXT[s || Avatar.getState()] || TXT.listening; },
 caption(t) {
  const el = $('#caption');
  if (!el) return;

  // Se c’è già testo visibile → fai partire l’animazione di uscita
  if (el.textContent.trim() && !el.classList.contains('fade-up')) {
    el.classList.add('fade-up');

    setTimeout(() => {
      el.classList.remove('fade-up');
      el.textContent = t || '';
      // Forza il reflow e poi mostra il nuovo testo
      void el.offsetWidth;
      el.style.opacity = '1';
      el.style.transform = 'translateX(-50%) translateY(0)';
    }, 750);
  } else {
    // Primo testo o già vuoto
    el.classList.remove('fade-up');
    el.textContent = t || '';
    el.style.opacity = '1';
    el.style.transform = 'translateX(-50%) translateY(0)';
  }
},
  reset() { const c = d.chats.find(c => c.id === d.cur), a = c && c.msgs.filter(m => m.r === 'ai').pop(); this.caption(a ? a.t : 'Come posso aiutarti oggi?'); this.status(); },
  idle() { Avatar.setState('listening'); Avatar.setLevel(0); this.status('listening'); clearTimeout(this.rt); this.rt = setTimeout(() => this.rest(), 4000); },
  rest() { const i = $('#inp'); if (this.micOn || (document.activeElement === i && i.value)) { this.rt = setTimeout(() => this.rest(), 4000); return; } Avatar.setState('idle'); this.status('idle'); },
  async send(text) {
    text = (text || '').trim(); if (!text) return;
    speechSynthesis.cancel();          // zittisce Jarvis immediatamente
    clearTimeout(this.rt); Store.add('user', text); this.caption(text); Avatar.setState('thinking'); this.status('thinking');
    const hist = Store.cur().msgs.map(m => ({ role: m.r === 'ai' ? 'assistant' : 'user', content: m.t }));   // cronologia pronta per il backend
    const reply = await this.think(hist);
    Store.add('ai', reply); this.caption(reply); this.speak(reply);
  },
    async think(hist) {
    const url = (window.JARVIS || {}).WORKER_URL;
    if (!url) return 'Manca l’indirizzo del Worker: incollalo nel file js/config.js.';
    try {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 25000);
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: d.cfg.name, messages: hist.slice(-20) }), signal: ac.signal });
      clearTimeout(to); const j = await r.json();
      if (!r.ok || !j.reply) throw new Error(j.error || r.status);
      return String(j.reply).replace(/[*_`#>~]/g, '').trim();
    } catch (e) { console.error(e); return 'Non riesco a raggiungere il mio cervello AI in questo momento. Riprova tra poco.'; }
  },

  speak(text) {
  if (!text) return;

  // Ferma qualsiasi parlato precedente
  speechSynthesis.cancel();

  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'it-IT';
  u.rate = 1.0;
  u.pitch = 1.0;
  u.volume = 1;

  // Prova a prendere la migliore voce italiana
  const v = this.bestVoice();
  if (v) u.voice = v;

  // Stato "parlando"
  clearTimeout(this.rt);
  Avatar.setState('speaking');
  this.status('speaking');
  Avatar.setLevel(0.6);

  // Animazione leggera mentre parla
  let anim = setInterval(() => {
    if (Avatar.getState() !== 'speaking') {
      clearInterval(anim);
      return;
    }
    Avatar.setLevel(0.35 + Math.random() * 0.5);
  }, 120);

  u.onend = () => {
    clearInterval(anim);
    Avatar.setLevel(0);
    this.idle();           // torna in ascolto solo quando ha FINITO di parlare
  };

  u.onerror = (e) => {
    console.warn('Errore voce:', e);
    clearInterval(anim);
    Avatar.setLevel(0);
    this.idle();
  };

  // Piccolo delay aiuta alcuni browser
  setTimeout(() => {
    speechSynthesis.speak(u);
  }, 80);
},

  voiceScore(v) { const n = v.name.toLowerCase(); if (!v.lang.toLowerCase().startsWith('it')) return -1; let s = 0;
    if (/natural|neural|online/.test(n)) s += 50; if (/google/.test(n)) s += 30; if (/premium|enhanced|migliorata/.test(n)) s += 25;
    if (/elsa|isabella|diego|alice|federica|luca|paola/.test(n)) s += 10; if (v.localService === false) s += 5; return s; },
bestVoice() {
  const voices = speechSynthesis.getVoices();
  if (!voices || !voices.length) return null;

  // Preferisci prima Elsa, poi Cosimo, poi qualsiasi altra italiana
  const preferred = [
    voices.find(v => v.name.includes('Elsa')),
    voices.find(v => v.name.includes('Cosimo')),
    voices.find(v => v.lang && v.lang.startsWith('it'))
  ];

  return preferred.find(v => v) || null;
},
  async tap() {   // microfono aperto una sola volta e riusato: niente richieste ripetute
    try {
      if (!this.an) { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); this.ms = s; this.ac = new (window.AudioContext || window.webkitAudioContext)();
        this.an = this.ac.createAnalyser(); this.an.fftSize = 1024; this.ac.createMediaStreamSource(s).connect(this.an); this.buf = new Uint8Array(1024); this.arr = new Float32Array(1024); }
      this.ms.getTracks().forEach(t => t.enabled = true); if (this.ac.state === 'suspended') this.ac.resume();
      const an = this.an, buf = this.buf, arr = this.arr;
      const loop = () => { if (!this.micOn) { this.ms.getTracks().forEach(t => t.enabled = false); Avatar.setWave(null); return; }
        an.getByteTimeDomainData(buf); let e = 0; for (let i = 0; i < buf.length; i++) { arr[i] = (buf[i] - 128) / 128; e += arr[i] * arr[i]; }
        const g = Math.sqrt(e / buf.length) < .02 ? 0 : 3; for (let i = 0; i < arr.length; i++) arr[i] = Math.max(-1, Math.min(1, arr[i] * g));
        Avatar.setWave(arr); requestAnimationFrame(loop); }; loop();
    } catch (e) {}
  },
  demo(s) { if (s === 'speaking') return this.speak('Questa è una prova della mia voce, per vedere come vibra il volto.');
    if (s === 'idle') { Avatar.setState('idle'); return; }
    clearTimeout(this.rt); Avatar.setState(s); this.status(s); setTimeout(() => this.idle(), 5000); },
  listen() {
    speechSynthesis.cancel();          // zittisce Jarvis quando inizi a parlare
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    this.caption('Il riconoscimento vocale non è supportato in questo browser.');
    return;
  }

  const r = new SR();
  const mic = $('#mic');

  r.lang = 'it-IT';
  r.interimResults = false;
  r.maxAlternatives = 1;
  r.continuous = false;

  mic.classList.add('on');
  this.caption('Ti ascolto…');
  clearTimeout(this.rt);
  Avatar.setState('listening');
  this.status('listening');
  this.micOn = true;

  let got = false;

  r.onresult = (e) => {
    got = true;
    const text = e.results[0][0].transcript;
    console.log('Hai detto:', text);
    this.send(text);
  };

  r.onerror = (e) => {
    console.warn('Errore riconoscimento:', e.error);
    mic.classList.remove('on');
    this.micOn = false;
    this.caption('Non ho capito, riprova.');
    this.idle();
  };

  r.onend = () => {
    mic.classList.remove('on');
    this.micOn = false;
    if (!got && Avatar.getState() === 'listening') {
      this.idle();
    }
  };

  // Avvia il microfono + riconoscimento
  this.tap().then(() => {
    try {
      r.start();
    } catch (err) {
      console.error('Impossibile avviare il riconoscimento:', err);
      this.caption('Errore nell\'avvio del microfono.');
      this.idle();
    }
  });
},
};
window.Store = Store; window.Assistant = Assistant;
})();
