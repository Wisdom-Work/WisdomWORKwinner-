/* Wisdom Work service worker: lets the installed app open offline.
   The app page is always fetched fresh when online (so updates arrive at once) and the last copy is used offline.
   Library files from CDNs are reused from cache and refreshed in the background.
   Nothing from your account (Supabase, Google) is ever cached here. */
const CACHE = 'ww-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const CDN = /^(cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (r.mode === 'navigate' || /\.(html|webmanifest|png|xml|txt)$/.test(u.pathname) || u.pathname === '/') {
      e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(ca => ca.put(r.mode === 'navigate' ? 'index.html' : r, c)); } return res; })
        .catch(() => caches.match(r.mode === 'navigate' ? 'index.html' : r).then(m => m || caches.match('index.html'))));
    }
    return;
  }
  if (CDN.test(u.hostname)) {
    e.respondWith(caches.open(CACHE).then(ca => ca.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) ca.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
