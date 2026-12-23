# Assistente Personale AI Interattivo

Un assistente vocale AI in forma di app web (PWA): parli o scrivi, lui risponde a voce, e un avatar 3D reagisce in tempo reale a ciò che succede. Il nome dell'assistente lo scegli tu (Impostazioni → Avatar Lab → Avanzate).

## Come funziona
1. **Ascolto** – il riconoscimento vocale del browser trascrive quello che dici (italiano). Premi il microfono: la conversazione resta aperta, capisce quando finisci di parlare, risponde e torna ad ascoltare. Sul computer la barra spaziatrice fa lo stesso.
2. **Cervello** – il testo va a un piccolo server (Cloudflare Worker) che chiama il modello AI di Groq. La chiave API sta solo sul server, mai nell'app. Il server riceve anche: la cronologia della chat, cosa deve sapere di te, lo stile richiesto, i temi delle chat passate e (se consenti) i prossimi impegni del calendario.
3. **Voce** – la risposta viene letta con una sola voce italiana scelta all'avvio e poi bloccata, così non cambia a metà. Mentre parla, il volto vibra e la linea sonora si muove.
4. **Avatar** – 6 core selezionabili nell'Avatar Lab: Nexus, Geometric Matrix, Astral, Prometheus (umanoide a particelle), Sentinel, Nebula. Si ruotano in 3D trascinando; colore, densità, frequenza e bagliore sono regolabili. Cambiano colore e movimento in base allo stato: ascolto, elaborazione, risposta.
5. **Immagini** – se chiedi di vedere qualcosa ("fammi vedere un leone"), l'AI chiede un'immagine che appare come ologramma sopra l'avatar (fonte: Wikipedia). Tocca per chiuderla.

## Schermate
- **Chat**: avatar in alto, pannello conversazione comprimibile sotto, barra di scrittura, microfono al centro. Modalità chat (messaggi scorrevoli) e vocale (pannello compatto, tempo di sessione).
- **Home**: ultima conversazione, scorrimento tra le chat salvate, selettore avatar, calendario e permessi, collegamento desktop (in arrivo), scorciatoie.
- **Avatar Lab**: griglia dei 6 core, parametri in tempo reale, rotazione 3D, test della sincronia vocale.
- **Impostazioni**: nomi di chiamata, chiamata a voce (solo computer), interruzione a voce, cosa deve sapere di te, stile, memoria, feedback, esportazione chat.

## Dati e privacy
Chat, impostazioni e permessi restano nel dispositivo (archivio locale del browser). Il microfono si usa solo quando lo attivi. Il calendario è sola lettura e l'AI vede soltanto i calendari che spunti. Puoi esportare le chat o cancellare tutto.

## Limiti attuali
- Su iPhone il microfono si ferma mentre l'assistente parla: per interrompere tocca il microfono.
- La chiamata a voce ("ehi nome") funziona solo sul computer con la pagina aperta.
- Google Calendar non è ancora collegato (c'è il calendario demo e la struttura per l'accesso reale).
- Collegamento desktop (mirror, appunti condivisi): segnaposto.

## File
`index.html`, `style.css` (HUD) · `js/particles.js` (motore particelle e stati) · `js/avatars.js` (avatar 3D) · `js/assistant.js` (voce, conversazione, AI) · `js/ui.js` (schermate) · `js/calendar.js` (calendario e permessi) · `js/config.js` (indirizzo del Worker) · `worker/worker.js` (server AI) · `sw.js` e `manifest.webmanifest` (PWA).
