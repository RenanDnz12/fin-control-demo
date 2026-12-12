import * as C from './core.js';

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
let hideVals = (() => { try { return localStorage.getItem('fc_hide') === '1'; } catch { return false; } })();
const R = (v) => BRL.format(v || 0);
const RB = (v) => (hideVals ? 'R$ •••••' : BRL.format(v || 0)); // saldo da conta: some com o olhinho
const RF = (v) => (v > 0 && v < 1 ? 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }) : R(v));
const P = (v, d = 1) => (v ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: d }) + '%';
const dm = (s) => { const [, m, d] = s.split('-'); return `${d}/${m}`; };
const fdt = (iso) => new Date(iso).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const today = () => C.todayLocal();
const nowWall = () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes() }; };
const wallIso = (w) => new Date(w.y, w.m - 1, w.d, w.h, w.mi).toISOString();
const round2 = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100]));
const fmtNum = (v) => (+v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/><path d="M6 6V5a1 1 0 0 1 1-1h10"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  ai: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
  up: '<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  dl: '<path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  g: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  pin: '<path d="M12 17v5"/><path d="M8 3h8l-1 6 3 4H6l3-4z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24">${I[n]}</svg>`;
const TABS = [['inicio', 'Início', 'home'], ['financas', 'Finanças', 'wallet'], ['agenda', 'Agenda', 'cal'], ['notas', 'Notas', 'note'], ['projetos', 'Projetos', 'target'], ['mercado', 'Mercado', 'trend'], ['ia', 'IA', 'ai']];
const PAL = ['#1d5fd6', '#3b82f6', '#60a5fa', '#93c5fd', '#0e7490', '#14b8a6', '#6366f1', '#a5b4fc', '#0f1f3a', '#64748b', '#94a3b8', '#cbd5e1', '#38bdf8', '#7dd3fc'];
const FXN = { USD: 'Dólar', EUR: 'Euro', GBP: 'Libra', ARS: 'Peso argentino' };
const KIND_COLOR = { evento: '#6d4aff', pagamento: '#c07800', tarefa: '#1d5fd6' };
const kindTag = (k) => `<span class="tag k-${k || 'tarefa'}">${C.KINDS[k || 'tarefa']}</span>`;
let agFilter = '';
const avisoTxt = (m) => (m % 1440 === 0 ? `${m / 1440} dia${m > 1440 ? 's' : ''}` : m % 60 === 0 ? `${m / 60} h` : `${m} min`).replace('7 dias', '1 semana');
const REP = { none: 'Não repete', daily: 'Todo dia', weekly: 'Toda semana', monthly: 'Todo mês', yearly: 'Todo ano' };

// ---------- estado ----------
const VERSION = 'v31';
const LS = 'fc_state_v2';
const DEF = { cdiPct: 100, carencia: 30, order: 'fifo', limitPct: 15, salaryBase: 0, cycleDay: 1, limitExclude: [], cdiFallback: 14.9, initialBalance: 0, watch: ['ITUB4', 'BBAS3', 'PETR4', 'VALE3', 'WEGE3', 'TAEE11', 'BBSE3', 'EGIE3'], upd: 0 };
const fix = (s) => { const o = C.mergeState(C.emptyState(), s || {}); o.settings = { ...DEF, ...o.settings }; return o; };
let S = (() => { try { return fix(JSON.parse(localStorage.getItem(LS))); } catch { return fix(null); } })();
if (!S.goals.find((g) => g.id === 'goal-apto')) S.goals.push({ id: 'goal-apto', name: 'Apartamento', target: 0, saved: 0, monthly: 0, deadline: '', cdiPct: 100, upd: 1 });
let ver = 0;
const persist = () => localStorage.setItem(LS, JSON.stringify(S));
function save(noRender) { ver++; persist(); scheduleSync(); if (!noRender) render(); }
function setS(k, v) { S.settings[k] = v; S.settings.upd = Date.now(); }

const token = () => localStorage.getItem('fc_token') || '';
async function api(path, opt = {}) {
  const r = await fetch('/api/' + path, { ...opt, headers: { 'content-type': 'application/json', 'x-app-token': token(), ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
  return j;
}

// ---------- sincronização ----------
let syncT, syncing = false, again = false, syncInfo = { s: 'off', msg: 'Só neste aparelho' };
function setSync(s, msg) { syncInfo = { s, msg }; const d = $('#syncDot'); if (d) { d.className = 'dot ' + s; $('#syncTxt').textContent = msg; } }
function scheduleSync() { clearTimeout(syncT); syncT = setTimeout(syncNow, 1200); }
async function syncNow() {
  if (!token()) return setSync('off', 'Só neste aparelho');
  if (syncing) { again = true; return; }
  syncing = true; setSync('busy', 'Sincronizando');
  try {
    const before = JSON.stringify(S);
    const sent = JSON.stringify(S);
    const m = await api('state', { method: 'PUT', body: sent });
    S = fix(C.mergeState(m, S));
    persist();
    setSync('ok', 'Sincronizado ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    if (JSON.stringify(S) !== before) { ver++; render(); loadMarket(); }
  } catch (e) { setSync('err', e.message.slice(0, 60)); }
  finally { syncing = false; if (again) { again = false; scheduleSync(); } }
}

// ---------- mercado / CDI ----------
let MK = (() => { try { return JSON.parse(localStorage.getItem('fc_market')); } catch { return null; } })();
let CDI = (() => { try { return JSON.parse(localStorage.getItem('fc_cdi')) || { daily: {} }; } catch { return { daily: {} }; } })();
let mkLoading = false, mkErr = '';
async function loadMarket(force) {
  if (!token() || mkLoading) return;
  const fxOk = MK && MK.fx && Object.keys(MK.fx).length;
  const first = C.live(S.tx)[0]?.date;
  const from = C.addDays(first && first < today() ? first : today(), -10);
  const known = Object.keys(CDI.daily || {}).sort();
  if (!fxOk || (first && (!known.length || known[0] > C.addDays(first, 3)))) force = true; // CDI não cobre todo o extrato
  if (!force && MK && Date.now() - MK.at < 10 * 60e3) return;
  mkLoading = true;
  try {
    const tks = [...new Set([...S.settings.watch, ...BENCH])].slice(0, 12);
    const from2 = [from, C.addDays(today(), -100)].sort()[0];
    const j = await api(`market?tickers=${encodeURIComponent(tks.join(','))}&from=${from2}${force ? '&force=1' : ''}`);
    MK = j; mkErr = ''; localStorage.setItem('fc_market', JSON.stringify(j));
    if (j.cdi && Object.keys(j.cdi.daily || {}).length) {
      CDI = { daily: { ...CDI.daily, ...j.cdi.daily }, annual: j.cdi.annual || CDI.annual, annualDate: j.cdi.annualDate };
      localStorage.setItem('fc_cdi', JSON.stringify(CDI)); ver++;
    }
    render();
  } catch (e) { mkErr = e.message; toast('Cotações: ' + e.message); render(); }
  finally { mkLoading = false; }
}
function cdiMap() {
  // CDI real do Banco Central; nos dias que ele ainda não cobre, usa a taxa anual atual (sem deixar zerado)
  const real = CDI.daily || {}, keys = Object.keys(real).sort();
  const a = CDI.annual || S.settings.cdiFallback || 14.9;
  const daily = (Math.pow(1 + a / 100, 1 / 252) - 1) * 100;
  const m = {}; const first = C.live(S.tx)[0]?.date || today();
  for (let d = C.addDays(first, -5); d <= today(); d = C.addDays(d, 1)) if (C.dow(d) % 6 && (!keys.length || d < keys[0])) m[d] = daily;
  return Object.assign(m, real);
}
const cdiAnnual = () => CDI.annual || S.settings.cdiFallback || 14.9;
let simC = { v: -1 };
function SIM() { if (simC.v !== ver) simC = { v: ver, r: C.simulate(S, cdiMap(), today()) }; return simC.r; }

// ---------- UI base ----------
function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), ms); }
function modal(html) { $('#modal').innerHTML = html; $('#modalBg').classList.add('on'); const f = $('#modal input:not([type=password]), #modal select'); if (f && matchMedia('(pointer:fine)').matches) f.focus(); }
function closeModal() { $('#modalBg').classList.remove('on'); }
$('#modalBg').addEventListener('click', (e) => { if (e.target.id === 'modalBg') closeModal(); });
const charts = {};
function mkChart(id, cfg) {
  const el = document.getElementById(id);
  if (!el || !window.Chart) return;
  if (charts[id]) charts[id].destroy();
  charts[id] = new window.Chart(el, cfg);
}
function chartDefaults() {
  if (!window.Chart || window.Chart._fc) return;
  const D = window.Chart.defaults;
  D.font.family = 'Inter, system-ui, sans-serif'; D.font.size = 12; D.color = '#41516d';
  D.borderColor = '#eef3fa'; D.plugins.legend.display = false; D.maintainAspectRatio = false;
  D.plugins.tooltip.backgroundColor = '#0f1f3a'; D.plugins.tooltip.padding = 10; D.plugins.tooltip.cornerRadius = 8;
  window.Chart._fc = true;
}
const moneyTick = { callback: (v, i, ticks) => {
  const vals = ticks.map((t) => t.value), span = Math.max(...vals) - Math.min(...vals);
  return span < 5000 ? 'R$ ' + Math.round(v).toLocaleString('pt-BR') : 'R$ ' + Number(v).toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
} };

let view = TABS.some((t) => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'inicio';
let fR = null; // período selecionado em Finanças {s, e, p}
let calSel = null, calMonth = null, txFilter = { q: '', cat: '' };

function navHtml(m) { return TABS.map(([id, label, icn]) => `<a href="#${id}" class="${view === id ? 'on' : ''}" data-go="${id}">${m ? `<i>${ic(icn)}</i>` : ic(icn)}<span>${label}</span></a>`).join(''); }
let lastView = null;
const saud = () => { const h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
function subFor(v) {
  const narrow = matchMedia('(max-width:900px)').matches;
  const d = new Date().toLocaleDateString('pt-BR', narrow ? { weekday: 'short', day: 'numeric', month: 'short' } : { weekday: 'long', day: 'numeric', month: 'long' }).replace(/\./g, '');
  try {
    if (v === 'inicio') return narrow ? `${saud()}` : `${saud()} · ${d}`;
    if (v === 'financas') { const sim = SIM(), L = C.limitStatus(S, curKey(), today()); return sim ? `Saldo ${RB(sim.balance)} · ${P(L.ratio * 100, 0)} do limite` : 'Importe seu extrato para começar'; }
    if (v === 'agenda') { const open = liveTasks().filter((t) => !t.done && t.when); const td = today(); const h = open.filter((t) => C.todayLocal(new Date(t.when)) === td).length; const nx = open.filter((t) => Date.parse(t.when) > Date.now()).length; return `${h} hoje · ${nx} próxima${nx === 1 ? '' : 's'}`; }
    if (v === 'projetos') { const g = C.live(S.goals).map(goalOf)[0]; if (!g) return 'Seus projetos de vida'; const c = C.goalCalc(g, cdiAnnual(), today()); return c.target ? `${g.name}: ${P(c.done * 100, 0)} · faltam ${R(c.left)}` : `${g.name}: defina o valor`; }
    if (v === 'mercado') { const u = MK?.fx?.USD; return u ? `Dólar ${RF(u.bid)} · CDI ${P(cdiAnnual(), 1)}` : 'Câmbio, juros e ações'; }
    if (v === 'ia') return 'Pergunte sobre o seu dinheiro';
    if (v === 'notas') { const ns = liveNotes(); const p = ns.filter((n) => n.pinned).length; return `${ns.length} nota${ns.length === 1 ? '' : 's'}${p ? ` · ${p} fixada${p === 1 ? '' : 's'}` : ''}`; }
  } catch {}
  return d;
}
function render() {
  chartDefaults();
  const changed = lastView !== view;
  if (changed || !$('#nav').children.length) { $('#nav').innerHTML = navHtml(); $('#mnav').innerHTML = navHtml(true); }
  const t = TABS.find((x) => x[0] === view);
  $('#title').textContent = t[1];
  if (changed) { const pi = $('#phIcon'); pi.innerHTML = ic(t[2]); pi.classList.remove('pop'); void pi.offsetWidth; pi.classList.add('pop'); }
  $('#subtitle').textContent = subFor(view);
  $('#sideFoot').textContent = `${C.live(S.tx).length} transações · ${C.live(S.tasks).filter((x) => !x.done).length} atividades · ${VERSION}`;
  setSync(syncInfo.s, syncInfo.msg);
  $('#btnEye').innerHTML = ic(hideVals ? 'eyeoff' : 'eye'); $('#btnEye').title = hideVals ? 'Mostrar saldo' : 'Esconder saldo';
  renderAlert();
  $$('.view').forEach((e) => e.classList.toggle('on', e.id === 'v-' + view));
  VIEWS[view]();
  if (changed) { const ve = $('#v-' + view); ve.classList.remove('enter'); void ve.offsetWidth; ve.classList.add('enter'); clearTimeout(render._t); render._t = setTimeout(() => ve.classList.remove('enter'), 700); lastView = view; }
}
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (TABS.some((t) => t[0] === v) && v !== view) { view = v; render(); scrollTo(0, 0); } });

function curKey() { return C.cycleKey(today(), S.settings.cycleDay || 1); }
function renderAlert() {
  const L = C.limitStatus(S, curKey(), today());
  let h = '';
  if (L.level === 'over') h += `<div class="alert over"><div><b>Você passou do limite de ${L.pct}% do salário</b>Gastou ${R(L.spent)} de ${R(L.limit)} neste mês (${P(L.ratio * 100, 0)}). Segure os gastos até o próximo salário.</div></div>`;
  else if (L.level === 'warn') h += `<div class="alert warn"><div><b>Atenção: ${P(L.ratio * 100, 0)} do limite usado</b>Restam ${R(L.left)} para ${L.daysLeft} dias (${R(L.perDay)} por dia).</div></div>`;
  if (!token() && (view === 'inicio')) h += `<div class="alert info"><div><b>Ative a sincronização</b>Coloque o token do app nas configurações para usar no celular e no computador, receber lembretes e usar IA e cotações. <a href="#" data-act="cfg">Configurar</a></div></div>`;
  $('#alertSlot').innerHTML = h;
}
function checkLimitAlert() {
  const L = C.limitStatus(S, curKey(), today());
  if (L.level !== 'warn' && L.level !== 'over') return;
  const k = `${L.key}:${L.level}`;
  const seen = JSON.parse(localStorage.getItem('fc_alerted') || '[]');
  if (seen.includes(k)) return;
  seen.push(k); localStorage.setItem('fc_alerted', JSON.stringify(seen.slice(-24)));
  const msg = L.level === 'over' ? `Limite estourado: ${R(L.spent)} de ${R(L.limit)}` : `Você já usou ${P(L.ratio * 100, 0)} do limite do mês`;
  toast(msg, 6000);
  notify('Alerta de gastos', msg, 'limite');
}
async function notify(title, body, tag) {
  try {
    if (Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker?.ready;
    if (reg) reg.showNotification(title, { body, tag, icon: '/icon-192.png', badge: '/icon-192.png' });
    else new Notification(title, { body });
  } catch {}
}

// ---------- tarefas ----------
const liveTasks = () => C.live(S.tasks);
function upcoming(n = 5) { const now = Date.now() - 3600e3; return liveTasks().filter((t) => !t.done && t.when && Date.parse(t.when) >= now).sort((a, b) => (a.when < b.when ? -1 : 1)).slice(0, n); }
function taskWhen(t) {
  if (!t.when) return 'Sem data';
  const d = new Date(t.when), td = new Date(); const tm = new Date(Date.now() + 864e5);
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const same = (a, b) => a.toDateString() === b.toDateString();
  const day = same(d, td) ? 'Hoje' : same(d, tm) ? 'Amanhã' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  if (t.allDay) return `${day} · dia inteiro`;
  const he = t.end && t.end > t.when ? '–' + new Date(t.end).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `${day} ${hm}${he}`;
}
function taskRow(t, full) {
  const late = !t.done && t.when && Date.parse(t.when) < Date.now();
  return `<div class="item">
    <span class="chk ${t.done ? 'on' : ''}" data-act="tdone" data-id="${t.id}" role="checkbox" aria-checked="${!!t.done}"></span>
    <div class="grow"><div class="t" style="${t.done ? 'text-decoration:line-through;color:var(--mute)' : ''}"><i class="kdot" style="background:${KIND_COLOR[t.kind || 'tarefa']}"></i>${esc(t.title)}</div>
    <div class="small ${late ? 'neg' : 'mute'}">${kindTag(t.kind)} ${taskWhen(t)}${t.location ? ' · ' + esc(t.location) : ''}${t.repeat && t.repeat !== 'none' ? ' · ' + REP[t.repeat] : ''}${t.remindMin ? ' · aviso ' + avisoTxt(t.remindMin) + ' antes' : ''} ${t.src === 'alexa' ? '<span class="tag alexa">Alexa</span>' : t.src === 'atalho' ? '<span class="tag">Atalho</span>' : ''}</div></div>
    ${full ? `${t.when ? `<button class="btn sm ghost hide-m" data-act="tics" data-id="${t.id}" title="Baixar para o calendário">${ic('dl')}.ics</button><a class="btn sm ghost hide-m" href="${C.googleCalLink(t)}" target="_blank" rel="noopener" title="Google Agenda">${ic('cal')}</a>` : ''}
    <button class="btn sm ghost" data-act="tedit" data-id="${t.id}" aria-label="Editar">${ic('edit')}</button>` : ''}
  </div>`;
}
function toggleTask(id) {
  const t = S.tasks.find((x) => x.id === id); if (!t) return;
  if (!t.done && t.repeat && t.repeat !== 'none' && t.when) { t.when = C.nextOccurrence(t.when, t.repeat); t.lastDone = Date.now(); toast('Feito. Próxima: ' + taskWhen(t)); }
  else t.done = !t.done;
  t.upd = Date.now(); save();
}
function addTaskText(text, extra = {}) {
  const p = C.parseTaskText(text, nowWall());
  const remind = p.kind === 'evento' ? (p.hasTime ? 60 : 0) : p.hasTime ? 30 : 0;
  const t = { id: C.uid(), title: p.title, kind: p.kind, when: p.wall ? wallIso(p.wall) : null, repeat: p.repeat, remindMin: remind, done: false, src: 'app', notes: '', upd: Date.now(), ...extra };
  S.tasks.push(t); save();
  toast(`${C.KINDS[t.kind]} anotado: ${t.title}${t.when ? ' · ' + taskWhen(t) : ''}`);
}
const notified = JSON.parse(localStorage.getItem('fc_notified') || '{}');
function reminderTick() {
  const now = Date.now(); let ch = false;
  for (const t of liveTasks()) {
    for (const a of C.alertTimes(t)) {
      const k = `${t.id}${t.when}${a.stage}`;
      if (a.at <= now && now - a.at < 30 * 60e3 && !notified[k]) {
        notified[k] = now; ch = true;
        const body = `${C.countdown(t.when)} · ${taskWhen(t)}${t.location ? ' · ' + t.location : ''}`;
        toast(`${C.alertTitle(t, a.stage)} · ${body}`, 8000);
        if (localStorage.getItem('fc_push') !== '1') notify(C.alertTitle(t, a.stage), body, t.id + a.stage);
      }
    }
  }
  if (ch) { for (const [k, v] of Object.entries(notified)) if (now - v > 30 * 864e5) delete notified[k]; localStorage.setItem('fc_notified', JSON.stringify(notified)); }
}
function comingCard() {
  const now = Date.now();
  const list = liveTasks().filter((t) => !t.done && t.when && Date.parse(t.when) > now - 3 * 3600e3 && Date.parse(t.when) - now < 7 * 864e5 && (t.kind === 'evento' || t.kind === 'pagamento')).sort((a, b) => (a.when < b.when ? -1 : 1)).slice(0, 4);
  if (!list.length) return '';
  const tone = (t) => { const c = C.countdown(t.when); return c === 'agora' || c === 'hoje' || c.startsWith('em ') && c.includes('min') ? 'over' : c === 'amanhã' ? 'warn' : 'ok'; };
  return `<div class="card span3 coming"><h3>Chegando <small>próximos 7 dias</small></h3><div class="cgrid">${list.map((t) => `<div class="cbox" data-act="tedit" data-id="${t.id}"><span class="pill ${tone(t)}">${C.countdown(t.when)}</span><div style="font-weight:600;margin-top:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><i class="kdot" style="background:${KIND_COLOR[t.kind]}"></i>${esc(t.title)}</div><div class="small mute">${taskWhen(t)}${t.location ? ' · ' + esc(t.location) : ''}</div></div>`).join('')}</div></div>`;
}
// ---------- INÍCIO ----------
function limitCard(L) {
  if (L.limit <= 0) return `<h3>Limite do mês <small>${L.pct}% do salário</small></h3><div class="empty">Ainda não achei salário no extrato. Importe o extrato ou <a href="#" data-act="cfg">informe seu salário base</a>.</div>`;
  return `<h3>Limite do mês <small>${C.keyLabel(L.key)} · ${L.pct}% do salário</small></h3>
  <div class="row between wrap"><div><div class="big">${R(L.spent)}</div><div class="mute small">de ${R(L.limit)} · base ${R(L.base)} ${L.auto ? '(salário do mês anterior)' : '(fixo)'}</div></div>
  <span class="pill ${L.level}">${P(L.ratio * 100, 0)} usado</span></div>
  <div class="meter ${L.level}" style="margin:14px 0 10px"><b style="width:${Math.min(100, L.ratio * 100)}%"></b><span class="mark" style="left:80%"></span></div>
  <div class="row between small wrap"><span>${L.left >= 0 ? `Pode gastar mais <b>${R(L.left)}</b> · ${R(L.perDay)}/dia nos próximos ${L.daysLeft} dias` : `Passou <b class="neg">${R(-L.left)}</b> do limite`}</span><a href="#" data-act="cfg">ajustar</a></div>`;
}
function vInicio() {
  const t = today(), key = curKey(), L = C.limitStatus(S, key, t), st = C.stats(S, key), sim = SIM();
  const ym = t.slice(0, 7);
  const carT = sim ? sim.carencia.reduce((x, l) => x + l.a, 0) : 0;
  const fx = MK?.fx || {};
  const goals = C.live(S.goals).map(goalOf);
  const hpr = prevRangeOf(...Object.values(C.cycleRange(key, S.settings.cycleDay || 1))), hp = C.statsRange(S, hpr.s, hpr.e);
  $('#v-inicio').innerHTML = `
  <div class="grid g3">
    ${comingCard()}
    ${trendCard()}
    <div class="card span2">${limitCard(L)}</div>
    <div class="card"><h3><span class="row" style="gap:6px">Saldo Nubank <button class="btn sm ghost" data-act="eye" style="padding:2px 6px" title="${hideVals ? 'Mostrar saldo' : 'Esconder saldo'}">${ic(hideVals ? 'eyeoff' : 'eye')}</button></span><small>${sim ? (sim.calibrated ? 'ajustado pelo app' : 'estimado') : ''}</small></h3>
      ${sim ? `<div class="big">${RB(sim.balance)}</div>
      <div class="kv"><span>Rendimento no mês (estim.)</span><span class="pos num">+${R(sim.monthly[ym] || 0)}</span></div>
      <div class="kv"><span>Em carência (ainda não rende)</span><span class="num">${R(carT)}</span></div>
      <button class="btn sm" data-act="snap" style="margin-top:6px">Informar saldo do app</button>` : `<div class="empty">Importe o extrato em Finanças.</div>`}
    </div>
    <div class="card"><h3>Este mês <small>${C.keyLabel(key)}</small></h3>
      <div class="kv"><span>Entradas</span><span class="row" style="gap:8px">${deltaPill(st.inc, hp.inc, true)}<span class="pos num">${R(st.inc)}</span></span></div>
      <div class="kv"><span>Saídas</span><span class="row" style="gap:8px">${deltaPill(st.out, hp.out, false)}<span class="neg num">${R(st.out)}</span></span></div>
      <div class="kv"><span>Salário recebido</span><span class="num">${R(st.sal)}</span></div>
      <div class="hr"></div><div class="kv"><b>Sobra</b><span class="row" style="gap:8px">${deltaPill(st.inc - st.out, hp.inc - hp.out, true)}<b class="num ${st.inc - st.out >= 0 ? 'pos' : 'neg'}">${R(st.inc - st.out)}</b></span></div>
      <div class="small mute">% vs ${esc(hpr.label)}</div>
    </div>
    <div class="card"><h3>Próximas atividades <a href="#agenda" class="small">ver agenda</a></h3>
      <div class="row" style="margin-bottom:6px"><input type="text" id="qaHome" placeholder="Ex.: pagar faculdade dia 22 às 9h"><button class="btn pri sm" data-act="qaHome">${ic('plus')}</button></div>
      <div class="list">${upcoming(5).map((x) => taskRow(x)).join('') || '<div class="empty">Nada marcado.</div>'}</div>
    </div>
    <div class="card"><h3>Cotações <a href="#mercado" class="small">mercado</a></h3>
      ${Object.keys(FXN).map((c) => fx[c] ? `<div class="kv"><span>${FXN[c]}</span><span class="num"><b>${RF(fx[c].bid)}</b> ${fx[c].pct != null ? `<span class="small ${fx[c].pct >= 0 ? 'pos' : 'neg'}">${fx[c].pct >= 0 ? '+' : ''}${P(fx[c].pct, 2)}</span>` : ''}</span></div>` : '').join('') || (token() ? `<div class="empty">${mkErr ? 'Não carregou: ' + esc(mkErr) + ' <a href="#" data-act="mkref">tentar de novo</a>' : 'Carregando cotações…'}</div>` : '<div class="empty">Configure o token para ver cotações.</div>')}
    </div>
    <div class="card span2"><h3>Gastos por categoria <small>${C.keyLabel(key)}</small></h3>
      <div class="grid g2" style="align-items:center"><div class="chartbox sm"><canvas id="chHomeCat"></canvas></div><div class="legend" id="lgHome"></div></div>
    </div>
    <div class="card"><h3>Projetos de vida <a href="#projetos" class="small">ver todos</a></h3>
      ${goals.map((g) => { const c = C.goalCalc(g, cdiAnnual(), t); return `<div class="stack" style="margin-bottom:12px"><div class="row between"><b>${esc(g.name)}</b><span class="small mute">${c.target ? P(c.done * 100, 0) : 'definir valor'}</span></div><div class="meter"><b style="width:${c.done * 100}%"></b></div><div class="small mute">${c.target ? `Faltam ${R(c.left)}` : ''}</div></div>`; }).join('') || '<div class="empty">Nenhum projeto.</div>'}
    </div>
  </div>`;
  catChart('chHomeCat', 'lgHome', st.byCat);
}
function catChart(id, lg, byCat) {
  const ent = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const tot = ent.reduce((x, e) => x + e[1], 0);
  const el = $('#' + lg);
  if (!ent.length) { if (el) el.innerHTML = '<div class="empty">Sem gastos.</div>'; return; }
  if (el) el.innerHTML = ent.map(([k, v], i) => `<div><i style="background:${PAL[i % PAL.length]}"></i>${esc(k)}<span class="v">${R(v)} <span class="mute">${P((v / tot) * 100, 0)}</span></span></div>`).join('');
  mkChart(id, { type: 'doughnut', data: { labels: ent.map((e) => e[0]), datasets: [{ data: ent.map((e) => +e[1].toFixed(2)), backgroundColor: ent.map((_, i) => PAL[i % PAL.length]), borderWidth: 2, borderColor: '#fff' }] }, options: { cutout: '68%', plugins: { tooltip: { callbacks: { label: (c) => ` ${c.label}: ${R(c.raw)}` } } } } });
}

// ---------- FINANÇAS ----------
function rangeFor(p) {
  const t = today(), cd = S.settings.cycleDay || 1, k = curKey();
  if (p === 'mes') { const r = C.cycleRange(k, cd); return { s: r.start, e: r.end, p }; }
  if (p === 'mespass') { const r = C.cycleRange(C.shiftKey(k, -1), cd); return { s: r.start, e: r.end, p }; }
  if (p === 'd30') return { s: C.addDays(t, -29), e: t, p };
  if (p === 'd90') return { s: C.addDays(t, -89), e: t, p };
  if (p === 'ano') return { s: t.slice(0, 4) + '-01-01', e: t, p };
  if (p === 'tudo') return { s: C.live(S.tx)[0]?.date || t, e: t, p };
  return fR;
}
const PRESETS = [['mes', 'Este mês'], ['mespass', 'Mês passado'], ['d30', '30 dias'], ['d90', '90 dias'], ['ano', 'Ano'], ['tudo', 'Tudo']];
const fullDate = (s) => { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
function vFin() {
  const cd = S.settings.cycleDay || 1;
  if (!fR || !fR.s) fR = rangeFor('mes');
  const start = fR.s, end = fR.e;
  const ck = C.cycleKey(start, cd), cr = C.cycleRange(ck, cd);
  const isCycle = cr.start === start && cr.end === end;
  const label = isCycle ? C.keyLabel(ck) : `${dm(start)} a ${dm(end)}${start.slice(0, 4) !== end.slice(0, 4) ? '' : '/' + end.slice(0, 4)}`;
  const nDays = C.dayDiff(start, end) + 1;
  const t = today(), sim = SIM();
  const st = C.statsRange(S, start, end);
  const L = isCycle ? C.limitStatus(S, ck, t) : null;
  const monthLimit = C.limitStatus(S, C.cycleKey(end, cd), t).limit;
  const rules = C.live(S.rules);
  let txs = C.live(S.tx).filter((x) => x.date >= start && x.date <= end).map((x) => ({ ...x, cat: C.classify(x, rules) }));
  const q = C.norm(txFilter.q);
  const shown = txs.filter((x) => (!q || C.norm(x.payee + ' ' + x.desc).includes(q)) && (!txFilter.cat || x.cat === txFilter.cat)).reverse();
  const yEst = sim ? sim.series.filter((p) => p.d >= start && p.d <= end).reduce((a, p) => a + p.y, 0) : 0;
  const endBal = sim ? (sim.series.filter((p) => p.d <= end).pop()?.v ?? 0) : 0;
  const cats = [...new Set(txs.map((x) => x.cat))].sort();
  const fKey = C.cycleKey(end, cd);
  const pr = prevRangeOf(start, end);

  $('#v-financas').innerHTML = `
  <div class="row between wrap" style="margin-bottom:14px">
    <div class="row wrap fhead" style="gap:8px;align-items:flex-end">
      <button class="iconbtn" data-act="fprev" aria-label="Período anterior">${ic('left')}</button>
      <label class="f"><span>De</span><input type="date" id="fS" value="${start}" max="${end}"></label>
      <label class="f"><span>Até</span><input type="date" id="fE" value="${end}" min="${start}"></label>
      <button class="iconbtn" data-act="fnext" aria-label="Próximo período">${ic('right')}</button>
    </div>
    <div class="row fbtns"><button class="btn" data-act="snap">Informar saldo</button><button class="btn pri" data-act="import">${ic('up')}Importar extrato</button></div>
  </div>
  <div class="row wrap" style="gap:8px;margin:-4px 0 14px"><div class="seg presets" style="flex-wrap:wrap">${PRESETS.map(([k, l]) => `<button data-act="fpre" data-id="${k}" class="${fR.p === k ? 'on' : ''}">${l}</button>`).join('')}</div><span class="small mute">${fullDate(start)} até ${fullDate(end)} · ${nDays} dia${nDays > 1 ? 's' : ''}</span></div>
  <div class="drop hide-m" id="drop" data-act="import" style="margin-bottom:16px">Arraste aqui os CSVs do Nubank (pode ser parcial e repetir período — eu atualizo sem duplicar)</div>
  <div class="grid g4 keep2" style="margin-bottom:16px">
    <div class="card"><h3>${L ? 'Gastos no limite' : 'Gastos no período'}</h3><div class="mid ${L && L.level === 'over' ? 'neg' : ''}">${R(st.spentLimit)}</div><div class="small mute">${L ? `limite ${R(L.limit)} · ${P(L.ratio * 100, 0)}` : `${R(st.spentLimit / nDays)}/dia · limite mensal ${R(monthLimit)}`}</div></div>
    <div class="card"><h3>Entradas</h3><div class="mid pos">${R(st.inc)}</div><div class="small mute">salário ${R(st.sal)}</div></div>
    <div class="card"><h3>Rendimento estim.</h3><div class="mid pos">+${R(yEst)}</div><div class="small mute">líquido ~${R(yEst * (1 - 0.225))}</div></div>
    <div class="card"><h3>Saldo em ${dm(end)}</h3><div class="mid">${RB(endBal)}</div><div class="small mute">${sim?.calibrated ? 'com rendimento' : 'informe o saldo do app'}</div></div>
  </div>
  ${compareCard(st, C.statsRange(S, pr.s, pr.e), pr.label)}
  <div class="grid g2" style="margin-bottom:16px">
    <div class="card"><h3>Gastos x limite <small>6 meses até ${C.keyLabel(fKey)}</small></h3><div class="chartbox"><canvas id="chLimit"></canvas></div></div>
    <div class="card"><h3>Para onde foi o dinheiro <small>${label}</small></h3><div class="grid g2" style="align-items:center"><div class="chartbox sm"><canvas id="chCat"></canvas></div><div class="legend" id="lgCat"></div></div></div>
  </div>
  <div class="grid g2" style="margin-bottom:16px">
    ${burnCardHtml(fKey)}
    <div class="card"><h3>Entrou × saiu <small>6 meses até ${C.keyLabel(fKey)}</small></h3><div class="chartbox"><canvas id="chIO"></canvas></div><div class="small mute" id="ioTxt" style="margin-top:8px"></div></div>
    ${topCardHtml(start, end, label, monthLimit)}
    ${calCardHtml(fKey)}
    ${fixCardHtml(fKey)}
  </div>
  ${rendCard(sim)}
  <div class="card" style="margin-top:16px"><h3>Transações <small>${shown.length} de ${txs.length}</small></h3>
    <div class="row wrap" style="margin-bottom:8px"><input type="search" id="txQ" placeholder="Buscar" value="${esc(txFilter.q)}" style="flex:1;min-width:160px"><select id="txCat" style="width:auto"><option value="">Todas categorias</option>${cats.map((c) => `<option ${c === txFilter.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
    <div style="overflow:auto"><table class="txt"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><tbody>
    ${shown.map((x) => `<tr><td class="num td-w">${dm(x.date)}</td><td class="td-d"><div style="font-weight:500;overflow-wrap:anywhere">${esc(x.payee)}</div><div class="small mute hide-m">${esc(x.type)}</div></td>
      <td class="td-c"><select data-cat="${x.id}" style="padding:6px 8px;font-size:13px;width:auto;max-width:170px">${C.CATS.map((c) => `<option ${c === x.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></td>
      <td class="r num td-v ${x.amount >= 0 ? 'pos' : ''}" style="white-space:nowrap">${x.amount >= 0 ? '+' : ''}${R(x.amount)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Sem transações neste período.</td></tr>'}
    </tbody></table></div>
  </div>`;

  // gráficos
  const keys = [-5, -4, -3, -2, -1, 0].map((i) => C.shiftKey(fKey, i));
  const Ls = keys.map((k) => C.limitStatus(S, k, t));
  mkChart('chLimit', { data: { labels: keys.map(C.keyLabel), datasets: [
    { type: 'bar', label: 'Gastos', data: Ls.map((l) => +l.spent.toFixed(2)), backgroundColor: Ls.map((l) => (l.level === 'over' ? '#e25555' : l.level === 'warn' ? '#f0a531' : '#3b82f6')), borderRadius: 6, maxBarThickness: 38, order: 2 },
    { type: 'line', label: 'Limite', data: Ls.map((l) => +l.limit.toFixed(2)), borderColor: '#0f1f3a', borderDash: [5, 4], pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#0f1f3a', pointBorderColor: '#fff', pointBorderWidth: 2, borderWidth: 2, tension: 0, order: 0 },
  ] }, options: { plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, sort: (x, y) => x.datasetIndex - y.datasetIndex } }, tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${R(c.raw)}` } } }, scales: { y: { beginAtZero: true, ticks: moneyTick }, x: { grid: { display: false } } } } });
  catChart('chCat', 'lgCat', st.byCat);
  burnChart(fKey); ioChart(fKey);
  bindDrop();
  $('#txQ').addEventListener('input', (e) => { txFilter.q = e.target.value; clearTimeout(vFin._t); vFin._t = setTimeout(() => { const pos = e.target.selectionStart; vFin(); const n = $('#txQ'); n.focus(); n.setSelectionRange(pos, pos); }, 250); });
  $('#txCat').addEventListener('change', (e) => { txFilter.cat = e.target.value; vFin(); });
  const setDates = () => { let a = $('#fS').value, b = $('#fE').value; if (!a || !b) return; if (a > b) [a, b] = [b, a]; fR = { s: a, e: b, p: 'custom' }; vFin(); };
  $('#fS').addEventListener('change', setDates); $('#fE').addEventListener('change', setDates);
}
function rendCard(sim) {
  const s = S.settings;
  const snaps = C.live(S.snaps).sort((a, b) => (a.date < b.date ? -1 : 1));
  let realRows = '';
  if (sim && snaps.length) {
    const txs = C.live(S.tx);
    realRows = snaps.map((sn, i) => {
      if (i === 0) { const r0 = sim.recon[0]; const off = r0 && Math.abs(r0.diff) > 1; return `<tr><td>${dm(sn.date)}</td><td class="r num">${RB(sn.v)}</td><td class="r ${off ? 'neg' : 'mute'}" colspan="2">${off ? `extrato não fecha (${R(r0.diff)}) — falta algum período?` : 'ponto de partida'}</td><td><button class="btn sm ghost danger" data-act="snapdel" data-id="${sn.id}">${ic('trash')}</button></td></tr>`; }
      const pv = snaps[i - 1];
      const mov = txs.filter((t) => t.date > pv.date && t.date <= sn.date).reduce((a, t) => a + t.amount, 0);
      const real = sn.v - pv.v - mov;
      const est = sim.series.filter((p) => p.d > pv.date && p.d <= sn.date).reduce((a, p) => a + p.y, 0);
      return `<tr><td>${dm(sn.date)}</td><td class="r num">${RB(sn.v)}</td><td class="r num ${real >= 0 ? 'pos' : 'neg'}">${real >= 0 ? '+' : ''}${R(real)}</td><td class="r num mute">+${R(est)}</td><td><button class="btn sm ghost danger" data-act="snapdel" data-id="${sn.id}">${ic('trash')}</button></td></tr>`;
    }).join('');
  }
  const months = sim ? Object.entries(sim.monthly).filter(([, v]) => v > 0.005).slice(-6) : [];
  return `<div class="card"><h3>Rendimento da conta Nubank <small>CDI ${P(cdiAnnual(), 2)} a.a.${Object.keys(CDI.daily || {}).length ? '' : ' (estimado)'} · ${s.cdiPct}% do CDI</small></h3>
  <p class="small mute" style="margin:0 0 12px">O dinheiro na conta rende ${s.cdiPct}% do CDI só depois de ${s.carencia} dias parado (aí o Nubank paga os dias anteriores de uma vez) e só em dia útil. Esse rendimento não aparece no extrato, por isso entradas menos saídas nunca fecha com o app. Aqui cada entrada vira um lote com a própria carência, e o saldo que você informa corrige a diferença.</p>
  <div class="grid g3">
    <div><div class="small" style="font-weight:600;margin-bottom:6px">Rendimento estimado por mês</div>
      ${months.map(([m, v]) => `<div class="kv"><span>${C.keyLabel(m)}</span><span class="pos num">+${R(v)}</span></div>`).join('') || '<div class="small mute">Sem dados ainda.</div>'}
      ${sim && sim.lost > 0.01 ? `<div class="kv"><span class="neg">Perdido por sair antes de ${s.carencia} dias</span><span class="neg num">${R(sim.lost)}</span></div>` : ''}
    </div>
    <div><div class="small" style="font-weight:600;margin-bottom:6px">Em carência agora</div>
      ${sim && sim.carencia.length ? sim.carencia.map((l) => `<div class="kv"><span>${R(l.a)} de ${dm(l.s)}</span><span class="small">rende a partir de <b>${dm(l.from)}</b>${l.p > 0.01 ? ` (+${R(l.p)} acumulado)` : ''}</span></div>`).join('') : '<div class="small mute">Nada em carência.</div>'}
    </div>
    <div><div class="small" style="font-weight:600;margin-bottom:6px">Conferência com o saldo do app</div>
      ${snaps.length ? `<table><thead><tr><th>Data</th><th class="r">Saldo</th><th class="r">Real</th><th class="r">Estim.</th><th></th></tr></thead><tbody>${realRows}</tbody></table>${sim?.yfLearned != null ? `<div class="small mute" style="margin-top:8px">Aprendi com os seus saldos: no Nubank aparece <b>${P(sim.yf * 100, 0)}</b> do rendimento bruto (desconto do IR e dia do crédito). O saldo estimado já usa isso.</div>` : ''}` : '<div class="small mute">Toque em "Informar saldo" e digite o valor que aparece no app do Nubank. Fazendo isso sempre que importar o extrato, você vê o rendimento real de cada período.</div>'}
    </div>
  </div></div>`;
}
let dropBound = false;
function bindDrop() {
  if (dropBound) return; dropBound = true;
  document.addEventListener('dragover', (e) => { e.preventDefault(); $('#drop')?.classList.add('hover'); });
  document.addEventListener('dragleave', () => $('#drop')?.classList.remove('hover'));
  document.addEventListener('drop', (e) => { e.preventDefault(); $('#drop')?.classList.remove('hover'); if (e.dataTransfer.files.length) importFiles([...e.dataTransfer.files]); });
}
async function importFiles(files) {
  let a = 0, u = 0, s = 0; const warn = [];
  for (const f of files) {
    const p = C.parseNubankCSV(await f.text());
    if (p.kind !== 'conta') { warn.push(`${f.name}: ${p.kind === 'cartao' ? 'extrato do cartão ainda não é suportado' : 'formato não reconhecido'}`); continue; }
    const r = C.mergeTx(S, p.rows); a += r.added; u += r.updated; s += r.same;
  }
  const last = C.live(S.tx).slice(-1)[0];
  if (last) { const r = C.cycleRange(C.cycleKey(last.date, S.settings.cycleDay || 1), S.settings.cycleDay || 1); fR = { s: r.start, e: r.end, p: last.date >= rangeFor('mes').s ? 'mes' : 'custom' }; }
  save();
  toast(`${a} novas, ${u} atualizadas, ${s} já existiam${warn.length ? ' · ' + warn.join(' · ') : ''}`, 6000);
  checkLimitAlert();
  loadMarket(true);
  if (a || u) snapModal(true);
}
$('#fileIn').addEventListener('change', (e) => { if (e.target.files.length) importFiles([...e.target.files]); e.target.value = ''; });

function snapModal(afterImport) {
  const sim = afterImport ? SIM() : null;
  if (sim) {
    const lastSnap = C.live(S.snaps).sort((x, y) => (x.date < y.date ? -1 : 1)).at(-1);
    const rend = (sim.monthly || {})[today().slice(0, 7)] || 0;
    modal(`<h2>Seu saldo hoje</h2>
    <p class="small mute" style="margin-top:-6px">Extrato importado. Pelas minhas contas${lastSnap ? ` (saldo de ${lastSnap.date.split('-').reverse().join('/')} + entradas − saídas + rendimento)` : ''}:</p>
    <div class="num" style="font-size:32px;font-weight:700;color:var(--ink);margin:4px 0">${R(sim.balance)}</div>
    ${rend > 0.004 ? `<p class="small pos" style="margin:0">+${R(rend)} de rendimento este mês</p>` : ''}
    <p class="small mute" style="margin-top:10px">Confere com a tela inicial do Nubank? Se bater, não precisa digitar nada.</p>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-act="snapfix">Não bate, corrigir</button><button class="btn pri" data-act="close">Bate ✓</button></div>`);
    return;
  }
  modal(`<h2>Saldo do app Nubank</h2>
  <p class="small mute" style="margin-top:-6px">${afterImport ? 'Extrato importado. ' : ''}Digite o saldo que aparece agora na tela inicial do Nubank (dinheiro na conta, sem Caixinhas). É isso que deixa o rendimento certo.</p>
  <div class="grid g2"><label class="f"><span>Valor (R$)</span><input type="text" id="snV" inputmode="decimal" placeholder="Ex.: 28.375,09"></label><label class="f"><span>Data</span><input type="date" id="snD" value="${today()}"></label></div>
  <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-act="close">${afterImport ? 'Agora não' : 'Cancelar'}</button><button class="btn pri" data-act="snapsave">Salvar</button></div>`);
}


// ---------- INSIGHTS (gráficos de Finanças e Projetos) ----------
const RANK_DOW = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const pkey = (p) => C.norm(p).replace(/\s+/g, ' ').trim();
function nicer(a, b) { const caps = (x) => x === x.toUpperCase(); return !a ? b : caps(a) && !caps(b) ? b : a; }
function spendTx(st, en) {
  const rules = C.live(S.rules);
  return C.live(S.tx).filter((t) => t.amount < 0 && t.date >= st && t.date <= en).map((t) => ({ ...t, cat: C.classify(t, rules) })).filter((t) => !C.NEUTRAL.includes(t.cat));
}
function burnData(key) {
  const cd = S.settings.cycleDay || 1, { start, end } = C.cycleRange(key, cd), L = C.limitStatus(S, key, today()), excl = S.settings.limitExclude || [];
  const days = []; for (let d = start; d <= end; d = C.addDays(d, 1)) days.push(d);
  const by = {}; for (const t of spendTx(start, end)) if (!excl.includes(t.cat)) by[t.date] = (by[t.date] || 0) - t.amount;
  const t = today(), inProg = t >= start && t <= end, lastD = inProg ? t : t < start ? null : end;
  let acc = 0; const real = [], ideal = [], proj = [];
  const n = days.length;
  days.forEach((d, i) => { ideal.push(+((L.limit * (i + 1)) / n).toFixed(2)); if (lastD && d <= lastD) { acc += by[d] || 0; real.push(+acc.toFixed(2)); } else real.push(null); });
  const elapsed = lastD ? days.filter((d) => d <= lastD).length : 0;
  const rate = elapsed ? acc / elapsed : 0;
  days.forEach((d, i) => proj.push(inProg && i + 1 >= elapsed ? +(acc + rate * (i + 1 - elapsed)).toFixed(2) : null));
  const final = inProg ? acc + rate * (n - elapsed) : acc;
  return { days, real, ideal, proj, final, limit: L.limit, acc, inProg, idealToday: (L.limit * elapsed) / n, elapsed, n };
}
function burnCardHtml(key) {
  const b = burnData(key);
  let txt;
  if (b.limit <= 0) txt = 'Defina o salário base para ver o ritmo.';
  else if (b.inProg) {
    const diff = b.acc - b.idealToday, pf = (b.final / b.limit) * 100;
    txt = `No ritmo atual você fecha o mês com <b class="${pf > 100 ? 'neg' : 'pos'}">${R(b.final)}</b> (${P(pf, 0)} do limite). Até hoje o ideal era ${R(b.idealToday)}: você está <b class="${diff > 0 ? 'neg' : 'pos'}">${R(Math.abs(diff))} ${diff > 0 ? 'acima' : 'abaixo'}</b>.`;
  } else txt = `Fechou o mês com <b class="${b.acc > b.limit ? 'neg' : 'pos'}">${R(b.acc)}</b>, ${P((b.acc / b.limit) * 100, 0)} do limite de ${R(b.limit)}.`;
  return `<div class="card span2"><h3>Ritmo do gasto <small>${C.keyLabel(key)} · gasto acumulado contra o ritmo ideal</small></h3><div class="chartbox"><canvas id="chBurn"></canvas></div><div class="small" style="margin-top:8px">${txt}</div></div>`;
}
function burnChart(key) {
  const b = burnData(key);
  mkChart('chBurn', { type: 'line', data: { labels: b.days.map((d) => d.slice(8)), datasets: [
    { label: 'Gasto acumulado', data: b.real, borderColor: '#1d5fd6', backgroundColor: 'rgba(29,95,214,.12)', fill: true, tension: 0.2, borderWidth: 2.5, pointRadius: 0, spanGaps: false },
    { label: 'Projeção', data: b.proj, borderColor: '#1d5fd6', borderDash: [6, 5], borderWidth: 2, pointRadius: 0 },
    { label: 'Ritmo ideal', data: b.ideal, borderColor: '#94a3b8', borderWidth: 1.5, pointRadius: 0 },
    { label: 'Limite', data: b.days.map(() => +b.limit.toFixed(2)), borderColor: '#c92a2a', borderDash: [3, 4], borderWidth: 1.2, pointRadius: 0 },
  ] }, options: { interaction: { intersect: false, mode: 'index' }, plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 2 } }, tooltip: { callbacks: { title: (c) => `Dia ${c[0].label}`, label: (c) => (c.raw == null ? null : ` ${c.dataset.label}: ${R(c.raw)}`) } } }, scales: { y: { beginAtZero: true, ticks: moneyTick }, x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } } } } });
}
function ioChart(key) {
  const keys = [-5, -4, -3, -2, -1, 0].map((i) => C.shiftKey(key, i));
  const st = keys.map((k) => C.stats(S, k));
  mkChart('chIO', { data: { labels: keys.map(C.keyLabel), datasets: [
    { type: 'bar', label: 'Entrou', data: st.map((x) => +x.inc.toFixed(2)), backgroundColor: '#1d5fd6', borderRadius: 5, maxBarThickness: 22, order: 2 },
    { type: 'bar', label: 'Saiu', data: st.map((x) => +x.out.toFixed(2)), backgroundColor: '#f19a9a', borderRadius: 5, maxBarThickness: 22, order: 2 },
    { type: 'line', label: 'Sobrou', data: st.map((x) => +(x.inc - x.out).toFixed(2)), borderColor: '#0f8a5f', backgroundColor: '#0f8a5f', pointRadius: 4, pointHoverRadius: 6, pointBorderColor: '#fff', pointBorderWidth: 2, borderWidth: 2.5, cubicInterpolationMode: 'monotone', order: 0 },
  ] }, options: { plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, sort: (x, y) => x.datasetIndex - y.datasetIndex } }, tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${R(c.raw)}` } } }, scales: { y: { ticks: moneyTick }, x: { grid: { display: false } } } } });
  const withData = st.filter((x) => x.count > 0);
  const el = $('#ioTxt');
  if (el && withData.length) { const avg = withData.reduce((a, x) => a + x.inc - x.out, 0) / withData.length; el.innerHTML = `Sobra média: <b>${R(avg)}</b>/mês nos ${withData.length} mês(es) com extrato.`; }
}
function topCardHtml(st, en, label, monthLimit) {
  const agg = {};
  for (const t of spendTx(st, en)) { const k = pkey(t.payee); (agg[k] = agg[k] || { v: 0, n: 0, cat: t.cat, name: '' }); agg[k].v -= t.amount; agg[k].n++; agg[k].name = nicer(agg[k].name, t.payee); }
  const top = Object.entries(agg).sort((a, b) => b[1].v - a[1].v).slice(0, 5);
  const max = top[0]?.[1].v || 1, tot = Object.values(agg).reduce((a, x) => a + x.v, 0);
  const rows = top.map(([k, x]) => `<div class="stack" style="margin-bottom:10px"><div class="row between" style="gap:8px"><span style="font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">${esc(x.name)}</span><b class="num" style="white-space:nowrap">${R(x.v)}</b></div>
    <div class="meter" style="height:8px"><b style="width:${(x.v / max) * 100}%"></b></div>
    <div class="small mute">${esc(x.cat)} · ${x.n}x · ${P((x.v / (tot || 1)) * 100, 0)} dos gastos${monthLimit > 0 ? ` · ${P((x.v / monthLimit) * 100, 0)} do limite` : ''}</div></div>`).join('');
  return `<div class="card"><h3>Para quem foi o dinheiro <small>${esc(label)} · top 5</small></h3>${rows || '<div class="empty">Sem gastos no período.</div>'}</div>`;
}
function calCardHtml(key) {
  const cd = S.settings.cycleDay || 1, { start, end } = C.cycleRange(key, cd);
  const by = {}; for (const t of spendTx(start, end)) by[t.date] = (by[t.date] || 0) - t.amount;
  const max = Math.max(1, ...Object.values(by));
  let cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<div class="h">${d}</div>`).join('');
  for (let i = 0; i < C.dow(start); i++) cells += '<div></div>';
  for (let d = start; d <= end; d = C.addDays(d, 1)) {
    const v = by[d] || 0, a = v ? 0.18 + 0.82 * (v / max) : 0;
    cells += `<div class="hm ${d === today() ? 'today' : ''}" title="${dm(d)}: ${R(v)}" style="${v ? `background:rgba(29,95,214,${a.toFixed(2)});color:${a > 0.55 ? '#fff' : 'var(--ink)'}` : ''}"><span>${+d.slice(8)}</span>${v ? `<small class="hide-m">${Math.round(v)}</small>` : ''}</div>`;
  }
  // dia da semana com mais gasto (últimos 90 dias)
  const t = today(), wk = [0, 0, 0, 0, 0, 0, 0];
  for (const x of spendTx(C.addDays(t, -90), t)) wk[C.dow(x.date)] -= x.amount;
  const best = wk.indexOf(Math.max(...wk)), weeks = 90 / 7;
  const daysSpent = Object.keys(by).length, totalDays = C.dayDiff(start, end) + 1;
  const insight = wk[best] > 0 ? `Nos últimos 90 dias, <b>${RANK_DOW[best]}</b> é o dia que mais pesa (média ${R(wk[best] / weeks)} por ${RANK_DOW[best]}). Neste mês você gastou em ${daysSpent} de ${totalDays} dias.` : '';
  return `<div class="card"><h3>Calendário de gastos <small>${C.keyLabel(key)} · mais escuro = gastou mais</small></h3><div class="hmap">${cells}</div><div class="small" style="margin-top:10px">${insight}</div></div>`;
}
function fixCardHtml(key) {
  const cd = S.settings.cycleDay || 1;
  const keys = [0, -1, -2].map((i) => C.shiftKey(key, i));
  const seen = {}, sums = {}, names = {};
  for (const k of keys) { const { start, end } = C.cycleRange(k, cd); for (const t of spendTx(start, end)) { const pk = pkey(t.payee); (seen[pk] = seen[pk] || new Set()).add(k); sums[pk] = (sums[pk] || 0) - t.amount; names[pk] = nicer(names[pk], t.payee); } }
  const months = keys.filter((k) => { const r = C.cycleRange(k, cd); return C.live(S.tx).some((t) => t.date >= r.start && t.date <= r.end); }).length || 1;
  const fixed = Object.keys(seen).filter((p) => seen[p].size >= 2);
  const { start, end } = C.cycleRange(key, cd);
  let fx = 0, vr = 0;
  for (const t of spendTx(start, end)) { if (fixed.includes(pkey(t.payee))) fx -= t.amount; else vr -= t.amount; }
  const L = C.limitStatus(S, key, today());
  const avgFixed = fixed.reduce((a, p) => a + sums[p], 0) / months;
  const tot = fx + vr || 1;
  const list = fixed.sort((a, b) => sums[b] - sums[a]).slice(0, 6).map((p) => `<div class="kv"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">${esc(names[p])}</span><span class="num">${R(sums[p] / months)}/mês</span></div>`).join('');
  return `<div class="card"><h3>Fixos × variáveis <small>${C.keyLabel(key)}</small></h3>
    <div class="row" style="height:14px;border-radius:99px;overflow:hidden;background:var(--line2);gap:0"><b style="display:block;height:100%;width:${(fx / tot) * 100}%;background:#0b2f80"></b><b style="display:block;height:100%;width:${(vr / tot) * 100}%;background:#60a5fa"></b></div>
    <div class="row between small" style="margin:8px 0 12px"><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:#0b2f80"></i> Fixos ${R(fx)}</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:#60a5fa"></i> Variáveis ${R(vr)}</span></div>
    ${L.limit > 0 ? `<div class="small" style="margin-bottom:10px">Os fixos levam em média <b>${R(avgFixed)}/mês</b>, ${P((avgFixed / L.limit) * 100, 0)} do seu limite. Sobram ${R(Math.max(0, L.limit - avgFixed))} para o resto.</div>` : ''}
    <div class="small" style="font-weight:600;margin-bottom:4px">Repetem todo mês</div>${list || '<div class="small mute">Ainda não deu pra identificar: precisa de pelo menos 2 meses de extrato.</div>'}
    <div class="small mute" style="margin-top:8px">Fixo = mesma pessoa ou empresa em 2 dos últimos 3 meses.</div></div>`;
}
function patMonths() {
  const sim = SIM(); if (!sim) return null;
  const byM = {}; for (const p of sim.series) byM[p.d.slice(0, 7)] = p.v;
  const ms = Object.keys(byM).sort().slice(-6);
  return { sim, byM, ms };
}
function patrimonioHtml() {
  const pm = patMonths(); if (!pm || !pm.ms.length) return '';
  const { sim, byM, ms } = pm, curM = today().slice(0, 7);
  const g = C.live(S.goals).map(goalOf).find((x) => x.target > 0);
  const last = byM[ms[ms.length - 1]], first = byM[ms[0]];
  const totRend = ms.reduce((a, m) => a + (sim.monthly[m] || 0), 0);
  const tiles = ms.map((m, i) => {
    const prev = i ? byM[ms[i - 1]] : null, d = prev == null ? null : byM[m] - prev, r = sim.monthly[m] || 0;
    return `<div class="ptile ${m === curM ? 'cur' : ''}"><div class="small mute" style="font-weight:600">${C.keyLabel(m)}${m === curM ? ' · até hoje' : ''}</div>
      <div class="mid">${RB(byM[m])}</div>
      ${d == null ? '<div class="small mute">primeiro mês</div>' : `<div class="small ${d >= 0 ? 'pos' : 'neg'}">${d >= 0 ? '▲ +' : '▼ −'}${RB(Math.abs(d))} no mês</div>`}
      <div class="small pos">rendeu +${R(r)}</div></div>`;
  }).join('');
  return `<div class="card" style="margin-bottom:16px"><h3>Patrimônio no Nubank <small>saldo no fim de cada mês</small></h3>
    <div class="chartbox sm"><canvas id="chPat"></canvas></div>
    <div class="pgrid">${tiles}</div>
    <div class="small" style="margin-top:12px">${ms.length > 1 ? `De ${C.keyLabel(ms[0])} pra cá o saldo ${last - first >= 0 ? 'subiu' : 'caiu'} <b class="${last - first >= 0 ? 'pos' : 'neg'}">${RB(Math.abs(last - first))}</b>, e a conta rendeu <b class="pos">${R(totRend)}</b> (estimado, antes do IR).` : ''}${g ? ` O saldo cobre <b>${P((last / g.target) * 100, 1)}</b> de ${esc(g.name)}.` : ''}</div></div>`;
}
const barLabels = { id: 'barLabels', afterDatasetsDraw(ch) {
  const { ctx } = ch, meta = ch.getDatasetMeta(0), data = ch.data.datasets[0].data;
  ctx.save(); ctx.font = '600 12px Inter, system-ui, sans-serif'; ctx.fillStyle = '#0f1f3a'; ctx.textAlign = 'center';
  meta.data.forEach((bar, i) => ctx.fillText(hideVals ? '•••' : 'R$ ' + (data[i] / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil', bar.x, bar.y - 7));
  ctx.restore();
} };
function patrimonioChart() {
  const pm = patMonths(); if (!pm) return;
  const { byM, ms } = pm, curM = today().slice(0, 7);
  mkChart('chPat', { type: 'bar', data: { labels: ms.map((m) => C.keyLabel(m) + (m === curM ? '*' : '')), datasets: [
    { label: 'Saldo', data: ms.map((m) => +byM[m].toFixed(2)), backgroundColor: ms.map((m) => (m === curM ? '#1d5fd6' : '#93c5fd')), borderRadius: 8, maxBarThickness: 64 },
  ] }, options: { layout: { padding: { top: 22 } }, plugins: { tooltip: { callbacks: { label: (c) => ' Saldo: ' + RB(c.raw) } } }, scales: { y: { beginAtZero: true, display: false, grid: { display: false } }, x: { grid: { display: false }, border: { display: false } } } }, plugins: [barLabels] });
}

// ---------- AGENDA ----------
function vAgenda() {
  const t = new Date();
  if (!calMonth) calMonth = { y: t.getFullYear(), m: t.getMonth() + 1 };
  const all = liveTasks();
  const dayKey = (iso) => C.todayLocal(new Date(iso));
  const byDay = {}; for (const x of all) if (x.when && !x.done && (!agFilter || (x.kind || 'tarefa') === agFilter)) (byDay[dayKey(x.when)] = byDay[dayKey(x.when)] || []).push(x);
  const { y, m } = calMonth;
  const first = C.ymd(y, m, 1), startDow = C.dow(first), dim = C.daysIn(y, m);
  let cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<div class="h">${d}</div>`).join('');
  for (let i = 0; i < startDow; i++) cells += '<div class="d o"></div>';
  for (let d = 1; d <= dim; d++) { const k = C.ymd(y, m, d); cells += `<div class="d ${k === today() ? 'today' : ''} ${k === calSel ? 'sel' : ''}" data-act="calday" data-id="${k}">${d}${byDay[k] ? `<span class="dots">${[...new Set(byDay[k].map((x) => x.kind || 'tarefa'))].slice(0, 3).map((kk) => `<i style="background:${KIND_COLOR[kk]}"></i>`).join('')}</span>` : ''}</div>`; }
  const now = Date.now(), endToday = new Date(); endToday.setHours(23, 59, 59, 999);
  const open = all.filter((x) => !x.done && (!agFilter || (x.kind || 'tarefa') === agFilter)).sort((a, b) => ((a.when || 'z') < (b.when || 'z') ? -1 : 1));
  let groups;
  if (calSel) groups = [[`Dia ${dm(calSel)}`, open.filter((x) => x.when && dayKey(x.when) === calSel)]];
  else groups = [
    ['Atrasadas', open.filter((x) => x.when && Date.parse(x.when) < now - 3600e3)],
    ['Hoje', open.filter((x) => x.when && Date.parse(x.when) >= now - 3600e3 && Date.parse(x.when) <= endToday.getTime())],
    ['Próximas', open.filter((x) => x.when && Date.parse(x.when) > endToday.getTime())],
    ['Sem data', open.filter((x) => !x.when)],
  ];
  const doneL = all.filter((x) => x.done).sort((a, b) => b.upd - a.upd).slice(0, 10);
  const push = localStorage.getItem('fc_push') === '1';
  const ics = `${location.origin}/api/calendar.ics?token=${encodeURIComponent(token())}`;
  $('#v-agenda').innerHTML = `
  <div class="card" style="margin-bottom:16px"><h3>Novo evento, pagamento ou tarefa <small>escreva do seu jeito</small></h3>
    <div class="row"><input type="text" id="qa" placeholder="Ex.: show do Coldplay 20/12 às 21h · pagar fatura todo dia 10 · dentista amanhã 14h30" autocomplete="off"><button class="btn" data-act="tnew" title="Preencher detalhes">${ic('edit')}<span class="hide-m">Detalhes</span></button><button class="btn pri" data-act="qa">${ic('plus')}<span class="hide-m">Adicionar</span></button></div>
    <div class="small mute" id="qaPrev" style="margin-top:8px;min-height:18px"></div>
  </div>
  <div class="row" style="margin-bottom:12px"><div class="seg presets">${[['', 'Tudo'], ['evento', 'Eventos'], ['pagamento', 'Pagamentos'], ['tarefa', 'Tarefas']].map(([k, l]) => `<button data-act="agf" data-id="${k}" class="${agFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
  <div class="grid g2">
    <div class="card"><div class="row between" style="margin-bottom:10px"><button class="iconbtn" data-act="calprev">${ic('left')}</button><b>${C.MESES[m - 1][0].toUpperCase() + C.MESES[m - 1].slice(1)} ${y}</b><button class="iconbtn" data-act="calnext">${ic('right')}</button></div>
      <div class="cal">${cells}</div>${calSel ? '<div style="margin-top:10px"><button class="btn sm" data-act="calclear">Ver todas</button></div>' : ''}</div>
    <div class="card">${groups.map(([g, l]) => l.length ? `<h3>${g} <small>${l.length}</small></h3><div class="list" style="margin-bottom:10px">${l.map((x) => taskRow(x, true)).join('')}</div>` : '').join('') || '<div class="empty">Nenhuma atividade. Use o campo acima ou peça para a Alexa.</div>'}
      ${doneL.length ? `<details><summary class="small mute" style="cursor:pointer">Concluídas (${doneL.length})</summary><div class="list">${doneL.map((x) => taskRow(x, true)).join('')}</div></details>` : ''}
    </div>
  </div>
  <div class="card" style="margin-top:16px"><h3>Lembretes</h3>
    <div class="grid g3">
      <div class="stack"><b class="small">Notificações no aparelho</b><div class="small mute">${push ? 'Ativadas neste aparelho. Chegam mesmo com o app fechado.' : 'Ative em cada aparelho (no iPhone, primeiro adicione o app à Tela de Início).'}</div>
        <div class="row"><button class="btn sm ${push ? '' : 'pri'}" data-act="push">${ic('bell')}${push ? 'Reativar' : 'Ativar'}</button>${push ? '<button class="btn sm" data-act="pushtest">Testar</button>' : ''}</div></div>
      <div class="stack"><b class="small">Calendário do celular</b><div class="small mute">Assine este calendário no Google Agenda ou no iPhone para as atividades aparecerem lá.</div>
        <div class="row"><button class="btn sm" data-act="copy" data-id="${esc(ics)}" ${token() ? '' : 'disabled'}>Copiar link</button><a class="btn sm" href="${esc(ics.replace(/^https?:/, 'webcal:'))}" ${token() ? '' : 'style="pointer-events:none;opacity:.5"'}>Assinar no iPhone</a></div></div>
      <div class="stack"><b class="small">Alexa</b><div class="small mute">"Alexa, peça pro meu financeiro lembrar de pagar a luz amanhã às 9 horas." Também: "Alexa, pergunte pro meu financeiro o que eu tenho hoje." Configuração no README.</div></div>
    </div>
  </div>`;
  const qa = $('#qa');
  qa.addEventListener('input', () => {
    const v = qa.value.trim(); if (!v) return ($('#qaPrev').textContent = '');
    const p = C.parseTaskText(v, nowWall());
    $('#qaPrev').innerHTML = `Vai ficar: ${kindTag(p.kind)} <b>${esc(p.title)}</b> · ${p.wall ? taskWhen({ when: wallIso(p.wall) }) : 'sem data'}${p.repeat !== 'none' ? ' · ' + REP[p.repeat] : ''}`;
  });
  qa.addEventListener('keydown', (e) => { if (e.key === 'Enter' && qa.value.trim()) { addTaskText(qa.value.trim()); } });
}
function taskModal(id) {
  const pre = !id && val('qa') ? C.parseTaskText(val('qa'), nowWall()) : null;
  const t = id ? S.tasks.find((x) => x.id === id) : { id: '', title: pre?.title || '', kind: pre?.kind || 'evento', when: pre?.wall ? wallIso(pre.wall) : null, repeat: pre?.repeat || 'none', remindMin: 60, notes: '', location: '' };
  const d = t.when ? new Date(t.when) : null;
  const hhmm = (x) => `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
  const dv = d ? C.todayLocal(d) : '', tv = d && !t.allDay ? hhmm(d) : '', ev = t.end ? hhmm(new Date(t.end)) : '';
  modal(`<h2>${id ? 'Editar' : 'Novo'} ${(C.KINDS[t.kind || 'tarefa'] || 'Atividade').toLowerCase()}</h2>
  <div class="stack">
  <div class="seg" style="width:100%">${Object.entries(C.KINDS).map(([k, l]) => `<button type="button" data-act="tkind" data-id="${k}" class="${(t.kind || 'tarefa') === k ? 'on' : ''}" style="flex:1">${l}</button>`).join('')}</div>
  <input type="hidden" id="tK" value="${t.kind || 'tarefa'}">
  <label class="f"><span>Título</span><input type="text" id="tT" value="${esc(t.title)}" placeholder="Ex.: Show do Coldplay"></label>
  <label class="f"><span>Local</span><input type="text" id="tL" value="${esc(t.location || '')}" placeholder="Ex.: Allianz Parque"></label>
  <div class="grid g3"><label class="f"><span>Data</span><input type="date" id="tD" value="${dv}"></label><label class="f"><span>Começa</span><input type="time" id="tH" value="${tv}" ${t.allDay ? 'disabled' : ''}></label><label class="f"><span>Termina</span><input type="time" id="tE" value="${ev}" ${t.allDay ? 'disabled' : ''}></label></div>
  <label class="small row" style="gap:8px"><input type="checkbox" id="tA" ${t.allDay ? 'checked' : ''} onchange="document.getElementById('tH').disabled=this.checked;document.getElementById('tE').disabled=this.checked">Dia inteiro</label>
  <div class="grid g2"><label class="f"><span>Avisar</span><select id="tR">${[[0, 'Na hora'], [10, '10 min antes'], [30, '30 min antes'], [60, '1 hora antes'], [180, '3 horas antes'], [1440, '1 dia antes'], [2880, '2 dias antes'], [10080, '1 semana antes']].map(([v, l]) => `<option value="${v}" ${+t.remindMin === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <label class="f"><span>Repetir</span><select id="tP">${Object.entries(REP).map(([k, l]) => `<option value="${k}" ${t.repeat === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
  <label class="f"><span>Notas</span><textarea id="tN" rows="2">${esc(t.notes || '')}</textarea></label>
  </div>
  <div class="row between" style="margin-top:16px">${id ? `<button class="btn danger" data-act="tdel" data-id="${id}">${ic('trash')}Excluir</button>` : '<span></span>'}<div class="row"><button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="tsave" data-id="${id || ''}">Salvar</button></div></div>`);
}


// ---------- NOTAS ----------
const NCOLORS = { '': '#ffffff', azul: '#eef4ff', verde: '#e8f6ee', amarelo: '#fff6d8', rosa: '#fdecef', roxo: '#f1ecff' };
let noteOpen = null, noteQ = '', nSaveT;
const liveNotes = () => C.live(S.notes);
const noteEmpty = (n) => !n.title?.trim() && !n.body?.trim() && !(n.items || []).some((i) => i.t.trim());
function notePreview(n) {
  if (n.kind === 'lista') { const it = (n.items || []).filter((i) => i.t.trim()); const d = it.filter((i) => i.done).length; return it.length ? `${d}/${it.length} itens · ${it.filter((i) => !i.done).slice(0, 3).map((i) => i.t).join(', ')}` : 'Lista vazia'; }
  return (n.body || '').trim().split('\n').filter(Boolean).slice(0, 2).join(' · ') || 'Sem texto';
}
const relTime = (ms) => { const m = Math.round((Date.now() - ms) / 60e3); if (m < 1) return 'agora'; if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); if (h < 24) return `há ${h} h`; return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
function closeNote() {
  const n = S.notes.find((x) => x.id === noteOpen);
  if (n && !n.del && noteEmpty(n)) { n.del = true; n.upd = Date.now(); save(true); }
  noteOpen = null;
}
function touchNote(n) {
  n.upd = Date.now();
  clearTimeout(nSaveT); nSaveT = setTimeout(() => { save(true); renderNoteList(); const st = $('#nState'); if (st) st.textContent = 'Salvo'; }, 500);
  const st = $('#nState'); if (st) st.textContent = 'Salvando…';
}
function vNotas() {
  const root = $('#v-notas');
  if (!root.querySelector('.nshell')) root.innerHTML = `<div class="nshell">
    <div class="nlistwrap">
      <div class="row" style="margin-bottom:10px"><button class="btn pri" data-act="nnew" data-id="texto" style="flex:1">${ic('plus')}Nova nota</button><button class="btn" data-act="nnew" data-id="lista" style="flex:1">${ic('list')}Nova lista</button></div>
      <input type="search" id="nQ" placeholder="Buscar nas notas" autocomplete="off" style="margin-bottom:12px">
      <div id="nList"></div>
    </div>
    <div class="ned" id="nEd"></div>
  </div>`;
  const q = $('#nQ'); if (q && q.value !== noteQ && document.activeElement !== q) q.value = noteQ;
  if (q && !q._b) { q._b = 1; q.addEventListener('input', () => { noteQ = q.value; renderNoteList(); }); }
  root.querySelector('.nshell').classList.toggle('open', !!noteOpen);
  renderNoteList();
  const ed = $('#nEd');
  if (!(ed.contains(document.activeElement) && ed.dataset.id === noteOpen)) renderEditor();
}
function renderNoteList() {
  const el = $('#nList'); if (!el) return;
  if (view === 'notas') $('#subtitle').textContent = subFor('notas');
  const q = C.norm(noteQ);
  const list = liveNotes().filter((n) => !q || C.norm(`${n.title} ${n.body || ''} ${(n.items || []).map((i) => i.t).join(' ')}`).includes(q))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.upd - a.upd);
  if (!list.length) { el.innerHTML = `<div class="empty">${noteQ ? 'Nada encontrado.' : 'Nenhuma nota ainda. Crie uma nota ou uma lista.'}</div>`; return; }
  const pins = list.filter((n) => n.pinned).length;
  el.innerHTML = list.map((n, i) => `${i === 0 && pins ? '<div class="nsec">Fixadas</div>' : ''}${i === pins && pins ? '<div class="nsec">Outras</div>' : ''}<div class="ni ${n.id === noteOpen ? 'on' : ''}" data-act="nopen" data-id="${n.id}" style="background:${NCOLORS[n.color || '']}">
    <div class="row between" style="gap:8px"><b class="nt">${n.kind === 'lista' ? `<span class="nk">${ic('list')}</span>` : ''}${esc(n.title || 'Sem título')}</b>${n.pinned ? `<span class="npin">${ic('pin')}</span>` : ''}</div>
    <div class="small mute np">${esc(notePreview(n))}</div><div class="small mute" style="margin-top:4px;font-size:11.5px">${relTime(n.upd)}</div></div>`).join('');
}
function renderEditor() {
  const ed = $('#nEd'); if (!ed) return;
  const n = S.notes.find((x) => x.id === noteOpen && !x.del);
  ed.dataset.id = n ? n.id : '';
  if (!n) { ed.innerHTML = `<div class="card nempty"><div class="empty">${ic('note')}<div style="margin-top:8px">Escolha uma nota ou crie uma nova.</div></div></div>`; return; }
  const nid0 = n.id, cur = () => S.notes.find((x) => x.id === nid0) || n;
  const items = n.items || [];
  const listHtml = items.map((it) => `<div class="nitem ${it.done ? 'done' : ''}"><span class="chk ${it.done ? 'on' : ''}" data-act="nchk" data-id="${it.id}"></span><input type="text" data-item="${it.id}" value="${esc(it.t)}" placeholder="Item"><button class="btn sm ghost" data-act="nidel" data-id="${it.id}" title="Remover item" aria-label="Remover item">${ic('x')}</button></div>`).join('');
  ed.innerHTML = `<div class="card neditor" style="background:${NCOLORS[n.color || '']}">
    <div class="row between wrap ntool">
      <button class="btn sm ghost show-m" data-act="nback">${ic('left')}Notas</button>
      <div class="row ncolors">${Object.keys(NCOLORS).map((c) => `<button class="ncol ${(n.color || '') === c ? 'on' : ''}" data-act="ncolor" data-id="${c}" style="background:${NCOLORS[c]}" title="${c || 'sem cor'}" aria-label="Cor ${c || 'branca'}"></button>`).join('')}</div>
      <div class="row" style="gap:4px;margin-left:auto">
        <button class="btn sm ghost ${n.pinned ? 'pinon' : ''}" data-act="npin" title="${n.pinned ? 'Desafixar' : 'Fixar no topo'}">${ic('pin')}<span class="hide-m">${n.pinned ? 'Fixada' : 'Fixar'}</span></button>
        <button class="btn sm ghost" data-act="nkind" title="Trocar formato">${ic(n.kind === 'lista' ? 'note' : 'list')}<span class="hide-m">${n.kind === 'lista' ? 'Virar texto' : 'Virar lista'}</span></button>
        <button class="btn sm ghost danger" data-act="ndel" title="Excluir">${ic('trash')}</button>
      </div>
    </div>
    <input type="text" id="nT" class="ntitle" value="${esc(n.title || '')}" placeholder="Título" autocomplete="off">
    ${n.kind === 'lista' ? `<div id="nItems">${listHtml}</div><button class="btn sm ghost" data-act="niadd" style="margin-top:6px">${ic('plus')}Adicionar item</button>` : `<textarea id="nB" class="nbody" placeholder="Escreva aqui…">${esc(n.body || '')}</textarea>`}
    <div class="small mute" style="margin-top:10px"><span id="nState">Salvo</span> · editada ${relTime(n.upd)}</div>
  </div>`;
  const ta = $('#nB'); const grow = () => { if (ta) { ta.style.height = 'auto'; ta.style.height = Math.max(260, ta.scrollHeight) + 'px'; } }; grow();
  $('#nT').addEventListener('input', (e) => { const c = cur(); c.title = e.target.value; touchNote(c); });
  if (ta) ta.addEventListener('input', () => { const c = cur(); c.body = ta.value; grow(); touchNote(c); });
  const box = $('#nItems');
  if (box) {
    box.addEventListener('input', (e) => { const id = e.target.dataset.item; const c = cur(); const it = (c.items || []).find((x) => x.id === id); if (it) { it.t = e.target.value; touchNote(c); } });
    box.addEventListener('keydown', (e) => {
      const id = e.target.dataset.item; if (!id) return;
      const c = cur(), its = c.items || (c.items = []);
      const i = its.findIndex((x) => x.id === id);
      if (e.key === 'Enter') { e.preventDefault(); const nid = C.uid(); its.splice(i + 1, 0, { id: nid, t: '', done: false }); touchNote(c); renderEditor(); $(`[data-item="${nid}"]`)?.focus(); }
      if (e.key === 'Backspace' && !e.target.value && its.length > 1) { e.preventDefault(); its.splice(i, 1); touchNote(c); renderEditor(); const prev = its[Math.max(0, i - 1)]; const el = $(`[data-item="${prev.id}"]`); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    });
  }
}
function openNote(id, focusTitle) {
  if (noteOpen && noteOpen !== id) closeNote();
  noteOpen = id; vNotas(); renderEditor();
  $('#v-notas .nshell')?.classList.add('open');
  if (focusTitle) $('#nT')?.focus();
  if (matchMedia('(max-width:900px)').matches) scrollTo(0, 0);
}
Object.assign(globalThis.__notesActs = {}, {
  nnew(kind) { closeNote(); const n = { id: C.uid(), kind: kind === 'lista' ? 'lista' : 'texto', title: '', body: '', items: kind === 'lista' ? [{ id: C.uid(), t: '', done: false }] : [], pinned: false, color: '', created: Date.now(), upd: Date.now() }; S.notes.push(n); save(true); openNote(n.id, true); },
  nopen(id) { openNote(id); },
  nback() { closeNote(); vNotas(); },
  npin() { const n = S.notes.find((x) => x.id === noteOpen); n.pinned = !n.pinned; n.upd = Date.now(); save(true); renderEditor(); renderNoteList(); },
  ncolor(c) { const n = S.notes.find((x) => x.id === noteOpen); n.color = c; n.upd = Date.now(); save(true); renderEditor(); renderNoteList(); },
  nkind() {
    const n = S.notes.find((x) => x.id === noteOpen);
    if (n.kind === 'lista') { n.body = (n.items || []).filter((i) => i.t.trim()).map((i) => `${i.done ? '☑' : '☐'} ${i.t}`).join('\n'); n.kind = 'texto'; }
    else { const lines = (n.body || '').split('\n').map((l) => l.trim()).filter(Boolean); n.items = (lines.length ? lines : ['']).map((l) => ({ id: C.uid(), t: l.replace(/^([☐☑]|[-*•]|\[[ xX]?\])\s*/, ''), done: /^(☑|\[[xX]\])/.test(l) })); n.kind = 'lista'; }
    n.upd = Date.now(); save(true); renderEditor(); renderNoteList();
  },
  nchk(id) { const n = S.notes.find((x) => x.id === noteOpen); const it = n.items.find((x) => x.id === id); it.done = !it.done; n.upd = Date.now(); save(true); renderEditor(); renderNoteList(); },
  niadd() { const n = S.notes.find((x) => x.id === noteOpen); const nid = C.uid(); n.items.push({ id: nid, t: '', done: false }); n.upd = Date.now(); renderEditor(); $(`[data-item="${nid}"]`)?.focus(); },
  nidel(id) { const n = S.notes.find((x) => x.id === noteOpen); n.items = n.items.filter((x) => x.id !== id); if (!n.items.length) n.items.push({ id: C.uid(), t: '', done: false }); n.upd = Date.now(); save(true); renderEditor(); renderNoteList(); },
  ndel() { const n = S.notes.find((x) => x.id === noteOpen); if (!n) return; if (!noteEmpty(n) && !confirm('Excluir esta nota?')) return; n.del = true; n.upd = Date.now(); noteOpen = null; save(true); vNotas(); toast('Nota excluída'); },
});

// ---------- PROJETOS ----------
function vProj() {
  const t = today(), goals = C.live(S.goals).map(goalOf), rt = ritmo();
  const eta = (g, m) => { const c = C.goalCalc({ ...g, monthly: m }, cdiAnnual(), t); return c.months === 0 ? 'meta atingida' : c.eta ? `${C.keyLabel(c.eta)} (${c.months} meses)` : 'não chega nesse ritmo'; };
  $('#v-projetos').innerHTML = `
  <div class="alert info" style="margin-bottom:16px"><div><b>Seu ritmo: sobra média de ${R(rt.avg)}/mês</b>${rt.n ? `Média de ${rt.n} mês(es) com extrato. Em ${C.keyLabel(rt.lastKey)} entrou ${R(rt.lastInc)} e sobrou ${R(rt.last)}${rt.incGrowth != null ? ` (entrou ${rt.incGrowth >= 0 ? '+' : '−'}${P(Math.abs(rt.incGrowth * 100), 0)} que a média dos meses anteriores)` : ''}.` : 'Importe extratos para calcular.'} Simulações com ${P(cdiAnnual(), 2)} a.a. de CDI (bruto).</div></div>
  ${patrimonioHtml()}
  <div class="grid g2">
  ${goals.map((g) => { const c = C.goalCalc(g, cdiAnnual(), t); return `<div class="card"><h3>${esc(g.name)} <small>${g.deadline ? 'meta ' + C.keyLabel(g.deadline.slice(0, 7)) : ''}</small></h3>
    ${c.target ? `<div class="row between wrap"><div class="big">${R(c.saved)}</div><span class="pill">${P(c.done * 100, 0)}</span></div><div class="small mute">de ${R(c.target)}${g.linkBal ? ' · guardado = saldo do Nubank' : ''}</div>
    <div class="meter" style="margin:12px 0"><b style="width:${c.done * 100}%"></b></div>
    <div class="kv"><span>Falta</span><b class="num">${R(c.left)}</b></div>
    ${c.need != null ? `<div class="kv"><span>Para bater o prazo</span><b class="num">${R(c.need)}/mês</b></div>` : ''}
    <div class="hr"></div><div class="small" style="font-weight:600;margin-bottom:4px">Quando você chega</div>
    ${c.monthly ? `<div class="kv"><span>Aporte que você definiu (${R(c.monthly)}/mês)</span><span>${eta(g, c.monthly)}</span></div>` : ''}
    ${rt.n ? `<div class="kv"><span>Guardando a sobra média (${R(rt.avg)}/mês)</span><b>${eta(g, rt.avg)}</b></div>
    <div class="kv"><span>Guardando a sobra de ${C.keyLabel(rt.lastKey)} (${R(rt.last)}/mês)</span><span>${eta(g, rt.last)}</span></div>
    ${c.need != null ? `<div class="kv"><span>No prazo?</span>${rt.avg >= c.need ? '<span class="pill ok">sim, no ritmo médio</span>' : `<span class="pill over">faltam ${R(c.need - rt.avg)}/mês</span>`}</div>` : ''}` : ''}` : `<div class="empty">Defina quanto precisa (valor ou entrada do apartamento). Dá pra contar o saldo do Nubank como guardado.</div>`}
    <div class="row wrap" style="margin-top:12px">${g.linkBal ? '' : `<button class="btn sm pri" data-act="gadd" data-id="${g.id}">${ic('plus')}Aporte</button>`}<button class="btn sm ${c.target ? '' : 'pri'}" data-act="gedit" data-id="${g.id}">${ic('edit')}${c.target ? 'Editar' : 'Definir valor'}</button><button class="btn sm ghost" data-act="gai" data-id="${g.id}">${ic('ai')}Perguntar à IA</button></div>
  </div>`; }).join('')}
  <div class="card" style="display:grid;place-items:center;min-height:160px"><button class="btn" data-act="gedit">${ic('plus')}Novo projeto</button></div>
  </div>`;
  patrimonioChart();
}
function goalModal(id) {
  const g = id ? S.goals.find((x) => x.id === id) : { name: '', target: '', saved: '', monthly: '', deadline: '', cdiPct: 100 };
  modal(`<h2>${id ? 'Editar projeto' : 'Novo projeto'}</h2><div class="stack">
  <label class="f"><span>Nome</span><input type="text" id="gN" value="${esc(g.name)}" placeholder="Ex.: Entrada do apartamento"></label>
  <div class="grid g2"><label class="f"><span>Valor da meta (R$)</span><input type="text" inputmode="decimal" id="gT" value="${g.target ? fmtNum(g.target) : ''}" placeholder="Ex.: 400.000"></label><label class="f"><span>Já guardado (R$)</span><input type="text" inputmode="decimal" id="gS" value="${g.saved ? fmtNum(g.saved) : ''}"></label></div>
  <div class="grid g2"><label class="f"><span>Aporte por mês (R$)</span><input type="text" inputmode="decimal" id="gM" value="${g.monthly ? fmtNum(g.monthly) : ''}"></label><label class="f"><span>Prazo</span><input type="month" id="gD" value="${(g.deadline || '').slice(0, 7)}"></label></div>
  <label class="f"><span>Onde vai render (% do CDI)</span><input type="number" id="gC" value="${g.cdiPct ?? 100}"></label>
  <label class="small row" style="gap:8px"><input type="checkbox" id="gL" ${g.linkBal ? 'checked' : ''}>Contar o saldo do Nubank como guardado (atualiza sozinho)</label></div>
  <div class="row between" style="margin-top:16px">${id && id !== 'goal-apto' ? `<button class="btn danger" data-act="gdel" data-id="${id}">${ic('trash')}Excluir</button>` : '<span></span>'}<div class="row"><button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="gsave" data-id="${id || ''}">Salvar</button></div></div>`);
}

// ---------- MERCADO ----------

// ---------- MERCADO: investimentos ----------
const BENCH = ['BOVA11', 'IVVB11'];
const POPULARES = [['BOVA11', 'Ibovespa'], ['IVVB11', 'S&P 500'], ['SMAL11', 'Small caps'], ['MXRF11', 'FII de papel'], ['HGLG11', 'FII logística'], ['GOLD11', 'Ouro']];
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let rf = { v: null, n: +lsGet('fc_rf_n', 12), cdb: +lsGet('fc_rf_cdb', 110), lci: +lsGet('fc_rf_lci', 90) };
function tRates() {
  const t = MK?.treasury || [], find = (re) => t.find((x) => re.test(`${x.symbol} ${x.bondType}`));
  const frac = (v) => (v == null ? null : Math.abs(v) < 1 ? v * 100 : v);
  const sel = find(/selic/i), pre = find(/prefixad/i), ipc = find(/ipca/i);
  const selic = MK?.rates?.selic || cdiAnnual() + 0.1;
  let spread = sel ? +sel.buyRate : null;
  if (spread != null && spread > 3) spread = spread - selic; // veio como taxa cheia
  return { selic, spread: spread != null && Math.abs(spread) < 2 ? spread : null, pre: pre ? frac(+pre.buyRate) : null, preMat: pre?.maturityDate, ipcaReal: ipc ? frac(+ipc.buyRate) : null, ipcaMat: ipc?.maturityDate, ipca12: MK?.rates?.ipca12 ?? null };
}
function rfCalc(valor, meses) {
  const anos = meses / 12, dias = Math.round(meses * 30.44), du = Math.round(meses * 21);
  const cdiD = Math.pow(1 + cdiAnnual() / 100, 1 / 252) - 1, fCDI = (p) => Math.pow(1 + cdiD * p / 100, du);
  const tr = tRates(), rows = [];
  const add = (name, desc, fator, taxado, custo = 0, note = '') => {
    const bruto = valor * (fator - 1) - custo, imp = taxado ? Math.max(0, bruto) * C.irRate(dias) : 0, liq = bruto - imp;
    rows.push({ name, desc, final: valor + liq, liq, imp, custo, aa: (Math.pow((valor + liq) / valor, 1 / anos) - 1) * 100, note });
  };
  const poupM = tr.selic > 8.5 ? 0.005 : Math.pow(1 + 0.7 * tr.selic / 100, 1 / 12) - 1;
  add('Poupança', tr.selic > 8.5 ? '0,5% ao mês + TR' : '70% da Selic + TR', Math.pow(1 + poupM, meses), false, 0, 'sem IR');
  add('Conta Nubank', `${S.settings.cdiPct}% do CDI`, fCDI(S.settings.cdiPct), true, 0, 'liquidez diária, rende após 30 dias');
  add('CDB', `${rf.cdb}% do CDI`, fCDI(rf.cdb), true, 0, 'garantido pelo FGC');
  add('LCI / LCA', `${rf.lci}% do CDI`, fCDI(rf.lci), false, 0, 'sem IR, costuma ter carência');
  add('Tesouro Selic', `Selic ${P(tr.selic, 2)}${tr.spread >= 0.005 ? ` + ${P(tr.spread, 2)}` : ''}`, Math.pow(1 + (tr.selic + (tr.spread || 0)) / 100, anos), true, 0.002 * Math.max(0, valor - 10000) * anos, 'custódia 0,2% a.a. acima de R$ 10 mil');
  if (tr.pre) add('Tesouro Prefixado', `${P(tr.pre, 2)} a.a.`, Math.pow(1 + tr.pre / 100, anos), true, 0.002 * valor * anos, 'preço oscila se vender antes do vencimento');
  if (tr.ipcaReal && tr.ipca12 != null) add('Tesouro IPCA+', `IPCA + ${P(tr.ipcaReal, 2)}`, Math.pow((1 + tr.ipca12 / 100) * (1 + tr.ipcaReal / 100), anos), true, 0.002 * valor * anos, `supõe IPCA de ${P(tr.ipca12, 1)} ao ano`);
  return rows.sort((a, b) => b.final - a.final);
}
function perf3() {
  const t = today(), from = C.addDays(t, -91), items = [];
  let f = 1, n = 0; for (const [d, v] of Object.entries(CDI.daily || {})) if (d > from && d <= t) { f *= 1 + v / 100; n++; }
  items.push({ k: 'CDI / Nubank', r: n > 40 ? (f - 1) * 100 : (Math.pow(1 + cdiAnnual() / 100, 0.25) - 1) * 100 });
  const sel = tRates().selic;
  items.push({ k: 'Poupança', r: (Math.pow(sel > 8.5 ? 1.005 : 1 + (Math.pow(1 + 0.7 * sel / 100, 1 / 12) - 1), 3) - 1) * 100 });
  for (const [tk, label] of [['BOVA11', 'Ibovespa'], ['IVVB11', 'S&P 500 (em R$)']]) { const q = (MK?.stocks || []).find((x) => x.t === tk); if (q?.h3?.first && q.price) items.push({ k: label, r: (q.price / q.h3.first - 1) * 100 }); }
  const usd = MK?.fx?.USD?.h90; if (usd?.length > 20) { const s0 = usd.find(([d]) => d >= from) || usd[0]; items.push({ k: 'Dólar', r: (usd.at(-1)[1] / s0[1] - 1) * 100 }); }
  const btc = MK?.btcH90; if (btc?.length > 20) items.push({ k: 'Bitcoin', r: (btc.at(-1)[1] / btc[0][1] - 1) * 100 });
  return items.sort((a, b) => b.r - a.r);
}
const hbarLabels = { id: 'hbarLabels', afterDatasetsDraw(ch) {
  const { ctx } = ch, meta = ch.getDatasetMeta(0), data = ch.data.datasets[0].data;
  ctx.save(); ctx.font = '600 12px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
  meta.data.forEach((bar, i) => { const v = data[i], txt = `${v >= 0 ? '+' : '−'}${P(Math.abs(v), 1)} · ${R(1000 * (1 + v / 100))}`; ctx.fillStyle = v >= 0 ? '#0f1f3a' : '#c92a2a'; ctx.textAlign = 'left'; ctx.fillText(txt, Math.max(bar.x, bar.base) + 6, bar.y); });
  ctx.restore();
} };
function renderRF() {
  const el = $('#rfBox'); if (!el) return;
  const valor = rf.v ?? Math.max(1000, Math.round((SIM()?.balance || 10000) / 1000) * 1000);
  const rows = rfCalc(valor, rf.n), best = rows[0];
  el.innerHTML = `<div style="overflow:auto"><table class="rft"><thead><tr><th>Onde</th><th class="hide-m">Taxa</th><th class="r">Você teria</th><th class="r">Ganho líquido</th><th class="r hide-m">Líquido a.a.</th></tr></thead><tbody>
    ${rows.map((r) => `<tr class="${r === best ? 'best' : ''}"><td><b>${r.name}</b>${r === best ? ' <span class="pill ok">rende mais</span>' : ''}<div class="small mute">${esc(r.note)}<span class="show-m"> · ${esc(r.desc)}</span></div></td><td class="hide-m small">${esc(r.desc)}</td><td class="r num"><b>${R(r.final)}</b></td><td class="r num pos">+${R(r.liq)}</td><td class="r num hide-m">${P(r.aa, 2)}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="small mute" style="margin-top:8px">Já descontado o IR (${P(C.irRate(Math.round(rf.n * 30.44)) * 100, 1)} nesse prazo) e a custódia do Tesouro. Projeção com as taxas de hoje: CDI ${P(cdiAnnual(), 2)}, Selic ${P(tRates().selic, 2)}${tRates().ipca12 != null ? `, IPCA 12 meses ${P(tRates().ipca12, 2)}` : ''}. Taxas mudam; não é recomendação.</div>`;
}

function vMerc() {
  const fx = MK?.fx || {}, st = MK?.stocks || [];
  $('#v-mercado').innerHTML = `
  <div class="row between wrap" style="margin-bottom:14px"><span class="small mute">${MK ? 'Atualizado ' + new Date(MK.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + (MK.fx?.USD?.src ? ' · câmbio ' + MK.fx.USD.src : '') : token() ? 'Carregando…' : 'Configure o token para ver cotações.'}${MK?.fxError && !Object.keys(MK.fx || {}).length ? ' · câmbio indisponível: ' + esc(MK.fxError) : ''}</span><button class="btn sm" data-act="mkref">${ic('refresh')}Atualizar</button></div>
  <div class="grid g4 keep2" style="margin-bottom:16px">
  ${Object.entries(MK?.crypto || {}).map(([c, x]) => `<div class="card fx"><span class="code">${c}/BRL</span><span class="small mute">${c === 'BTC' ? 'Bitcoin' : c === 'ETH' ? 'Ethereum' : c}</span><span class="mid">${R(x.bid)}</span><span class="small ${x.pct >= 0 ? 'pos' : 'neg'}">${x.pct != null ? (x.pct >= 0 ? '+' : '') + P(x.pct, 2) + ' em 24h' : ''}</span><div class="spark"><canvas id="sp${c}"></canvas></div></div>`).join('')}
  ${Object.keys(FXN).map((c) => { const x = fx[c]; return `<div class="card fx"><span class="code">${c}/BRL</span><span class="small mute">${FXN[c]}</span><span class="mid">${x ? RF(x.bid) : '–'}</span><span class="small ${x && x.pct >= 0 ? 'pos' : 'neg'}">${x && x.pct != null ? (x.pct >= 0 ? '+' : '') + P(x.pct, 2) + ' hoje' : x ? '<span class="mute">via dólar</span>' : ''}</span><div class="spark"><canvas id="sp${c}"></canvas></div></div>`; }).join('')}
  </div>
  <div class="grid g3" style="margin-bottom:16px">
    <div class="card span2" style="display:flex;flex-direction:column"><h3>Onde o dinheiro rendeu mais <small>últimos 3 meses · R$ 1.000 viraram</small></h3><div class="chartbox" style="flex:1;min-height:250px"><canvas id="chPerf"></canvas></div><div class="small mute" style="margin-top:6px">${(MK?.stocks || []).some((x) => BENCH.includes(x.t) && x.price) ? '' : 'Ibovespa e S&P 500 aparecem quando a chave do brapi (BRAPI_TOKEN) estiver configurada. '}Rentabilidade passada não garante a futura.</div></div>
    <div class="stack">
    <div class="card span2"><h3>Juros de referência</h3>
      <div class="kv"><span>CDI (a.a.)</span><b class="num">${P(cdiAnnual(), 2)}</b></div>
      ${MK?.rates?.selic ? `<div class="kv"><span>Selic (meta)</span><b class="num">${P(MK.rates.selic, 2)}</b></div>` : ''}
      ${MK?.rates?.ipca12 != null ? `<div class="kv"><span>Inflação (IPCA 12 meses)</span><b class="num">${P(MK.rates.ipca12, 2)}</b></div>` : ''}
      ${(() => { const t = tRates(); return [t.pre ? `<div class="kv"><span>Tesouro Prefixado ${t.preMat ? t.preMat.slice(0, 4) : ''}</span><span class="num">${P(t.pre, 2)} a.a.</span></div>` : '', t.ipcaReal ? `<div class="kv"><span>Tesouro IPCA+ ${t.ipcaMat ? t.ipcaMat.slice(0, 4) : ''}</span><span class="num">IPCA + ${P(t.ipcaReal, 2)}</span></div>` : ''].join(''); })()}
      <div class="kv"><span>Conta Nubank (${S.settings.cdiPct}% CDI, bruto)</span><span class="num">${P(cdiAnnual() * S.settings.cdiPct / 100, 2)} a.a. · ${P((Math.pow(1 + cdiAnnual() * S.settings.cdiPct / 10000, 1 / 12) - 1) * 100, 2)} a.m.</span></div>
      <div class="kv"><span>R$ 1.000 parados 1 mês rendem</span><span class="num pos">~${R(1000 * (Math.pow(1 + cdiAnnual() * S.settings.cdiPct / 10000, 1 / 12) - 1))}</span></div>
    </div>
    <div class="card"><h3>Conversor</h3><div class="row"><input type="text" inputmode="decimal" id="cvV" value="100" style="flex:1"><select id="cvC" style="width:auto">${Object.keys(FXN).map((c) => `<option>${c}</option>`).join('')}</select></div><div class="mid" id="cvOut" style="margin-top:10px"></div><div class="small mute">Cotação comercial, sem IOF/spread do cartão.</div></div>
    </div>
  </div>
    <div class="card" style="margin-bottom:16px"><h3>Renda fixa: quanto rende seu dinheiro <small>líquido de IR</small></h3>
      <div class="row wrap rfin" style="gap:8px;margin-bottom:10px">
        <label class="f" style="flex:1;min-width:120px"><span>Valor</span><input type="text" inputmode="decimal" id="rfV" value="${rf.v ? fmtNum(rf.v) : ''}" placeholder="${fmtNum(Math.max(1000, Math.round((SIM()?.balance || 10000) / 1000) * 1000))}"></label>
        <label class="f" style="width:110px"><span>Prazo</span><select id="rfN">${[[6, '6 meses'], [12, '1 ano'], [24, '2 anos'], [36, '3 anos'], [60, '5 anos']].map(([m, l]) => `<option value="${m}" ${rf.n === m ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="f" style="width:84px"><span>CDB % CDI</span><input type="number" id="rfCdb" value="${rf.cdb}"></label>
        <label class="f" style="width:84px"><span>LCI % CDI</span><input type="number" id="rfLci" value="${rf.lci}"></label>
      </div>
      <div id="rfBox"></div>
    </div>
  <div class="card"><h3>Ações que você acompanha <small>lista para acompanhar, não é recomendação de compra</small></h3>
    <div class="row" style="margin-bottom:10px"><input type="text" id="stAdd" placeholder="Adicionar ticker (ex.: ITSA4)" style="max-width:240px;text-transform:uppercase"><button class="btn sm" data-act="stadd">${ic('plus')}Adicionar</button></div>
    <div class="chips" style="margin-bottom:12px"><span class="small mute" style="align-self:center">Populares:</span>${POPULARES.filter(([t]) => !S.settings.watch.includes(t)).map(([t, l]) => `<button class="chip" data-act="stpop" data-id="${t}">${t} · ${l}</button>`).join('')}</div>
    <div style="overflow:auto"><table><thead><tr><th>Ativo</th><th class="r">Preço</th><th class="r">Dia</th><th class="hide-m">3 meses</th><th class="hide-m">Faixa 52 sem.</th><th class="r hide-m">P/L</th><th></th></tr></thead><tbody>
    ${S.settings.watch.map((tk) => { const q = st.find((x) => x.t === tk) || {}; const pos = q.high52 > q.low52 ? ((q.price - q.low52) / (q.high52 - q.low52)) * 100 : null; return `<tr>
      <td><b>${tk}</b><div class="small mute" style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(q.name || (q.error ? 'sem dados' : ''))}</div></td>
      <td class="r num">${q.price != null ? R(q.price) : '–'}</td>
      <td class="r num ${q.chg >= 0 ? 'pos' : 'neg'}">${q.chg != null ? (q.chg >= 0 ? '+' : '') + P(q.chg, 2) : ''}</td>
      <td class="hide-m" style="width:120px"><div style="height:30px"><canvas id="ss${tk}"></canvas></div></td>
      <td class="hide-m">${pos != null ? `<div class="small mute num" style="display:flex;gap:6px;align-items:center">${R(q.low52)}<div class="rng" style="flex:1"><i style="left:${Math.max(0, Math.min(100, pos))}%"></i></div>${R(q.high52)}</div>` : ''}</td>
      <td class="r num hide-m">${q.pe ? q.pe.toFixed(1) : '–'}</td>
      <td class="r" style="white-space:nowrap"><button class="btn sm ghost" data-act="stai" data-id="${tk}" title="Explicar com IA">${ic('ai')}</button><button class="btn sm ghost danger" data-act="stdel" data-id="${tk}" title="Remover">${ic('trash')}</button></td></tr>`; }).join('')}
    </tbody></table></div>
  </div>`;
  const spark = (id, data, up) => mkChart(id, { type: 'line', data: { labels: data.map((_, i) => i), datasets: [{ data, borderColor: up ? '#1d5fd6' : '#c92a2a', borderWidth: 1.6, pointRadius: 0, tension: 0.3, fill: false }] }, options: { plugins: { tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } }, animation: false } });
  for (const c of Object.keys(FXN)) if (fx[c]?.hist?.length) spark('sp' + c, fx[c].hist, fx[c].hist.at(-1) >= fx[c].hist[0]);
  for (const q of st) if (q.hist?.length > 2) spark('ss' + q.t, q.hist, q.hist.at(-1) >= q.hist[0]);
  if (MK?.btcH90?.length) spark('spBTC', MK.btcH90.slice(-30).map((x) => x[1]), MK.btcH90.at(-1)[1] >= MK.btcH90.at(-30)?.[1]);
  const pf = perf3();
  mkChart('chPerf', { type: 'bar', data: { labels: pf.map((x) => x.k), datasets: [{ data: pf.map((x) => +x.r.toFixed(2)), backgroundColor: pf.map((x) => (x.r >= 0 ? '#3b82f6' : '#f19a9a')), borderRadius: 6, maxBarThickness: 26 }] }, options: { indexAxis: 'y', layout: { padding: { right: innerWidth < 600 ? 112 : 130, left: 0 } }, plugins: { tooltip: { callbacks: { label: (c) => ` ${P(c.raw, 2)} · R$ 1.000 → ${R(1000 * (1 + c.raw / 100))}` } } }, scales: { x: { display: false, grace: '5%' }, y: { grid: { display: false }, border: { display: false } } } }, plugins: [hbarLabels] });
  renderRF();
  const rfUpd = () => { rf.v = C.parseMoney($('#rfV').value) || null; rf.n = +$('#rfN').value; rf.cdb = +$('#rfCdb').value || 100; rf.lci = +$('#rfLci').value || 90; lsSet('fc_rf_n', rf.n); lsSet('fc_rf_cdb', rf.cdb); lsSet('fc_rf_lci', rf.lci); renderRF(); };
  ['#rfV', '#rfCdb', '#rfLci'].forEach((sel) => $(sel).addEventListener('input', rfUpd)); $('#rfN').addEventListener('change', rfUpd);
  const conv = () => { const v = C.parseMoney($('#cvV').value) || 0, c = $('#cvC').value; $('#cvOut').textContent = fx[c] ? `${R(v * fx[c].bid)}  ·  R$ ${v} = ${(v / fx[c].bid).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${c}` : '–'; };
  $('#cvV').addEventListener('input', conv); $('#cvC').addEventListener('change', conv); conv();
  $('#stAdd').addEventListener('keydown', (e) => { if (e.key === 'Enter') ACT.stadd(); });
}

// ---------- IA ----------
let chat = (() => { try { return JSON.parse(localStorage.getItem('fc_chat')) || []; } catch { return []; } })();
let aiBusy = false;
function aiContext() {
  const t = today(), key = curKey(), sim = SIM(), rules = C.live(S.rules);
  const meses = [0, -1, -2, -3].map((i) => { const k = C.shiftKey(key, i), st = C.stats(S, k), L = C.limitStatus(S, k, t); return { ciclo: k, entradas: +st.inc.toFixed(2), saidas: +st.out.toFixed(2), salario: +st.sal.toFixed(2), gastosQueContamNoLimite: +L.spent.toFixed(2), limite: +L.limit.toFixed(2), usoDoLimitePct: Math.round(L.ratio * 100), porCategoria: round2(st.byCat) }; });
  const fav = {};
  for (const x of C.live(S.tx)) { if (x.amount >= 0) continue; const k = C.cycleKey(x.date, S.settings.cycleDay); if (k !== key && k !== C.shiftKey(key, -1)) continue; const cat = C.classify(x, rules); if (C.NEUTRAL.includes(cat)) continue; fav[x.payee] = (fav[x.payee] || 0) - x.amount; }
  return {
    hoje: t, config: { limitPct: S.settings.limitPct, cdiPct: S.settings.cdiPct, salarioBaseFixo: S.settings.salaryBase || null, categoriasForaDoLimite: S.settings.limitExclude },
    meses, maioresFavorecidos2Meses: Object.entries(fav).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => ({ favorecido: k, total: +v.toFixed(2) })),
    contaNubank: sim ? { saldoEstimado: +sim.balance.toFixed(2), calibradoComSaldoReal: sim.calibrated, rendimentoMes: round2(sim.monthly), emCarencia: sim.carencia.map((l) => ({ valor: +l.a.toFixed(2), entrou: l.s, comecaARender: l.from })), perdidoPorSaqueAntesDe30Dias: +sim.lost.toFixed(2) } : null,
    cdiAnual: cdiAnnual(),
    projetos: C.live(S.goals).map(goalOf).map((g) => ({ nome: g.name, ...C.goalCalc(g, cdiAnnual(), t), prazo: g.deadline, guardadoEhSaldoNubank: !!g.linkBal })),
    ritmo: ritmo(),
    proximasAtividades: upcoming(10).map((x) => ({ titulo: x.title, quando: x.when })),
    cambio: Object.fromEntries(Object.entries(MK?.fx || {}).map(([k, v]) => [k, v.bid])),
    juros: { cdi: cdiAnnual(), ...tRates() }, cripto: Object.fromEntries(Object.entries(MK?.crypto || {}).map(([k, v]) => [k, v.bid])),
    rendeuUltimos3Meses: perf3().map((x) => ({ onde: x.k, pct: +x.r.toFixed(2) })),
    rendaFixa1Ano: rfCalc(10000, 12).map((r) => ({ onde: r.name, taxa: r.desc, final10mil: +r.final.toFixed(2) })),
    acoesAcompanhadas: (MK?.stocks || []).map((q) => ({ ticker: q.t, nome: q.name, preco: q.price, variacaoDia: q.chg, min52: q.low52, max52: q.high52, pl: q.pe })),
  };
}
function md(s) {
  const lines = esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n');
  let h = '', inL = false;
  for (const l of lines) {
    const m = /^\s*(?:[-*•]|\d+[.)])\s+(.*)/.exec(l);
    if (m) { if (!inL) { h += '<ul>'; inL = true; } h += `<li>${m[1]}</li>`; }
    else { if (inL) { h += '</ul>'; inL = false; } if (l.trim()) h += `<p>${l.replace(/^#+\s*/, '')}</p>`; }
  }
  return h + (inL ? '</ul>' : '');
}
function vIA() {
  const sug = ['Onde estou gastando mais e o que dá pra cortar?', 'Como fico dentro dos 15% este mês?', 'Quanto falta pro apartamento e como acelerar?', 'Vale deixar o dinheiro na conta ou numa Caixinha?', 'Explica os indicadores das ações da minha lista', 'Me dá 3 dicas pra este mês'];
  $('#v-ia').innerHTML = `<div class="card">
    <h3>Pergunte sobre o seu dinheiro <small>usa seus dados do app</small></h3>
    <div class="chat" id="chat">${chat.length ? chat.map((m) => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${m.role === 'user' ? esc(m.content) : md(m.content)}</div>`).join('') : `<div class="empty">Ex.: "posso gastar 300 num show esse mês?" ou "quanto preciso guardar por mês pra ter 80 mil em 3 anos?"</div>`}${aiBusy ? '<div class="msg a mute">Pensando…</div>' : ''}</div>
    <div class="chips" style="margin:12px 0">${sug.map((s) => `<button class="chip" data-act="aisug">${esc(s)}</button>`).join('')}</div>
    <div class="row"><textarea id="aiIn" rows="2" placeholder="Escreva sua pergunta" style="resize:vertical"></textarea><button class="btn pri" data-act="aisend" ${aiBusy ? 'disabled' : ''}>Enviar</button></div>
    <div class="row between" style="margin-top:8px"><span class="small mute">A IA explica e sugere; decisões de investimento são suas.</span>${chat.length ? '<button class="btn sm ghost" data-act="aiclear">Limpar conversa</button>' : ''}</div>
  </div>`;
  const c = $('#chat'); c.scrollTop = c.scrollHeight;
  $('#aiIn').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ACT.aisend(); } });
}
async function ask(q) {
  if (!q || aiBusy) return;
  if (!token()) return toast('Configure o token primeiro.');
  chat.push({ role: 'user', content: q }); aiBusy = true; view = 'ia'; location.hash = 'ia'; render();
  try { const r = await api('ai', { method: 'POST', body: JSON.stringify({ messages: chat, context: aiContext() }) }); chat.push({ role: 'assistant', content: r.text }); }
  catch (e) { chat.push({ role: 'assistant', content: 'Não consegui responder: ' + e.message }); }
  aiBusy = false; chat = chat.slice(-30); localStorage.setItem('fc_chat', JSON.stringify(chat)); render();
}

// ---------- CONFIG ----------
function cfgModal() {
  const s = S.settings;
  const spendCats = C.CATS.filter((c) => !C.NEUTRAL.includes(c) && !['Salário', 'Pix recebido', 'Outras entradas', 'Rendimento'].includes(c));
  modal(`<h2>Configurações <span class="small mute" style="font-weight:500">${VERSION}</span></h2>
  <div class="stack">
    <label class="f"><span>Token do app (o mesmo APP_TOKEN do servidor)</span><div class="row"><input type="password" id="cTok" value="${esc(token())}" autocomplete="off"><button class="btn sm" data-act="tokshow" type="button">Mostrar</button><button class="btn sm" data-act="tokcopy" type="button">Copiar</button></div></label>
    <div class="hr"></div><b class="small">Limite de gastos</b>
    <div class="grid g3"><label class="f"><span>% do salário</span><input type="number" id="cPct" value="${s.limitPct}"></label><label class="f"><span>Salário base (0 = automático)</span><input type="text" inputmode="decimal" id="cSal" value="${s.salaryBase ? fmtNum(s.salaryBase) : 0}"></label><label class="f"><span>Mês começa no dia</span><input type="number" min="1" max="28" id="cDay" value="${s.cycleDay}"></label></div>
    <div class="small mute">Automático = soma do que entrou como Salário no mês anterior. Se um mês tiver extra (13º, PLR, férias), fixe o valor aqui.</div>
    <div class="f"><span class="small" style="color:var(--ink2);font-weight:500">Categorias que contam no limite de ${s.limitPct}%</span>
      <div class="row wrap" style="gap:6px 14px;margin-top:6px">${spendCats.map((c) => `<label class="small row" style="gap:6px"><input type="checkbox" data-excl="${esc(c)}" ${s.limitExclude.includes(c) ? '' : 'checked'}>${esc(c)}</label>`).join('')}</div></div>
    <div class="hr"></div><b class="small">Rendimento da conta</b>
    <div class="grid g3"><label class="f"><span>% do CDI</span><input type="number" id="cCdi" value="${s.cdiPct}"></label><label class="f"><span>Carência (dias)</span><input type="number" id="cCar" value="${s.carencia}"></label><label class="f"><span>Saque sai do dinheiro</span><select id="cOrd"><option value="fifo" ${s.order === 'fifo' ? 'selected' : ''}>Mais antigo</option><option value="lifo" ${s.order === 'lifo' ? 'selected' : ''}>Mais novo</option></select></label></div>
    <div class="small mute">Se o "Real" da conferência ficar sempre longe do "Estim.", troque a ordem do saque e compare.</div>
    <div class="hr"></div><b class="small">Regras de categoria criadas por você</b>
    <div class="list">${C.live(S.rules).map((r) => `<div class="item"><div class="grow small"><b>${esc(r.label || r.pat)}</b> → ${esc(r.cat)}</div><button class="btn sm ghost danger" data-act="ruledel" data-id="${r.id}">${ic('trash')}</button></div>`).join('') || '<div class="small mute">Nenhuma. Mude a categoria de uma transação para criar.</div>'}</div>
    <div class="hr"></div><b class="small">Backup</b>
    <div class="row wrap"><button class="btn sm" data-act="exp">${ic('dl')}Exportar</button><label class="btn sm">${ic('up')}Importar<input type="file" id="cImp" accept=".json" hidden></label><button class="btn sm danger" data-act="wipe">Apagar dados deste aparelho</button></div>
  </div>
  <div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn" data-act="close">Fechar</button><button class="btn pri" data-act="cfgsave">Salvar</button></div>`);
  $('#cImp').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { S = fix(C.mergeState(S, JSON.parse(await f.text()))); save(); toast('Backup importado'); closeModal(); } catch { toast('Arquivo inválido'); } });
}

// ---------- ações ----------
const val = (id) => $('#' + id)?.value;
const ACT = {
  close: closeModal, cfg: cfgModal,
  eye() { hideVals = !hideVals; try { localStorage.setItem('fc_hide', hideVals ? '1' : '0'); } catch {} render(); },
  tokshow(_, el) { const i = $('#cTok'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.textContent = show ? 'Esconder' : 'Mostrar'; },
  async tokcopy() { const v = $('#cTok').value; if (!v) return toast('Nenhum token salvo neste aparelho.'); try { await navigator.clipboard.writeText(v); toast('Token copiado.'); } catch { const i = $('#cTok'); i.type = 'text'; i.select(); toast('Selecionei o token: copie com Ctrl+C.'); } }, import: () => $('#fileIn').click(), snap: () => snapModal(false),
  snapfix() { snapModal(false); setTimeout(() => $('#snV')?.focus(), 50); },
  snapsave() { const v = C.parseMoney(val('snV')); const d = val('snD'); if (!isFinite(v) || !d) return toast('Informe o valor'); S.snaps = S.snaps.map((x) => (x.date === d && !x.del ? { ...x, del: true, upd: Date.now() } : x)); S.snaps.push({ id: C.uid(), date: d, v, upd: Date.now() }); closeModal(); save(); toast('Saldo salvo. Rendimento recalculado.'); },
  snapdel(id) { const x = S.snaps.find((s) => s.id === id); if (x) { x.del = true; x.upd = Date.now(); save(); } },
  fprev() { shiftRange(-1); }, fnext() { shiftRange(1); },
  fpre(p) { fR = rangeFor(p); vFin(); },
  qa() { const v = val('qa')?.trim(); if (v) addTaskText(v); },
  qaHome() { const v = val('qaHome')?.trim(); if (v) addTaskText(v); },
  tdone: toggleTask, tedit: taskModal, tnew: () => taskModal(),
  tkind(k, el) { $('#tK').value = k; $$('[data-act=tkind]').forEach((b) => b.classList.toggle('on', b === el)); const h = $('#modal h2'); if (h) h.textContent = (S.tasks.find((x) => x.id === $('[data-act=tsave]').dataset.id) ? 'Editar ' : 'Novo ') + C.KINDS[k].toLowerCase(); },
  agf(k) { agFilter = k; vAgenda(); },
  tsave(id) {
    const title = val('tT').trim(); if (!title) return toast('Dê um título');
    const d = val('tD'), allDay = $('#tA').checked, h = allDay ? '09:00' : val('tH') || '09:00', e = val('tE');
    const when = d ? new Date(`${d}T${h}`).toISOString() : null;
    let end = !allDay && d && e ? new Date(`${d}T${e}`).toISOString() : null;
    if (end && when && end <= when) end = new Date(new Date(end).getTime() + 864e5).toISOString();
    const data = { title, kind: val('tK') || 'tarefa', location: val('tL').trim(), allDay, end, when, remindMin: +val('tR'), repeat: val('tP'), notes: val('tN'), upd: Date.now() };
    const ex = id && S.tasks.find((x) => x.id === id); if (ex) Object.assign(ex, data); else S.tasks.push({ id: C.uid(), done: false, src: 'app', ...data });
    closeModal(); save(); if ($('#qa')) $('#qa').value = '';
  },
  tdel(id) { const t = S.tasks.find((x) => x.id === id); if (t) { t.del = true; t.upd = Date.now(); } closeModal(); save(); },
  tics(id) { const t = S.tasks.find((x) => x.id === id); const b = new Blob([C.buildICS([t])], { type: 'text/calendar' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (t.title.replace(/[^\w\- ]+/g, '').slice(0, 40) || 'atividade') + '.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  calday(k) { calSel = calSel === k ? null : k; vAgenda(); },
  calclear() { calSel = null; vAgenda(); },
  calprev() { let { y, m } = calMonth; m--; if (m < 1) { m = 12; y--; } calMonth = { y, m }; vAgenda(); },
  calnext() { let { y, m } = calMonth; m++; if (m > 12) { m = 1; y++; } calMonth = { y, m }; vAgenda(); },
  async push() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast('Este navegador não suporta notificações. No iPhone, adicione o app à Tela de Início e abra por lá.', 6000);
      if (!token()) return toast('Configure o token primeiro.');
      if ((await Notification.requestPermission()) !== 'granted') return toast('Permissão de notificação negada.');
      const pk = await api('push-key'); const key = pk.key; if (!key || pk.faltando?.length) return toast(`O servidor ainda não tem: ${(pk.faltando || ['VAPID_PUBLIC_KEY']).join(', ')}. Confira os nomes e faça um novo deploy.`, 8000);
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
      await api('push-sub', { method: 'POST', body: JSON.stringify(sub) });
      localStorage.setItem('fc_push', '1'); toast('Notificações ativadas neste aparelho.'); render();
    } catch (e) { toast('Erro: ' + e.message, 6000); }
  },
  async pushtest() { try { const r = await api('push-test', { method: 'POST' }); toast(r.ok ? `Enviado para ${r.sent} aparelho(s).` : 'Nenhum aparelho recebeu.'); } catch (e) { toast(e.message); } },
  async copy(txt) { try { await navigator.clipboard.writeText(txt); toast('Link copiado. Cole em "Adicionar calendário por URL".'); } catch { prompt('Copie o link:', txt); } },
  gedit: goalModal, gadd(id) {
    const g = S.goals.find((x) => x.id === id);
    modal(`<h2>Aporte em ${esc(g.name)}</h2><label class="f"><span>Valor (R$). Use negativo para retirar.</span><input type="text" id="gaV" inputmode="decimal" placeholder="Ex.: 1.500,00"></label><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="gaddsave" data-id="${id}">Adicionar</button></div>`);
  },
  gaddsave(id) { const v = C.parseMoney(val('gaV')); if (!isFinite(v)) return; const g = S.goals.find((x) => x.id === id); g.saved = Math.round(((+g.saved || 0) + v) * 100) / 100; g.upd = Date.now(); closeModal(); save(); toast(`Guardado: ${R(g.saved)}`); },
  gsave(id) {
    const data = { name: val('gN').trim() || 'Projeto', target: C.parseMoney(val('gT')) || 0, saved: C.parseMoney(val('gS')) || 0, monthly: C.parseMoney(val('gM')) || 0, deadline: val('gD') ? val('gD') + '-01' : '', cdiPct: +val('gC') || 100, linkBal: $('#gL').checked, upd: Date.now() };
    if (id) Object.assign(S.goals.find((x) => x.id === id), data); else S.goals.push({ id: C.uid(), ...data });
    closeModal(); save();
  },
  gdel(id) { const g = S.goals.find((x) => x.id === id); if (g && confirm('Excluir este projeto?')) { g.del = true; g.upd = Date.now(); closeModal(); save(); } },
  gai(id) { const g = S.goals.find((x) => x.id === id); ask(`Sobre meu projeto "${g.name}": quanto falta, em quanto tempo chego com o aporte atual e o que posso fazer para chegar antes?`); },
  mkref() { loadMarket(true); toast('Atualizando…'); },
  stadd() { const v = (val('stAdd') || '').trim().toUpperCase(); if (!/^[A-Z0-9]{4,6}$/.test(v)) return toast('Ticker inválido'); if (!S.settings.watch.includes(v)) { setS('watch', [...S.settings.watch, v]); save(); loadMarket(true); } },
  stpop(tk) { if (!S.settings.watch.includes(tk)) { setS('watch', [...S.settings.watch, tk]); save(); loadMarket(true); toast(`${tk} adicionado`); } },
  stdel(tk) { setS('watch', S.settings.watch.filter((x) => x !== tk)); save(); },
  stai(tk) { ask(`Me explica a situação de ${tk} com os dados da minha lista: preço vs faixa de 52 semanas, P/L e variação. Quais riscos e pontos de atenção eu deveria olhar antes de decidir?`); },
  aisug(_, el) { ask(el.textContent); }, aisend() { const v = val('aiIn')?.trim(); if (v) ask(v); },
  aiclear() { chat = []; localStorage.removeItem('fc_chat'); render(); },
  ruledel(id) { const r = S.rules.find((x) => x.id === id); if (r) { r.del = true; r.upd = Date.now(); save(true); cfgModal(); } },
  cfgsave() {
    const tk = val('cTok').trim(); const tokChanged = tk !== token();
    localStorage.setItem('fc_token', tk);
    setS('limitPct', +val('cPct') || 15); setS('salaryBase', C.parseMoney(val('cSal')) || 0); setS('cycleDay', Math.min(28, Math.max(1, +val('cDay') || 1)));
    setS('cdiPct', +val('cCdi') || 100); setS('carencia', Math.max(0, +val('cCar') || 0)); setS('order', val('cOrd'));
    setS('limitExclude', $$('[data-excl]').filter((c) => !c.checked).map((c) => c.dataset.excl));
    fR = null; closeModal(); save();
    if (tokChanged) { syncNow(); loadMarket(true); }
    toast('Configurações salvas');
  },
  exp() { const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `fincontrol-backup-${today()}.json`; a.click(); },
  wipe() { if (confirm('Apagar os dados deste aparelho? (o que está sincronizado no servidor continua lá)')) { localStorage.removeItem(LS); location.reload(); } },
};
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); if (view === 'notas' && g.dataset.go !== 'notas') closeNote(); view = g.dataset.go; location.hash = view; render(); scrollTo(0, 0); return; }
  const a = e.target.closest('[data-act]');
  if (!a || a.disabled) return;
  if (a.tagName === 'A' || a.tagName === 'BUTTON') e.preventDefault();
  ACT[a.dataset.act]?.(a.dataset.id, a);
});
document.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-cat]'); if (!sel) return;
  const t = S.tx.find((x) => x.id === sel.dataset.cat); const cat = sel.value;
  const same = C.live(S.tx).filter((x) => x.payee === t.payee).length;
  if (same > 1 && confirm(`Usar "${cat}" para todas as ${same} transações de ${t.payee}? (inclusive as próximas)`)) {
    S.rules.unshift({ id: C.uid(), pat: '^' + reEsc(C.norm(t.payee)) + '$', label: t.payee, cat, upd: Date.now() });
    for (const x of S.tx) if (x.payee === t.payee && x.catUser) { delete x.catUser; x.upd = Date.now(); }
  } else { t.catUser = cat; t.upd = Date.now(); }
  save(); checkLimitAlert();
});
function b64u(s) { const p = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }

function shiftRange(dir) {
  const cd = S.settings.cycleDay || 1, ck = C.cycleKey(fR.s, cd), cr = C.cycleRange(ck, cd);
  if (cr.start === fR.s && cr.end === fR.e) { const r = C.cycleRange(C.shiftKey(ck, dir), cd); fR = { s: r.start, e: r.end, p: r.start === rangeFor('mes').s ? 'mes' : r.start === rangeFor('mespass').s ? 'mespass' : 'custom' }; }
  else { const n = C.dayDiff(fR.s, fR.e) + 1; fR = { s: C.addDays(fR.s, n * dir), e: C.addDays(fR.e, n * dir), p: 'custom' }; }
  vFin();
}
function prevRangeOf(st, en) {
  const cd = S.settings.cycleDay || 1, ck = C.cycleKey(st, cd), cr = C.cycleRange(ck, cd), t = today();
  const isCycle = cr.start === st && cr.end === en;
  let ps, pe, label;
  if (isCycle) { const pr = C.cycleRange(C.shiftKey(ck, -1), cd); ps = pr.start; pe = pr.end; label = C.keyLabel(C.shiftKey(ck, -1)); }
  else { const n = C.dayDiff(st, en) + 1; ps = C.addDays(st, -n); pe = C.addDays(en, -n); label = `${dm(ps)} a ${dm(pe)}`; }
  if (en > t && st <= t) { pe = C.addDays(ps, C.dayDiff(st, t)); label = isCycle ? `mesmos dias de ${label}` : `${dm(ps)} a ${dm(pe)}`; }
  return { s: ps, e: pe, label };
}
function deltaPill(cur, prev, goodUp) {
  if (!(prev > 0)) return '';
  const d = ((cur - prev) / prev) * 100;
  if (Math.abs(d) < 0.5) return '<span class="pill gray">igual</span>';
  const up = d > 0;
  return `<span class="pill ${up === goodUp ? 'ok' : 'over'}">${up ? '+' : '−'}${P(Math.abs(d), 0)}</span>`;
}
function pctInfo(cur, prev, goodUp) {
  if (!(prev > 0)) return { txt: '–', cls: 'eq', word: '' };
  const d = ((cur - prev) / prev) * 100;
  if (Math.abs(d) < 0.5) return { txt: '0%', cls: 'eq', d: 0 };
  const up = d > 0;
  return { txt: `${up ? '+' : '−'}${P(Math.abs(d), 0)}`, cls: up === goodUp ? 'up' : 'dn', d };
}
function trendCard() {
  const k = curKey(), cd = S.settings.cycleDay || 1;
  const a = C.stats(S, C.shiftKey(k, -1)), b = C.stats(S, C.shiftKey(k, -2));
  const cr = C.cycleRange(k, cd), pr = prevRangeOf(cr.start, cr.end);
  const cur = C.statsRange(S, cr.start, today()), prv = C.statsRange(S, pr.s, pr.e);
  const block = (x, y) => {
    const i = pctInfo(x.inc, y.inc, true), o = pctInfo(x.out, y.out, false), so = pctInfo(x.inc - x.out, y.inc - y.out, true);
    return { i, o, so, ok: y.inc > 0 || y.out > 0 };
  };
  const frase = (r, la, lb) => {
    if (!r.ok) return '';
    const parts = [];
    if (r.i.d != null) parts.push(r.i.d >= 0 ? `entrou <b>${P(Math.abs(r.i.d), 0)} a mais</b>` : `entrou <b>${P(Math.abs(r.i.d), 0)} a menos</b>`);
    if (r.o.d != null) parts.push(r.o.d <= 0 ? `saiu <b>${P(Math.abs(r.o.d), 0)} a menos</b>` : `saiu <b>${P(Math.abs(r.o.d), 0)} a mais</b>`);
    return parts.length ? `Em ${la} ${parts.join(' e ')} que em ${lb}.` : '';
  };
  const box = (t, x, sub, why) => `<div class="tb"><div class="small mute" style="font-weight:600">${t}</div><div class="pct ${x.cls}">${x.txt}</div><div class="small" style="margin:2px 0 4px">${why}</div><div class="small mute">${sub}</div></div>`;
  const dif = (cur, prev, verbo) => { const d = cur - prev; return Math.abs(d) < 0.01 ? 'Igual ao mês anterior' : `${verbo} <b>${R(Math.abs(d))} a ${d > 0 ? 'mais' : 'menos'}</b>`; };
  const full = block(a, b);
  const part = block(cur, prv);
  const la = C.keyLabel(a.key), lb = C.keyLabel(b.key);
  let h = `<h3>Entrou e saiu, comparado ao mês anterior <small>${la} vs ${lb}</small></h3>`;
  if (!full.ok) h += '<div class="empty">Preciso de pelo menos dois meses de extrato para comparar.</div>';
  else h += `<p style="margin:0 0 12px">${frase(full, la, lb)}</p><div class="trend">${box('Entrou', full.i, `${R(a.inc)} em ${la} · ${R(b.inc)} em ${lb}`, dif(a.inc, b.inc, 'Entraram'))}${box('Saiu', full.o, `${R(a.out)} em ${la} · ${R(b.out)} em ${lb}`, dif(a.out, b.out, 'Saíram'))}${box('Sobrou', full.so, `${R(a.inc - a.out)} em ${la} · ${R(b.inc - b.out)} em ${lb}`, dif(a.inc - a.out, b.inc - b.out, 'Sobraram'))}</div>
  <details style="margin-top:10px"><summary class="small" style="cursor:pointer;color:var(--pri);font-weight:600">Como ler esses números</summary><div class="small" style="margin-top:8px;line-height:1.6">
    <div><b>Entrou</b>: tudo que caiu na conta no mês (salário, Pix recebidos). Não conta dinheiro vindo de outra conta sua nem empréstimo devolvido.</div>
    <div><b>Saiu</b>: tudo que você gastou ou mandou pra outras pessoas. Não conta transferência pra outra conta sua nem empréstimo.</div>
    <div><b>Sobrou</b>: Entrou menos Saiu. É o que dá pra guardar no mês.</div>
    <div>A <b>%</b> compara com o mês anterior. Ex.: Sobrou <b>${full.so.txt}</b> quer dizer que em ${la} sobraram ${R(a.inc - a.out)}, contra ${R(b.inc - b.out)} em ${lb}.</div>
    <div><span class="pos"><b>Verde</b></span> é bom (entrou mais, saiu menos, sobrou mais). <span class="neg"><b>Vermelho</b></span> é ruim.</div>
  </div></details>`;
  if (part.ok && (cur.inc || cur.out)) h += `<div class="hr"></div><div class="small"><b>${C.keyLabel(k)} até agora</b> vs ${esc(pr.label)}: entrou <b class="${part.i.cls === 'dn' ? 'neg' : 'pos'}">${part.i.txt}</b> · saiu <b class="${part.o.cls === 'dn' ? 'neg' : 'pos'}">${part.o.txt}</b></div>`;
  return `<div class="card span3">${h}</div>`;
}
function compareCard(st, sp, label) {
  const sob = st.inc - st.out, sobP = sp.inc - sp.out;
  const box = (t, cur, prev, goodUp) => `<div class="stack"><div class="row between"><span class="small" style="font-weight:600">${t}</span>${deltaPill(cur, prev, goodUp)}</div><div class="mid">${R(cur)}</div><div class="small mute">antes: ${R(prev)}</div></div>`;
  return `<div class="card" style="margin-bottom:16px"><h3>Comparado com ${esc(label)}</h3><div class="grid g3">${box('Entrou', st.inc, sp.inc, true)}${box('Saiu', st.out, sp.out, false)}${box('Sobrou', sob, sobP, true)}</div></div>`;
}
function ritmo() {
  const k = curKey();
  const rows = [-1, -2, -3].map((i) => C.stats(S, C.shiftKey(k, i))).filter((r) => r.count > 0);
  const sob = rows.map((r) => r.inc - r.out);
  const avg = sob.length ? sob.reduce((a, b) => a + b, 0) / sob.length : 0;
  const last = rows[0];
  const older = rows.slice(1);
  const olderInc = older.length ? older.reduce((a, r) => a + r.inc, 0) / older.length : null;
  return { n: rows.length, avg, last: last ? last.inc - last.out : 0, lastKey: last?.key, lastInc: last?.inc || 0, incGrowth: last && olderInc ? (last.inc - olderInc) / olderInc : null };
}
function goalOf(g) { const sim = SIM(); return g.linkBal && sim ? { ...g, saved: Math.max(0, sim.balance) } : g; }
window.addEventListener('scroll', () => { const h = $('header.top'); if (h) h.classList.toggle('scrolled', scrollY > 4); }, { passive: true });
const VIEWS = { inicio: vInicio, financas: vFin, agenda: vAgenda, notas: vNotas, projetos: vProj, mercado: vMerc, ia: vIA };
Object.assign(ACT, globalThis.__notesActs);

// ---------- início ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
window.addEventListener('load', () => { render(); });
const t0 = performance.now();
function hideSplash() { const sp = document.getElementById('splash'); if (!sp) return; setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 600); }, Math.max(0, 900 - (performance.now() - t0))); }
render();
syncNow(); loadMarket(); checkLimitAlert();
let aiOn = localStorage.getItem('fc_ai') !== '0';
document.body.classList.toggle('noai', !aiOn);
async function checkAI() {
  if (!token()) return;
  try { const c = await api('config'); aiOn = !!c.ai; localStorage.setItem('fc_ai', aiOn ? '1' : '0'); document.body.classList.toggle('noai', !aiOn); if (!aiOn && view === 'ia') { view = 'inicio'; location.hash = 'inicio'; render(); } } catch {}
}
checkAI();
reminderTick(); setInterval(reminderTick, 30e3);
hideSplash();
setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncNow(); loadMarket(); render(); } });
