const CACHE_NAME = 'tawzeeat-essam-v37';
const IMAGE_CACHE_NAME = 'tawzeeat-essam-images-v1';
const FILES_TO_CACHE = [
    './',
    './index.html',
    './style.css?v=33',
    './config.js',
    './store.js?v=18',
    './language.js?v=3',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        // لا نفشل تثبيت التطبيق إذا تعذر تحميل ملف واحد مؤقتاً
        await Promise.all(FILES_TO_CACHE.map(async file => {
            try {
                const response = await fetch(file, { cache: 'reload' });
                if (response.ok) await cache.put(file, response);
            } catch (error) {
                console.warn('تعذر تخزين الملف مؤقتاً:', file, error);
            }
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys
            .filter(key => key !== CACHE_NAME && key !== IMAGE_CACHE_NAME)
            .map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});

async function cacheImageResponse(request, response) {
    if (!response || !response.ok) return;
    const cache = await caches.open(IMAGE_CACHE_NAME);
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    if (keys.length > 120) await cache.delete(keys[0]);
}

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    const isStoreAsset = url.origin === self.location.origin;
    const isSupabaseImage =
        url.origin === 'https://kvtothygarcakvopclcl.supabase.co' &&
        request.destination === 'image';

    if (isSupabaseImage) {
        event.respondWith((async () => {
            const cache = await caches.open(IMAGE_CACHE_NAME);
            const cached = await cache.match(request);
            try {
                const response = await fetch(request);
                if (response.ok) await cacheImageResponse(request, response);
                return response;
            } catch (error) {
                if (cached) return cached;
                return new Response('', { status: 504, statusText: 'Image unavailable' });
            }
        })());
        return;
    }

    if (!isStoreAsset) return;

    // للصفحات: الشبكة أولاً، ثم نسخة مخزنة موثوقة عند انقطاع الاتصال
    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);
            try {
                const response = await fetch(request);
                if (response.ok) {
                    await cache.put(request, response.clone());
                    const indexUrl = new URL('./index.html', self.location.href);
                    await cache.put(indexUrl.href, response.clone());
                }
                return response;
            } catch (error) {
                const cached = await cache.match(request) ||
                    await cache.match(new URL('./index.html', self.location.href).href) ||
                    await cache.match(new URL('./', self.location.href).href);
                if (cached) return cached;
                return new Response(
                    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>توزيعات عصام</title><body style="font-family:sans-serif;text-align:center;padding:2rem"><h2>تعذر الاتصال مؤقتاً</h2><p>تأكد من الإنترنت ثم أعد فتح التطبيق.</p><button onclick="location.reload()">إعادة المحاولة</button></body></html>',
                    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
                );
            }
        })());
        return;
    }

    // ملفات الموقع: نسخة مخزنة عند فشل الشبكة
    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        try {
            const response = await fetch(request);
            if (response.ok) await cache.put(request, response.clone());
            return response;
        } catch (error) {
            if (cached) return cached;
            return new Response('', { status: 504, statusText: 'Asset unavailable' });
        }
    })());
});
