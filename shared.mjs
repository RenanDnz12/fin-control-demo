import { emptyState } from '../public/core.js';
import { sendPush } from './webpush.mjs';

// ---- Plataforma (Cloudflare Workers ou Netlify) ----
// Cada plataforma informa onde ler as variáveis e como guardar os dados.
const P = { env: () => ({}), store: null };
export function setPlatform({ env, store }) { if (env) P.env = typeof env === 'function' ? env : () => env; if (store) P.store = store; }

// aceita o nome em qualquer caixa (VAPID_PUBLIC_KEY, vapid_public_key...)
export const env = (k, d = '') => {
  const all = P.env() || {};
  let v = all[k];
  if (!v) { const want = k.toLowerCase().replace(/[^a-z0-9]/g, ''); const hit = Object.keys(all).find((x) => x.toLowerCase().replace(/[^a-z0-9]/g, '') === want); if (hit) v = all[hit]; }
  return (typeof v === 'string' ? v : '').trim() || d;
};
export const TZ = () => env('TZ_NAME', 'America/Sao_Paulo');
export const store = () => { if (!P.store) throw new Error('armazenamento não configurado'); return P.store(); };
export async function loadState(st) { return (await st.get('state', { type: 'json' })) || emptyState(); }

export function wallNow(tz = TZ(), ms = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour === 24 ? 0 : +p.hour, mi: +p.minute };
}
export function wallToIso(w, tz = TZ()) {
  const guess = Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi);
  const n = wallNow(tz, guess);
  const off = Date.UTC(n.y, n.m - 1, n.d, n.h, n.mi) - guess;
  return new Date(guess - off).toISOString();
}
export const fala = (iso) => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ(), weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
export const horaCurta = (iso) => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ(), weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export const vapidOk = () => !!(env('VAPID_PUBLIC_KEY') && env('VAPID_PRIVATE_KEY'));
export async function sendPushAll(st, payload) {
  if (!vapidOk()) return 0;
  const cfg = { publicKey: env('VAPID_PUBLIC_KEY'), privateKey: env('VAPID_PRIVATE_KEY'), subject: env('VAPID_SUBJECT', 'mailto:fincontrol@example.com') };
  const subs = (await st.get('subs', { type: 'json' })) || [];
  const keep = []; let ok = 0;
  for (const s of subs) {
    try {
      const status = await sendPush(s, JSON.stringify(payload), cfg);
      if (status === 404 || status === 410) continue; // aparelho desativou as notificações
      if (status >= 200 && status < 300) ok++;
      keep.push(s);
    } catch { keep.push(s); }
  }
  if (keep.length !== subs.length) await st.setJSON('subs', keep);
  return ok;
}
