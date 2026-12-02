/* ===================================================================
   COFRE.AI — GAME ENGINE (Cyberpunk HUD)
   XP, rank, HP, combo e eventos são CALCULADOS a partir dos lançamentos.
   Nada disso é gravado no banco (decisão: evita valores desatualizados
   ao editar/excluir ou usar 2 aparelhos). Único dado novo: state.budgets.
   =================================================================== */

// ── Ranks 1–10 ───────────────────────────────────────────────────────
const RANKS = [
  { lv: 1, name: 'Recruta Financeiro', icon: '◇' },
  { lv: 2, name: 'Runner de Moedas', icon: '◈' },
  { lv: 3, name: 'Hacker de Orçamento', icon: '⌬' },
  { lv: 4, name: 'Netrunner', icon: '⟁' },
  { lv: 5, name: 'Analista Neon', icon: '⬡' },
  { lv: 6, name: 'Estrategista de Dados', icon: '⬢' },
  { lv: 7, name: 'Guardião do Cofre', icon: '⛨' },
  { lv: 8, name: 'Arquiteto de Capital', icon: '⏣' },
  { lv: 9, name: 'Executivo Chrome', icon: '✦' },
  { lv: 10, name: 'Magnata Cyber', icon: '♛' },
];
const xpToReach = (lv) => Math.round(300 * Math.pow(Math.max(0, lv - 1), 2.4));
function levelFromXp(xp) {
  let lv = 1;
  while (lv < 10 && xp >= xpToReach(lv + 1)) lv++;
  const from = xpToReach(lv), to = lv < 10 ? xpToReach(lv + 1) : from;
  return { lv, from, to, into: xp - from, need: Math.max(1, to - from), ratio: lv < 10 ? (xp - from) / (to - from) : 1, max: lv === 10 };
}
const rankOf = (lv) => RANKS[Math.min(10, Math.max(1, lv)) - 1];

// ── Índice por dia ───────────────────────────────────────────────────
function dayTxIndex() { const m = {}; state.txs.forEach(t => (m[t.date] = m[t.date] || []).push(t)); return m; }

// ── XP (determinístico) ──────────────────────────────────────────────
function computeGame() {
  const idx = dayTxIndex();
  const days = Object.keys(idx).filter(Boolean).sort();
  const today = todayStr();
  const src = { registro: 0, aportes: 0, missoes: 0, semanais: 0, meses: 0, insignias: 0, metas: 0, epicas: state.taskPoints || 0 };
  let run = 0, prev = null, bestRun = 0, missionsDone = 0;
  days.filter(d => d <= today).forEach(d => {
    const dt = new Date(d + 'T00:00:00');
    run = prev && Math.round((dt - prev) / 86400000) === 1 ? run + 1 : 1; prev = dt; bestRun = Math.max(bestRun, run);
    src.registro += Math.round(25 * Math.min(2, 1 + 0.1 * (run - 1)));               // +25 com combo até ×2
    if (idx[d].some(t => t.type === 'income' && t.goalId)) src.aportes += 100;          // aporte vinculado a meta
    AI.dailyMissions(d, idx).forEach(m => { if (m.done(d, idx)) { src.missoes += m.xp; missionsDone++; } });
  });
  // semanais (semanas com algum lançamento)
  const weeks = [...new Set(days.map(d => AI.weekStart(d)))];
  weeks.forEach(ws => AI.weeklyMissions(ws, idx).forEach(m => { if (m.done()) src.semanais += m.xp; }));
  // meses encerrados
  const B = state.budgets || {};
  const curKey = monthInfo(0).key;
  [...new Set(days.map(d => d.slice(0, 7)))].filter(k => k < curKey).forEach(k => {
    const list = txsOfKey(k), t = totals(list);
    if (t.balance > 0) src.meses += 200;
    if (t.income > 0 && t.expense / t.income < 0.7) src.meses += 150;
    const bc = byCategory(list);
    Object.entries(B).forEach(([c, lim]) => { if (lim > 0 && bc[c] > 0 && bc[c] <= lim) src.meses += 20; });
  });
  src.insignias = state.badges.filter(b => b.unlocked).length * 100;
  src.metas = state.goals.filter(g => g.target > 0 && g.current >= g.target).length * 500;
  const xp = Object.values(src).reduce((a, b) => a + b, 0);
  const curRun = getStreak(state.txs);
  return { xp, src, level: levelFromXp(xp), bestRun, missionsDone, idx, combo: Math.min(2, 1 + 0.1 * Math.max(0, curRun - 1)), streak: curRun };
}

// ── HP / Integridade do sistema (mês atual) ──────────────────────────
function hpOf(off = 0, idx = dayTxIndex()) {
  const a = analyze(off);
  const B = state.budgets || {};
  const items = [];
  Object.entries(B).forEach(([c, lim]) => {
    lim = Number(lim) || 0; if (!lim) return;
    const spent = (a.cats.find(x => x.id === c) || {}).cur || 0;
    if (spent > lim) items.push({ kind: 'dmg', label: `${catInfo(c).label} estourou o limite (${pct(spent / lim)})`, v: -Math.min(25, Math.round(50 * (spent - lim) / lim) || 1) });
  });
  if (a.tot.income <= 0 && a.tot.expense > 0) items.push({ kind: 'dmg', label: 'Gastos sem nenhuma receita lançada', v: -20 });
  else if (a.ratio != null && a.ratio > 0.9) items.push({ kind: 'dmg', label: `${pct(a.ratio)} da renda já gasto`, v: -Math.min(20, Math.round((a.ratio - 0.9) * 200) || 1) });
  // recargas: missão semanal "Recarga de Escudo" concluída em semana que termina neste mês
  const mi = a.mi;
  for (let d = 1; d <= mi.daysInMonth; d++) {
    const dIso = `${mi.key}-${pad(d)}`;
    if (new Date(dIso + 'T00:00:00').getDay() !== 0) continue; // domingos = fim da semana
    const ws = AI.addDays(dIso, -6);
    const r = AI.weeklyMissions(ws, idx).find(m => m.id === 'recharge');
    if (r && r.done()) items.push({ kind: 'heal', label: `Recarga de Escudo (semana de ${dateLabel(ws)})`, v: r.heal });
  }
  const hp = Math.max(0, Math.min(100, 100 + items.reduce((s, i) => s + i.v, 0)));
  return { hp, items, a, hasBudgets: Object.values(B).some(v => Number(v) > 0) };
}
const hpCls = (hp) => hp > 66 ? 'ok' : hp > 33 ? 'warn' : 'bad';

// ── HUD ──────────────────────────────────────────────────────────────
function hudHtml(g, h, compact) {
  const r = rankOf(g.level.lv);
  return `<div class="hud ${compact ? 'compact' : ''}">
    <button class="hud-id" onclick="${compact ? "navigateTo('quest')" : 'openLevelSheet()'}">
      <span class="hud-rank"><i>${r.icon}</i><b>${g.level.lv}</b></span>
      <span class="hud-name"><small>OPERADOR</small><b>${esc((state.user?.name || 'Jogador').split(' ')[0])}</b><em>${esc(r.name)}</em></span>
      <span class="hud-combo" onclick="event.stopPropagation();openStreakSheet()"><small>COMBO</small><b>${g.streak}<i>d</i></b><em>×${g.combo.toFixed(1)}</em></span>
    </button>
    <button class="hud-bar" onclick="openHpSheet()"><span class="hud-lbl">INTEGRIDADE</span><span class="meter hp ${hpCls(h.hp)}"><i style="width:${h.hp}%"></i></span><span class="hud-val">${h.hp}%</span></button>
    <button class="hud-bar" onclick="openLevelSheet()"><span class="hud-lbl">XP</span><span class="meter xp"><i style="width:${Math.round(g.level.ratio * 100)}%"></i></span><span class="hud-val">${g.level.max ? 'MAX' : (g.level.need - g.level.into).toLocaleString('pt-BR') + ' p/ LV' + (g.level.lv + 1)}</span></button>
    ${compact ? '' : ringsHtml(g, h)}
    ${!h.hasBudgets ? `<button class="hud-hint" onclick="openBudgetSheet()">⚠ Escudo sem limites por categoria. Configurar ›</button>` : ''}
  </div>`;
}
function ringSvg(p, color, label, txt) {
  const r = 30, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, p));
  return `<span class="ring"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="${r}" fill="none" stroke="rgba(0,243,255,.14)" stroke-width="7"/>
    <circle cx="38" cy="38" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-dasharray="${(c * v).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 38 38)"/>
    <text class="rv" x="38" y="43" text-anchor="middle">${esc(txt)}</text></svg><small>${esc(label)}</small></span>`;
}
function ringsHtml(g, h) {
  const a = h.a; const day = todayStr(); const ms = AI.dailyMissions(day, g.idx); const md = ms.filter(m => m.done(day, g.idx)).length;
  const sv = a.savingsRate;
  return `<div class="rings">
    <button onclick="openHpSheet()">${ringSvg(h.hp / 100, h.hp > 66 ? '#00f3ff' : h.hp > 33 ? '#ffd23f' : '#ff0055', 'Integridade', h.hp + '%')}</button>
    <button onclick="openKpiSheet('savings')">${ringSvg(sv == null ? 0 : sv, sv == null ? '#557089' : sv >= 0.2 ? '#00ff88' : sv >= 0 ? '#ffd23f' : '#ff0055', 'Poupança', sv == null ? '—' : Math.round(sv * 100) + '%')}</button>
    <button onclick="navigateTo('quest')">${ringSvg(ms.length ? md / ms.length : 0, '#00f3ff', 'Missões', md + '/' + ms.length)}</button>
  </div>`;
}
function missionHtml(m, done, day, extra = '') {
  return `<button class="mission ${done ? 'done' : ''}" onclick="openMissionSheet('${m.id}','${day}')"><span class="mission-ico">${done ? '✓' : m.icon}</span>
    <span class="mission-title">${esc(m.title)}${extra}</span><span class="mission-xp">+${m.xp}</span></button>`;
}
function terminalHtml(limit = 6) {
  const diag = AI.diagnostics().map(d => ({ ...d, t: null }));
  const log = AI.readLog();
  const lines = [...diag, ...log].slice(0, limit);
  const tag = { ok: 'OK', info: 'SYS', warn: 'WARN', dmg: 'DMG', xp: 'XP', lvl: 'RANK' };
  return `<div class="term">${lines.map(l => `<div class="term-line ${l.lvl}"><span class="term-t">${l.t ? new Date(l.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'AGORA'}</span><span class="term-tag">${tag[l.lvl] || 'SYS'}</span><span class="term-msg">${esc(l.msg)}</span></div>`).join('') || '<div class="term-line info"><span class="term-msg">Sistema pronto.</span></div>'}<div class="term-cursor">▍</div></div>`;
}

// ── Render ───────────────────────────────────────────────────────────
function renderGameDashboard(g, h) {
  if (!$('game-player')) return;
  $('game-player').innerHTML = hudHtml(g, h, true);
  const day = todayStr();
  const ms = AI.dailyMissions(day, g.idx);
  const n = ms.filter(m => m.done(day, g.idx)).length;
  $('game-daily').innerHTML = `<button class="daily-strip card-click" onclick="navigateTo('quest')"><span class="daily-head"><b>MISSÕES DE HOJE</b><span>${n}/${ms.length} ›</span></span>
    <span class="daily-dots">${ms.map(m => `<span class="dd ${m.done(day, g.idx) ? 'on' : ''}">${m.icon}</span>`).join('')}</span></button>`;
  $('game-terminal').innerHTML = `<button class="card card-click term-card" onclick="navigateTo('quest')"><span class="card-head"><h3>Terminal tático</h3><span class="more">abrir ›</span></span>${terminalHtml(3)}</button>`;
  $('game-boss').innerHTML = '';
}
function renderQuest() {
  const g = computeGame(), h = hpOf(0, g.idx);
  $('quest-player').innerHTML = hudHtml(g, h, false);
  $('ai-terminal').innerHTML = terminalHtml(10);
  const day = todayStr();
  $('quest-daily').innerHTML = AI.dailyMissions(day, g.idx).map(m => missionHtml(m, m.done(day, g.idx), day)).join('');
  const ws = AI.weekStart(day);
  $('quest-weekly').innerHTML = AI.weeklyMissions(ws, g.idx).map(m => {
    const extra = m.id === 'recharge' ? `<small class="m-prog">${fmt(m.spent)} de ${fmt(m.cap)} · ${m.spent <= m.cap ? 'no alvo' : 'acima'}</small>` : `<small class="m-prog">${m.count}/7 dias</small>`;
    return missionHtml(m, m.done(), 'w' + ws, extra);
  }).join('');
  // limites
  const a = h.a, B = state.budgets || {};
  const rows = CATEGORIES.expense.filter(c => Number(B[c.id]) > 0).map(c => {
    const lim = Number(B[c.id]), spent = (a.cats.find(x => x.id === c.id) || {}).cur || 0, p = spent / lim;
    return `<div class="lim-row"><span>${c.em} ${esc(c.label)}</span><span class="meter lim ${p >= 1 ? 'bad' : p >= 0.8 ? 'warn' : 'ok'}"><i style="width:${Math.min(100, Math.round(p * 100))}%"></i></span><span class="mono">${fmtK(spent)}/${fmtK(lim)}</span></div>`;
  }).join('');
  $('quest-budgets').innerHTML = rows || '<p class="note">Nenhum limite definido. Toque para configurar. Sem limites, o escudo só leva dano quando os gastos passam de 90% da renda.</p>';
  $('quest-epic').innerHTML = state.tasks.map(t => `<button class="mission ${t.done ? 'done' : ''}" onclick="openTaskSheet(${t.id})"><span class="mission-ico">${t.done ? '✓' : '⚔'}</span><span class="mission-title">${esc(t.title)}</span><span class="mission-xp">+${t.reward}</span></button>`).join('');
  $('quest-trophy-count').textContent = `${state.badges.filter(b => b.unlocked).length}/${state.badges.length}`;
  $('quest-trophies').innerHTML = state.badges.map(b => `<button class="badge-card ${b.unlocked ? 'unlocked' : ''}" onclick="openBadgeSheet('${b.id}')"><div class="badge-icon">${b.unlocked ? b.icon : '🔒'}</div><div class="badge-name">${esc(b.name)}</div></button>`).join('');
  $('quest-path').innerHTML = `<div class="lvl-path">${RANKS.map(r => `<div class="lvl-step ${g.level.lv >= r.lv ? 'on' : ''} ${g.level.lv === r.lv ? 'cur' : ''}"><span class="lvl-ico">${g.level.lv >= r.lv ? r.icon : '🔒'}</span><span><b>${esc(r.name)}</b><small>LV ${r.lv} · ${xpToReach(r.lv).toLocaleString('pt-BR')} XP</small></span></div>`).join('')}</div>`;
  const names = { registro: 'Registro diário (com combo)', aportes: 'Aportes em metas', missoes: 'Missões diárias', semanais: 'Missões semanais', meses: 'Meses encerrados', insignias: 'Insígnias', metas: 'Metas concluídas', epicas: 'Missões épicas' };
  const max = Math.max(...Object.values(g.src), 1);
  $('quest-xp-src').innerHTML = Object.entries(g.src).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).map(([k, v]) =>
    `<div class="compare-row"><span>${names[k]}</span><span class="meter xp" style="width:80px"><i style="width:${Math.round(v / max * 100)}%"></i></span><span class="mono">${v.toLocaleString('pt-BR')}</span></div>`).join('') || emptyHtml('⭐', 'Faça seu primeiro lançamento para ganhar XP.');
}

// ── Sheets ───────────────────────────────────────────────────────────
function openHpSheet() {
  const h = hpOf(0);
  let html = `<div class="status-big ${h.hp > 66 ? 'healthy' : h.hp > 33 ? 'warning' : 'critical'}"><span class="dot"></span><div><b>Integridade ${h.hp}%</b><p>${h.hp === 100 ? 'Nenhum dano neste mês.' : 'Danos e recargas do mês abaixo.'}</p></div></div>`;
  html += sec('calc', 'Como o HP é calculado', (h.items.length ? h.items.map(i => kv(esc(i.label), (i.v > 0 ? '+' : '') + i.v, i.v > 0 ? 'c-green' : 'c-red')).join('') : kv('Sem danos', '100')) + kv('Integridade', h.hp + '%'));
  html += sec('leitura', 'Regras', '<p class="note">Começa em 100% todo mês. Cada categoria acima do limite tira até 25 (proporcional ao estouro). Gastar mais de 90% da renda tira até 20. Completar a missão semanal "Recarga de Escudo" devolve +20.</p>');
  html += `<div class="btn-row"><button class="btn btn-ghost" onclick="openBudgetSheet()">Limites</button><button class="btn btn-ghost" onclick="openHealthSheet()">Análise completa</button></div>`;
  openSheet('Integridade do sistema', html);
}
function openLevelSheet() {
  const g = computeGame(); const r = rankOf(g.level.lv); const next = RANKS[g.level.lv];
  openSheet('Rank', `<div class="empty"><div class="ico rank-big">${r.icon}</div><b>${esc(r.name)}</b><p class="muted">LV ${g.level.lv} · ${g.xp.toLocaleString('pt-BR')} XP</p></div>` +
    sec('calc', 'Progresso', (next ? kv(`Próximo: ${next.name}`, (xpToReach(next.lv) - g.xp).toLocaleString('pt-BR') + ' XP') : kv('Rank máximo', '♛')) + kv('Combo atual', `${g.streak} dia(s) · ×${g.combo.toFixed(1)}`) + kv('Melhor sequência', g.bestRun + ' dias') + kv('Missões diárias concluídas', g.missionsDone)) +
    `<div class="btn-row"><button class="btn btn-ghost" onclick="openXpSheet()">Como ganhar XP</button></div>`);
}
function openXpSheet() {
  const g = computeGame();
  openSheet('Como ganhar XP', sec('leitura', 'Regras', `<p class="note">• 1º lançamento do dia: <b>+25 XP</b> × combo (+0,1 por dia seguido, até ×2)<br>• Receita vinculada a uma meta: <b>+100 XP</b> (1 por dia)<br>• Missões diárias: 20 a 60 XP · Semanais: 100 a 150 XP<br>• Mês encerrado no azul: +200 · abaixo de 70% da renda: +150 · cada categoria dentro do limite: +20<br>• Insígnia: +100 · Meta concluída: +500<br>• Lançar várias vezes no mesmo dia <b>não</b> multiplica XP: o jogo premia constância e resultado.</p>`) +
    sec('calc', 'Seu XP', Object.entries(g.src).map(([k, v]) => kv(k[0].toUpperCase() + k.slice(1), v.toLocaleString('pt-BR'))).join('') + kv('Total', g.xp.toLocaleString('pt-BR'), 'c-blue')));
}
function openMissionSheet(id, day) {
  const g = computeGame();
  let m, done;
  if (day[0] === 'w') { m = AI.weeklyMissions(day.slice(1), g.idx).find(x => x.id === id); done = m && m.done(); }
  else { m = AI.dailyMissions(day, g.idx).find(x => x.id === id); done = m && m.done(day, g.idx); }
  if (!m) return;
  openSheet('Missão', `<div class="empty"><div class="ico" style="font-size:2.6rem">${m.icon}</div><b>${esc(m.title)}</b><p class="${done ? 'c-green' : 'muted'}">${done ? '✓ Concluída' : 'Em aberto'} · +${m.xp} XP</p></div>` +
    sec('leitura', 'Objetivo', `<p class="note">${esc(m.help)}</p>`) + (done ? '' : `<div class="btn-row"><button class="btn btn-primary" onclick="closeSheet();openTxModal()">Lançar agora</button></div>`));
}
function openBudgetSheet() {
  closeAllSheets();
  const a = analyze(0), B = state.budgets || {};
  const rows = CATEGORIES.expense.map(c => {
    const spent = (a.cats.find(x => x.id === c.id) || {}).cur || 0;
    return `<label class="lim-edit"><span class="lim-cat">${c.em} ${esc(c.label)}<small>gasto em ${a.mi.short}: ${fmt(spent)}</small></span>
      <input id="lim-${c.id}" type="text" inputmode="decimal" placeholder="sem limite" value="${B[c.id] ? String(B[c.id]).replace('.', ',') : ''}" /></label>`;
  }).join('');
  openSheet('Limites por categoria', `<p class="note" style="margin-bottom:12px">Limite mensal em R$. Estourar um limite causa dano no escudo. Deixe em branco para não limitar.</p>
    <button class="btn btn-ghost btn-block" onclick="suggestBudgetsUI()">⌁ Analisar meus últimos 3 meses e sugerir</button>
    <p class="note" id="lim-basis"></p>${rows}
    <div class="btn-row"><button class="btn btn-primary" onclick="saveBudgetsUI()">Salvar limites</button></div>`);
}
function suggestBudgetsUI() {
  const s = AI.suggestBudgets();
  $('lim-basis').textContent = s.basis + (Object.keys(s.budgets).length ? ' Valores preenchidos abaixo: revise e toque em Salvar.' : '');
  Object.entries(s.budgets).forEach(([c, v]) => { const el = $('lim-' + c); if (el) el.value = String(v); });
}
function saveBudgetsUI() {
  if (!canWrite()) return;
  const nb = {};
  for (const c of CATEGORIES.expense) {
    const raw = $('lim-' + c.id).value.trim();
    if (!raw) continue;
    const v = parseMoney(raw);
    if (!isFinite(v) || v < 0) { alert(`Valor inválido em ${c.label}.`); return; }
    if (v > 0) nb[c.id] = round2(v);
  }
  state.budgets = nb;
  saveUserData();
  AI.log(`Limites atualizados (${Object.keys(nb).length} categoria(s)).`, 'info');
  closeSheet(); showToast('Limites salvos.', '🛡️'); renderAll();
}

// ── Feedback (XP flutuante, dano, level up) ──────────────────────────
function sfx(kind) {
  if (localStorage.getItem('cofre-sound') !== '1') return;
  try {
    const ctx = sfx.ctx || (sfx.ctx = new (window.AudioContext || window.webkitAudioContext)());
    const o = ctx.createOscillator(), gn = ctx.createGain(); o.connect(gn); gn.connect(ctx.destination);
    const f = { xp: [880, 1320], dmg: [220, 110], lvl: [660, 1760] }[kind] || [440, 440];
    o.type = kind === 'dmg' ? 'sawtooth' : 'square';
    o.frequency.setValueAtTime(f[0], ctx.currentTime); o.frequency.exponentialRampToValueAtTime(f[1], ctx.currentTime + .18);
    gn.gain.setValueAtTime(.06, ctx.currentTime); gn.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .25);
    o.start(); o.stop(ctx.currentTime + .26);
  } catch (e) {}
}
function toggleSound() {
  const on = localStorage.getItem('cofre-sound') === '1';
  localStorage.setItem('cofre-sound', on ? '0' : '1');
  $('sound-label').textContent = on ? 'Sons do HUD: desligados' : 'Sons do HUD: ligados';
  if (!on) sfx('xp');
}
function floatText(txt, cls) {
  const el = document.createElement('div'); el.className = 'float-txt ' + cls; el.textContent = txt;
  document.body.appendChild(el); setTimeout(() => el.remove(), 1700);
}
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
function damageFx(n) {
  document.body.classList.remove('hit'); void document.body.offsetWidth; document.body.classList.add('hit');
  setTimeout(() => document.body.classList.remove('hit'), 900);
  floatText(`−${n} HP`, 'dmg'); vibrate([60, 40, 60]); sfx('dmg');
  showToast(`ESCUDO COMPROMETIDO: −${n}% de integridade`, '⚠');
}
function particles() {
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const ctx = c.getContext('2d'); const cols = ['#00f3ff', '#ff0055', '#00ff88', '#ffffff'];
  const ps = Array.from({ length: 120 }, () => ({ x: c.width / 2, y: c.height * .42, vx: (Math.random() - .5) * 12, vy: (Math.random() - .7) * 12, l: 60 + Math.random() * 60, c: cols[Math.random() * 4 | 0] }));
  let f = 0; (function tick() { ctx.clearRect(0, 0, c.width, c.height); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .25; p.l--; if (p.l > 0) { ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8; ctx.fillRect(p.x, p.y, 3, 3); } });
    if (++f < 130) requestAnimationFrame(tick); else c.remove(); })();
}
function impactLine() {
  const a = analyze(0);
  const projBal = a.tot.income - a.projExpense;           // saldo projetado, não o saldo do dia
  const plan = goalPlans().find(p => p.remaining > 0 && p.monthly > 0);
  if (a.tot.income <= 0) return 'Constância registrada. Lance sua renda para o jogo medir o impacto real.';
  if (projBal <= 0) return `Atenção: no ritmo atual, o mês fecha negativo em ${fmt(-projBal)}. O rank mede constância, não resultado.`;
  let s = `No ritmo atual, o mês fecha guardando ~${fmt(projBal)}${a.projReliable ? '' : ' (estimativa inicial)'}.`;
  if (plan) s += ` Projeção: ${(projBal / plan.monthly).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mês(es) do plano da meta “${plan.goal.name}”.`;
  return s;
}
function achievement(title, icon, sub) {
  particles(); vibrate([40, 60, 40]); sfx('lvl');
  openSheet(title, `<div class="empty levelup"><div class="ico rank-big">${icon}</div><b style="font-size:1.3rem">${esc(sub)}</b><p class="note" style="margin-top:10px">${esc(impactLine())}</p></div>
    <div class="btn-row"><button class="btn btn-primary" onclick="closeSheet()">Continuar</button></div>`);
}
function checkMilestones(g) {
  if (!state.user) return;
  const k = 'cofre-seen-' + state.user.uid;
  let seen; try { seen = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { seen = null; }
  const goalsDone = state.goals.filter(x => x.target > 0 && x.current >= x.target).length;
  const now = { lv: g.level.lv, goals: goalsDone };
  localStorage.setItem(k, JSON.stringify(now));
  if (!seen) return; // primeira vez neste aparelho: só registra
  if (now.lv > seen.lv) { const r = rankOf(now.lv); AI.log(`RANK UP: ${r.name} (LV ${now.lv}).`, 'lvl'); setTimeout(() => achievement('LEVEL UP', r.icon, `LV ${now.lv} · ${r.name}`), 350); }
  else if (now.goals > seen.goals) { AI.log('Meta de economia concluída!', 'lvl'); setTimeout(() => achievement('META CONCLUÍDA', '⛨', 'Desbloqueio: meta batida'), 350); }
}
function snapshot() {
  const g = computeGame(); const h = hpOf(0, g.idx); const a = h.a; const B = state.budgets || {};
  const lim = {}; Object.entries(B).forEach(([c, l]) => { if (l > 0) lim[c] = ((a.cats.find(x => x.id === c) || {}).cur || 0) / l; });
  const day = todayStr();
  return { xp: g.xp, hp: h.hp, lim, missions: AI.dailyMissions(day, g.idx).filter(m => m.done(day, g.idx)).map(m => m.title), n: state.txs.length };
}
function reactTo(before, after, tx) {
  const dx = after.xp - before.xp;
  if (dx > 0) { floatText(`+${dx} XP`, 'xp'); sfx('xp'); vibrate(25); AI.log(`+${dx} XP recebido.`, 'xp'); }
  if (after.hp < before.hp) { damageFx(before.hp - after.hp); AI.log(`Dano no escudo: −${before.hp - after.hp}% (integridade ${after.hp}%).`, 'dmg'); }
  else if (after.hp > before.hp) AI.log(`Escudo restaurado para ${after.hp}%.`, 'ok');
  Object.entries(after.lim).forEach(([c, p]) => {
    const was = before.lim[c] || 0;
    if (p >= 0.8 && p < 1 && was < 0.8) { AI.log(`Aviso tático: ${catInfo(c).label} em ${pct(p)} do limite.`, 'warn'); showToast(`${catInfo(c).label} em ${pct(p)} do limite`, '⚠'); }
  });
  after.missions.filter(m => !before.missions.includes(m)).forEach(m => { AI.log(`Missão concluída: ${m}.`, 'ok'); showToast(`Missão concluída: ${m}`, '✓'); });
  if (tx && tx.type === 'expense' && after.hp >= before.hp) {
    const st = AI.windowStats(dayTxIndex(), todayStr(), 30);
    const avgTx = st.total / Math.max(1, state.txs.filter(t => t.type === 'expense' && !t.recurring).length);
    if (tx.amount < avgTx * 0.5) AI.log(`Gasto pequeno (${fmt(tx.amount)}). Disciplina registrada.`, 'ok');
    else AI.log(`Despesa registrada: ${tx.desc} (${fmt(tx.amount)}).`, 'info');
  }
  if (tx && tx.type === 'income') AI.log(`Entrada registrada: ${fmt(tx.amount)}${tx.goalId ? ' direto para uma meta' : ''}.`, 'ok');
}

// ── Integração com o app (envoltórios; o CRUD original continua intacto) ──
(function hook() {
  document.body.classList.remove('light-mode'); // tema Cyberpunk é escuro
  const _renderDashboard = renderDashboard;
  window.renderDashboard = function () { _renderDashboard(); const g = computeGame(); renderGameDashboard(g, hpOf(0, g.idx)); checkMilestones(g); };
  const _renderPage = renderPage;
  window.renderPage = function (page) {
    if (page === 'quest') { try { renderQuest(); checkMilestones(computeGame()); } catch (e) { console.error('Render quest', e); } return; }
    _renderPage(page);
  };
  const _renderAll = renderAll;
  window.renderAll = function () {
    _renderAll();
    if (!state.user) return;
    const lv = levelFromXp(computeGame().xp).lv; const el = $('hud-lv'); if (el) el.textContent = lv;
  };
  const _saveTx = saveTx;
  window.saveTx = async function () {
    if (!state.user || !dataReady) return _saveTx();
    const before = snapshot(); const n = state.txs.length; const editing = editingTxId;
    await _saveTx();
    const changed = state.txs.length !== n || editing;
    if (!changed) return;
    const tx = editing ? state.txs.find(t => t.id === editing) : state.txs[0];
    reactTo(before, snapshot(), tx); renderAll();
  };
  const _deleteTx = deleteTx;
  window.deleteTx = async function (id) {
    if (!state.user || !dataReady) return _deleteTx(id);
    const before = snapshot();
    await _deleteTx(id);
    if (state.txs.length === before.n) return;
    const after = snapshot();
    AI.log('Registro removido.', 'info');
    if (after.hp > before.hp) AI.log(`Escudo restaurado para ${after.hp}%.`, 'ok');
    renderAll();
  };
  document.addEventListener('DOMContentLoaded', () => { const s = $('sound-label'); if (s) s.textContent = localStorage.getItem('cofre-sound') === '1' ? 'Sons do HUD: ligados' : 'Sons do HUD: desligados'; });
})();
