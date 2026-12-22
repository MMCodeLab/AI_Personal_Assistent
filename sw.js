const C='jarvis-v10',F=['./','index.html','style.css','manifest.webmanifest','js/config.js','js/particles.js','js/avatars.js','js/calendar.js','js/assistant.js','js/ui.js','assets/ref.js','assets/icon-192.png','assets/icon-512.png','assets/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).pathname.startsWith('/api'))return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});
