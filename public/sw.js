/* Caché versionada en cada build (scripts/stamp-sw.mjs reemplaza el id).
   HTML: network-first, sin precache.
   El SW no intercepta /~partytown/ ni /sw.js. */
const CACHE_VERSION = '__SW_BUILD_ID__';
const CACHE_NAME = `dgbackerycake-${CACHE_VERSION}`;

self.addEventListener('install', (event) => {
	event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(
				keys
					.filter((name) => name !== CACHE_NAME)
					.map((name) => caches.delete(name))
			);
			await self.clients.claim();
		})()
	);
});

self.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;

	let url;
	try {
		url = new URL(request.url);
	} catch {
		return;
	}

	if (url.origin !== self.location.origin) return;
	if (url.pathname.startsWith('/api/')) return;
	if (url.pathname.startsWith('/~partytown/')) return;
	if (url.pathname === '/sw.js') return;
	/* Secuencias y video de escenas futuras: no se guardan enteros.
	   Una respuesta 206 (Range) tampoco entra al caché. */
	if (url.pathname.startsWith('/seq/') || url.pathname.startsWith('/video/')) return;
	if (request.headers.has('range')) return;

	const accept = request.headers.get('accept') || '';
	const isHTML = request.mode === 'navigate' || accept.includes('text/html');

	if (isHTML) {
		event.respondWith(networkFirstHTML(request));
		return;
	}

	event.respondWith(cacheFirstAsset(request));
});

async function networkFirstHTML(request) {
	const cache = await caches.open(CACHE_NAME);
	try {
		const fresh = await fetch(request);
		if (fresh && fresh.ok) {
			cache.put(request, fresh.clone());
		}
		return fresh;
	} catch {
		const cached = await cache.match(request);
		if (cached) return cached;
		return new Response('No se pudo cargar la página. Revisa tu conexión.', {
			status: 503,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' },
		});
	}
}

async function cacheFirstAsset(request) {
	const cache = await caches.open(CACHE_NAME);
	const cached = await cache.match(request);
	if (cached) return cached;
	try {
		const fresh = await fetch(request);
		if (fresh && fresh.ok) {
			cache.put(request, fresh.clone());
		}
		return fresh;
	} catch {
		return new Response('', { status: 504, statusText: 'Sin conexión' });
	}
}
