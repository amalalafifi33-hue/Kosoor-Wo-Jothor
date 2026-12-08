// Exercise the actual worker's lifecycle and cache operations without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const workerSource = fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
const root = 'https://journey.example/repo/';
const prefix = 'kosoor-wo-jothor:/repo/:';
const packageFiles = {'index.html':90,'audio/clip.mp3':6,'book/book.js':7,'sw.js':3};
const media = '123456';
const home = '<script id="journeyApp"></script><main id="stageContainer"></main>';
const manifestText = release => 'globalThis.JOURNEY_CACHE = ' + JSON.stringify({release,files:packageFiles}) + ';';

function cacheStorage() {
  const caches = new Map();
  const url = request => typeof request === 'string' ? request : request.url;
  return {
    async keys() { return [...caches.keys()]; },
    async has(name) { return caches.has(name); },
    async delete(name) { return caches.delete(name); },
    async open(name) {
      if (!caches.has(name)) caches.set(name,new Map());
      const data = caches.get(name);
      return {
        async keys() { return [...data.keys()].map(key => new Request(key)); },
        async put(key,response) { data.set(url(key),response.clone()); },
        async match(key) { return data.get(url(key))?.clone(); },
        async delete(key) { return data.delete(url(key)); }
      };
    },
    async match(key,{cacheName}) {
      return caches.has(cacheName) ? (await this.open(cacheName)).match(key) : undefined;
    }
  };
}

function worker(caches,release) {
  const handlers = new Map();
  const requests = [];
  let offline = false;
  let badPath = null;
  let claimed = false;
  const network = async input => {
    const url = typeof input === 'string' ? input : input.url;
    requests.push(url);
    if (offline) throw Error('Offline');
    if (url.endsWith(badPath || '/not-a-file')) return new Response('',{status:500});
    if (url === root) return new Response(home + release,{headers:{'Content-Type':'text/html'}});
    if (url.endsWith('learning/precache.js')) return new Response(manifestText(release));
    if (url.endsWith('/audio/clip.mp3')) return new Response(media,{headers:{'Content-Type':'audio/mpeg'}});
    return new Response('asset');
  };
  const context = vm.createContext({
    importScripts() {}, URL, Response, Headers, caches, fetch:network,
    JOURNEY_CACHE:{release,files:packageFiles},
    self:{
      location:{href:root+'sw.js'},
      addEventListener:(type,callback)=>handlers.set(type,callback),
      clients:{async claim() {claimed=true;}}
    }
  });
  vm.runInContext(workerSource,context);
  function lifecycle(type,data,ports) {
    let promise;
    handlers.get(type)({data,ports,waitUntil(value) {promise=value;}});
    return promise;
  }
  return {
    requests,
    install:()=>lifecycle('install'),
    activate:()=>lifecycle('activate'),
    isClaimed:()=>claimed,
    offline:()=>{offline=true;},
    fail:path=>{badPath=path;},
    async message(type) {
      let response;
      await lifecycle('message',{type},[{postMessage:value=>{response=value;}}]);
      return JSON.parse(JSON.stringify(response));
    },
    async receive(relative,{mode='cors',headers={}}={}) {
      const request = {method:'GET',url:new URL(relative,root).href,mode,headers:new Headers(headers)};
      let response;
      handlers.get('fetch')({request,respondWith(value) {response=value;}});
      return response || network(request);
    }
  };
}

async function seedLegacy(caches,release,complete=true) {
  const group = await caches.open(prefix+release+':part0');
  await group.put(root+'learning/precache.js',new Response(manifestText(release)));
  for (const file of Object.keys(packageFiles)) {
    if (!complete && file === 'audio/clip.mp3') continue;
    await group.put(root+file,new Response(file==='index.html'?home:'cached'));
  }
}

(async () => {
  const one = '1111111111111111';
  const two = '2222222222222222';
  const caches = cacheStorage();
  const fresh = worker(caches,one);
  await fresh.install();
  await fresh.activate();
  assert.equal(fresh.isClaimed(),true);
  assert.deepEqual(fresh.requests,[]);
  assert.deepEqual(await caches.keys(),[]);
  assert.deepEqual(await fresh.message('journey-offline-status'),{ok:true,ready:false});
  assert.match(await (await fresh.receive('',{mode:'navigate'})).text(),/stageContainer/);
  fresh.requests.length=0;
  console.log('PASS fresh visit controls the page without downloading any offline asset');

  const prepareOutcomes = await Promise.all(Array.from({length:2},()=>fresh.message('journey-offline-prepare')));
  assert.deepEqual(prepareOutcomes,[{ok:true,ready:true},{ok:true,ready:true}]);
  assert.equal(fresh.requests.length,Object.keys(packageFiles).length+1);
  fresh.offline();
  assert.match(await (await fresh.receive('',{mode:'navigate'})).text(),new RegExp(one));
  const audio = await fresh.receive('audio/clip.mp3',{headers:{Range:'bytes=0-1'}});
  assert.equal(audio.status,206);
  assert.equal(audio.headers.get('Content-Range'),'bytes 0-1/6');
  assert.equal(await audio.text(),'12');
  assert.equal((await fresh.receive('audio/clip.mp3',{headers:{Range:'bytes=30-31'}})).status,416);
  console.log('PASS explicit request caches one complete copy; offline navigation and Safari-style byte range work');

  const update = worker(caches,two);
  await update.install();
  assert.deepEqual(await update.message('journey-offline-status'),{ok:true,ready:true});
  const stillActive = worker(caches,one);
  stillActive.offline();
  assert.match(await (await stillActive.receive('',{mode:'navigate'})).text(),new RegExp(one));
  await update.activate();
  assert.deepEqual((await caches.keys()).filter(key=>key.includes(':part')),[prefix+two+':part0']);
  update.offline();
  assert.match(await (await update.receive('',{mode:'navigate'})).text(),new RegExp(two));
  console.log('PASS opt-in survives upgrades; old package works until the replacement worker activates');

  const oldCaches = cacheStorage();
  await seedLegacy(oldCaches,one);
  const broken = worker(oldCaches,two);
  broken.fail('audio/clip.mp3');
  await assert.rejects(broken.install());
  assert.equal(await oldCaches.has(prefix+one+':part0'),true);
  assert.equal(await oldCaches.has(prefix+two+':part0'),false);
  const repaired = worker(oldCaches,two);
  await repaired.install();
  await repaired.activate();
  assert.deepEqual(await repaired.message('journey-offline-status'),{ok:true,ready:true});
  assert.equal(await oldCaches.has(prefix+one+':part0'),false);
  console.log('PASS verified legacy package is grandfathered; failed update never clears it');

  const partialCaches = cacheStorage();
  await seedLegacy(partialCaches,one,false);
  const partialUpgrade = worker(partialCaches,two);
  await partialUpgrade.install();
  await partialUpgrade.activate();
  assert.deepEqual(partialUpgrade.requests,[]);
  assert.deepEqual(await partialUpgrade.message('journey-offline-status'),{ok:true,ready:false});
  partialUpgrade.fail('audio/clip.mp3');
  assert.deepEqual(await partialUpgrade.message('journey-offline-prepare'),{ok:false,ready:false});
  partialUpgrade.fail(null);
  assert.deepEqual(await partialUpgrade.message('journey-offline-prepare'),{ok:true,ready:true});
  console.log('PASS partial legacy downloads are not considered an opt-in; users can retry failed preparation');
})().catch(error=>{console.error(error);process.exitCode=1;});
