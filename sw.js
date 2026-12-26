// Keeps the whole page on the phone so that it opens without a connection, and shows messages.
const V = 'd7fa58f88f', FILES = [["live.html","933f60c381"],["steg.html","6001e593a1"],["plane3d.js","24314b7b2b"],["land.js","368e10ce45"],["three.min.js","8a5f724990"],["GLTFLoader.js","b2edda9235"],["d3-array.min.js","80aa70d0cd"],["d3-geo.min.js","23e574f1e8"],["topojson-client.min.js","25cd02ae48"],["icon.svg","ee280c0dab"],["icon-192.png","1d1b6d059f"],["badge.png","c56e5ecbb6"],["manifest.json","e880246c40"],["min.json","486207a875"],["a321.glb","c6e223e013"],["a333.glb","2b5a0083fc"],["models-license.txt","fcadde67dc"],["img/42.jpg","59053d4cee"],["img/43.jpg","035381e3e3"],["img/44.jpg","5e4d49cb95"],["img/45.jpg","553b0dabe8"],["img/38.jpg","6e82165ff5"],["img/39.jpg","7bcd532194"],["img/40.jpg","0e17f54c05"],["img/37.jpg","70777e5453"],["img/41.jpg","33257c66af"],["img/1.jpg","1a14b0a5e6"],["img/3.jpg","d78759802f"],["img/4.jpg","b89dca463e"],["img/5.jpg","e26a417fcd"],["img/6.jpg","9901ed18b8"],["img/7.jpg","93a15b6378"],["img/8.jpg","298bfe6680"],["img/9.jpg","10a765cc3e"],["img/10.jpg","a177332d38"],["img/11.jpg","6a609f1f65"],["img/12.jpg","dc39136b7c"],["img/13.jpg","d409a1a9b5"],["img/14.jpg","2fbd983650"],["img/15.jpg","baeab01f6c"],["img/16.jpg","2e5007a9eb"],["img/17.jpg","3661fecaff"],["img/18.jpg","de99a65654"],["img/19.jpg","b25a416567"],["img/20.jpg","e7b875b2ed"],["img/21.jpg","32703e0fc1"],["img/23.jpg","c340984fe9"],["img/24.jpg","3cf2651241"],["img/25.jpg","712e78a950"],["img/27.jpg","299475d729"],["img/28.jpg","fdb5f245da"],["img/29.jpg","6181f6344a"],["img/32.jpg","5437cce6fa"],["img/33.jpg","6aaad7669a"],["img/34.jpg","baaedaec6f"],["img/35.jpg","854dbeee1d"],["img/36.jpg","938e1583d5"]], PAGES = 'p-' + V;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(PAGES), old = (await caches.keys()).filter(k => k.startsWith('p-') && k !== PAGES);
  let q = [...FILES]; const one = async ([f, h]) => { // unchanged files are copied from the last version
    const key = f + '?h=' + h; if (await c.match(key)) return; for (const o of old) { const r = await (await caches.open(o)).match(key); if (r) return c.put(key, r); }
    const r = await fetch(f + '?h=' + h, { cache: 'no-cache' }); if (!r.ok) throw Error(f); await c.put(key, r); };
  await Promise.all([1, 2, 3, 4].map(async () => { while (q.length) { const x = q.shift(); try { await one(x); } catch { await new Promise(r => setTimeout(r, 1500)); await one(x); } } }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('p-') && k !== PAGES) await caches.delete(k); await self.clients.claim(); })()));
const NAMES = new Map(FILES), root = new URL('./', self.location).href;
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(root)) return;
  const f = u.href.slice(root.length).split(/[?#]/)[0] || 'index.html';
  if (f === 'status.json') { e.respondWith((async () => { const c = await caches.open('data'); try { const a = new AbortController(), t = setTimeout(() => a.abort(), 6000), r = await fetch(e.request.url, { cache: 'no-store', signal: a.signal }); clearTimeout(t); if (!r.ok) throw 0; await c.put(f, r.clone()); return r; } catch { const r = await c.match(f) || await caches.match(f + '?h=' + NAMES.get(f)); if (!r) return Response.error(); const h = new Headers(r.headers); h.set('x-kept', '1'); return new Response(await r.blob(), { headers: h }); } })()); return; }
  if (!NAMES.has(f)) return;
  e.respondWith((async () => { const r = await (await caches.open(PAGES)).match(f + '?h=' + NAMES.get(f)); if (!r) return fetch(e.request);
    const g = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || ''); if (!g) return r; const b = await r.arrayBuffer(), s = +g[1], z = g[2] ? Math.min(+g[2], b.byteLength - 1) : b.byteLength - 1;
    return new Response(b.slice(s, z + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || '', 'Content-Range': `bytes ${s}-${z}/${b.byteLength}`, 'Content-Length': z - s + 1 } }); })());
});
self.addEventListener('message', e => { if (e.data === 'ready?') e.waitUntil((async () => { const n = (await (await caches.open(PAGES)).keys()).length; e.source.postMessage({ ready: n >= FILES.length, n, of: FILES.length }); })()); });
self.addEventListener('push', e => e.waitUntil((async () => {
  let m = {}; try { m = e.data.json(); } catch {}
  if (typeof m.s === 'string') await (await caches.open('box')).put('box', new Response(m.s));
  await self.registration.showNotification(m.t || 'Flight', { body: m.b || 'Open to see what is new.', icon: 'icon-192.png', badge: 'badge.png', tag: m.g || 'flight', timestamp: Date.now(), data: m.o ? 'steg.html' : 'live.html' });
  for (const w of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) w.postMessage('new');
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); const pg = e.notification.data || 'live.html'; e.waitUntil((async () => { for (const w of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) if (w.url.includes(pg)) return w.focus(); return self.clients.openWindow(pg); })()); });
