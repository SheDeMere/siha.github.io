const CACHE = 'siha-offline-1.0.108';
const CORE = ['./', 'index.html', 'app.js', 'cloud.js', 'styles.css', 'sketch-geometry.js', 'sketch-ink.js', 'sketch-project.js', 'sketch.js', 'sketch.css',
    'room3d-power.js', 'room3d-controls.js', 'room3d-controls.css', 'room3d-interior.js', 'textures/wall-normal.jpg',
    'branding/siha-web-icon.png', 'gallery/ready-works.js', 'vendor/babylon.js', 'vendor/earcut.min.js',
    'vendor/babylonjs.loaders.min.js', 'models/white-room.glb', 'models/daylight.hdr'];
self.addEventListener('install', event => {
    // Let open tabs finish with their current worker, including pages that reload on controller changes.
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE.map(url => new Request(url, { cache: 'reload' })))));
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('siha-offline-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
async function freshCode(request, navigation) {
    const cache = await caches.open(CACHE);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
        const response = await fetch(request, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        await cache.put(navigation ? 'index.html' : request, response.clone());
        return response;
    } catch (error) {
        const saved = await cache.match(navigation ? 'index.html' : request) || await cache.match(request, { ignoreSearch: true });
        if (saved) return saved;
        throw error;
    } finally { clearTimeout(timeout); }
}
self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
    const navigation = request.mode === 'navigate';
    if (navigation || /\.(?:js|css|html|json)$/.test(new URL(request.url).pathname)) {
        event.respondWith(freshCode(request, navigation));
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
