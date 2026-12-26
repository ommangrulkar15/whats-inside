// Keeps the app and its text reader on the phone so it works offline.
const C = 'whats-inside-3'
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(['app/', 'logo.svg', 'img/p-salted.webp', 'img/f-back.webp', ...['biscuits', 'choco', 'masala', 'moo', 'noodles', 'salted'].map((x) => `img/b-${x}.webp`)]))) })
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const save = (r) => { if (r.ok) { const x = r.clone(); caches.open(C).then((c) => c.put(e.request, x)) } return r }
  // pages: newest first. Everything else has a hashed or fixed name: saved copy first.
  e.respondWith(e.request.mode === 'navigate' ? fetch(e.request).then(save).catch(() => caches.match(e.request, { ignoreSearch: true, ignoreVary: true })) : caches.match(e.request, { ignoreVary: true }).then((r) => r || fetch(e.request).then(save)))
})
