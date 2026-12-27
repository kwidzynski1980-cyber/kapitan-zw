// WERSJA jest ustawiana przez: node przygotuj.mjs
const WERSJA = '297b89bcff';
const CACHE = `kapitan-${WERSJA}`, CZCIONKI = 'kapitan-czcionki-1';
// PLIKI ustawia: node przygotuj.mjs
const PLIKI = ["./","index.html","styl.css","aplikacja.js","logika.js","flagi.js","swiatla.js","pytania.json","dodatkowe.bin","manifest.webmanifest","ikony/192.png","ikony/512.png","swiatla/hol.webp","swiatla/hol200.webp","swiatla/holowany.webp","swiatla/holram.webp","swiatla/kot49.webp","swiatla/kot50.webp","swiatla/miel.webp","swiatla/miny.webp","swiatla/nap12.webp","swiatla/nap49.webp","swiatla/nap50.webp","swiatla/nuc.webp","swiatla/nucidz.webp","swiatla/nurek.webp","swiatla/pchacz.webp","swiatla/pilot.webp","swiatla/pilotkot.webp","swiatla/podusz.webp","swiatla/pogl.webp","swiatla/ram.webp","swiatla/ramkot.webp","swiatla/ryb.webp","swiatla/rybsiec.webp","swiatla/traw.webp","swiatla/trawstop.webp","swiatla/zagiel.webp","swiatla/zagielrg.webp","swiatla/zagsil.webp","swiatla/zan.webp"];
const CSS = 'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@700&family=Barlow:wght@400;600&display=swap';

// Czcionki są dodatkiem: ich brak nie może zablokować działania offline.
async function czcionki() {
  const c = await caches.open(CZCIONKI);
  if (await c.match(CSS, { ignoreVary: true })) return;
  const r = await fetch(CSS, { mode: 'cors', credentials: 'omit' });
  if (!r.ok) return;
  const bloki = (await r.clone().text()).split('@font-face').filter((b) => /U\+0000-00FF|U\+0100-/.test(b));
  const adresy = bloki.map((b) => b.match(/https:\/\/fonts\.gstatic\.com[^)"']+/)?.[0]).filter(Boolean);
  await c.addAll(adresy.map((u) => new Request(u, { mode: 'cors', credentials: 'omit' })));
  await c.put(CSS, r);
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(PLIKI.map((p) => new Request(p, { cache: 'reload' })));
  await czcionki().catch(() => {});
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('kapitan-') && k !== CACHE && k !== CZCIONKI) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), font = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !font) return;
  e.respondWith((async () => {
    const c = await caches.open(font ? CZCIONKI : CACHE);
    const z = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: !font, ignoreVary: font });
    return z || fetch(e.request);
  })());
});
