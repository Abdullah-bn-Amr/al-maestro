/* AL MAESTRO service worker */
var CACHE = 'al-maestro-v17';

var SHELL = [
    './',
    './index.html',
    './unit-7/',
    './unit-7/index.html',
    './unit-7/exam/',
    './unit-7/exam/index.html',
    './japan/',
    './japan/index.html',
    './airport-journey/',
    './airport-journey/index.html',
    './manifest.json',
    './preview.jpg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png'
];

/* the film is 17 MB and is served with byte ranges: never cache it, never get in its way */
function isVideo(url) {
    return /\.(mp4|m4v|webm|mov)$/i.test(url.pathname);
}

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE).then(function (cache) {
            return Promise.all(SHELL.map(function (path) {
                return cache.add(new Request(path, { cache: 'reload' })).catch(function () { /* a missing file must not block install */ });
            }));
        }).then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (key) {
                if (key !== CACHE && key.indexOf('al-maestro-') === 0) return caches.delete(key);
                return null;
            }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET') return;

    var url;
    try { url = new URL(request.url); } catch (e) { return; }
    if (url.origin !== self.location.origin) return;
    if (isVideo(url)) return;
    if (request.headers.get('range')) return;

    /* pages: fresh copy when there is a network, saved copy when there is not */
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).then(function (response) {
                if (response && response.ok) {
                    var copy = response.clone();
                    caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
                }
                return response;
            }).catch(function () {
                return caches.match(request).then(function (hit) {
                    return hit || caches.match('./index.html');
                });
            })
        );
        return;
    }

    /* files: the saved copy straight away, a quiet refresh behind it */
    event.respondWith(
        caches.match(request).then(function (hit) {
            var network = fetch(request).then(function (response) {
                if (response && response.ok) {
                    var copy = response.clone();
                    caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
                }
                return response;
            }).catch(function () { return hit; });
            return hit || network;
        })
    );
});
