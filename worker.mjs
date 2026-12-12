// Fin Control no Cloudflare Workers: site (public/), API (/api/*) e lembretes a cada 5 min.
import { DurableObject } from 'cloudflare:workers';
import { setPlatform } from '../server/shared.mjs';
import { handleApi } from '../server/api.mjs';
import { runReminders } from '../server/reminders.mjs';

// Onde os dados ficam guardados: um Durable Object (SQLite) com um único "cofre".
export class Store extends DurableObject {
  async getv(key) { return (await this.ctx.storage.get(key)) ?? null; }
  async putv(key, value) { await this.ctx.storage.put(key, value); }
  async delv(key) { await this.ctx.storage.delete(key); }
}

function storeFor(env) {
  const stub = env.STORE.get(env.STORE.idFromName('fincontrol'));
  return {
    async get(key, opts) { const v = await stub.getv(key); if (v == null) return null; return opts?.type === 'json' ? JSON.parse(v) : v; },
    async setJSON(key, value) { await stub.putv(key, JSON.stringify(value)); },
    async set(key, value) { await stub.putv(key, String(value)); },
    async delete(key) { await stub.delv(key); },
  };
}
const bind = (env) => setPlatform({ env, store: () => storeFor(env) });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) { bind(env); return handleApi(request); }
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    bind(env);
    ctx.waitUntil(runReminders());
  },
};
