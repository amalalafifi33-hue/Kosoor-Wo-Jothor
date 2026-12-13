importScripts('./learning/precache.js');
const root = new URL('./', self.location.href);
const prefix = 'kosoor-wo-jothor:' + root.pathname + ':';
const cacheName = prefix + JOURNEY_CACHE.release;
const settingsName = prefix + 'offline-preferences';
const consentKey = new URL('.journey-offline/consent',root).href;
const readyPrefix = new URL('.journey-offline/ready/',root).href;
const readyKey = readyPrefix + JOURNEY_CACHE.release;
const manifestPath = 'learning/precache.js';
const manifestURL = new URL(manifestPath,root).href;
const assets = [manifestPath, ...Object.keys(JOURNEY_CACHE.files)];
// Keep cache indexes small for browsers with a per-cache storage limit.
const filesPerCache = 55;
const folders = new Map(assets.map((path,i) => [new URL(path,root).href,
  cacheName + ':part' + Math.floor(i/filesPerCache)]));
const currentCaches = new Set(folders.values());
const partName = /^([a-f0-9]{16}):part\d+$/;
let readiness;
let fillPending;
let progress;
const progressPorts = new Set();

function publishProgress(completedFiles) {
  progress = {type:'journey-offline-progress',completedFiles,totalFiles:assets.length};
  for (const port of progressPorts) {
    try { port.postMessage(progress); } catch { progressPorts.delete(port); }
  }
}

function parseManifest(code) {
  return JSON.parse(code.slice(code.indexOf('{'),code.lastIndexOf('}')+1));
}

async function getFlag(key) {
  if (!(await caches.has(settingsName))) return null;
  return (await (await caches.open(settingsName)).match(key))?.text() || null;
}

async function setFlag(key,value) {
  await (await caches.open(settingsName)).put(key,new Response(value));
}

async function packageHas(keys,expected) {
  const found = new Set((await Promise.all([...keys].map(async name => {
    if (!(await caches.has(name))) return [];
    return (await (await caches.open(name)).keys()).map(request=>request.url);
  }))).flat());
  return [...expected].every(url => found.has(url));
}

function isPackageReady() {
  if (!readiness) readiness = (async () => {
    if (await getFlag(readyKey) !== JOURNEY_CACHE.release) return false;
    return packageHas(currentCaches,folders.keys());
  })().catch(()=>false);
  return readiness;
}

// Older installed copies predate the preference marker. A verified complete
// package is evidence to keep that device's offline capability on upgrade.
async function hasLegacyPackage() {
  const groups = new Map();
  for (const key of await caches.keys()) {
    if (!key.startsWith(prefix) || currentCaches.has(key)) continue;
    const match = key.slice(prefix.length).match(partName);
    if (!match) continue;
    if (!groups.has(match[1])) groups.set(match[1],[]);
    groups.get(match[1]).push(key);
  }
  for (const [release,keys] of groups) {
    try {
      const response = await (await caches.open(prefix+release+':part0')).match(manifestURL);
      if (!response) continue;
      const old = parseManifest(await response.text());
      if (old.release !== release || !old.files || !Object.prototype.hasOwnProperty.call(old.files,'index.html')) continue;
      const expected = [manifestURL,...Object.keys(old.files).map(path=>new URL(path,root).href)];
      if (await packageHas(keys,expected)) return true;
    } catch { /* Ignore a partial or unreadable old package. */ }
  }
  return false;
}

function fillRelease() {
  if (fillPending) return fillPending;
  fillPending = (async () => {
    if (await isPackageReady()) return;
    try {
      // Check the publication before starting the large batch. Do not populate
      // this release's caches if the running worker and live files disagree.
      publishProgress(0);
      const manifest = await fetch(manifestURL,{cache:'reload'});
      if (!manifest.ok || manifest.status !== 200 || manifest.redirected ||
          parseManifest(await manifest.clone().text()).release !== JOURNEY_CACHE.release) throw Error(manifestURL);
      const stores = new Map(await Promise.all([...currentCaches].map(async name =>
        [name,await caches.open(name)])));
      await stores.get(folders.get(manifestURL)).put(manifestURL,manifest);
      let completedFiles = 1;
      publishProgress(completedFiles);
      const pending = [...folders.entries()].filter(([url])=>url !== manifestURL);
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
            publishProgress(++completedFiles);
          } catch (error) {
            failure = error;
          }
        }
      }));
      if (failure) throw failure;
      await setFlag(readyKey,JOURNEY_CACHE.release);
      readiness = Promise.resolve(true);
    } catch (error) {
      // Leave the last installed release untouched if any entry fails.
      await Promise.all([...currentCaches].map(name => caches.delete(name)));
      readiness = Promise.resolve(false);
      throw error;
    }
  })().finally(()=>{fillPending=null;progress=null;});
  return fillPending;
}

async function clearPriorPackages() {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && partName.test(key.slice(prefix.length)) && !currentCaches.has(key)) await caches.delete(key);
  }
  const settings = await caches.open(settingsName);
  for (const request of await settings.keys()) {
    if (request.url.startsWith(readyPrefix) && request.url !== readyKey) await settings.delete(request);
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // A first visit installs just this worker, not the optional media bundle.
    if (await getFlag(consentKey) === 'yes' || await hasLegacyPackage()) {
      await setFlag(consentKey,'yes');
      await fillRelease();
    }
    // Switch only after an opted-in offline package is complete.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    if (await isPackageReady()) await clearPriorPackages();
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  const reply = event.ports[0];
  const type = event.data?.type;
  if (type === 'journey-release' && reply) {
    reply.postMessage(JOURNEY_CACHE.release);
    return;
  }
  if (!reply || !['journey-offline-status','journey-offline-prepare'].includes(type)) return;
  event.waitUntil((async () => {
    try {
      if (type === 'journey-offline-prepare') {
        progressPorts.add(reply);
        if (progress) reply.postMessage(progress);
        await setFlag(consentKey,'yes');
        await fillRelease();
      }
      reply.postMessage({ok:true,ready:await isPackageReady()});
    } catch { reply.postMessage({ok:false,ready:false}); }
    finally { progressPorts.delete(reply); }
  })());
});

const cached = async url => await isPackageReady() ? caches.match(url,{cacheName:folders.get(String(url))}) : undefined;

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
    event.respondWith(cached(entry.href).then(value => value || fetch(request,{cache:"no-cache"})));
  } else if (folders.has(url.href)) {
    event.respondWith(cached(request.url)
      .then(value => value ? withRange(request,value) : /[.](js|css|html)$/.test(url.pathname) ? fetch(request,{cache:"no-cache"}) : fetch(request)));
  }
});
