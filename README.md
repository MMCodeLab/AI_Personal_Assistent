# Jarvis
Avvio: nella cartella esegui `python -m http.server 8000` e apri http://localhost:8000
AI: vedi worker/worker.js (Cloudflare Worker + Groq). Passi:
1. Cloudflare -> Workers e Pages -> Create -> Hello World, nome "jarvis-ai" -> Deploy -> Edit code -> incolla worker/worker.js -> Deploy.
2. Settings -> Runtime -> Variables and secrets -> Add: tipo Secret, nome GROQ_API_KEY, valore = chiave da console.groq.com/keys.
3. Copia l'URL del Worker in js/config.js (WORKER_URL).
La chiave API non va MAI nel codice dell'app.
