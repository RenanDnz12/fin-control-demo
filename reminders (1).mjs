import { live, limitStatus, cycleKey, alertTimes, alertTitle, countdown } from '../public/core.js';
import { store, wallNow, horaCurta, sendPushAll } from './shared.mjs';
import { loadState } from './api.mjs';

// Roda a cada 5 min: lembretes de atividades, resumo do dia às 8h e alerta do limite de gastos.
export async function runReminders() {
  const st = store();
  const s = await loadState(st);
  const log = (await st.get('pushlog', { type: 'json' })) || {};
  const now = Date.now();
  let changed = false;
  const mark = (k) => { log[k] = now; changed = true; };

  for (const t of live(s.tasks)) {
    for (const a of alertTimes(t)) {
      const k = `t:${t.id}:${t.when}:${a.stage}`;
      if (a.at <= now && now - a.at < 6 * 3600e3 && !log[k]) {
        const when = t.allDay ? horaCurta(t.when).split(' ')[0] + ' · dia inteiro' : horaCurta(t.when);
        await sendPushAll(st, { title: alertTitle(t, a.stage), body: `${countdown(t.when)} · ${when}${t.location ? ' · ' + t.location : ''}${t.notes ? ' · ' + t.notes : ''}`, tag: `${t.id}-${a.stage}`, url: '/#agenda' });
        mark(k);
      }
    }
  }

  const w = wallNow();
  const today = `${w.y}-${String(w.m).padStart(2, '0')}-${String(w.d).padStart(2, '0')}`;
  if (w.h === 8 && !log['d:' + today]) {
    const dayTasks = live(s.tasks).filter((t) => !t.done && t.when && wallNow(undefined, Date.parse(t.when)).d === w.d && wallNow(undefined, Date.parse(t.when)).m === w.m);
    const week = live(s.tasks).filter((t) => !t.done && t.kind === 'evento' && t.when && Date.parse(t.when) > now && Date.parse(t.when) - now < 7 * 864e5);
    if (dayTasks.length || week.length) await sendPushAll(st, { title: dayTasks.length ? `Hoje: ${dayTasks.length} atividade(s)` : `Esta semana: ${week.length} evento(s)`, body: [...dayTasks.map((t) => t.title).slice(0, 3), ...(week.length && dayTasks.length ? [`Semana: ${week.length} evento(s)`] : week.slice(0, 3).map((t) => `${t.title} ${countdown(t.when)}`))].join(' · '), tag: 'resumo', url: '/#agenda' });
    mark('d:' + today);
  }

  s.settings = s.settings || {};
  const key = cycleKey(today, s.settings.cycleDay || 1);
  const L = limitStatus(s, key, today);
  if (L.level === 'warn' || L.level === 'over') {
    const k = `l:${key}:${L.level}`;
    if (!log[k]) {
      const pct = Math.round(L.ratio * 100);
      await sendPushAll(st, { title: L.level === 'over' ? 'Limite de gastos estourado' : 'Atenção com os gastos', body: `Você já usou ${pct}% do limite de ${L.pct}% do salário neste mês.`, tag: 'limite', url: '/#financas' });
      mark(k);
    }
  }

  if (changed) {
    for (const [k, v] of Object.entries(log)) if (now - v > 40 * 864e5) delete log[k];
    await st.setJSON('pushlog', log);
  }
  return 'ok';
}
