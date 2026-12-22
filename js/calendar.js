// Calendario modulare: adapter (demo / Google predisposto) + permessi che decidono cosa può leggere l'AI.
(() => {
const KEY = 'jv.cal', DEF = { provider: '', connected: false, perms: { read: true, write: false, remind: false }, cals: { work: true, personal: true } };
let st = null; try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
st = { ...DEF, ...(st || {}) }; st.perms = { ...DEF.perms, ...st.perms }; st.cals = { ...DEF.cals, ...st.cals };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const day = (o, h, m) => { const x = new Date(); x.setDate(x.getDate() + o); x.setHours(h, m, 0, 0); return x.getTime(); };

// Interfaccia adapter: { id, name, connect(), disconnect(), calendars() -> [{id,name}], events(from, to) -> [{id, cal, title, start}] }
const mock = { id: 'mock', name: 'Demo (dati di prova)', async connect() {}, async disconnect() {}, calendars: () => [{ id: 'work', name: 'Lavoro' }, { id: 'personal', name: 'Personale' }],
  async events() { return [{ id: 'm1', cal: 'work', title: 'Revisione progetto', start: day(0, 15, 30) }, { id: 'm2', cal: 'work', title: 'Riunione team', start: day(1, 9, 0) },
    { id: 'm3', cal: 'personal', title: 'Palestra', start: day(1, 18, 30) }, { id: 'm4', cal: 'personal', title: 'Cena con amici', start: day(3, 20, 0) }]; } };
// TODO calendario reale: OAuth2 (PKCE) lato client o, meglio, flusso nel Worker; poi events() = GET calendar/v3/calendars/primary/events (scope sola lettura calendar.readonly).
const google = { id: 'google', name: 'Google Calendar', async connect() { throw new Error('Google Calendar non è ancora configurato (serve OAuth: vedi TODO in js/calendar.js).'); }, async disconnect() {}, calendars: () => [], async events() { return []; } };
const adapters = { mock, google };
const fmt = ts => new Date(ts).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
window.Calendar = {
  adapters, fmt, state: () => st, adapter: () => adapters[st.provider],
  async connect(id) { await adapters[id].connect(); st.provider = id; st.connected = true; save(); },
  async disconnect() { if (st.provider) await adapters[st.provider].disconnect(); st.connected = false; st.provider = ''; save(); },
  setPerm(k, v) { st.perms[k] = !!v; save(); }, setCal(id, v) { st.cals[id] = !!v; save(); },
  async upcoming(n = 5) {   // solo ciò che i permessi consentono all'AI di vedere
    if (!st.connected || !st.perms.read) return []; const now = Date.now();
    const ev = await adapters[st.provider].events(now, now + 7 * 864e5); return ev.filter(e => st.cals[e.cal] && e.start > now - 36e5).sort((a, b) => a.start - b.start).slice(0, n); },
  async aiContext() { try { const ev = await this.upcoming(6); return ev.length ? 'Impegni in calendario (sola lettura): ' + ev.map(e => fmt(e.start) + ' ' + e.title).join('; ') : ''; } catch (e) { return ''; } }
};
})();
