// Assistente AI — Cloudflare Worker: proxy verso Groq (la chiave resta segreta qui, mai nell'app).
// Segreto da creare su Cloudflare (Settings -> Runtime -> Variables and secrets): GROQ_API_KEY
// Opzionale (tipo Text): ALLOWED_ORIGINS = "http://localhost:8000,https://tuo-sito.pages.dev"  (limita chi può usare il Worker)

const MODEL = 'openai/gpt-oss-120b';   // lo stesso già usato in MyGym; per risposte più veloci si può provare un modello più piccolo

const system = (name, ctx, extra) => `Sei ${name}, un assistente vocale personale. Parli italiano, con tono cordiale, sicuro e un filo ironico.
Le tue risposte vengono LETTE AD ALTA VOCE: scrivi frasi brevi e naturali (di solito 1-3 frasi), senza elenchi, markdown, emoji o simboli.
Se serve una spiegazione lunga, dai prima la risposta in breve e offriti di approfondire. Se non sai una cosa, dillo. Puoi controllare l'app scrivendo tag alla FINE della risposta (non vengono letti): [IMG: ricerca | posizione | dimensione] mostra un'immagine; [MOVE: n | posizione] sposta l'immagine numero n; [SIZE: n | piccola/media/grande]; [CLOSE: n oppure tutte]; [AVATAR: nexus/matrix/astral/prometheus/sentinel/nebula]; [COLOR: nome del colore]; [GO: chat/home/lab]; [PANEL: nascondi/mostra]. Posizioni: centro, sinistra, destra, alto, basso, alto-sinistra, alto-destra, basso-sinistra, basso-destra. Per due immagini affiancate usa sinistra e destra. Usa i tag solo se l'utente lo chiede.
Adesso sono le ${new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'full', timeStyle: 'short' })} (ora italiana).${ctx ? '\n' + ctx : ''}${extra ? '\n' + extra : ''}`;

const cors = (o) => ({ 'Access-Control-Allow-Origin': o || '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
const json = (data, status, o) => new Response(JSON.stringify(data), { status, headers: { ...cors(o), 'Content-Type': 'application/json' } });

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (request.method !== 'POST') return json({ error: 'Metodo non consentito, usa POST.' }, 405, origin);

    if (env.ALLOWED_ORIGINS) {
      const ok = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).includes(origin);
      if (!ok) return json({ error: 'Origine non autorizzata.' }, 403, origin);
    }
    const key = env.GROQ_API_KEY && typeof env.GROQ_API_KEY.get === 'function' ? await env.GROQ_API_KEY.get() : env.GROQ_API_KEY;
    if (!key) return json({ error: 'GROQ_API_KEY non configurata sul Worker.' }, 500, origin);

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'Corpo non valido.' }, 400, origin); }
    const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-20)
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (!msgs.length) return json({ error: 'Nessun messaggio.' }, 400, origin);
    const name = String(body.name || 'Assistente').slice(0, 20), ctx = String(body.context || '').slice(0, 1500), cut = (k, n) => String(body[k] || '').slice(0, n),
      extra = [cut('about', 600) && 'Cosa sai dell’utente: ' + cut('about', 600), cut('persona', 400) && 'Stile richiesto dall’utente: ' + cut('persona', 400), cut('recent', 500) && 'Temi delle chat passate: ' + cut('recent', 500), cut('ui', 500) && 'Stato interfaccia: ' + cut('ui', 500)].filter(Boolean).join('\n');

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: MODEL, messages: [{ role: 'system', content: system(name, ctx, extra) }, ...msgs], temperature: 0.7, max_tokens: 1500 }),
      });
      if (!res.ok) return json({ error: 'Groq ha risposto con un errore.', detail: await res.text() }, 502, origin);
      const data = await res.json();
      const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!reply) return json({ error: 'Risposta vuota dal modello.' }, 502, origin);
      return json({ reply }, 200, origin);
    } catch (err) {
      return json({ error: 'Errore imprevisto nel Worker.', detail: String(err) }, 500, origin);
    }
  },
};
