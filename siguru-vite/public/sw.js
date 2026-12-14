// LAPIS 5: SERVICE WORKER (OFFLINE-FIRST & MOBILE PWA CACHE)
const CACHE_NAME = 'siguru-ai-v36-mobile-cache-v2';
const CORE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './env.config.js',
    './icons/icon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/apple-touch-icon-180.png'
];

const CDN_CACHE_HOSTS = [
    'cdn.tailwindcss.com',
    'unpkg.com',
    'cdnjs.cloudflare.com',
    'cdn.sheetjs.com',
    'cdn.jsdelivr.net',
    'fonts.googleapis.com',
    'fonts.gstatic.com'
];

function isBypassNetworkUrl(url) {
    if (url.hostname.includes('generativelanguage.googleapis.com')) return true;
    if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) return true;
    if ((url.hostname === '127.0.0.1' || url.hostname === 'localhost') && url.port === '5785') return true;
    return false;
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
            Promise.allSettled(
                CORE_ASSETS.map((assetUrl) =>
                    fetch(assetUrl, { cache: 'no-cache' })
                        .then((res) => (res && res.ok ? cache.put(assetUrl, res) : null))
                        .catch(() => null)
                )
            )
        ).catch(() => {})
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (isBypassNetworkUrl(url)) return;

    const isFreshAppAsset = event.request.mode === 'navigate'
        || url.pathname.endsWith('.html')
        || url.pathname === '/'
        || (url.origin === self.location.origin && (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')));

    if (isFreshAppAsset) {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    if (response && response.status === 200 && url.origin === self.location.origin) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    const isCdnAsset = CDN_CACHE_HOSTS.some((host) => url.hostname.includes(host));

    event.respondWith(
        caches.match(event.request).then((cached) => {
            const networkFetch = fetch(event.request)
                .then((response) => {
                    if (response && (response.status === 200 || response.type === 'opaque') && (url.origin === self.location.origin || isCdnAsset)) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
                    }
                    return response;
                })
                .catch(() => cached);
            return cached || networkFetch;
        })
    );
});
