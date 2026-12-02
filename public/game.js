/* ===================================================================
   COFRE.AI — JORNADA DO COFRE (camada de mini game)
   Tudo aqui é DERIVADO dos lançamentos existentes: não grava nada novo
   no Firestore. Remover este arquivo devolve o app ao estado anterior.
   =================================================================== */

// ── Níveis ───────────────────────────────────────────────────────────
const XP_TITLES = [
  { lv: 1, name: 'Aprendiz do Cofre', icon: '🌱' },
  { lv: 3, name: 'Guardião de Moedas', icon: '🛡️' },
  { lv: 6, name: 'Caçador de Gastos', icon: '🏹' },
  { lv: 10, name: 'Estrategista', icon: '♟️' },
  { lv: 15, name: 'Mestre do Cofre', icon: '🏆' },
  { lv: 22, name: 'Lenda Financeira', icon: '👑' },
];
const xpToReach = (lv) => Math.round(150 * Math.pow(Math.max(0, lv - 1), 1.7));
function levelFromXp(xp) {
  let lv = 1;
  while (xp >= xpToReach(lv + 1)) lv++;
  const from = xpToReach(lv), to = xpToReach(lv + 1);
  return { lv, from, to, into: xp - from, need: to - from, ratio: (xp - from) / (to - from) };
}
function titleFor(lv) { return [...XP_TITLES].reverse().find(t => lv >= t.lv) || XP_TITLES[0]; }

// ── Missões diárias (3 por dia, sorteadas pela data) ─────────────────
const MISSIONS = [
  { id: 'log2', icon: '📝', title: 'Faça 2 lançamentos', xp: 30, help: 'Registre pelo menos 2 lançamentos com a data de hoje.' },
  { id: 'underAvg', icon: '🧊', title: 'Gaste abaixo da sua média', xp: 40, help: 'Despesas de hoje abaixo da sua média diária dos 30 dias anteriores (com pelo menos 1 lançamento hoje).' },
  { id: 'income', icon: '💰', title: 'Registre uma receita', xp: 25, help: 'Lance qualquer entrada de dinheiro com a data de hoje.' },
  { id: 'noLeisure', icon: '🎯', title: 'Dia sem gasto em Lazer', xp: 30, help: 'Termine o dia sem nenhuma despesa na categoria Lazer (com pelo menos 1 lançamento hoje).' },
  { id: 'goal', icon: '🏦', title: 'Alimente uma meta', xp: 50, help: 'Lance uma receita vinculada a uma meta.' },
  { id: 'desc', icon: '🔎', title: 'Descreva tudo', xp: 20, help: 'Todos os lançamentos de hoje com descrição própria (não só o nome da categoria).' },
  { id: 'early', icon: '☀️', title: 'Lance antes do meio-dia', xp: 25, help: 'Registre algo no app antes das 12h (vale o horário em que você lançou).' },
];
function seedOf(iso) { let h = 0; for (const c of iso) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function missionsFor(iso) {
  const pool = [...MISSIONS]; const out = []; let s = seedOf(iso);
  while (out.length < 3) { s = (s * 1103515245 + 12345) >>> 0; out.push(pool.splice(s % pool.length, 1)[0]); }
  return out;
}
function dayTxIndex() {
  const m = {};
  state.txs.forEach(t => (m[t.date] = m[t.date] || []).push(t));
  return m;
}
function avgDailyExpenseBefore(iso, idx) {
  const d = new Date(iso + 'T00:00:00'); let total = 0;
  for (let i = 1; i <= 30; i++) { d.setDate(d.getDate() - 1); total += sum((idx[localDateStr(d)] || []).filter(t => t.type === 'expense')); }
  return total / 30;
}
function missionDone(m, iso, idx) {
  const day = idx[iso] || [];
  if (!day.length) return false;
  const exp = day.filter(t => t.type === 'expense');
  switch (m.id) {
    case 'log2': return day.length >= 2;
    case 'underAvg': { const avg = avgDailyExpenseBefore(iso, idx); return avg > 0 && sum(exp) < avg; }
    case 'income': return day.some(t => t.type === 'income');
    case 'noLeisure': return iso < todayStr() || new Date().getHours() >= 20 ? !exp.some(t => t.cat === 'leisure') : false;
    case 'goal': return day.some(t => t.type === 'income' && t.goalId);
    case 'desc': return day.every(t => (t.desc || '').trim() && t.desc.trim() !== catInfo(t.cat).label);
    case 'early': return day.some(t => typeof t.id === 'number' && t.id > 1e12 && localDateStr(new Date(t.id)) === iso && new Date(t.id).getHours() < 12);
  }
  return false;
}

// ── XP total (determinístico) ────────────────────────────────────────
function computeGame() {
  const idx = dayTxIndex();
  const days = Object.keys(idx).sort();
  const src = { dias: 0, missoes: 0, sequencias: 0, epicas: state.taskPoints || 0, trofeus: 0, meses: 0, metas: 0 };
  let missionsDone = 0;
  days.forEach(iso => {
    const n = idx[iso].length;
    src.dias += 10 + 5 * Math.min(n - 1, 2);
    missionsFor(iso).forEach(m => { if (missionDone(m, iso, idx)) { src.missoes += m.xp; missionsDone++; } });
  });
  // sequências: +50 a cada 7 dias seguidos
  let run = 0, prev = null, bestRun = 0;
  days.forEach(iso => {
    const d = new Date(iso + 'T00:00:00');
    if (prev && (d - prev) / 86400000 === 1) run++; else run = 1;
    if (run % 7 === 0) src.sequencias += 50;
    bestRun = Math.max(bestRun, run); prev = d;
  });
  src.trofeus = state.badges.filter(b => b.unlocked).length * 100;
  // meses encerrados
  const bosses = [];
  const months = [...new Set(days.map(d => d.slice(0, 7)))].sort();
  const curKey = monthInfo(0).key;
  months.filter(k => k < curKey).forEach(k => {
    const t = totals(txsOfKey(k));
    const won = t.income > 0 && t.balance >= t.income * 0.1;
    if (t.balance > 0) src.meses += 150;
    if (t.income > 0 && t.expense / t.income < 0.7) src.meses += 100;
    bosses.push({ key: k, won, ...t });
  });
  src.metas = state.goals.filter(g => g.target > 0 && g.current >= g.target).length * 300;
  const xp = Object.values(src).reduce((a, b) => a + b, 0);
  return { xp, src, level: levelFromXp(xp), missionsDone, bestRun, bosses, idx };
}

// ── Chefão do mês ───────────────────────────────────────────────────
const BOSSES = [
  { name: 'Dragão do Cartão', icon: '🐉' }, { name: 'Hidra dos Boletos', icon: '🐍' }, { name: 'Golem do Supérfluo', icon: '🗿' },
  { name: 'Kraken das Taxas', icon: '🐙' }, { name: 'Lobo do Impulso', icon: '🐺' }, { name: 'Fantasma do Delivery', icon: '👻' },
];
function bossOf(off = 0) {
  const mi = monthInfo(off);
  const b = BOSSES[(mi.y * 12 + mi.m) % BOSSES.length];
  const t = totals(txsOfKey(mi.key));
  const target = t.income * 0.1;
  // Mês em andamento: a batalha usa o saldo PROJETADO até o fim do mês
  // (senão o chefão "morre" no dia em que o salário entra).
  let proj = null, power = t.balance;
  if (mi.isCurrent) { const a = analyze(off); proj = t.income - a.projExpense; power = proj; }
  const dmg = target > 0 ? Math.max(0, Math.min(1, power / target)) : 0;
  const st = t.income <= 0 ? 'locked' : dmg >= 1 ? (mi.isCurrent ? 'down' : 'won') : (mi.isCurrent ? 'fight' : 'lost');
  return { ...b, mi, t, target, proj, power, hp: 1 - dmg, dmg, state: st };
}

// ── Escudo (vida) = saúde financeira do mês ──────────────────────────
function shieldOf() {
  const a = analyze(0);
  if (a.ratio == null) return { pct: a.hasData ? 0 : 1, a };
  const r = a.projReliable && a.projRatio != null ? Math.max(a.ratio, a.projRatio) : a.ratio;
  return { pct: Math.max(0, Math.min(1, (1 - r) / 0.3)), a };
}

// ── Componentes visuais ─────────────────────────────────────────────
function playerCardHtml(g, compact) {
  const t = titleFor(g.level.lv);
  const sh = shieldOf();
  const shCls = sh.pct > 0.66 ? '' : sh.pct > 0.33 ? 'warn' : 'bad';
  const streak = getStreak(state.txs);
  return `<button class="player card-click" onclick="${compact ? "navigateTo('quest')" : 'openLevelSheet()'}">
    <span class="player-top">
      <span class="player-avatar">${t.icon}<b>${g.level.lv}</b></span>
      <span class="player-id"><span class="player-name">${esc((state.user?.name || '').split(' ')[0] || 'Jogador')}</span><span class="player-title">${esc(t.name)} · Nível ${g.level.lv}</span></span>
      <span class="player-stats"><span>🔥 ${streak}</span><span>⭐ ${g.xp.toLocaleString('pt-BR')}</span></span>
    </span>
    <span class="meter-row"><span class="meter-label">XP</span><span class="meter xp"><i style="width:${Math.round(g.level.ratio * 100)}%"></i></span><span class="meter-val">${g.level.into}/${g.level.need}</span></span>
    <span class="meter-row" onclick="event.stopPropagation();openHealthSheet()"><span class="meter-label">🛡️</span><span class="meter shield ${shCls}"><i style="width:${Math.round(sh.pct * 100)}%"></i></span><span class="meter-val">${Math.round(sh.pct * 100)}%</span></span>
  </button>`;
}
function bossCardHtml(b) {
  const label = { locked: 'Lance sua receita para o chefão aparecer', fight: `No ritmo atual sobra ${fmt(b.proj ?? b.t.balance)}. Meta: ${fmt(b.target)}`, down: `Vencendo: no ritmo atual sobra ${fmt(b.proj ?? b.t.balance)}`, won: 'Derrotado', lost: 'Escapou neste mês' }[b.state];
  return `<button class="boss card-click ${b.state}" onclick="openBossSheet()">
    <span class="boss-icon">${b.state === 'won' ? '💥' : b.icon}</span>
    <span class="boss-main"><span class="boss-top"><b>${esc(b.name)}</b><span class="tag">Chefão de ${b.mi.short}</span></span>
      <span class="meter boss-hp"><i style="width:${Math.round(b.hp * 100)}%"></i></span>
      <span class="boss-label">${label}</span></span></button>`;
}
function missionRowHtml(m, done, iso) {
  return `<button class="mission ${done ? 'done' : ''}" onclick="openMissionSheet('${m.id}','${iso}')">
    <span class="mission-ico">${done ? '✓' : m.icon}</span><span class="mission-title">${esc(m.title)}</span><span class="mission-xp">+${m.xp} XP</span></button>`;
}

// ── Renderização ────────────────────────────────────────────────────
function renderGameDashboard(g) {
  if (!$('game-player')) return;
  $('game-player').innerHTML = playerCardHtml(g, true);
  const iso = todayStr();
  const ms = missionsFor(iso);
  const doneN = ms.filter(m => missionDone(m, iso, g.idx)).length;
  $('game-daily').innerHTML = `<button class="daily-strip card-click" onclick="navigateTo('quest')">
    <span class="daily-head"><b>Missões de hoje</b><span>${doneN}/3 ›</span></span>
    <span class="daily-dots">${ms.map(m => `<span class="dd ${missionDone(m, iso, g.idx) ? 'on' : ''}" title="${esc(m.title)}">${m.icon}</span>`).join('')}</span></button>`;
  $('game-boss').innerHTML = state.monthOffset === 0 ? bossCardHtml(bossOf(0)) : '';
}

function renderQuest() {
  const g = computeGame();
  $('quest-player').innerHTML = playerCardHtml(g, false);
  $('quest-boss').innerHTML = bossCardHtml(bossOf(0));
  const iso = todayStr();
  $('quest-daily').innerHTML = missionsFor(iso).map(m => missionRowHtml(m, missionDone(m, iso, g.idx), iso)).join('');
  const groups = {};
  state.tasks.forEach(t => (groups[t.group] = groups[t.group] || []).push(t));
  $('quest-epic').innerHTML = state.tasks.map(t => `<button class="mission ${t.done ? 'done' : ''}" onclick="openTaskSheet(${t.id})"><span class="mission-ico">${t.done ? '✓' : '⚔️'}</span><span class="mission-title">${esc(t.title)}</span><span class="mission-xp">+${t.reward} XP</span></button>`).join('');
  const unlocked = state.badges.filter(b => b.unlocked).length;
  $('quest-trophy-count').textContent = `${unlocked}/${state.badges.length}`;
  $('quest-trophies').innerHTML = state.badges.map(b => `<button class="badge-card ${b.unlocked ? 'unlocked' : ''}" onclick="openBadgeSheet('${b.id}')"><div class="badge-icon">${b.unlocked ? b.icon : '🔒'}</div><div class="badge-name">${esc(b.name)}</div></button>`).join('');
  $('quest-path').innerHTML = `<div class="lvl-path">${XP_TITLES.map(t => {
    const reached = g.level.lv >= t.lv;
    return `<div class="lvl-step ${reached ? 'on' : ''} ${titleFor(g.level.lv).lv === t.lv ? 'cur' : ''}"><span class="lvl-ico">${reached ? t.icon : '🔒'}</span><span><b>${esc(t.name)}</b><small>Nível ${t.lv} · ${xpToReach(t.lv).toLocaleString('pt-BR')} XP</small></span></div>`;
  }).join('')}</div>`;
  const names = { dias: 'Dias com lançamento', missoes: 'Missões diárias', sequencias: 'Sequências de 7 dias', epicas: 'Missões épicas', trofeus: 'Troféus', meses: 'Meses encerrados', metas: 'Metas concluídas' };
  const max = Math.max(...Object.values(g.src), 1);
  $('quest-xp-src').innerHTML = Object.entries(g.src).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) =>
    `<div class="compare-row"><span>${names[k]}</span><span class="meter xp" style="width:90px"><i style="width:${Math.round(v / max * 100)}%"></i></span><span class="mono">${v.toLocaleString('pt-BR')}</span></div>`).join('') || emptyHtml('⭐', 'Faça seu primeiro lançamento para ganhar XP.');
}

// ── Sheets do jogo ───────────────────────────────────────────────────
function openLevelSheet() {
  const g = computeGame(); const t = titleFor(g.level.lv);
  const next = XP_TITLES.find(x => x.lv > g.level.lv);
  openSheet('Seu nível', `<div class="empty"><div class="ico" style="font-size:3rem">${t.icon}</div><b>${esc(t.name)}</b><p class="muted">Nível ${g.level.lv} · ${g.xp.toLocaleString('pt-BR')} XP</p></div>` +
    sec('calc', 'Progresso', kv('XP para o próximo nível', (g.level.need - g.level.into).toLocaleString('pt-BR')) + (next ? kv(`Próximo título (${next.name})`, `nível ${next.lv}`) : '') + kv('Melhor sequência', g.bestRun + ' dias') + kv('Missões diárias concluídas', g.missionsDone)) +
    sec('leitura', 'Escudo 🛡️', '<p class="note">O escudo é a saúde financeira do mês: cheio quando você gasta até 70% da renda, vazio quando gasta 100% ou mais. Toque nele para ver a análise completa.</p>') +
    `<div class="btn-row"><button class="btn btn-ghost" onclick="openXpSheet()">De onde vem meu XP</button></div>`);
}
function openXpSheet() {
  const g = computeGame();
  openSheet('Como ganhar XP', sec('calc', 'Seu XP por fonte', Object.entries({
    'Dias com lançamento': g.src.dias, 'Missões diárias': g.src.missoes, 'Sequências de 7 dias': g.src.sequencias, 'Missões épicas': g.src.epicas,
    'Troféus': g.src.trofeus, 'Meses encerrados': g.src.meses, 'Metas concluídas': g.src.metas }).map(([k, v]) => kv(k, v.toLocaleString('pt-BR'))).join('') + kv('Total', g.xp.toLocaleString('pt-BR'), 'c-gold')) +
    sec('leitura', 'Regras', `<p class="note">• Cada dia com lançamento: 10 XP (+5 por lançamento extra, até 20 XP/dia)<br>• Missões diárias: 20 a 50 XP cada (3 por dia)<br>• A cada 7 dias seguidos: +50 XP<br>• Cada troféu: +100 XP · Cada meta concluída: +300 XP<br>• Mês encerrado com saldo positivo: +150 XP; abaixo de 70% de gasto: +100 XP extra<br>• Missões épicas: os pontos que você já tinha contam como XP</p>`) +
    '<p class="note">O XP é calculado a partir dos seus lançamentos. Lançar valores falsos sobe o XP, mas estraga as suas análises.</p>');
}
function openBossSheet() {
  const b = bossOf(0);
  let html = `<div class="empty"><div class="ico" style="font-size:3rem">${b.icon}</div><b>${esc(b.name)}</b><p class="muted">Chefão de ${esc(b.mi.label)}</p></div>`;
  html += sec('leitura', 'Como vencer', '<p class="note">O chefão é derrotado se o mês fechar com saldo de pelo menos <b>10% da renda</b>. Durante o mês, a vida dele usa o <b>saldo projetado</b> (seu ritmo de gastos até o dia 31, incluindo fixos ainda não lançados). Cada gasto devolve vida ao chefão.</p>');
  html += sec('fato', 'Batalha', kv('Receitas', fmt(b.t.income), 'c-green') + kv('Despesas', fmt(b.t.expense), 'c-red') + kv('Saldo até agora', fmt(b.t.balance)) + (b.proj != null ? kv('Saldo projetado (seu dano)', fmt(b.proj), b.proj >= b.target ? 'c-green' : 'c-red') : '') + kv('Alvo (10% da renda)', fmt(b.target)) + kv('Vida do chefão', Math.round(b.hp * 100) + '%', b.hp > 0 ? 'c-red' : 'c-green'));
  if (b.state === 'fight') { const gap = b.target - b.power; const left = Math.max(1, b.mi.daysInMonth - b.mi.daysElapsed + 1);
    html += sec('calc', 'Para virar a batalha', kv('Corte necessário até o fim do mês', fmt(gap)) + kv('Por dia', fmt(gap / left))); }
  if (b.proj != null) html += '<p class="note">Projeção é estimativa: muda conforme você lança. Com menos de 7 dias de mês, ela oscila bastante.</p>';
  const g = computeGame();
  if (g.bosses.length) html += sec('fato', 'Chefões anteriores', g.bosses.slice(-6).reverse().map(x => kv(`${MONTH_SHORT[+x.key.slice(5) - 1]}/${x.key.slice(2, 4)}`, x.won ? '💥 Derrotado' : x.income > 0 ? 'Escapou' : 'Sem renda lançada', x.won ? 'c-green' : 'c-red')).join(''));
  openSheet('Chefão do mês', html);
}
function openMissionSheet(id, iso) {
  const m = MISSIONS.find(x => x.id === id); if (!m) return;
  const g = computeGame(); const done = missionDone(m, iso, g.idx);
  let extra = '';
  if (id === 'underAvg') { const avg = avgDailyExpenseBefore(iso, g.idx); extra = kv('Sua média diária (30 dias)', fmt(avg)) + kv('Despesas de hoje', fmt(sum((g.idx[iso] || []).filter(t => t.type === 'expense')))); }
  if (id === 'noLeisure') extra = '<p class="note">Confirmada a partir das 20h (ou no dia seguinte), para valer o dia inteiro.</p>';
  openSheet('Missão', `<div class="empty"><div class="ico" style="font-size:2.6rem">${m.icon}</div><b>${esc(m.title)}</b><p class="${done ? 'c-green' : 'muted'}">${done ? '✓ Concluída' : 'Em aberto'} · +${m.xp} XP</p></div>` +
    sec('leitura', 'Como completar', `<p class="note">${esc(m.help)}</p>${extra}`) +
    (done ? '' : `<div class="btn-row"><button class="btn btn-primary" onclick="closeSheet();openTxModal()">Lançar agora</button></div>`));
}

// ── Celebrações ──────────────────────────────────────────────────────
function xpPop(n) {
  if (!n) return;
  const el = document.createElement('div'); el.className = 'xp-pop'; el.textContent = `+${n} XP`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 1600);
  if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
}
function confetti() {
  const c = document.createElement('canvas'); c.className = 'confetti';
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const ctx = c.getContext('2d'); const colors = ['#22c58b', '#e8b84b', '#5b9cff', '#f26d6d', '#a583ff'];
  const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .4, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, r: 3 + Math.random() * 4, c: colors[Math.random() * 5 | 0], a: Math.random() * 6 }));
  let f = 0; (function tick() { ctx.clearRect(0, 0, c.width, c.height); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.a += .1; ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); });
    if (++f < 150) requestAnimationFrame(tick); else c.remove(); })();
}
function levelUp(lv) {
  const t = titleFor(lv);
  confetti();
  if (navigator.vibrate) try { navigator.vibrate([40, 60, 40]); } catch (e) {}
  openSheet('Subiu de nível!', `<div class="empty levelup"><div class="ico" style="font-size:3.4rem">${t.icon}</div><b style="font-size:1.4rem">Nível ${lv}</b><p class="muted">${esc(t.name)}</p></div>
    <div class="btn-row"><button class="btn btn-primary" onclick="closeSheet()">Continuar</button></div>`);
}
function checkLevelUp(g) {
  if (!state.user) return;
  const key = 'cofre-level-' + state.user.uid;
  const seen = parseInt(localStorage.getItem(key) || '0', 10);
  if (!seen) { localStorage.setItem(key, g.level.lv); return; }   // primeira vez: só registra, sem festa
  if (g.level.lv > seen) { localStorage.setItem(key, g.level.lv); setTimeout(() => levelUp(g.level.lv), 400); }
}

// ── Integração com o app (wrappers — nada do app original foi removido) ──
(function hook() {
  const _renderDashboard = renderDashboard;
  window.renderDashboard = function () { _renderDashboard(); const g = computeGame(); renderGameDashboard(g); checkLevelUp(g); };
  const _renderPage = renderPage;
  window.renderPage = function (page) {
    if (page === 'quest') { try { renderQuest(); checkLevelUp(computeGame()); } catch (e) { console.error('Render quest', e); } return; }
    _renderPage(page);
  };
  const _saveTx = saveTx;
  window.saveTx = async function () {
    const before = state.user ? computeGame().xp : 0;
    const n = state.txs.length;
    await _saveTx();
    if (state.txs.length !== n || before !== computeGame().xp) xpPop(Math.max(0, computeGame().xp - before));
  };
})();
