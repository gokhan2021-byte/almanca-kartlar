// Tüm dosyaları telefona kaydeder; uygulama internetsiz açılır.
// Bir dosya değiştirilirse SURUM artırılmalı.
var SURUM = 'almanca-kartlar-2';
var DOSYALAR = ['./', 'app.css', 'app.js', 'srs.js', 'a1.js', 'a2.js', 'b1.js', 'b2.js', 'fiiller.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', function (olay) {
  olay.waitUntil(
    caches.open(SURUM).then(function (depo) {
      return depo.addAll(DOSYALAR.map(function (u) { return new Request(u, { cache: 'reload' }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (olay) {
  olay.waitUntil(
    caches.keys().then(function (adlar) {
      return Promise.all(adlar.filter(function (a) {
        return a.indexOf('almanca-kartlar-') === 0 && a !== SURUM;
      }).map(function (a) { return caches.delete(a); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (olay) {
  var istek = olay.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  olay.respondWith(
    caches.open(SURUM).then(function (depo) {
      return depo.match(istek.mode === 'navigate' ? './' : istek, { ignoreSearch: true });
    }).then(function (kayitli) { return kayitli || fetch(istek); })
  );
});
