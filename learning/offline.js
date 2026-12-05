window.JourneyOffline = (() => {
  const read = async path => {
    const response = await fetch(path);
    if (!response.ok) throw Error(path);
    return response;
  };
  const asData = blob => new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  async function exportPage() {
    if (window.BOOK_FILES) return document.documentElement.outerHTML;
    const source = await (await read('index.html')).text();
    const doc = new DOMParser().parseFromString(source,'text/html');
    const files = {};
    const paths = Object.keys(JOURNEY_CACHE.files).filter(path => /\.(mp3|mp4|webp|woff2)$/.test(path));
    const pending = paths.slice();
    await Promise.all(Array.from({length:8},async () => {
      while (pending.length) {
        const path = pending.shift();
        files[path] = await asData(await (await read(path)).blob());
        if (path.startsWith('book/') && /\.(webp|mp4)$/.test(path)) files[path.split('/').pop()] = files[path];
      }
    }));
    const replaceAssets = text => text.replace(/(?:audio|book|media|vendor)\/[a-zA-Z0-9_./-]+\.(?:mp3|mp4|webp|woff2)/g, path => files[path] || path);
    await Promise.all([...doc.querySelectorAll('script[src],link[rel=stylesheet]')].map(async node => {
      const js = node.tagName === 'SCRIPT';
      const path = node.getAttribute(js?'src':'href');
      if (path === 'learning/precache.js' || path === 'learning/offline.js') {
        if (path === 'learning/precache.js') { node.remove(); return; }
      }
      const replacement = doc.createElement(js?'script':'style');
      const code = await (await read(path)).text();
      replacement.textContent = js ? code : code.replace(/url\(\.\/([^)]*)\)/g, (match, name) =>
        'url(' + (files[path.split('/').slice(0,-1).join('/') + '/' + name] || './'+name) + ')');
      node.replaceWith(replacement);
    }));
    for (const node of doc.querySelectorAll('script:not([src])')) {
      if (node.textContent.includes('const STAGES')) node.textContent = replaceAssets(node.textContent);
    }
    for (const node of doc.querySelectorAll('[src], [poster], svg image[href]')) {
      for (const attr of ['src','poster','href']) if (files[node.getAttribute(attr)]) node.setAttribute(attr,files[node.getAttribute(attr)]);
    }
    const inline = doc.createElement('script');
    inline.textContent = 'window.BOOK_FILES=' + JSON.stringify(files) + ';';
    doc.head.append(inline);
    return doc.documentElement.outerHTML;
  }

  async function prepare() {
    const status = document.getElementById('offlineStatus');
    if (!status || !('serviceWorker' in navigator) || window.BOOK_FILES) return;
    status.hidden = false;
    status.textContent = 'جارٍ تجهيز الرحلة للعمل دون اتصال…';
    try {
      const registration = await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
      const worker = registration.installing;
      if (worker) worker.addEventListener('statechange', () => {
        if(worker.state === 'redundant' && !registration.active) status.textContent = 'تعذّر تجهيز النسخة دون اتصال. أعد تحميل الصفحة عند توفر الشبكة.';
      });
      await navigator.serviceWorker.ready;
      status.textContent = 'الرحلة جاهزة للعمل دون اتصال على هذا الجهاز.';
    } catch {
      status.textContent = 'تعذّر تجهيز النسخة دون اتصال. يمكنك تنزيل ملف الرحلة من أدوات الرحلة.';
    }
  }

  document.addEventListener('DOMContentLoaded',prepare,{once:true});
  return {exportPage};
})();
