/* ===================================================================
   COFRE PRIVÉ — modelo de luxo (alternável com o Cyberpunk em 1 clique)
   - Patrimônio líquido rumo à meta (state.wealth, único campo novo)
   - Rota da meta com simulador de ritmo
   - Carta do CFO diária (regras locais; vira IA quando o assistente for ativado)
   =================================================================== */

const isPrive = () => document.body.classList.contains('theme-prive');
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function applySkinChrome() {
  const p = isPrive();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', p ? '#0b0a08' : '#05080f');
  $$('.skin-label').forEach(el => el.textContent = p ? 'NEON' : 'PRIVÉ');
  $$('.skin-btn').forEach(el => el.setAttribute('aria-label', p ? 'Mudar para o modelo Cyberpunk' : 'Mudar para o modelo Privé'));
}
function toggleSkin() {
  const p = !isPrive();
  document.body.classList.toggle('theme-prive', p);
  try { localStorage.setItem('cofre-skin', p ? 'prive' : 'cyber'); } catch (e) {}
  applySkinChrome();
  if (state.user) { renderAll(); }
  showToast(p ? 'Modelo Privé ativado' : 'Modelo Cyberpunk ativado', p ? '◆' : '⌁');
}

// ── Patrimônio ───────────────────────────────────────────────────────
function wealthDefaults() { return { debt: 0, debtStart: 0, reserve: 0, invested: 0, reserveTarget: 50000, investTarget: 100000, finalTarget: 1000000, rate: 5, targetDate: '2040-12' }; }
function monthsUntil(ym) {
  const now = new Date(); const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m) return null;
  return Math.max(1, (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()));
}
function labelIn(months) { const d = new Date(); d.setMonth(d.getMonth() + months); return `${MES[d.getMonth()]} · ${d.getFullYear()}`; }
const yearIn = (months) => { const d = new Date(); d.setMonth(d.getMonth() + months); return d.getFullYear(); };

// Ritmo = média do saldo dos últimos 3 meses fechados; sem histórico, a projeção do mês atual.
function savingPace() {
  const months = [1, 2, 3].map(i => monthInfo(-i)).map(m => ({ m, t: totals(txsOfKey(m.key)) })).filter(x => x.t.income || x.t.expense);
  if (months.length) return { pace: months.reduce((a, x) => a + x.t.balance, 0) / months.length, basis: `média de ${months.length} mês(es) fechado(s)` };
  const a = analyze(0);
  if (!a.hasData) return { pace: 0, basis: 'ainda sem lançamentos' };
  return { pace: a.tot.income - a.projExpense, basis: `projeção deste mês (${a.mi.daysElapsed} dia(s) de dados)` };
}
// Simula mês a mês: primeiro quita dívidas, depois enche a reserva (sem rendimento), depois investe com juros compostos.
function simulate(w, m, maxMonths = 720) {
  const r = Math.pow(1 + (Number(w.rate) || 0) / 100, 1 / 12) - 1;
  let debt = +w.debt || 0, reserve = +w.reserve || 0, inv = +w.invested || 0;
  const hit = { debt: debt <= 0 ? 0 : null, reserve: reserve >= w.reserveTarget ? 0 : null, invest: inv >= w.investTarget ? 0 : null, final: inv >= w.finalTarget ? 0 : null };
  if (m <= 0) return hit;
  for (let n = 1; n <= maxMonths; n++) {
    inv *= 1 + r;
    let c = m;
    if (debt > 0) { const p = Math.min(debt, c); debt -= p; c -= p; }
    if (debt <= 0 && hit.debt == null) hit.debt = n;
    if (c > 0 && reserve < w.reserveTarget) { const p = Math.min(w.reserveTarget - reserve, c); reserve += p; c -= p; }
    if (reserve >= w.reserveTarget && hit.reserve == null) hit.reserve = n;
    inv += c;
    if (inv >= w.investTarget && hit.invest == null) hit.invest = n;
    if (inv >= w.finalTarget) { hit.final = n; break; }
  }
  return hit;
}
// Aporte mensal necessário para chegar ao destino na data desejada (busca binária sobre a simulação)
function neededFor(w, months) {
  if (!months) return null;
  let lo = 0, hi = 200000;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; const h = simulate(w, mid, months); if (h.final != null && h.final <= months) hi = mid; else lo = mid; }
  return hi;
}
function wealthCalc() {
  if (!state.wealth) return null;
  const w = { ...wealthDefaults(), ...state.wealth };
  ['debt', 'debtStart', 'reserve', 'invested', 'reserveTarget', 'investTarget', 'finalTarget', 'rate'].forEach(k => w[k] = Number(w[k]) || 0);
  const net = w.reserve + w.invested - w.debt;
  const { pace, basis } = savingPace();
  const hit = simulate(w, pace);
  const miles = [
    { key: 'debt', name: 'Dívida zero', done: w.debt <= 0, ratio: w.debtStart > 0 ? 1 - w.debt / w.debtStart : (w.debt > 0 ? 0 : 1), left: w.debt },
    { key: 'reserve', name: `Reserva de ${fmtR(w.reserveTarget)}`, done: w.reserve >= w.reserveTarget, ratio: w.reserveTarget ? Math.min(1, w.reserve / w.reserveTarget) : 1, left: Math.max(0, w.reserveTarget - w.reserve) },
    { key: 'invest', name: `${fmtR(w.investTarget)} investidos`, done: w.invested >= w.investTarget, ratio: w.investTarget ? Math.min(1, w.invested / w.investTarget) : 1, left: Math.max(0, w.investTarget - w.invested) },
    { key: 'final', name: w.finalTarget >= 1e6 ? `${(w.finalTarget / 1e6).toLocaleString('pt-BR')} milhão investido` : `${fmtR(w.finalTarget)} investidos`, done: w.invested >= w.finalTarget, ratio: w.finalTarget ? Math.min(1, w.invested / w.finalTarget) : 1, left: Math.max(0, w.finalTarget - w.invested) },
  ];
  const next = miles.find(x => !x.done) || miles[miles.length - 1];
  const mu = monthsUntil(w.targetDate);
  return { w, net, pace, basis, hit, miles, next, needed: neededFor(w, mu), finalRatio: w.finalTarget ? Math.max(0, w.invested) / w.finalTarget : 0 };
}
const fmtR = (v) => (v < 0 ? '− ' : '') + 'R$ ' + Math.abs(Math.round(v)).toLocaleString('pt-BR');
const fmtBig = (v) => Math.abs(v) >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi' : fmtR(v);

function gaugeSvg(ratio, outer) {
  const L = Math.PI * 105, L2 = Math.PI * 118, v = Math.max(0, Math.min(1, ratio)), o = Math.max(0, Math.min(1, outer || 0));
  return `<svg class="pv-gauge" viewBox="0 0 250 150" role="img" aria-label="${pct(v, 1)} do próximo marco">
    <defs><linearGradient id="pvg" x1="0" x2="1"><stop offset="0" stop-color="#9c7c45"/><stop offset="1" stop-color="#ecd29b"/></linearGradient></defs>
    <path d="M7 135 A118 118 0 0 1 243 135" fill="none" stroke="#1d1912" stroke-width="2"/>
    <path class="pv-arc2" d="M7 135 A118 118 0 0 1 243 135" fill="none" stroke="#7a6440" stroke-width="2" stroke-linecap="round" style="--len:${(L2 * o).toFixed(1)}" stroke-dasharray="${(L2 * o).toFixed(1)} ${L2.toFixed(1)}"/>
    <path d="M20 135 A105 105 0 0 1 230 135" fill="none" stroke="#2a2418" stroke-width="10" stroke-linecap="round"/>
    <path class="pv-arc" d="M20 135 A105 105 0 0 1 230 135" fill="none" stroke="url(#pvg)" stroke-width="10" stroke-linecap="round" style="--len:${(L * v).toFixed(1)}" stroke-dasharray="${(L * v).toFixed(1)} ${L.toFixed(1)}"/></svg>`;
}
const pvBar = (r) => `<span class="pv-bar"><i style="width:${Math.round(Math.max(0, Math.min(1, r)) * 100)}%"></i></span>`;

// número que "conta" até o valor (só na primeira vez que aparece por sessão)
let countedOnce = false;
function countUp(el, to) {
  if (!el) return;
  const neg = to < 0, abs = Math.abs(to);
  if (countedOnce || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = (neg ? '− ' : '') + fmtR(abs); return; }
  countedOnce = true;
  const t0 = performance.now(), dur = 900;
  (function step(t) { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = (neg ? '− ' : '') + fmtR(abs * e); if (k < 1) requestAnimationFrame(step); })(t0);
}

function renderPriveHome() {
  const el = $('prive-home'); if (!el) return;
  if (!isPrive()) { el.innerHTML = ''; return; }
  const c = wealthCalc(); const a = analyze(0); const { tot } = a;
  const h = new Date().getHours();
  let html = `<div class="pv-greet"><p>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, ${esc((state.user?.name || '').split(' ')[0])}</p><h2>${c && c.w.finalTarget >= 1e6 ? 'O primeiro milhão começa aqui.' : 'Seu patrimônio, em construção.'}</h2></div>`;
  if (!c) {
    html += `<button class="pv-card pv-hero" onclick="openWealthSheet()"><span class="pv-kicker">PRIMEIRO PASSO</span>
      <span class="pv-serif" style="font-size:24px">Registre sua posição: dívidas, reserva e investimentos.</span>
      <span class="pv-sub">Um minuto. Depois disso, o cofre acompanha seu patrimônio e a data de chegada a cada marco.</span>
      <span class="pv-cta">Começar ›</span></button>`;
  } else {
    const fin = c.hit.final;
    html += `<button class="pv-card pv-hero" onclick="openWealthSheet()">${gaugeSvg(c.next.ratio, c.finalRatio)}
      <span class="pv-hero-num"><span class="pv-kicker">PATRIMÔNIO LÍQUIDO</span><span class="pv-big ${c.net < 0 ? 'neg' : ''} money" id="pv-net">${c.net < 0 ? '− ' : ''}${fmtR(Math.abs(c.net))}</span>
      <span class="pv-gold">Próximo marco: ${esc(c.next.name)} · ${pct(c.next.ratio)}</span></span>
      <span class="pv-rule"></span>
      <span class="pv-two"><span><span class="pv-kicker">DESTINO</span><span class="pv-serif money">${fmtBig(c.w.finalTarget)}</span></span>
      <span style="text-align:right"><span class="pv-kicker">CHEGADA NO RITMO ATUAL</span><span class="pv-serif">${fin != null ? yearIn(fin) : '—'}</span></span></span>
      ${c.pace <= 0 ? `<span class="pv-warn">${c.basis.startsWith('média') ? 'Na média dos últimos meses' : 'No ritmo deste mês'}, não sobrou dinheiro. Enquanto for assim, o destino não tem data. Toque em A rota para ver quanto muda guardando um pouco por mês.</span>` : ''}</button>`;
    html += `<button class="pv-card" onclick="navigateTo('rota')"><span class="pv-row"><span class="pv-kicker">A ROTA</span><span class="pv-link">simular ›</span></span>
      ${c.miles.map(m => `<span class="pv-mile ${m.done ? 'done' : m === c.next ? 'now' : ''}"><b>${esc(m.name)}</b>${pvBar(m.ratio)}<em class="money">${m.done ? 'concluído' : m === c.next ? (m.key === 'debt' ? 'faltam ' + fmtR(m.left) : pct(m.ratio)) : (c.hit[m.key] != null ? yearIn(c.hit[m.key]) : '—')}</em></span>`).join('')}</button>`;
  }
  const L = cartaLead(a);
  html += `<button class="pv-card pv-letter" onclick="openCarta()"><span class="pv-row"><span class="pv-kicker gold">CARTA DO DIA · ${new Date().getDate()} ${MES[new Date().getMonth()].toUpperCase()}</span><span class="pv-link">ler ›</span></span>
    <span class="pv-serif pv-lead">${esc(L.lead)}</span><span class="pv-sub">${esc(L.action)}</span></button>`;
  html += `<span class="pv-three">
    <button class="pv-mini" onclick="openExtract({month:true,type:'income'})"><span class="pv-kicker">ENTROU</span><span class="pv-serif money">${fmtR(tot.income)}</span></button>
    <button class="pv-mini" onclick="openExtract({month:true,type:'expense'})"><span class="pv-kicker">SAIU</span><span class="pv-serif money">${fmtR(tot.expense)}</span></button>
    <button class="pv-mini gold" onclick="openKpiSheet('savings')"><span class="pv-kicker">${tot.balance >= 0 ? 'GUARDADO' : 'FALTOU'}</span><span class="pv-serif money">${fmtR(Math.abs(tot.balance))}</span></button></span>`;
  let disc = '';
  try { const g = computeGame(); disc = `${g.streak} ${g.streak === 1 ? 'dia' : 'dias'} seguidos · ${rankOf(g.level.lv).name}`; } catch (e) { disc = `${getStreak(state.txs)} dias seguidos`; }
  const today = state.txs.some(t => t.date === todayStr());
  html += `<button class="pv-disc" onclick="${today ? "navigateTo('quest')" : 'openTxModal()'}"><span>✦ Disciplina</span><em>${today ? esc(disc) : 'Nada lançado hoje. Registrar agora ›'}</em></button>`;
  el.innerHTML = html;
  if (c) countUp($('pv-net'), c.net);
}

// ── Configurar posição ───────────────────────────────────────────────
function openWealthSheet() {
  const w = { ...wealthDefaults(), ...(state.wealth || {}) };
  const f = (id, label, v, hint = '') => `<label class="field"><span>${label}</span><input id="${id}" type="text" inputmode="decimal" value="${v ? String(v).replace('.', ',') : ''}" placeholder="0" />${hint ? `<small class="note">${hint}</small>` : ''}</label>`;
  openSheet('Minha posição', `<p class="note" style="margin-bottom:12px">Atualize quando seus saldos mudarem. Uma vez por mês, no dia do salário, é um bom ritual.</p>
    ${f('w-debt', 'Quanto você ainda deve (R$)', w.debt, 'Cartões, empréstimos, acordos: tudo.')}
    ${f('w-reserve', 'Reserva de emergência hoje (R$)', w.reserve)}
    ${f('w-invested', 'Investido hoje (R$)', w.invested, 'Fora a reserva.')}
    <div class="section-label">Os marcos</div>
    <div class="field-row">${f('w-rt', 'Reserva', w.reserveTarget)}${f('w-it', '1º marco investido', w.investTarget)}</div>
    ${f('w-ft', 'Destino final investido (R$)', w.finalTarget)}
    <div class="field-row"><label class="field"><span>Quero chegar até</span><input id="w-date" type="month" value="${esc(w.targetDate)}" /></label>
    ${f('w-rate', 'Rendimento real (% ao ano)', w.rate, 'Acima da inflação. 4 a 6% é conservador.')}</div>
    <div class="btn-row"><button class="btn btn-primary" onclick="saveWealth()">Salvar posição</button></div>`);
}
function saveWealth() {
  if (!canWrite()) return;
  const num = (id) => { const raw = $(id).value.trim(); if (!raw) return 0; const v = parseMoney(raw); return isFinite(v) && v >= 0 ? round2(v) : NaN; };
  const debt = num('w-debt'), reserve = num('w-reserve'), invested = num('w-invested'), rt = num('w-rt'), it = num('w-it'), ft = num('w-ft'), rate = num('w-rate');
  if ([debt, reserve, invested, rt, it, ft, rate].some(v => isNaN(v))) { alert('Confira os valores: use apenas números positivos.'); return; }
  if (ft <= 0) { alert('Defina o destino final.'); return; }
  if (rate > 20) { alert('Rendimento real acima de 20% ao ano não é realista. Use algo entre 3% e 8%.'); return; }
  const prev = state.wealth || {};
  state.wealth = { debt, debtStart: Math.max(Number(prev.debtStart) || 0, debt), reserve, invested, reserveTarget: rt, investTarget: it, finalTarget: ft, rate, targetDate: $('w-date').value || '2040-12', updatedAt: todayStr() };
  saveUserData();
  try { AI.log(`Posição atualizada: patrimônio líquido ${fmtR(reserve + invested - debt)}.`, 'info'); } catch (e) {}
  closeSheet(); showToast('Posição salva.', '◆'); renderAll();
}

// ── Rota da meta (controle deslizante, atualiza ao vivo) ─────────────
let rotaExtra = 0;
function rotaLive(v) {
  rotaExtra = Number(v) || 0;
  const c = wealthCalc(); if (!c) return;
  const m = c.pace + rotaExtra; const hit = simulate(c.w, m);
  $('rota-m').textContent = fmtR(m);
  $('rota-extra').textContent = rotaExtra ? `+ ${fmtR(rotaExtra)} por mês além do ritmo atual` : 'seu ritmo atual';
  $('rota-final').textContent = hit.final != null ? labelIn(hit.final) : 'sem previsão';
  const gain = c.hit.final != null && hit.final != null ? c.hit.final - hit.final : null;
  $('rota-gain').textContent = gain > 0 ? `${Math.floor(gain / 12) ? Math.floor(gain / 12) + ' ano(s) e ' : ''}${gain % 12} mês(es) mais cedo`
    : (c.hit.final == null && hit.final != null ? 'Com esse aporte, o destino passa a ter data.' : (m <= 0 ? 'Com o ritmo atual não sobra dinheiro no mês. Deslize para ver o que muda.' : ''));
  ['debt', 'reserve', 'invest', 'final'].forEach(k => { const e = $('rota-' + k); if (e && !e.dataset.done) e.textContent = hit[k] != null ? labelIn(hit[k]).toUpperCase() : 'SEM PREVISÃO'; });
}
function renderRota() {
  const el = $('rota-body'); if (!el) return;
  const c = wealthCalc();
  if (!c) { el.innerHTML = `<button class="pv-card" onclick="openWealthSheet()"><span class="pv-serif" style="font-size:22px">Registre sua posição para ver a rota.</span><span class="pv-cta">Começar ›</span></button>`; return; }
  const max = Math.max(3000, Math.ceil((c.needed || 0) / 500) * 500);
  const needLine = c.needed != null ? `Para chegar em ${esc(MES[(+c.w.targetDate.slice(5) || 12) - 1])} de ${esc(c.w.targetDate.slice(0, 4))}, o aporte mensal precisa ser de <b class="money">${fmtR(c.needed)}</b>.` : '';
  el.innerHTML = `<div class="pv-card"><span class="pv-kicker">QUANTO VOCÊ GUARDA POR MÊS</span>
      <span class="pv-row"><span class="pv-big money" id="rota-m" style="font-size:2.2rem">${fmtR(c.pace)}</span></span>
      <span class="pv-sub" id="rota-extra">seu ritmo atual</span>
      <label class="sr-only" for="rota-range">Aporte extra por mês</label>
      <input id="rota-range" class="pv-range" type="range" min="0" max="${max}" step="100" value="${rotaExtra}" oninput="rotaLive(this.value)" />
      <span class="pv-row"><span class="pv-sub">Chegada ao destino</span><span class="pv-serif pv-gold" id="rota-final" style="font-size:1.6rem">—</span></span>
      <span class="pv-sub pv-gold" id="rota-gain"></span>
      ${needLine ? `<span class="pv-sub" style="border-top:1px solid var(--line);padding-top:10px">${needLine}</span>` : ''}</div>
    <div class="pv-timeline">
      ${c.miles.map((m, i) => `<div class="pv-step ${m.done ? 'done' : m === c.next ? 'now' : ''}${m.key === 'final' ? ' dest' : ''}"><small>${m.key === 'final' ? 'DESTINO' : 'MARCO ' + ['I', 'II', 'III'][i]} · <span id="rota-${m.key}" ${m.done ? 'data-done="1"' : ''}>${m.done ? 'CONCLUÍDO' : ''}</span></small>
        <b class="${m.key === 'final' ? 'pv-big' : ''}">${esc(m.name)}</b>${m.key !== 'debt' ? pvBar(m.ratio) : ''}
        <p>${{ debt: m.done ? 'Sem dívidas: todo o ritmo agora vai para a reserva.' : `Faltam ${fmtR(m.left)}. Nada vai para investimento antes disso: os juros da dívida custam mais do que qualquer aplicação rende.`,
               reserve: `${fmtR(c.w.reserve)} hoje. Com renda variável, é a reserva que deixa você dizer não a um mau negócio.`,
               invest: 'O primeiro marco investido. Daqui em diante, os juros começam a trabalhar com você.',
               final: `${pct(c.finalRatio, 1)} do caminho. Disciplina mensal, não sorte.` }[m.key]}</p></div>`).join('')}
    </div>
    <div class="pv-card"><span class="pv-kicker">COMO CALCULAMOS</span><span class="pv-sub">Mês a mês: primeiro quita as dívidas, depois completa a reserva (parada, sem rendimento) e então investe, com ${c.w.rate.toLocaleString('pt-BR')}% ao ano acima da inflação. Ritmo de ${fmtR(c.pace)}/mês (${esc(c.basis)}). É uma estimativa: rendimento passado não garante o futuro.</span>
      <button class="btn btn-ghost" onclick="openWealthSheet()" style="margin-top:10px">Atualizar posição</button></div>`;
  rotaLive(rotaExtra);
}

// ── Carta do CFO (regras locais) ─────────────────────────────────────
function catFair(a) {
  const cutPrev = Math.min(a.cut, a.pmi.daysInMonth);
  const cur = byCategory(a.list.filter(t => dayOf(t) <= a.cut)), prev = byCategory(a.prevList.filter(t => dayOf(t) <= cutPrev));
  return Object.keys({ ...cur, ...prev }).map(id => ({ id, cur: cur[id] || 0, prev: prev[id] || 0, d: (cur[id] || 0) - (prev[id] || 0) }));
}
function cartaLead(a) {
  const { tot } = a; const recs = recommendations(a);
  let lead;
  if (!a.hasData) lead = 'O mês ainda está em branco. Comece registrando o que já saiu.';
  else if (tot.income <= 0) lead = 'Tem gasto lançado, mas nenhuma entrada. Registre o que entrou para o mês fazer sentido.';
  else if (a.status === 'critical') lead = `${pct(a.statusByProjection ? a.projRatio : a.ratio)} da renda já está comprometida. Este mês pede freio, hoje.`;
  else if (a.status === 'warning') lead = `${pct(a.ratio)} da renda já saiu. A margem está curta: um imprevisto e o mês fecha no zero.`;
  else lead = `Você guardou ${pct(a.savingsRate)} do que entrou até aqui.${a.projReliable && a.projRatio > 0.8 ? ' Bom, mas o ritmo de gastos está acelerando.' : ' É assim que o milhão se constrói.'}`;
  return { lead, action: 'Para hoje: ' + (recs[0] ? recs[0].t.charAt(0).toLowerCase() + recs[0].t.slice(1) + '.' : 'manter o ritmo.') };
}
function openCarta() {
  const a = analyze(0); const { tot } = a; const c = wealthCalc(); const L = cartaLead(a); const recs = recommendations(a);
  const days = new Set(state.txs.map(t => t.date)).size;
  const fair = catFair(a).filter(x => x.prev > 0 || x.cur > 0);
  const best = fair.filter(x => x.d < -20).sort((x, y) => x.d - y.d)[0];
  const worst = fair.filter(x => x.d > 20).sort((x, y) => y.d - x.d)[0];
  const B = state.budgets || {};
  const near = Object.entries(B).map(([id, lim]) => ({ id, lim: +lim, cur: (a.cats.find(x => x.id === id) || {}).cur || 0 })).filter(x => x.lim > 0).map(x => ({ ...x, p: x.cur / x.lim })).sort((x, y) => y.p - x.p)[0];
  let mudou = best ? `${catInfo(best.id).label} caiu ${fmt(-best.d)} contra o mesmo período do mês passado. Mantido, isso vale ${fmt(-best.d * 12)} por ano.` : worst ? `${catInfo(worst.id).label} subiu ${fmt(worst.d)} contra o mesmo período do mês passado.` : 'Sem variação relevante por categoria contra o mesmo período do mês passado.';
  let risco;
  if (near && near.p >= 0.6) {
    const left = a.mi.daysInMonth - a.mi.daysElapsed;
    risco = near.p >= 1 ? `${catInfo(near.id).label} já estourou o limite (${fmt(near.cur)} de ${fmt(near.lim)}).` : `${catInfo(near.id).label} está em ${pct(near.p)} do limite com ${left} dia(s) pela frente. Restam ${fmt(near.lim - near.cur)}.`;
  } else if (a.projReliable && a.projRatio >= 0.9) risco = `No ritmo atual, o mês fecha com ${pct(a.projRatio)} da renda gasto.`;
  else if (a.pendingFixedSum > 0) risco = `Faltam lançar ${fmt(a.pendingFixedSum)} em contas fixas que apareceram no mês passado.`;
  else risco = 'Nenhum risco relevante detectado nos seus lançamentos.';
  const projBal = tot.income - a.projExpense;
  const pos = kv('Guardado no mês', `${fmt(tot.balance)}${tot.income ? ' · ' + pct(a.savingsRate) : ''}`) + kv('Projeção de fechamento', (projBal >= 0 ? '+ ' : '− ') + fmt(Math.abs(projBal))) + (c ? kv('Patrimônio líquido', fmt(c.net)) + kv('Destino', fmtBig(c.w.finalTarget) + (c.hit.final != null ? ' · ' + yearIn(c.hit.final) : '')) : '');
  const d = new Date();
  openSheet('Carta do CFO', `<div class="pv-letter-head"><span class="pv-mono">C</span><span class="pv-kicker">RELATÓRIO PRIVADO Nº ${days}</span><b class="pv-serif">${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</b></div>
    <p class="pv-quote">${esc(L.lead)}</p>
    <div class="pv-sec"><span class="pv-kicker gold">POSIÇÃO</span>${pos}</div>
    <div class="pv-sec"><span class="pv-kicker gold">O QUE MUDOU</span><p>${esc(mudou)}</p></div>
    <div class="pv-sec"><span class="pv-kicker gold">O RISCO</span><p>${esc(risco)}</p></div>
    <div class="pv-card pv-decision"><span class="pv-kicker gold">A DECISÃO DE HOJE</span><span class="pv-serif" style="font-size:21px">${esc(recs[0] ? recs[0].t : 'Manter o ritmo')}</span><span class="pv-sub">${esc(recs[0] ? recs[0].d : '')}</span></div>
    <div class="btn-row"><button class="btn btn-ghost" onclick="openHealthSheet()">Análise completa</button><button class="btn btn-ghost" onclick="navigateTo('rota')">A rota</button></div>
    <p class="note" style="text-align:center;margin-top:14px">Feita a partir dos seus lançamentos. As perguntas livres chegam com o assistente.</p>
    <p class="pv-sign">— Seu CFO</p>`);
}

// ── Modo discreto: esconde os valores (toque no olho) ───────────────
function applyPrivacy() {
  let on = false; try { on = localStorage.getItem('cofre-private') === '1'; } catch (e) {}
  document.body.classList.toggle('privacy', on);
  $$('.eye-btn').forEach(b => { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'Mostrar valores' : 'Esconder valores'); });
}
function togglePrivacy() {
  let on = false; try { on = localStorage.getItem('cofre-private') !== '1'; localStorage.setItem('cofre-private', on ? '1' : '0'); } catch (e) {}
  applyPrivacy(); if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
}

// ── Integração (envoltórios) ─────────────────────────────────────────
(function hookPrive() {
  applySkinChrome(); applyPrivacy();
  document.addEventListener('DOMContentLoaded', () => { applySkinChrome(); applyPrivacy(); });
  const _renderDashboard = renderDashboard;
  window.renderDashboard = function () { _renderDashboard(); try { renderPriveHome(); } catch (e) { console.error('Privé home', e); } };
  const _renderPage = renderPage;
  window.renderPage = function (page) {
    if (page === 'rota') { try { renderRota(); } catch (e) { console.error('Rota', e); } return; }
    _renderPage(page);
  };
})();
