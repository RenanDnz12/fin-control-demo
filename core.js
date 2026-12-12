// Fin Control — lógica pura (usada pelo app e pelas Netlify Functions)

export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

export function addDays(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
export const dow = (s) => new Date(s + 'T00:00:00Z').getUTCDay();
export const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export function todayLocal(d = new Date()) { return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()); }

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// ---------- Ciclos (mês financeiro) ----------
export function cycleKey(date, cycleDay = 1) {
  let [y, m, d] = date.split('-').map(Number);
  if (d < cycleDay) { m--; if (m < 1) { m = 12; y--; } }
  return `${y}-${pad(m)}`;
}
export function shiftKey(key, n) {
  let [y, m] = key.split('-').map(Number);
  m += n;
  while (m < 1) { m += 12; y--; }
  while (m > 12) { m -= 12; y++; }
  return `${y}-${pad(m)}`;
}
export function cycleRange(key, cycleDay = 1) {
  const [y, m] = key.split('-').map(Number);
  const start = ymd(y, m, Math.min(cycleDay, daysIn(y, m)));
  const [ny, nm] = shiftKey(key, 1).split('-').map(Number);
  const end = addDays(ymd(ny, nm, Math.min(cycleDay, daysIn(ny, nm))), -1);
  return { start, end };
}
export function keyLabel(key) { const [y, m] = key.split('-').map(Number); return `${MES_CURTO[m - 1]}/${y}`; }

// ---------- Categorias ----------
export const CATS = ['Salário', 'Pix recebido', 'Outras entradas', 'Rendimento', 'Alimentação', 'Mercado e casa', 'Moradia', 'Educação', 'Transporte', 'Lazer', 'Esporte e saúde', 'Compras', 'Assinaturas', 'Cartão de crédito', 'Pix para pessoas', 'Outros', 'Transferência própria', 'Investimento', 'Empréstimo'];
export const NEUTRAL = ['Transferência própria', 'Investimento', 'Empréstimo'];
// lançamentos já conhecidos (vale até você mudar a categoria no app)
export const KNOWN = {};

export const DEFAULT_RULES = [
  // troque pelos seus dados: seu nome (transferências entre suas contas) e o nome da empresa que paga seu salário
  { pat: 'SEU NOME COMPLETO', cat: 'Transferência própria' },
  { pat: 'NOME DA SUA EMPRESA', cat: 'Salário' },
  { pat: 'SOCIEDADE EDUCACIONAL|FACULDADE|UNIVERSIDADE|ESCOLA', cat: 'Educação' },
  { pat: 'PAGAMENTO DE FATURA', cat: 'Cartão de crédito' },
  { pat: 'RDB|CAIXINHA|APLICACAO|RESGATE|DINHEIRO GUARDADO', cat: 'Investimento' },
  { pat: 'RENDIMENTO', cat: 'Rendimento' },
  { pat: 'MINIMERCADO|SUPERMERCADO|ATACAD|HORTIFRUTI|PADARIA|ASSAI|CARREFOUR', cat: 'Mercado e casa' },
  { pat: 'INGRESSO|TICKET|CINEMA|SYMPLA|EVENTIM', cat: 'Lazer' },
  { pat: 'ESPORTIV|ACADEMIA|SMART ?FIT|GYM|FARMACIA|DROGA', cat: 'Esporte e saúde' },
  { pat: 'IMOVEIS|ALUGUEL|CONDOMINIO|ENEL|EDP|SABESP|ENERGIA', cat: 'Moradia' },
  { pat: 'IFOOD|RESTAURANTE|LANCHONETE|PIZZ|BURGER|LANCHE', cat: 'Alimentação' },
  { pat: 'UBER|99 ?POP|99APP|POSTO|COMBUSTIVEL|ESTACIONAMENTO', cat: 'Transporte' },
  { pat: 'NETFLIX|SPOTIFY|PRIME VIDEO|DISNEY|YOUTUBE|APPLE\\.COM|GOOGLE ?ONE', cat: 'Assinaturas' },
  { pat: 'MARKETPLACE|SHOPEE|AMAZON|MAGALU|MERCADOLIVRE|ALIEXPRESS|KABUM', cat: 'Compras' },
];

export function parseDesc(desc) {
  const parts = String(desc || '').split(' - ').map((s) => s.trim());
  const type = parts[0] || '';
  const payee = (parts[1] || type).replace(/\s+/g, ' ').trim();
  const doc = parts[2] || '';
  return { type, payee, person: /•••|\*\*\*/.test(doc) };
}

const reCache = new Map();
function re(p) { if (!reCache.has(p)) { try { reCache.set(p, new RegExp(norm(p), 'i')); } catch { reCache.set(p, /$^/); } } return reCache.get(p); }

export function classify(tx, rules = []) {
  if (tx.catUser) return tx.catUser;
  if (KNOWN[tx.id]) return KNOWN[tx.id];
  const text = norm(tx.type + ' ' + tx.payee);
  for (const r of rules) if (!r.del && re(r.pat).test(norm(tx.payee))) return r.cat;
  for (const r of DEFAULT_RULES) if (re(r.pat).test(text)) return r.cat;
  if (tx.person) return tx.amount > 0 ? 'Pix recebido' : 'Pix para pessoas';
  return tx.amount > 0 ? 'Outras entradas' : 'Outros';
}

// ---------- CSV ----------
function splitCSV(line) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

export function parseNubankCSV(text) {
  const lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { rows: [], kind: 'vazio' };
  const head = splitCSV(lines[0]).map((h) => norm(h).trim());
  const iData = head.indexOf('DATA'), iVal = head.indexOf('VALOR'), iId = head.indexOf('IDENTIFICADOR'), iDesc = head.indexOf('DESCRICAO');
  if (iData < 0 || iVal < 0) {
    if (head.includes('TITLE') && head.includes('AMOUNT')) return { rows: [], kind: 'cartao' };
    return { rows: [], kind: 'desconhecido' };
  }
  const rows = [];
  for (const l of lines.slice(1)) {
    let f = splitCSV(l);
    if (iDesc === f.length - 1 || iDesc < 0) { /* ok */ } else if (f.length > head.length) {
      f = [...f.slice(0, iDesc), f.slice(iDesc).join(',')];
    }
    const [dd, mm, yy] = (f[iData] || '').trim().split('/');
    if (!yy) continue;
    const amount = Math.round(parseFloat(String(f[iVal]).replace(',', '.')) * 100) / 100;
    if (!isFinite(amount)) continue;
    const desc = (iDesc >= 0 ? f.slice(iDesc).join(',') : '').trim();
    const date = ymd(+yy, +mm, +dd);
    const id = (f[iId] || '').trim() || `h-${date}-${amount}-${norm(desc).slice(0, 40)}`;
    rows.push({ id, date, amount, desc, ...parseDesc(desc) });
  }
  return { rows, kind: 'conta' };
}

export function mergeTx(state, rows, now = Date.now()) {
  const map = new Map(state.tx.map((t) => [t.id, t]));
  let added = 0, updated = 0, same = 0;
  for (const r of rows) {
    const cur = map.get(r.id);
    if (!cur) { map.set(r.id, { ...r, upd: now }); added++; }
    else if (cur.del || cur.date !== r.date || cur.amount !== r.amount || cur.desc !== r.desc) {
      map.set(r.id, { ...cur, ...r, catUser: cur.catUser, del: false, upd: now }); updated++;
    } else same++;
  }
  state.tx = [...map.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { added, updated, same };
}

// ---------- Sincronização ----------
export const COLLECTIONS = ['tx', 'tasks', 'goals', 'snaps', 'rules', 'notes'];
export function emptyState() { return { v: 2, tx: [], tasks: [], goals: [], snaps: [], rules: [], notes: [], settings: {} }; }
export function mergeState(a, b) {
  const out = emptyState();
  for (const k of COLLECTIONS) {
    const m = new Map();
    for (const it of [...((a && a[k]) || []), ...((b && b[k]) || [])]) {
      if (!it || !it.id) continue;
      const p = m.get(it.id);
      if (!p || (it.upd || 0) >= (p.upd || 0)) m.set(it.id, it);
    }
    out[k] = [...m.values()];
  }
  const sa = (a && a.settings) || {}, sb = (b && b.settings) || {};
  out.settings = (sb.upd || 0) >= (sa.upd || 0) ? { ...sa, ...sb } : { ...sb, ...sa };
  out.tx.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
  return out;
}
export const live = (arr) => (arr || []).filter((x) => !x.del);

// ---------- Estatísticas e limite ----------
export function stats(state, key) {
  const cd = state.settings.cycleDay || 1;
  const rules = live(state.rules);
  const r = { key, inc: 0, out: 0, sal: 0, byCat: {}, count: 0 };
  for (const t of live(state.tx)) {
    if (cycleKey(t.date, cd) !== key) continue;
    const cat = classify(t, rules);
    if (NEUTRAL.includes(cat)) continue;
    r.count++;
    if (t.amount > 0) { r.inc += t.amount; if (cat === 'Salário') r.sal += t.amount; }
    else { r.out += -t.amount; r.byCat[cat] = (r.byCat[cat] || 0) - t.amount; }
  }
  return r;
}

export function statsRange(state, start, end) {
  const rules = live(state.rules), excl = state.settings.limitExclude || [];
  const r = { start, end, inc: 0, out: 0, sal: 0, byCat: {}, spentLimit: 0, count: 0 };
  for (const t of live(state.tx)) {
    if (t.date < start || t.date > end) continue;
    const cat = classify(t, rules);
    if (NEUTRAL.includes(cat)) continue;
    r.count++;
    if (t.amount > 0) { r.inc += t.amount; if (cat === 'Salário') r.sal += t.amount; }
    else { r.out += -t.amount; r.byCat[cat] = (r.byCat[cat] || 0) - t.amount; if (!excl.includes(cat)) r.spentLimit += -t.amount; }
  }
  return r;
}

export function limitStatus(state, key, today) {
  const s = state.settings;
  const cur = stats(state, key);
  const prev = stats(state, shiftKey(key, -1));
  const autoBase = prev.sal || cur.sal;
  const base = s.salaryBase > 0 ? +s.salaryBase : autoBase;
  const excl = s.limitExclude || [];
  let spent = 0;
  for (const [c, v] of Object.entries(cur.byCat)) if (!excl.includes(c)) spent += v;
  const pct = s.limitPct ?? 15;
  const limit = (base * pct) / 100;
  const ratio = limit > 0 ? spent / limit : 0;
  const { start, end } = cycleRange(key, s.cycleDay || 1);
  const t = today || start;
  const daysLeft = t > end ? 0 : Math.max(1, dayDiff(t < start ? start : t, end) + 1);
  return {
    key, base, auto: !(s.salaryBase > 0), autoBase, pct, limit, spent, ratio,
    left: limit - spent, daysLeft, perDay: daysLeft ? (limit - spent) / daysLeft : 0,
    level: limit <= 0 ? 'none' : ratio >= 1 ? 'over' : ratio >= 0.8 ? 'warn' : 'ok', start, end,
  };
}

// ---------- Rendimento Nubank (100% CDI após 30 dias, retroativo, dias úteis) ----------
export function simulate(state, cdiMap = {}, today) {
  const s = state.settings;
  const pct = (s.cdiPct ?? 100) / 100;
  const car = s.carencia ?? 30;
  const lifo = s.order === 'lifo';
  const txs = live(state.tx).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const snaps = live(state.snaps).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!txs.length && !snaps.length) return null;
  const first = [txs[0] && txs[0].date, snaps[0] && snaps[0].date].filter(Boolean).sort()[0];
  const start = addDays(first, -1);
  const end = [today, txs.length ? txs[txs.length - 1].date : '', snaps.length ? snaps[snaps.length - 1].date : ''].sort().pop();
  const keys = Object.keys(cdiMap).sort();
  const lastKnown = keys[keys.length - 1] || '0000';
  const lastRate = cdiMap[lastKnown] || 0;
  const rateOf = (d) => (cdiMap[d] != null ? cdiMap[d] / 100 : d > lastKnown && dow(d) % 6 !== 0 ? lastRate / 100 : 0);
  const txBy = {}; for (const t of txs) (txBy[t.date] = txBy[t.date] || []).push(t);
  const snapBy = {}; for (const x of snaps) snapBy[x.date] = x;

  let yf = 1; // fração do rendimento bruto que aparece no saldo (aprendida com os saldos informados)
  function run(B0, probe) {
    let lots = B0 > 0 ? [{ a: B0, s: '1900-01-01', p: 0 }] : [];
    const series = [], monthly = {}, recon = [];
    let lost = 0;
    const withdraw = (x) => {
      const order = lifo ? [...lots].reverse() : lots;
      for (const lot of order) {
        if (x <= 1e-9) break;
        if (lot.a <= 0) continue;
        const take = Math.min(lot.a, x);
        const frac = take / lot.a;
        lost += lot.p * frac;
        lot.p -= lot.p * frac;
        lot.a -= take;
        x -= take;
      }
      lots = lots.filter((l) => l.a > 1e-9 || l.a < 0);
      if (x > 1e-9) lots.push({ a: -x, s: '1900-01-01', p: 0 });
    };
    for (let d = addDays(start, 1); d <= end; d = addDays(d, 1)) {
      const r = rateOf(d) * pct;
      let y = 0;
      for (const lot of lots) {
        if (lot.a <= 0) continue;
        const age = dayDiff(lot.s, d);
        if (r > 0) { const inc = (lot.a + lot.p) * r * yf; if (age > car) { lot.a += inc; y += inc; } else lot.p += inc; }
        if (age > car && lot.p > 0) { lot.a += lot.p; y += lot.p; lot.p = 0; }
      }
      const ym = d.slice(0, 7);
      monthly[ym] = (monthly[ym] || 0) + y;
      for (const t of txBy[d] || []) { if (t.amount > 0) lots.push({ a: t.amount, s: d, p: 0 }); else withdraw(-t.amount); }
      // compensa saldo negativo com entradas
      let neg = lots.filter((l) => l.a < 0).reduce((x, l) => x + l.a, 0);
      if (neg < 0) { lots = lots.filter((l) => l.a >= 0); withdraw(-neg); }
      let total = lots.reduce((x, l) => x + l.a, 0);
      const sn = snapBy[d];
      if (sn) {
        if (probe) return total;
        const diff = sn.v - total;
        recon.push({ d, real: sn.v, sim: total, diff });
        if (diff > 0) lots.unshift({ a: diff, s: '1900-01-01', p: 0 }); else if (diff < 0) withdraw(-diff);
        total = sn.v;
      }
      series.push({ d, v: total, y });
    }
    if (probe) return null;
    const carencia = lots.filter((l) => l.a > 0 && dayDiff(l.s, end) <= car).map((l) => ({ a: l.a, s: l.s, p: l.p, from: addDays(l.s, car + 1) }));
    const pending = carencia.reduce((x, l) => x + l.p, 0);
    return { series, monthly, recon, carencia, pending, lost, balance: series.length ? series[series.length - 1].v : B0 };
  }

  let B0 = +s.initialBalance || 0;
  let calibrated = false;
  if (snaps.length) {
    calibrated = true;
    const target = snaps[0].v;
    const f = (b) => run(b, true) - target;
    let lo = 0, hi = Math.abs(target) + txs.reduce((x, t) => x + Math.abs(t.amount), 0) + 1;
    if (f(lo) >= 0) B0 = 0;
    else {
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (f(mid) < 0) lo = mid; else hi = mid; }
      B0 = (lo + hi) / 2;
    }
  }
  // a conta não fica negativa: o saldo inicial precisa cobrir a pior sequência de saídas
  let run0 = 0, minRun = 0;
  for (const t of txs) { if (snaps.length && t.date > snaps[0].date) break; run0 += t.amount; minRun = Math.min(minRun, run0); }
  let gap = false;
  if (B0 < -minRun - 0.01) { B0 = -minRun; gap = calibrated; }
  let out = run(B0, false);
  // Aprende com os saldos reais: quanto do rendimento calculado realmente apareceu na conta
  // (IR descontado, dia/horário do crédito). Vale para os próximos dias.
  let sumReal = 0, sumEst = 0;
  for (let i = 1; i < snaps.length; i++) {
    const pv = snaps[i - 1], sn = snaps[i];
    const mov = txs.filter((t) => t.date > pv.date && t.date <= sn.date).reduce((a, t) => a + t.amount, 0);
    const est = out.series.filter((p) => p.d > pv.date && p.d <= sn.date).reduce((a, p) => a + p.y, 0);
    if (est > 3) { sumReal += sn.v - pv.v - mov; sumEst += est; }
  }
  const learned = sumEst > 3 ? Math.min(1.05, Math.max(0.5, sumReal / sumEst)) : null;
  if (s.yieldFactor > 0 || learned != null) { yf = s.yieldFactor > 0 ? +s.yieldFactor : learned; out = run(B0, false); }
  out.yf = yf; out.yfLearned = learned;
  out.B0 = B0; out.calibrated = calibrated; out.gap = gap; out.start = start; out.end = end;
  out.cdiLast = lastRate; out.cdiLastDate = lastKnown;
  return out;
}

export function irRate(days) { return days <= 180 ? 0.225 : days <= 360 ? 0.2 : days <= 720 ? 0.175 : 0.15; }

// ---------- Metas / projetos de vida ----------
export function monthsBetween(fromYmd, toYmd) {
  const [y1, m1] = fromYmd.split('-').map(Number), [y2, m2] = toYmd.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1);
}
export function goalCalc(g, cdiAnnualPct = 14, today) {
  const target = +g.target || 0, saved = +g.saved || 0, monthly = +g.monthly || 0;
  const r = Math.pow(1 + ((cdiAnnualPct / 100) * (g.cdiPct ?? 100)) / 100, 1 / 12) - 1;
  const left = Math.max(0, target - saved);
  const done = target > 0 ? Math.min(1, saved / target) : 0;
  let months = null, b = saved;
  if (target > 0) for (let i = 0; i <= 600; i++) { if (b >= target) { months = i; break; } b = b * (1 + r) + monthly; }
  let need = null, n = null;
  if (g.deadline && today && target > 0) {
    n = monthsBetween(today, g.deadline);
    if (n > 0) { const f = Math.pow(1 + r, n); need = Math.max(0, r > 0 ? ((target - saved * f) * r) / (f - 1) : (target - saved) / n); }
  }
  let eta = null;
  if (months != null && today) { const [y, m] = today.split('-').map(Number); eta = shiftKey(`${y}-${pad(m)}`, months); }
  return { target, saved, monthly, left, done, months, eta, need, n, r };
}

// ---------- Valores em formato brasileiro ----------
export function parseMoney(v) {
  let x = String(v ?? '').replace(/[R$\s]/g, '').trim();
  if (!x) return NaN;
  const neg = /^-/.test(x); x = x.replace(/^[-+]/, '');
  if (x.includes(',')) x = x.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, '');
  const n = parseFloat(x);
  return isFinite(n) ? (neg ? -n : n) : NaN;
}

// ---------- Tipos de atividade ----------
export const KINDS = { evento: 'Evento', pagamento: 'Pagamento', tarefa: 'Tarefa' };
export function guessKind(text) {
  const t = norm(text);
  if (/\b(PAGAR|PAGAMENTO|FATURA|BOLETO|CONTA DE|ALUGUEL|MENSALIDADE|PIX PARA|TRANSFERIR|IPVA|IPTU|PARCELA|DEPOSITAR)\b/.test(t)) return 'pagamento';
  if (/\b(SHOW|FESTA|ANIVERSARIO|NIVER|JOGO|CINEMA|TEATRO|VIAGEM|VOO|CASAMENTO|EVENTO|INGRESSO|REUNIAO|JANTAR|ALMOCO|CHURRASCO|BALADA|ENCONTRO|CONSULTA|DENTISTA|MEDICO|EXAME|PROVA|AULA|PALESTRA|CONGRESSO|FESTIVAL|PARTIDA|CORRIDA|BAR|RESTAURANTE|FORMATURA|BATIZADO|HAPPY HOUR)\b/.test(t)) return 'evento';
  return 'tarefa';
}

// ---------- Linguagem natural (pt-BR) para atividades ----------
const NUMW = [
  ['vinte e tres', 23], ['vinte e duas', 22], ['vinte e dois', 22], ['vinte e uma', 21], ['vinte e um', 21], ['trinta e um', 31], ['trinta', 30],
  ['vinte', 20], ['dezenove', 19], ['dezoito', 18], ['dezessete', 17], ['dezesseis', 16], ['quinze', 15], ['quatorze', 14], ['catorze', 14],
  ['treze', 13], ['doze', 12], ['onze', 11], ['dez', 10], ['nove', 9], ['oito', 8], ['sete', 7], ['seis', 6], ['cinco', 5], ['quatro', 4],
  ['tres', 3], ['duas', 2], ['dois', 2], ['uma', 1], ['um', 1],
];
const NUM = `(\\d{1,2}|${NUMW.map((x) => x[0]).join('|')})`;
const toNum = (s) => { if (/^\d+$/.test(s)) return +s; const f = NUMW.find((x) => x[0] === s); return f ? f[1] : NaN; };
const WD = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
const MES_IDX = { janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
const B = '(?<![a-z0-9])', E = '(?![a-z0-9])';

function wallAdd(w, mins) {
  const t = new Date(Date.UTC(w.y, w.m - 1, w.d, w.h || 0, (w.mi || 0) + mins));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() };
}
const wallYmd = (w) => ymd(w.y, w.m, w.d);
const wallDow = (w) => dow(wallYmd(w));

// now = {y,m,d,h,mi} no relógio local do usuário
export function parseTaskText(input, now) {
  const orig = String(input || '').trim();
  // trabalhamos numa versão minúscula sem acento, com o mesmo comprimento (NFD remove acentos, então mapeamos char a char)
  const low = orig.split('').map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().charAt(0) || ' ').join('');
  const cut = []; // intervalos [i,j) removidos do título
  const take = (rx) => { const m = rx.exec(low); if (!m) return null; cut.push([m.index, m.index + m[0].length]); return m; };
  let repeat = 'none', date = null, time = null, rel = null, monthlyDay = null;

  let m;
  if ((m = take(new RegExp(`${B}tod[oa]s? (?:os )?dias? ${NUM}${E}`)))) { repeat = 'monthly'; monthlyDay = toNum(m[1]); }
  else if ((m = take(new RegExp(`${B}(?:tod[oa]s? (?:as? |os )?)(segunda|terca|quarta|quinta|sexta|sabado|domingo)s?(?:[- ]feiras?)?${E}`)))) { repeat = 'weekly'; date = { wd: WD[m[1]] }; }
  else if (take(new RegExp(`${B}(?:todo dia|todos os dias|diariamente)${E}`))) repeat = 'daily';
  else if (take(new RegExp(`${B}(?:toda semana|semanalmente)${E}`))) repeat = 'weekly';
  else if (take(new RegExp(`${B}(?:todo mes|todos os meses|mensalmente)${E}`))) repeat = 'monthly';
  else if (take(new RegExp(`${B}(?:todo ano|anualmente)${E}`))) repeat = 'yearly';

  if ((m = take(new RegExp(`${B}(?:daqui a|daqui|em|dentro de) ${NUM} (minutos?|horas?|dias?|semanas?)${E}`)))) {
    const n = toNum(m[1]); const u = m[2][0];
    rel = u === 'm' ? n : u === 'h' ? n * 60 : u === 'd' ? n * 1440 : n * 10080;
    if (u === 'd' || u === 's') { rel = null; date = { add: u === 'd' ? n : n * 7 }; }
  }
  if (!date) {
    if (take(new RegExp(`${B}depois de amanha${E}`))) date = { add: 2 };
    else if (take(new RegExp(`${B}amanha${E}`))) date = { add: 1 };
    else if (take(new RegExp(`${B}hoje${E}`))) date = { add: 0 };
  }
  if (!date && (m = take(/(?<!\d)(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)/))) date = { d: +m[1], m: +m[2], y: m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : null };
  if (!date && (m = take(new RegExp(`${B}(?:dia )?${NUM} de (${Object.keys(MES_IDX).join('|')})(?: de (\\d{4}))?${E}`)))) date = { d: toNum(m[1]), m: MES_IDX[m[2]], y: m[3] ? +m[3] : null };
  if (!date && monthlyDay == null && (m = take(new RegExp(`${B}(?:no |para o |pro )?dia ${NUM}${E}`)))) date = { d: toNum(m[1]) };
  if (!date && (m = take(new RegExp(`${B}(?:na |no |nesta |neste |essa |esse |(proxim[oa]) )?(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:[- ]feira)?${E}`)))) date = { wd: WD[m[2]], next: !!m[1] };

  // horário
  const per = (h, p) => { if (!p) return h; if (/tarde|noite/.test(p) && h < 12) return h + 12; if (/madrugada|manha/.test(p) && h === 12) return 0; return h; };
  const minOf = (s) => (!s ? 0 : s === 'meia' ? 30 : toNum(s));
  if ((m = take(/(?:(?:as|a partir das|pelas) )?(?<!\d)(\d{1,2})(?:h|:)(\d{2})(?!\d)(?: ?(?:da|de) (manha|tarde|noite|madrugada))?/))) time = { h: per(+m[1], m[3]), mi: +m[2] };
  else if ((m = take(new RegExp(`${B}(?:(?:as|ao) )?meio[- ]dia(?: e (meia|${NUM.slice(1, -1)}))?${E}`)))) time = { h: 12, mi: minOf(m[1]) };
  else if (take(new RegExp(`${B}(?:(?:a|as) )?meia[- ]noite${E}`))) time = { h: 0, mi: 0 };
  else if ((m = take(new RegExp(`${B}(?:as|pelas|a partir das|a) ${NUM}(?: ?(?:horas?|h)${E})?(?: e (meia|${NUM.slice(1, -1)})(?: minutos?)?)?(?: (?:da|de) (manha|tarde|noite|madrugada))?${E}`)))) {
    let h = toNum(m[1]); const p = m[3];
    if (!p && h >= 1 && h <= 5) h += 12;
    time = { h: per(h, p), mi: minOf(m[2]) };
  } else if ((m = take(new RegExp(`${B}${NUM} ?(?:horas?|h)${E}(?: e (meia|${NUM.slice(1, -1)})(?: minutos?)?)?(?: (?:da|de) (manha|tarde|noite|madrugada))?`)))) time = { h: per(toNum(m[1]), m[3]), mi: minOf(m[2]) };
  else if ((m = take(new RegExp(`${B}${NUM} (?:da|de) (manha|tarde|noite|madrugada)${E}`)))) time = { h: per(toNum(m[1]), m[2]), mi: 0 };
  if (time && (time.h > 23 || time.mi > 59 || isNaN(time.h))) time = null;

  // título
  let title = '';
  const sorted = cut.sort((a, b) => a[0] - b[0]);
  let pos = 0;
  for (const [i, j] of sorted) { if (i >= pos) { title += orig.slice(pos, i) + ' '; pos = j; } else pos = Math.max(pos, j); }
  title += orig.slice(pos);
  title = title.replace(/\s+/g, ' ').trim();
  title = title.replace(/^(?:alexa,?\s*)?(?:(?:me|pra me|para me)\s+)?(?:lembr(?:ar|e|a)(?:-me)?|anot(?:ar|a|e)|adicion(?:ar|a|e)|agend(?:ar|a|e)|lembrete|cri(?:ar|a))\s*(?:(?:de|que|um|uma|para|pra|a|o)\s+)?(?:(?:lembrete|atividade|tarefa|compromisso)\s+(?:de|para|pra)?\s*)?/i, '');
  for (let k = 0; k < 4; k++) title = title.replace(/[\s,.;-]+(?:às|as|no|na|em|de|do|da|para|pra|dia|e|o|a)$/i, '').replace(/^(?:às|as|no|na|em|de|para|pra|e)\s+/i, '').trim();
  title = title.replace(/[\s,.;-]+$/, '');
  if (title) title = title[0].toUpperCase() + title.slice(1);

  // resolve data
  let w = null;
  if (rel != null) w = wallAdd(now, rel);
  else if (date || time || repeat !== 'none') {
    let base = { y: now.y, m: now.m, d: now.d };
    if (repeat === 'monthly' && monthlyDay) date = { d: monthlyDay };
    if (date) {
      if (date.add != null) base = wallAdd({ ...base, h: 0, mi: 0 }, date.add * 1440);
      else if (date.wd != null) {
        let diff = (date.wd - wallDow(now) + 7) % 7;
        if (date.next && diff === 0) diff = 7;
        if (diff === 0 && time && (time.h * 60 + time.mi) <= (now.h * 60 + now.mi)) diff = 7;
        base = wallAdd({ ...base, h: 0, mi: 0 }, diff * 1440);
      } else if (date.d) {
        let y = date.y || now.y, mo = date.m || now.m;
        if (!date.m && date.d < now.d) { mo++; if (mo > 12) { mo = 1; y++; } }
        if (!date.y && date.m && ymd(y, mo, 1) < ymd(now.y, now.m, 1)) y++;
        base = { y, m: mo, d: Math.min(date.d, daysIn(y, mo)) };
      }
    }
    const tm = time || { h: 9, mi: 0 };
    w = { ...base, h: tm.h, mi: tm.mi };
    if (!date && time && (w.h * 60 + w.mi) <= (now.h * 60 + now.mi)) w = wallAdd(w, 1440);
  }
  return { title: title || orig, wall: w, hasTime: !!(time || rel != null), repeat, kind: guessKind(title || orig) };
}

export function nextOccurrence(iso, repeat, nowMs = Date.now()) {
  if (!iso || repeat === 'none') return iso;
  let t = new Date(iso);
  let guard = 0;
  do {
    if (repeat === 'daily') t.setDate(t.getDate() + 1);
    else if (repeat === 'weekly') t.setDate(t.getDate() + 7);
    else if (repeat === 'monthly') t.setMonth(t.getMonth() + 1);
    else if (repeat === 'yearly') t.setFullYear(t.getFullYear() + 1);
    else break;
  } while (t.getTime() <= nowMs && ++guard < 1000);
  return t.toISOString();
}

// ---------- Avisos em etapas ----------
// eventos: 1 semana antes, 1 dia antes e no aviso escolhido; pagamentos: 1 dia antes e no aviso
export function alertTimes(t) {
  if (!t || !t.when || t.done || t.del) return [];
  const T = Date.parse(t.when), out = [];
  const add = (ms, stage) => { if (!out.some((x) => x.at === T - ms)) out.push({ at: T - ms, stage }); };
  if (t.kind === 'evento') { add(7 * 864e5, 'semana'); add(864e5, 'amanha'); }
  else if (t.kind === 'pagamento') add(864e5, 'amanha');
  add((t.remindMin ?? 30) * 60e3, 'hora');
  return out.sort((a, b) => a.at - b.at);
}
export function countdown(iso, nowMs = Date.now()) {
  const T = new Date(iso), n = new Date(nowMs);
  const d0 = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()), d1 = Date.UTC(T.getFullYear(), T.getMonth(), T.getDate());
  const days = Math.round((d1 - d0) / 864e5), mins = Math.round((T - n) / 60e3);
  if (mins < 0 && mins > -180) return 'agora';
  if (days === 0) return mins < 60 ? `em ${Math.max(1, mins)} min` : 'hoje';
  if (days === 1) return 'amanhã';
  if (days < 7) return `em ${days} dias`;
  if (days === 7) return 'em 1 semana';
  return `em ${days} dias`;
}
export function alertTitle(t, stage) {
  const k = t.kind === 'evento' ? '' : t.kind === 'pagamento' ? 'Pagar: ' : '';
  if (stage === 'semana') return `Chegando: ${t.title}`;
  if (stage === 'amanha') return `Amanhã: ${k}${t.title}`;
  return `${k}${t.title}`;
}

// ---------- Calendário (.ics) ----------
const localYmd = (iso) => { const d = new Date(iso); return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const icsDate = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const RR = { daily: 'DAILY', weekly: 'WEEKLY', monthly: 'MONTHLY', yearly: 'YEARLY' };
export function buildICS(tasks, name = 'Fin Control') {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FinControl//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsEsc(name)}`];
  const stamp = icsDate(new Date().toISOString());
  for (const t of tasks) {
    if (t.del || !t.when || (t.done && t.repeat === 'none')) continue;
    L.push('BEGIN:VEVENT', `UID:${t.id}@fincontrol`, `DTSTAMP:${stamp}`);
    if (t.allDay) { const d0 = localYmd(t.when); L.push(`DTSTART;VALUE=DATE:${d0.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(d0, 1).replace(/-/g, '')}`); }
    else { const end = t.end && t.end > t.when ? t.end : new Date(new Date(t.when).getTime() + (t.kind === 'evento' ? 120 : 30) * 60000).toISOString(); L.push(`DTSTART:${icsDate(t.when)}`, `DTEND:${icsDate(end)}`); }
    L.push(`SUMMARY:${icsEsc(t.title)}`);
    if (t.location) L.push(`LOCATION:${icsEsc(t.location)}`);
    if (t.notes) L.push(`DESCRIPTION:${icsEsc(t.notes)}`);
    if (t.kind) L.push(`CATEGORIES:${icsEsc(KINDS[t.kind] || t.kind)}`);
    if (RR[t.repeat]) L.push(`RRULE:FREQ=${RR[t.repeat]}`);
    const before = t.remindMin ?? 30;
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(t.title)}`, `TRIGGER:-PT${Math.max(0, before)}M`, 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
export function googleCalLink(t) {
  let dates;
  if (t.allDay) { const d0 = localYmd(t.when); dates = `${d0.replace(/-/g, '')}/${addDays(d0, 1).replace(/-/g, '')}`; }
  else { const e = t.end && t.end > t.when ? t.end : new Date(new Date(t.when).getTime() + (t.kind === 'evento' ? 120 : 30) * 60000).toISOString(); dates = `${icsDate(t.when)}/${icsDate(e)}`; }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: t.title, dates, details: t.notes || '' });
  if (t.location) p.set('location', t.location);
  if (RR[t.repeat]) p.set('recur', `RRULE:FREQ=${RR[t.repeat]}`);
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}
