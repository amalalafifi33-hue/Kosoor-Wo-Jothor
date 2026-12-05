importScripts('./learning/precache.js');
const root = new URL('./', self.location.href);
const prefix = 'kosoor-wo-jothor:' + root.pathname + ':';
const cacheName = prefix + JOURNEY_CACHE.release;
const assets = ['learning/precache.js', ...Object.keys(JOURNEY_CACHE.files)];
const urls = new Set(assets.map(path => new URL(path,root).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      // Keep the previous release usable until the entire next one has downloaded.
      const pending = assets.slice();
      await Promise.all(Array.from({length:8}, async () => {
        while (pending.length) {
          const path = pending.shift();
          const url = new URL(path,root);
          const response = await fetch(url,{cache:'reload'});
          if (!response.ok || response.status !== 200 || response.redirected) throw Error(path);
          await cache.put(url,response);
        }
      }));
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function withRange(request, response) {
  const range = request.headers.get('range');
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const body = await response.blob();
  const start = match?.[1] ? Number(match[1]) : Math.max(0,body.size - Number(match?.[2] || 0));
  const end = match?.[1] && match[2] ? Math.min(Number(match[2]),body.size - 1) : body.size - 1;
  if (!match || start >= body.size || end < start) {
    return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+body.size}});
  }
  return new Response(body.slice(start,end+1,body.type),{
    status:206,
    headers:{
      'Content-Type':body.type, 'Accept-Ranges':'bytes',
      'Content-Length':String(end-start+1), 'Content-Range':'bytes '+start+'-'+end+'/'+body.size
    }
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const entry = new URL('index.html',root);
  if (request.mode === 'navigate' && url.origin === root.origin && [root.pathname,entry.pathname].includes(url.pathname)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(entry)).then(value => value || fetch(request)));
  } else if (urls.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(request.url))
      .then(value => value ? withRange(request,value) : fetch(request)));
  }
});
