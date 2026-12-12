const CACHE = 'siha-offline-1.0.12';
const CORE = ['./', 'index.html', 'app.js', 'cloud.js', 'styles.css',
    'room3d-controls.js', 'room3d-controls.css', 'room3d-interior.js',
    'gallery/ready-works.js', 'vendor/babylon.js', 'vendor/earcut.min.js',
    'vendor/babylonjs.loaders.min.js', 'models/white-room.glb', 'models/daylight.hdr'];
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('siha-offline-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
    if (request.mode === 'navigate') {
        event.respondWith(fetch(request).catch(() => caches.open(CACHE).then(cache => cache.match('index.html'))));
        return;
    }
    // Cache local assets only; database requests never enter this cache.
    event.respondWith(caches.open(CACHE).then(async cache => {
        const saved = await cache.match(request, { ignoreSearch: true });
        if (saved) return saved;
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
    }));
});
