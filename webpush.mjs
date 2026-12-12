// Web Push com WebCrypto (RFC 8291 aes128gcm + RFC 8292 VAPID).
// Roda igual no Cloudflare Workers e no Node 20+, sem dependências.

const te = new TextEncoder();
const subtle = () => globalThis.crypto.subtle;

export function b64uEncode(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64uDecode(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function concat(...parts) {
  const len = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function hmac(key, data) {
  const k = await subtle().importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await subtle().sign('HMAC', k, data));
}

// ---- VAPID ----
const keyCache = new Map();
async function vapidKey(pubB64u, privB64u) {
  const ck = pubB64u + privB64u;
  if (keyCache.has(ck)) return keyCache.get(ck);
  const pub = b64uDecode(pubB64u);
  if (pub.length !== 65 || pub[0] !== 4) throw new Error('VAPID_PUBLIC_KEY inválida');
  const jwk = { kty: 'EC', crv: 'P-256', d: privB64u.replace(/=+$/, ''), x: b64uEncode(pub.slice(1, 33)), y: b64uEncode(pub.slice(33, 65)), ext: true };
  const key = await subtle().importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  keyCache.set(ck, key);
  return key;
}
export async function vapidAuth(endpoint, subject, pubB64u, privB64u, nowSec = Math.floor(Date.now() / 1000)) {
  const aud = new URL(endpoint).origin;
  const head = b64uEncode(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64uEncode(te.encode(JSON.stringify({ aud, exp: nowSec + 12 * 3600, sub: subject })));
  const unsigned = `${head}.${body}`;
  const sig = await subtle().sign({ name: 'ECDSA', hash: 'SHA-256' }, await vapidKey(pubB64u, privB64u), te.encode(unsigned));
  return `vapid t=${unsigned}.${b64uEncode(sig)}, k=${pubB64u.replace(/=+$/, '')}`;
}

// ---- Criptografia do conteúdo (aes128gcm) ----
export async function encryptPayload(sub, payload, opts = {}) {
  const uaPublic = b64uDecode(sub.keys.p256dh);
  const auth = b64uDecode(sub.keys.auth);
  const asPair = opts.asKeyPair || (await subtle().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']));
  const asPublic = new Uint8Array(await subtle().exportKey('raw', asPair.publicKey));
  const uaKey = await subtle().importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await subtle().deriveBits({ name: 'ECDH', public: uaKey }, asPair.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = (await hmac(prkKey, concat(te.encode('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1])))).slice(0, 32);
  const salt = opts.salt || crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const plain = concat(typeof payload === 'string' ? te.encode(payload) : payload, new Uint8Array([2]));
  const aes = await subtle().importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const cipher = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: nonce }, aes, plain));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

// Envia uma notificação. Retorna o status HTTP do serviço de push.
export async function sendPush(sub, payload, { publicKey, privateKey, subject, ttl = 3600 }) {
  const body = await encryptPayload(sub, payload);
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { TTL: String(ttl), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Urgency: 'high', Authorization: await vapidAuth(sub.endpoint, subject, publicKey, privateKey) },
    body,
  });
  return res.status;
}
