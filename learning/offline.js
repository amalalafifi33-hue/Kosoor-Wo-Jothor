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
    doc.querySelectorAll('link[rel=manifest],link[rel=apple-touch-icon]').forEach(link => link.remove());
    const files = {};
    const paths = Object.keys(JOURNEY_CACHE.files).filter(path => /\.(mp3|mp4|webp|png|woff2)$/.test(path));
    const pending = paths.slice();
    await Promise.all(Array.from({length:8},async () => {
      while (pending.length) {
        const path = pending.shift();
        files[path] = await asData(await (await read(path)).blob());
        if (path.startsWith('book/') && /\.(webp|mp4)$/.test(path)) files[path.split('/').pop()] = files[path];
      }
    }));
    const replaceAssets = text => text.replace(/(?:audio|book|media|vendor)\/[a-zA-Z0-9_./-]+\.(?:mp3|mp4|webp|png|woff2)/g, path => files[path] || path);
    await Promise.all([...doc.querySelectorAll('script[src],link[rel=stylesheet]')].map(async node => {
      const js = node.tagName === 'SCRIPT';
      const path = node.getAttribute(js?'src':'href');
      if (path === 'learning/precache.js' || path === 'learning/offline.js') {
        if (path === 'learning/precache.js') { node.remove(); return; }
      }
      const replacement = doc.createElement(js?'script':'style');
      const code = await (await read(path)).text();
      replacement.textContent = js ? code : code.replace(/url\(\s*(['"]?)(\.{1,2}\/[^)'"]+)\1\s*\)/g, (match, quote, name) => {
        const absolute = new URL(name, 'https://export.invalid/' + path).pathname.slice(1);
        return files[absolute] ? 'url(' + files[absolute] + ')' : match;
      });
      node.replaceWith(replacement);
    }));
    for (const node of doc.querySelectorAll('script:not([src])')) {
      if (node.id === 'journeyApp') node.textContent = replaceAssets(node.textContent);
    }
    for (const node of doc.querySelectorAll('style')) node.textContent = replaceAssets(node.textContent);
    for (const node of doc.querySelectorAll('[src], [poster], svg image[href]')) {
      for (const attr of ['src','poster','href']) if (files[node.getAttribute(attr)]) node.setAttribute(attr,files[node.getAttribute(attr)]);
    }
    const inline = doc.createElement('script');
    inline.textContent = 'window.BOOK_FILES=' + JSON.stringify(files) + ';';
    doc.head.append(inline);
    return doc.documentElement.outerHTML;
  }

  const offlineButton = () => document.getElementById('offlinePrepare');
  const offlineStatus = () => document.getElementById('offlineStatus');
  const canPrepare = () => window.isSecureContext && 'serviceWorker' in navigator && !window.BOOK_FILES;
  const arabicDigits = text => String(text).replace(/[0-9]/g,digit=>'٠١٢٣٤٥٦٧٨٩'[digit]);
  let registrationPromise = null;
  let requesting = false;

  function setOfflineText(text) {
    const status = offlineStatus();
    if (!status) return;
    status.hidden = false;
    status.textContent = text;
  }

  function waitForRegistration() {
    if (registrationPromise) return registrationPromise;
    const serviceWorker = navigator.serviceWorker;
    // Registering makes installation available, but does not download the offline pack.
    registrationPromise = new Promise((resolve,reject) => {
      const timer = setTimeout(()=>reject(Error('Worker not ready')),20000);
      serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>serviceWorker.ready)
        .then(resolve,reject).finally(()=>clearTimeout(timer));
    }).catch(error=>{registrationPromise=null;throw error;});
    return registrationPromise;
  }

  async function requestWorker(type, maxWait) {
    const registration = await waitForRegistration();
    if (!registration.active) throw Error('No active worker');
    return new Promise((resolve,reject) => {
      const channel = new MessageChannel();
      const close = () => {clearTimeout(timer);channel.port1.close();};
      const timer = setTimeout(()=>{close();reject(Error('No reply from worker'));},maxWait);
      channel.port1.onmessage = ({data}) => {
        close();
        if (data?.ok) resolve(data); else reject(Error('Offline pack not ready'));
      };
      try { registration.active.postMessage({type},[channel.port2]); }
      catch (error) {close();reject(error);}
    });
  }

  function showReady() {
    const button = offlineButton();
    if (button) button.hidden = true;
    setOfflineText('الرحلة جاهزة للعمل دون اتصال على هذا الجهاز.');
  }

  async function prepare() {
    if (!canPrepare() || requesting) return false;
    requesting = true;
    const button = offlineButton();
    if (button) button.disabled = true;
    setOfflineText('جارٍ تجهيز الرحلة للعمل دون اتصال… أبقِ الصفحة مفتوحة حتى تظهر رسالة الجاهزية.');
    try {
      const {ready} = await requestWorker('journey-offline-prepare',300000);
      if (!ready) throw Error('Offline pack not ready');
      showReady();
      return true;
    } catch {
      setOfflineText('لم يكتمل تجهيز الرحلة للعمل دون اتصال. جرّب مرة أخرى عند توفر اتصال جيد.');
      return false;
    } finally {
      requesting = false;
      if (button) button.disabled = false;
    }
  }

  async function offerOffline() {
    if (!canPrepare()) return;
    const button = offlineButton();
    if (button) {
      const bytes = Object.values(window.JOURNEY_CACHE?.files || {}).reduce((sum,size)=>sum+size,0);
      if (bytes > 0) button.textContent += ' (نحو ' + arabicDigits(Math.round(bytes/1000000)) + ' م.ب.)';
      button.addEventListener('click', prepare);
    }
    try {
      const {ready} = await requestWorker('journey-offline-status',10000);
      if (requesting) return;
      if (ready) showReady();
      else if (button) {
        button.hidden = false;
        setOfflineText('التنزيل اختياري. جهّز الموارد أولًا لتستخدم الرحلة دون إنترنت.');
      }
    } catch {
      if (button && !requesting) {
        button.hidden = false;
        setOfflineText('يمكنك تجهيز الرحلة عند توفر اتصال جيد بالإنترنت.');
      }
    }
  }

  let installPrompt = null;
  let installedHere = false;
  const displayMode = window.matchMedia('(display-mode: standalone)');
  const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  const onPhone = appleMobile || android || window.matchMedia('(max-width: 48rem) and (pointer: coarse)').matches;
  const installPanel = () => document.getElementById('appInstall');

  function updateInstall() {
    const panel = installPanel();
    if (!panel) return;
    panel.hidden = Boolean(window.BOOK_FILES) || !window.isSecureContext ||
      location.protocol === 'file:' || installedHere || displayMode.matches || navigator.standalone === true;
  }
  function showInstallHelp(open) {
    document.getElementById('appInstallHelp').hidden = !open;
    document.getElementById('appInstallPrompt').setAttribute('aria-expanded', String(open));
  }
  window.addEventListener('beforeinstallprompt', event => {
    if (appleMobile || window.BOOK_FILES) return;
    event.preventDefault();
    installPrompt = event;
    updateInstall();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installedHere = true;
    updateInstall();
  });
  displayMode.addEventListener?.('change', updateInstall);
  document.addEventListener('DOMContentLoaded', () => {
    const panel = installPanel();
    if (panel) {
      if (onPhone) document.getElementById('mainLearning')?.prepend(panel);
      document.getElementById('appInstallIos').hidden = android;
      document.getElementById('appInstallAndroid').hidden = appleMobile;
      document.getElementById('appInstallPrompt').addEventListener('click', async () => {
        const current = installPrompt;
        if (!current) {
          showInstallHelp(document.getElementById('appInstallHelp').hidden);
          return;
        }
        installPrompt = null;
        showInstallHelp(false);
        try {
          const choice = await current.prompt();
          if (choice?.outcome === 'accepted') {
            installedHere = true;
            updateInstall();
          }
        } catch { showInstallHelp(true); }
      });
      updateInstall();
    }
    offerOffline();
  }, {once:true});
  return {exportPage,prepare};
})();
