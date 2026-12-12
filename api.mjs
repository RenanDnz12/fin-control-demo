import { mergeState, parseTaskText, uid, buildICS, live, emptyState } from '../public/core.js';
import { env, store, loadState as loadRaw, wallNow, wallToIso, fala, sendPushAll } from './shared.mjs';
// ajustes de dados aplicados uma única vez cada: ['id', (estadoAtual) => patch]
const MIGRATIONS = [];
const MIG_VERSION = MIGRATIONS.map((m) => m[0]).join(',');

// Primeira vez num servidor novo: copia os dados do app antigo (Netlify) usando o mesmo APP_TOKEN.
async function importFromOld(st) {
  const base = env('OLD_API_URL').replace(/\/$/, '');
  if (!base || !env('APP_TOKEN')) return null;
  try {
    const r = await fetch(`${base}/api/state`, { headers: { 'x-app-token': env('APP_TOKEN') } });
    if (!r.ok) return null;
    const old = await r.json();
    if (!old || !Array.isArray(old.tx)) return null;
    const cur = mergeState(emptyState(), old);
    await st.setJSON('state', cur);
    await st.setJSON('meta', { mig: MIG_VERSION, importedFrom: base, at: Date.now() });
    return cur;
  } catch { return null; }
}

async function loadState(st) {
  let raw = await st.get('state', { type: 'json' });
  if (!raw) raw = await importFromOld(st);
  let cur = raw || await loadRaw(st);
  const meta = (await st.get('meta', { type: 'json' })) || {};
  if (meta.mig === MIG_VERSION) return cur;
  for (const [key, patch] of MIGRATIONS) {
    if (await st.get(key)) continue;
    cur = mergeState(cur, patch(cur));
    await st.setJSON('state', cur);
    await st.set(key, String(Date.now()));
  }
  await st.setJSON('meta', { ...meta, mig: MIG_VERSION });
  return cur;
}

export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function addTaskFromText(st, text, src) {
  const p = parseTaskText(text, wallNow());
  const task = { id: uid(), title: p.title, kind: p.kind, when: p.wall ? wallToIso(p.wall) : null, repeat: p.repeat, remindMin: p.kind === 'evento' ? (p.hasTime ? 60 : 0) : p.hasTime ? 30 : 0, done: false, src, upd: Date.now() };
  const cur = await loadState(st);
  await st.setJSON('state', mergeState(cur, { tasks: [task] }));
  return task;
}

// ---- Alexa ----
const say = (text, end = true) => json({ version: '1.0', response: { outputSpeech: { type: 'PlainText', text }, shouldEndSession: end } });
async function alexa(req, st) {
  const body = await req.json();
  const appId = body?.session?.application?.applicationId || body?.context?.System?.application?.applicationId;
  if (env('ALEXA_SKILL_ID') && appId !== env('ALEXA_SKILL_ID')) return json({ error: 'skill inválida' }, 403);
  const r = body.request || {};
  if (r.type === 'LaunchRequest') return say('Oi! Diga, por exemplo: lembrar de pagar a faculdade dia 22 às 9 horas. Ou pergunte: o que eu tenho hoje?', false);
  if (r.type === 'SessionEndedRequest') return json({ version: '1.0', response: {} });
  const intent = r.intent?.name;
  if (intent === 'AdicionarAtividadeIntent') {
    const text = r.intent.slots?.atividade?.value;
    if (!text) return say('Não entendi a atividade. Pode repetir? Diga: lembrar de, e o que é.', false);
    const t = await addTaskFromText(st, text, 'alexa');
    return say(t.when ? `Anotado: ${t.title}, ${fala(t.when)}.` : `Anotado: ${t.title}. Ficou sem data, você pode definir no app.`);
  }
  if (intent === 'ListarAtividadesIntent') {
    const s = await loadState(st);
    const now = Date.now();
    const next = live(s.tasks).filter((t) => !t.done && t.when && Date.parse(t.when) > now - 3600e3).sort((a, b) => (a.when < b.when ? -1 : 1)).slice(0, 4);
    if (!next.length) return say('Você não tem atividades marcadas.');
    return say('Suas próximas atividades: ' + next.map((t) => `${t.title}, ${fala(t.when)}`).join('. ') + '.');
  }
  if (intent === 'AMAZON.HelpIntent') return say('Você pode dizer: lembrar de ligar para o banco amanhã às 10 horas. Ou: o que eu tenho hoje.', false);
  if (intent === 'AMAZON.StopIntent' || intent === 'AMAZON.CancelIntent') return say('Até mais!');
  return say('Não entendi. Diga: lembrar de, e a atividade com dia e hora.', false);
}

// ---- Mercado (cotações, CDI, ações) ----
async function getJSON(url, ms = 5500) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal, headers: { accept: 'application/json', 'user-agent': 'Fin Control/1.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
const br = (s) => { const [d, m, y] = s.split('/'); return `${y}-${m}-${d}`; };
const toBr = (s) => { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };

async function market(url, st) {
  const tickers = [...new Set((url.searchParams.get('tickers') || '').toUpperCase().split(',').map((s) => s.trim()).filter((s) => /^[A-Z0-9]{4,6}$/.test(s)))].slice(0, 12);
  const from = url.searchParams.get('from') || new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);
  const key = `mkt-${tickers.join('-')}-${from}`.replace(/[^A-Za-z0-9-]/g, '');
  const cached = await st.get(key, { type: 'json' });
  if (cached && Date.now() - cached.at < 10 * 60e3 && !url.searchParams.get('force')) return json(cached);

  const out = { at: Date.now(), fx: {}, cdi: { daily: {}, annual: null }, stocks: [], rates: {}, treasury: [], crypto: {} };
  const pairs = ['USD', 'EUR', 'GBP', 'ARS'];
  const jobs = [];
  // câmbio: PTAX (Banco Central) primeiro, AwesomeAPI como alternativa
  const us = (d) => { const [y, m, dd] = d.split('-'); return `${m}-${dd}-${y}`; };
  const d0 = new Date(Date.now() - 100 * 864e5).toISOString().slice(0, 10), d1 = new Date().toISOString().slice(0, 10);
  for (const p of pairs) {
    jobs.push(getJSON(`https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@moeda='${p}'&@dataInicial='${us(d0)}'&@dataFinalCotacao='${us(d1)}'&$format=json&$select=cotacaoVenda,dataHoraCotacao,tipoBoletim`)
      .then((j) => {
        const byDay = {};
        for (const x of j.value || []) byDay[x.dataHoraCotacao.slice(0, 10)] = x; // último boletim de cada dia
        const days = Object.keys(byDay).sort();
        if (!days.length) throw new Error('PTAX vazia');
        const hist = days.map((d) => byDay[d].cotacaoVenda);
        const bid = hist[hist.length - 1], prev = hist[hist.length - 2] || bid;
        out.fx[p] = { bid, pct: ((bid - prev) / prev) * 100, at: byDay[days[days.length - 1]].dataHoraCotacao, src: 'PTAX/BCB', hist: hist.slice(-30) };
        if (p === 'USD') out.fx[p].h90 = days.map((d) => [d, byDay[d].cotacaoVenda]);
      })
      .catch(() => (p === 'ARS' ? Promise.reject(new Error('sem PTAX')) : Promise.reject(new Error('PTAX falhou'))))
      .catch(() => getJSON(`https://economia.awesomeapi.com.br/json/last/${p}-BRL`).then((j) => {
        const x = j[p + 'BRL']; if (x) out.fx[p] = { bid: +x.bid, pct: +x.pctChange, at: x.create_date, src: 'AwesomeAPI', hist: [] };
      }))
      .catch((e) => { out.fxError = (out.fxError ? out.fxError + '; ' : '') + p + ': ' + String(e.message || e); }));
  }
  const today = new Date().toISOString().slice(0, 10);
  jobs.push(getJSON(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=${toBr(from)}&dataFinal=${toBr(today)}`).then((j) => { for (const x of j) out.cdi.daily[br(x.data)] = +x.valor; }).catch((e) => (out.cdiError = String(e))));
  jobs.push(getJSON('https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json').then((j) => { out.cdi.annual = +j[0].valor; out.cdi.annualDate = br(j[0].data); }).catch(() => {}));
  // Selic meta (432) e IPCA acumulado em 12 meses (13522)
  jobs.push(getJSON('https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json').then((j) => { out.rates.selic = +j[0].valor; }).catch(() => {}));
  jobs.push(getJSON('https://api.bcb.gov.br/dados/serie/bcdata.sgs.13522/dados/ultimos/1?formato=json').then((j) => { out.rates.ipca12 = +j[0].valor; out.rates.ipcaDate = br(j[0].data); }).catch(() => {}));
  // Tesouro Direto (brapi: estes 3 títulos são liberados sem plano pago)
  const tk0 = env('BRAPI_TOKEN');
  jobs.push(getJSON(`https://brapi.dev/api/v2/treasury/indicators?symbols=tesouro-selic-01032031,tesouro-prefixado-com-juros-semestrais-01012037,tesouro-ipca-com-juros-semestrais-15082060${tk0 ? '&token=' + tk0 : ''}`).then((j) => {
    const arr = Array.isArray(j) ? j : j.results || j.indicators || j.data || j.items || Object.values(j).find(Array.isArray) || [];
    out.treasury = arr.map((x) => ({ symbol: x.symbol, bondType: x.bondType || x.name || x.symbol, maturityDate: x.maturityDate, buyRate: x.buyRate ?? x.rate ?? x.anualInvestmentRate, buyPrice: x.buyPrice, indexer: x.indexer, rateType: x.rateInfo?.rateType, rateDesc: x.rateInfo?.description, baseDate: x.baseDate })).filter((x) => x.buyRate != null);
  }).catch((e) => (out.treasuryError = String(e.message || e))));
  // Cripto em reais: CoinGecko, com Mercado Bitcoin como alternativa
  jobs.push(getJSON('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=brl&include_24hr_change=true').then((j) => {
    if (j.bitcoin) out.crypto.BTC = { bid: j.bitcoin.brl, pct: j.bitcoin.brl_24h_change, src: 'CoinGecko' };
    if (j.ethereum) out.crypto.ETH = { bid: j.ethereum.brl, pct: j.ethereum.brl_24h_change, src: 'CoinGecko' };
  }).catch(() => getJSON('https://api.mercadobitcoin.net/api/v4/tickers?symbols=BTC-BRL,ETH-BRL').then((j) => {
    for (const x of j || []) { const c = String(x.pair || '').split('-')[0]; const last = +x.last, open = +x.open; if (c && last) out.crypto[c] = { bid: last, pct: open ? ((last - open) / open) * 100 : null, src: 'Mercado Bitcoin' }; }
  })).catch((e) => (out.cryptoError = String(e.message || e))));
  jobs.push(getJSON('https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=brl&days=90&interval=daily').then((j) => { out.btcH90 = (j.prices || []).map(([ms, v]) => [new Date(ms).toISOString().slice(0, 10), v]); }).catch(() => {}));
  const tk = env('BRAPI_TOKEN');
  for (const t of tickers) {
    const q1 = `https://brapi.dev/api/quote/${t}?range=3mo&interval=1d${tk ? '&token=' + tk : ''}`;
    const q2 = `https://brapi.dev/api/quote/${t}${tk ? '?token=' + tk : ''}`;
    jobs.push(getJSON(q1).catch(() => getJSON(q2)).then((j) => {
      const q = j.results?.[0] || {};
      const hp = (q.historicalDataPrice || []).filter((h) => h.close != null);
      const hist = hp.map((h) => h.close);
      const first = hp[0];
      out.stocks.push({ t, name: q.longName || q.shortName || t, price: q.regularMarketPrice, chg: q.regularMarketChangePercent, low52: q.fiftyTwoWeekLow, high52: q.fiftyTwoWeekHigh, pe: q.priceEarnings, eps: q.earningsPerShare, cap: q.marketCap, logo: q.logourl, hist: hist.slice(-60), h3: first ? { from: new Date(first.date * 1000).toISOString().slice(0, 10), first: first.close } : null });
    }).catch((e) => out.stocks.push({ t, error: String(e) })));
  }
  await Promise.all(jobs);
  // moedas sem PTAX (ex.: peso argentino): cruzamento pelo dólar
  const missing = pairs.filter((p) => !out.fx[p]);
  if (missing.length && out.fx.USD) {
    try {
      const er = await getJSON('https://open.er-api.com/v6/latest/USD');
      for (const p of missing) {
        const r = er?.rates?.[p];
        if (r > 0) out.fx[p] = { bid: out.fx.USD.bid / r, pct: null, at: er.time_last_update_utc, src: 'cruzado USD (ExchangeRate-API)', hist: [] };
      }
      if (missing.every((p) => out.fx[p])) delete out.fxError;
    } catch (e) { out.fxError = (out.fxError ? out.fxError + '; ' : '') + 'cruzamento: ' + String(e.message || e); }
  }
  out.stocks.sort((a, b) => tickers.indexOf(a.t) - tickers.indexOf(b.t));
  if (Object.keys(out.fx).length) await st.setJSON(key, out).catch(() => {});
  return json(out);
}

// ---- IA (Anthropic) ----
const geminiKey = () => env('gemini_key') || env('GEMINI_KEY') || env('GEMINI_API_KEY');
const aiProvider = () => (geminiKey() ? 'gemini' : env('ANTHROPIC_API_KEY') ? 'anthropic' : null);
async function ai(req) {
  const prov = aiProvider();
  if (!prov) return json({ error: 'Nenhuma IA configurada. Coloque a chave do Gemini (grátis) no servidor.' }, 500);
  const { messages = [], context = {} } = await req.json();
  const system = `Você é o assistente financeiro pessoal do app Fin Control. Responda em português do Brasil, direto, informal e prático, usando os dados abaixo (valores em R$).
Regras:
- Use os números do contexto; não invente dados. Se faltar informação, diga o que ele precisa informar no app.
- Conta Nubank rende ${context?.config?.cdiPct ?? 100}% do CDI só após 30 dias do depósito (retroativo, dias úteis). Considere isso ao sugerir onde deixar dinheiro.
- Meta de gastos: no máximo ${context?.config?.limitPct ?? 15}% do salário por mês. Aponte onde cortar com valores concretos.
- Sobre ações e investimentos: explique indicadores e riscos de forma educativa e factual. Não faça recomendação personalizada de compra ou venda; deixe claro que a decisão é dele e que você não é consultor de investimentos.
- Respostas curtas (até ~250 palavras), use listas quando ajudar.
Contexto atual (JSON):
${JSON.stringify(context).slice(0, 60000)}`;
  const msgs = messages.slice(-12).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 8000) }));
  if (prov === 'gemini') {
    const model = env('GEMINI_MODEL', 'gemini-3.6-flash');
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': geminiKey() },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: msgs.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })), generationConfig: { maxOutputTokens: 1500, temperature: 0.4 } }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const k = geminiKey();
      const hint = /key/i.test(j?.error?.message || '') ? ` (a chave cadastrada tem ${k.length} caracteres e começa com "${k.slice(0, 4)}"; a do Gemini começa com "AQ." ou "AIza")` : '';
      return json({ error: (j?.error?.message || 'Erro no Gemini (HTTP ' + r.status + ')') + hint }, 502);
    }
    const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n').trim();
    return json({ text: text || 'Sem resposta do Gemini. Tente de novo.', provider: 'gemini' });
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env('AI_MODEL', 'claude-haiku-5-5'), max_tokens: 1500, system, messages: msgs }),
  });
  const j = await r.json();
  if (!r.ok) return json({ error: j?.error?.message || 'Erro na IA' }, 502);
  return json({ text: (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n'), provider: 'anthropic' });
}

export async function handleApi(req) {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
  const st = store();
  try {
    if (route === 'alexa' && req.method === 'POST') return await alexa(req, st);
    const token = req.headers.get('x-app-token') || url.searchParams.get('token');
    if (!env('APP_TOKEN') || token !== env('APP_TOKEN')) return json({ error: 'Token inválido. Confira o APP_TOKEN no servidor e na engrenagem do app.' }, 401);

    if (route === 'state' && req.method === 'GET') return json(await loadState(st));
    if (route === 'state' && req.method === 'PUT') {
      const body = await req.json();
      const merged = mergeState(await loadState(st), body);
      await st.setJSON('state', merged);
      return json(merged);
    }
    if (route === 'task' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const text = b.text || b.title || url.searchParams.get('text');
      if (!text) return json({ error: 'Envie {"text": "..."}' }, 400);
      const t = await addTaskFromText(st, text, b.src || 'atalho');
      return json({ ok: true, task: t, fala: t.when ? `${t.title}, ${fala(t.when)}` : t.title });
    }
    if (route === 'calendar.ics') {
      const s = await loadState(st);
      return new Response(buildICS(live(s.tasks), 'Fin Control'), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (route === 'market') return await market(url, st);
    if (route === 'ai' && req.method === 'POST') return await ai(req);
    if (route === 'push-key') { const key = env('VAPID_PUBLIC_KEY') || null; return json({ key, faltando: ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'].filter((n) => !env(n)) }); }
    if (route === 'config') return json({ ai: aiProvider() });
    if (route === 'push-sub' && req.method === 'POST') {
      const sub = await req.json();
      const subs = ((await st.get('subs', { type: 'json' })) || []).filter((s) => s.endpoint !== sub.endpoint);
      subs.push(sub);
      await st.setJSON('subs', subs.slice(-10));
      return json({ ok: true, total: subs.length });
    }
    if (route === 'push-test' && req.method === 'POST') {
      const n = await sendPushAll(st, { title: 'Fin Control', body: 'Notificações funcionando.', tag: 'teste', url: '/#agenda' });
      return json({ ok: n > 0, sent: n });
    }
    return json({ error: 'rota não encontrada' }, 404);
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
}

export { loadState };
