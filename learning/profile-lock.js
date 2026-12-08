/* Optional local access control. The PIN is neither a login nor encryption of progress. */
window.FractionProfileLock = (() => {
  const prefix = 'fractions-journey-v2:pin:';
  const rounds = 600000;
  const schema = 1;
  const key = name => prefix + name;
  const invalidPin = 'اكتب رقمًا سريًا من ٤ إلى ٨ أرقام، بلا حروف أو فراغات.';
  const incorrect = 'الرقم السري غير صحيح. جرّب مرة أخرى.';
  const unavailable = 'تعذّر فتح الحماية المحلية على هذا المتصفح. لم نغيّر الرقم السري أو التقدّم.';
  const changed = 'تغيّر الملف أو رقمه السري أثناء العملية. أعد المحاولة.';
  const fingerprint = value => Array.from(value,byte=>byte.toString(16).padStart(2,'0')).join('');
  const fromHex = hex => Uint8Array.from(hex.match(/.{2}/g),byte=>parseInt(byte,16));

  function normalize(value) {
    if (typeof value !== 'string') return null;
    const digits = value.replace(/[٠-٩]/g,n=>String(n.charCodeAt(0)-0x0660))
      .replace(/[۰-۹]/g,n=>String(n.charCodeAt(0)-0x06F0));
    return /^[0-9]{4,8}$/.test(digits) ? digits : null;
  }

  function status(name) {
    if (typeof name !== 'string' || !name || name.length > 40) return {kind:'invalid'};
    try {
      const raw = localStorage.getItem(key(name));
      if (raw === null) return {kind:'none',raw};
      const value = JSON.parse(raw);
      if (!value || value.v !== schema || value.algorithm !== 'PBKDF2-SHA256' || value.iterations !== rounds ||
          typeof value.salt !== 'string' || !/^[0-9a-f]{32}$/.test(value.salt) ||
          typeof value.hash !== 'string' || !/^[0-9a-f]{64}$/.test(value.hash)) return {kind:'invalid'};
      return {kind:'pin',value,raw};
    } catch { return {kind:'unavailable'}; }
  }

  function available() {
    try {
      return Boolean(crypto?.subtle && crypto?.getRandomValues && typeof TextEncoder === 'function' &&
        localStorage.getItem(prefix + '@capability') !== undefined);
    } catch { return false; }
  }

  async function derive(pin,salt) {
    const input = new TextEncoder().encode(pin);
    try {
      const material = await crypto.subtle.importKey('raw',input,{name:'PBKDF2'},false,['deriveBits']);
      const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:rounds,hash:'SHA-256'},material,256);
      return new Uint8Array(bits);
    } finally { input.fill(0); }
  }

  function equal(first,second) {
    let difference = first.length ^ second.length;
    for (let i = 0; i < first.length; i++) difference |= first[i] ^ second[i];
    return difference === 0;
  }

  async function verify(name,pin) {
    const current = status(name);
    const normalized = normalize(pin);
    if (!normalized) return {ok:false,error:invalidPin};
    if (!available() || current.kind !== 'pin') return {ok:false,error:unavailable};
    try {
      const proof = await derive(normalized,fromHex(current.value.salt));
      const match = equal(proof,fromHex(current.value.hash));
      proof.fill(0);
      if (status(name).raw !== current.raw) return {ok:false,error:changed};
      return match ? {ok:true,raw:current.raw} : {ok:false,error:incorrect};
    } catch { return {ok:false,error:unavailable}; }
  }

  async function change(name,pin,currentPin='',stillCurrent=()=>true) {
    const current = status(name);
    if (!available() || !['none','pin'].includes(current.kind)) return {ok:false,error:unavailable};
    if (!stillCurrent()) return {ok:false,error:changed};
    const removing = pin === null;
    const normalized = removing ? null : normalize(pin);
    if (!removing && !normalized) return {ok:false,error:invalidPin};
    if (current.kind === 'pin') {
      const verified = await verify(name,currentPin);
      if (!verified.ok) return verified;
      if (verified.raw !== current.raw) return {ok:false,error:changed};
    } else if (removing) {
      return {ok:false,error:'لا يوجد رقم سري لهذا الملف.'};
    }
    try {
      let raw = null;
      if (!removing) {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const proof = await derive(normalized,salt);
        raw = JSON.stringify({v:schema,algorithm:'PBKDF2-SHA256',iterations:rounds,
          salt:fingerprint(salt),hash:fingerprint(proof)});
        proof.fill(0);
      }
      if (!stillCurrent() || status(name).raw !== current.raw) return {ok:false,error:changed};
      if (removing) localStorage.removeItem(key(name));
      else localStorage.setItem(key(name),raw);
      return {ok:true,raw};
    } catch { return {ok:false,error:unavailable}; }
  }

  return Object.freeze({key,normalize,status,available,verify,change,unavailable});
})();
