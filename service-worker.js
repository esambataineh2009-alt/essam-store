const CACHE_NAME = 'tawzeeat-essam-v3';
const IMAGE_CACHE_NAME = 'tawzeeat-essam-images-v1';
const FILES_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './config.js',
    './store.js',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(FILES_TO_CACHE))
    );
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME && key !== IMAGE_CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

async function cacheImageResponse(request, response) {
    if (!response || !response.ok) return;
    const cache = await caches.open(IMAGE_CACHE_NAME);
    await cache.put(request, response.clone());

    const keys = await cache.keys();
    // الاحتفاظ بآخر 120 صورة لتجنب تضخم مساحة التخزين
    if (keys.length > 120) {
        await cache.delete(keys[0]);
    }
}

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    const isStoreAsset = url.origin === self.location.origin;
    const isSupabaseImage =
        url.origin === 'https://kvtothygarcakvopclcl.supabase.co' &&
        request.destination === 'image';

    // صور المنتجات: عرض النسخة المخزنة فوراً عند توفرها، وتحديثها من الشبكة
    if (isSupabaseImage) {
        event.respondWith(
            caches.open(IMAGE_CACHE_NAME).then(async cache => {
                const cached = await cache.match(request);
                const network = fetch(request).then(response => {
                    cacheImageResponse(request, response);
                    return response;
                }).catch(() => cached);

                return cached || network;
            })
        );
        return;
    }

    if (!isStoreAsset) return;

    // ملفات الموقع: تقديم النسخة المخزنة بسرعة مع تحديثها بالخلفية
    event.respondWith(
        caches.open(CACHE_NAME).then(async cache => {
            const cached = await cache.match(request);
            const network = fetch(request).then(response => {
                if (response.ok) cache.put(request, response.clone());
                return response;
            }).catch(() => cached);

            return cached || network;
        })
    );
});
