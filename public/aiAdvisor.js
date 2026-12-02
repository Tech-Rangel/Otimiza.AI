/* ===================================================================
   COFRE.AI — IA TÁTICA LOCAL (aiAdvisor.js)
   Regras determinísticas sobre os dados já carregados. Sem API externa.
   - Missões diárias (3/dia) e semanais (2/semana) geradas do histórico
   - Sugestão de limites por categoria
   - Log do terminal (fica só neste aparelho, em localStorage)
   =================================================================== */

const AI = (() => {
  const FIXED_CATS = new Set(['housing']); // não faz sentido "evitar" moradia
  const iso = (d) => localDateStr(d);
  const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const weekStart = (s) => { const d = new Date(s + 'T00:00:00'); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return iso(d); };
  const seedOf = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const dayExp = (idx, s) => (idx[s] || []).filter(t => t.type === 'expense');

  function windowStats(idx, endExclusive, days) {
    const byCat = {}; let total = 0;
    for (let i = 1; i <= days; i++) {
      dayExp(idx, addDays(endExclusive, -i)).forEach(t => { if (!t.recurring) { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; total += t.amount; } });
    }
    const top = Object.entries(byCat).filter(([c]) => !FIXED_CATS.has(c)).sort((a, b) => b[1] - a[1])[0];
    return { total, avg: total / days, topCat: top ? top[0] : null, topVal: top ? top[1] : 0 };
  }

  // ── MISSÕES DIÁRIAS ────────────────────────────────────────────────
  // Cada missão: id, icon, title, xp, help, done(day, idx) — avaliável para qualquer dia (gera o XP histórico)
  function dailyPool(day, idx) {
    const st = windowStats(idx, day, 30);
    const pool = [];
    if (st.topCat) {
      const c = catInfo(st.topCat);
      pool.push({ id: 'stealth', icon: '🥷', xp: 60, title: `Modo Furtivo: 48h sem ${c.label}`,
        help: `${c.label} foi sua categoria mais cara nos últimos 30 dias (${fmt(st.topVal)}). Fique ontem e hoje sem gastos nela. Confirma a partir das 20h.`,
        done: (d, ix) => (d < todayStr() || new Date().getHours() >= 20) && !dayExp(ix, d).some(t => t.cat === st.topCat) && !dayExp(ix, addDays(d, -1)).some(t => t.cat === st.topCat) && (ix[d] || []).length > 0 });
    }
    if (st.avg > 0) {
      pool.push({ id: 'underAvg', icon: '🧊', xp: 40, title: `Gaste menos de ${fmt(st.avg)} hoje`,
        help: `É a sua média diária de gastos variáveis dos últimos 30 dias. Precisa ter ao menos 1 lançamento no dia.`,
        done: (d, ix) => (ix[d] || []).length > 0 && sum(dayExp(ix, d).filter(t => !t.recurring)) < st.avg });
    }
    pool.push({ id: 'log2', icon: '📝', xp: 30, title: 'Registre 2 lançamentos', help: 'Dois lançamentos com a data de hoje.', done: (d, ix) => (ix[d] || []).length >= 2 });
    pool.push({ id: 'early', icon: '☀️', xp: 25, title: 'Lance antes do meio-dia', help: 'Vale o horário em que você registrou no app.',
      done: (d, ix) => (ix[d] || []).some(t => typeof t.id === 'number' && t.id > 1e12 && iso(new Date(t.id)) === d && new Date(t.id).getHours() < 12) });
    pool.push({ id: 'desc', icon: '🔎', xp: 20, title: 'Descreva todos os lançamentos', help: 'Todos os lançamentos do dia com descrição própria, não só o nome da categoria.',
      done: (d, ix) => (ix[d] || []).length > 0 && (ix[d] || []).every(t => (t.desc || '').trim() && t.desc.trim() !== catInfo(t.cat).label) });
    if (state.goals.length) pool.push({ id: 'goal', icon: '🏦', xp: 50, title: 'Alimente uma meta', help: 'Lance uma receita vinculada a uma meta.', done: (d, ix) => (ix[d] || []).some(t => t.type === 'income' && t.goalId) });
    return pool;
  }
  function dailyMissions(day, idx) {
    const pool = dailyPool(day, idx); const out = []; let s = seedOf(day);
    // a missão mais "tática" (furtivo) entra sempre que existir
    const stealth = pool.findIndex(m => m.id === 'stealth');
    if (stealth >= 0) out.push(pool.splice(stealth, 1)[0]);
    while (out.length < 3 && pool.length) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; out.push(pool.splice(s % pool.length, 1)[0]); }
    return out;
  }

  // ── MISSÕES SEMANAIS (segunda a domingo) ────────────────────────────
  function weeklyMissions(ws, idx) {
    const prev = windowStats(idx, ws, 28);
    const avgWeek = prev.total / 4;
    const end = addDays(ws, 6);
    const closed = end < todayStr();
    const weekExp = () => { let t = 0; for (let i = 0; i < 7; i++) t += sum(dayExp(idx, addDays(ws, i)).filter(x => !x.recurring)); return t; };
    const out = [];
    if (avgWeek > 0) {
      const save = Math.max(10, Math.round(avgWeek * 0.15 / 10) * 10);
      const cap = avgWeek - save;
      out.push({ id: 'recharge', icon: '🔋', xp: 150, heal: 20, title: `Recarga de Escudo: economize ${fmt(save)}`,
        help: `Gaste no máximo ${fmt(cap)} em despesas variáveis nesta semana (sua média semanal é ${fmt(avgWeek)}). Ao fechar a semana: +150 XP e +20% de HP no mês.`,
        cap, spent: weekExp(), closed, done: () => closed && weekExp() <= cap });
    }
    out.push({ id: 'fullweek', icon: '📅', xp: 100, title: 'Registre nos 7 dias da semana', help: 'Pelo menos um lançamento em cada dia, de segunda a domingo.',
      count: [...Array(7)].filter((_, i) => (idx[addDays(ws, i)] || []).length).length, done: () => [...Array(7)].every((_, i) => (idx[addDays(ws, i)] || []).length > 0) });
    return out;
  }

  // ── SUGESTÃO DE LIMITES ────────────────────────────────────────────
  function suggestBudgets() {
    const months = [1, 2, 3].map(i => monthInfo(-i)).filter(m => txsOfKey(m.key).some(t => t.type === 'expense'));
    const out = {};
    let basis;
    if (months.length) {
      months.forEach(m => { const bc = byCategory(txsOfKey(m.key)); Object.entries(bc).forEach(([c, v]) => out[c] = (out[c] || 0) + v / months.length); });
      basis = `Média de ${months.length} mês(es): ${months.map(m => m.short).reverse().join(', ')}${months.length < 3 ? '. Ainda não há 3 meses registrados: refaça a sugestão quando houver mais histórico' : ''}.`;
    } else {
      const mi = monthInfo(0);
      if (mi.daysElapsed < 3) return { budgets: {}, basis: 'Ainda não há dados suficientes. Registre alguns dias e tente de novo, ou digite os limites.' };
      const bc = byCategory(txsOfKey(mi.key));
      Object.entries(bc).forEach(([c, v]) => out[c] = v / mi.daysElapsed * mi.daysInMonth);
      basis = `Sem meses anteriores registrados: projeção do mês atual (${mi.daysElapsed} dias). Revise com cuidado.`;
    }
    Object.keys(out).forEach(c => out[c] = Math.max(10, Math.ceil(out[c] / 10) * 10));
    return { budgets: out, basis };
  }

  // ── LOG DO TERMINAL ────────────────────────────────────────────────
  const logKey = () => 'cofre-log-' + (state.user?.uid || 'x');
  function readLog() { try { return JSON.parse(localStorage.getItem(logKey()) || '[]'); } catch (e) { return []; } }
  function log(msg, lvl = 'info') {
    const l = readLog(); l.unshift({ t: Date.now(), msg, lvl });
    try { localStorage.setItem(logKey(), JSON.stringify(l.slice(0, 40))); } catch (e) {}
  }
  // Diagnóstico atual (derivado, não fica salvo)
  function diagnostics() {
    const a = analyze(0); const out = [];
    const B = state.budgets || {};
    if (!a.hasData) { out.push({ lvl: 'info', msg: 'Nenhum dado no mês. Aguardando primeiro registro.' }); return out; }
    if (!Object.keys(B).length) out.push({ lvl: 'warn', msg: 'Limites não configurados. Escudo operando só pela renda. Configure em LIMITES.' });
    Object.entries(B).forEach(([c, lim]) => {
      const spent = (a.cats.find(x => x.id === c) || {}).cur || 0;
      if (!lim) return;
      if (spent > lim) out.push({ lvl: 'dmg', msg: `${catInfo(c).label}: limite rompido (${fmt(spent)} de ${fmt(lim)}).` });
      else if (spent >= lim * 0.8) out.push({ lvl: 'warn', msg: `${catInfo(c).label} em ${pct(spent / lim)} do limite. Restam ${fmt(lim - spent)}.` });
    });
    if (a.projReliable && a.projRatio != null && a.projRatio >= 0.9) out.push({ lvl: 'dmg', msg: `Projeção: o mês fecha com ${pct(a.projRatio)} da renda gasto.` });
    else if (a.ratio != null && a.ratio < 0.7 && !out.some(o => o.lvl === 'dmg')) out.push({ lvl: 'ok', msg: `Sistema estável: ${pct(a.ratio)} da renda comprometido.` });
    else if (a.ratio != null && a.ratio < 0.7) out.push({ lvl: 'info', msg: `Renda: ${pct(a.ratio)} comprometido. O dano vem dos limites por categoria.` });
    return out;
  }

  return { dailyMissions, weeklyMissions, weekStart, addDays, suggestBudgets, log, readLog, diagnostics, windowStats };
})();
