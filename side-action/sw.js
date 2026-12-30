// Works with no signal: files with ?v= never change, so they come from the phone; the page itself is fetched fresh when there is signal.
const C = 'side-action-2026-12-29b', V = '2026-12-29b', FILES = ['./', 'rules.js?v=' + V, 'engine.js?v=' + V, 'app.js?v=' + V, 'manifest.json', 'icon-192.png?v=1', 'apple-touch-icon.png?v=1'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('side-action-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.includes('/side-action/') || u.pathname.endsWith('version.txt')) return;
  if (e.request.mode === 'navigate') {
    const net = fetch(e.request.url, { cache: 'no-store' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put('./', k)); } return r; });
    const slow = new Promise(r => setTimeout(r, 3000)).then(() => caches.match('./')).then(r => r || net);
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
