importScripts('./learning/precache.js');
const root = new URL('./', self.location.href);
const prefix = 'kosoor-wo-jothor:' + root.pathname + ':';
const cacheName = prefix + JOURNEY_CACHE.release;
const assets = ['learning/precache.js', ...Object.keys(JOURNEY_CACHE.files)];
// Keep cache indexes small for browsers with a per-cache storage limit.
const filesPerCache = 55;
const folders = new Map(assets.map((path,i) => [new URL(path,root).href,
  cacheName + ':part' + Math.floor(i/filesPerCache)]));
const currentCaches = new Set(folders.values());

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const stores = new Map(await Promise.all([...currentCaches].map(async name =>
        [name,await caches.open(name)])));
      const pending = [...folders.entries()];
      let failure;
      await Promise.all(Array.from({length:2}, async () => {
        while (pending.length && !failure) {
          const [url,name] = pending.shift();
          try {
            const home = url === new URL('index.html',root).href;
            const response = await fetch(home?root.href:url,{cache:'reload'});
            if (!response.ok || response.status !== 200 || response.redirected) throw Error(url);
            if (home) {
              const html=await response.text();
              if (!html.includes('id="journeyApp"') || !html.includes('id="stageContainer"')) throw Error(url);
              const headers=new Headers(response.headers);
              for(const key of ['content-length','content-encoding','set-cookie'])headers.delete(key);
              await stores.get(name).put(url,new Response(html,{headers}));
            } else await stores.get(name).put(url,response);
          } catch (error) {
            failure = error;
          }
        }
      }));
      if (failure) throw failure;
    } catch (error) {
      // Leave the last installed release untouched if any entry fails.
      await Promise.all([...currentCaches].map(name => caches.delete(name)));
      throw error;
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && !currentCaches.has(key)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

const cached = url => caches.match(url,{cacheName:folders.get(String(url))});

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
    event.respondWith(cached(entry.href).then(value => value || fetch(request)));
  } else if (folders.has(url.href)) {
    event.respondWith(cached(request.url)
      .then(value => value ? withRange(request,value) : fetch(request)));
  }
});
