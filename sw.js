// Поправка компаса (Almonac) — Flotbardak. Работа без интернета.
// Каждое приложение на сайте хранит свою копию под своим именем и не трогает чужие.
const PREFIX = 'almonac-';
const VERSION = PREFIX + 'v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.all(FILES.map(f => fetch(f, {cache: 'reload'}).then(r => r.ok ? c.put(f, r) : null).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // удаляем только СВОИ старые версии
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Есть интернет — свежий файл с сайта (и сохраняем его, в том числе шрифты и библиотеки).
// Нет интернета или сеть молчит 4 секунды — сохранённая копия.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const isPage = req.mode === 'navigate';
  const key = isPage ? './index.html' : req;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = async () => (await cache.match(key, {ignoreSearch: true})) ||
                               (isPage ? await cache.match('./') : undefined);
    const net = fetch(req, {cache: 'no-cache'}).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    });
    const timeout = new Promise(r => setTimeout(r, 4000));
    try {
      const res = await Promise.race([net, timeout.then(() => { throw 0; })]);
      if (res) return res;
    } catch (_) {}
    net.catch(() => {});
    return (await cached()) || net.catch(() => Response.error());
  })());
});
