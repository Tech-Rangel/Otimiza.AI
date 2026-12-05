/* ===================================================================
   COFRE.AI v2 — Inteligência Financeira
   Vanilla JS + Firebase (Auth + Firestore)
   Formato dos dados INALTERADO: userData/{uid} = { txs, goals, tasks, badges, taskPoints, profile, updatedAt }
   =================================================================== */

const firebaseConfig = {
  apiKey: "AIzaSyB2X-I4kHw__UQOl-LOAXpzw23atbNgb-Y",
  authDomain: "otimizaai-b0ed2.firebaseapp.com",
  projectId: "otimizaai-b0ed2",
  storageBucket: "otimizaai-b0ed2.firebasestorage.app",
  messagingSenderId: "246317740572",
  appId: "1:246317740572:web:a6e7c5c250a1af5e09a5d9",
  measurementId: "G-3S726SMEEB"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// ══════════════════════════════════════════════════════════════════════
// CONSTANTES
// ══════════════════════════════════════════════════════════════════════
const MONTH_NAMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MONTH_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const WEEKDAYS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

const CATEGORIES = {
  income: [
    { id: 'salary', label: 'Salário', em: '💰', color: '#22c58b' },
    { id: 'freelance', label: 'Freela', em: '💼', color: '#5b9cff' },
    { id: 'invest', label: 'Invest.', em: '📈', color: '#5b9cff' },
    { id: 'extra', label: 'Extra', em: '🎁', color: '#93a0b4' },
  ],
  expense: [
    { id: 'food', label: 'Alimentação', em: '🍽️', color: '#e8b84b' },
    { id: 'market', label: 'Mercado', em: '🛒', color: '#f59e0b' },
    { id: 'transport', label: 'Transporte', em: '🚗', color: '#5b9cff' },
    { id: 'housing', label: 'Moradia', em: '🏠', color: '#a583ff' },
    { id: 'health', label: 'Saúde', em: '💊', color: '#22c58b' },
    { id: 'leisure', label: 'Lazer', em: '🎮', color: '#f26d6d' },
    { id: 'edu', label: 'Educação', em: '📚', color: '#8b7cf6' },
    { id: 'taxi', label: 'Operação Táxi', em: '🚕', color: '#e8b84b' },
    { id: 'other', label: 'Outros', em: '📦', color: '#64718a' },
  ],
};

const LEVELS = [
  { min: 0, max: 199, name: 'Iniciante', icon: '🌱', desc: 'Registre transações diariamente para evoluir.' },
  { min: 200, max: 499, name: 'Controlador', icon: '📊', desc: 'Bom começo. Continue monitorando os gastos.' },
  { min: 500, max: 799, name: 'Estratégico', icon: '⚡', desc: 'Você domina o básico. Foco nas metas.' },
  { min: 800, max: 1000, name: 'Mestre Financeiro', icon: '🏆', desc: 'Excelência financeira.' },
];

const TASK_HELP = {
  daily: 'Faça pelo menos um lançamento com a data de hoje.',
  streak3: 'Lance algo em 3 dias seguidos (hoje, ontem e anteontem).',
  streak7: 'Lance algo em 7 dias seguidos.',
  lessYest: 'Tenha despesas hoje menores que as de ontem (ontem precisa ter tido despesa).',
  zeroDay: 'Lance só receitas hoje, nenhuma despesa.',
  ctrl80: 'No mês atual, despesas abaixo de 80% das receitas.',
  posMth: 'Saldo do mês atual positivo (receitas maiores que despesas).',
  hasGoal: 'Crie pelo menos uma meta.',
  goal50: 'Chegue a 50% de qualquer meta.',
};

function buildTasks() {
  return [
    { id: 1, title: 'Registrar uma transação hoje', reward: 10, done: false, type: 'daily', group: '🟢 Consistência' },
    { id: 2, title: 'Registrar 3 dias consecutivos', reward: 30, done: false, type: 'streak3', group: '🟢 Consistência' },
    { id: 3, title: 'Registrar 7 dias consecutivos', reward: 70, done: false, type: 'streak7', group: '🟢 Consistência' },
    { id: 4, title: 'Gastar menos que ontem', reward: 15, done: false, type: 'lessYest', group: '🔴 Controle' },
    { id: 5, title: 'Ficar 1 dia sem despesas', reward: 20, done: false, type: 'zeroDay', group: '🔴 Controle' },
    { id: 6, title: 'Manter despesas < 80% da renda', reward: 25, done: false, type: 'ctrl80', group: '🔴 Controle' },
    { id: 7, title: 'Fechar o mês com saldo positivo', reward: 50, done: false, type: 'posMth', group: '🟡 Financeiro' },
    { id: 8, title: 'Criar uma meta de economia', reward: 20, done: false, type: 'hasGoal', group: '🟡 Financeiro' },
    { id: 9, title: 'Atingir 50% de uma meta', reward: 40, done: false, type: 'goal50', group: '🟡 Financeiro' },
  ];
}
function buildBadges() {
  return [
    { id: 'b1', name: 'Primeira Transação', desc: 'Registrou a 1ª transação', icon: '✨', unlocked: false },
    { id: 'b2', name: '7 Dias Seguidos', desc: '7 dias consecutivos registrando', icon: '🔥', unlocked: false },
    { id: 'b3', name: 'Mês Positivo', desc: 'Fechou um mês com saldo positivo', icon: '💚', unlocked: false },
    { id: 'b4', name: 'Meta Concluída', desc: 'Atingiu 100% de uma meta', icon: '🏅', unlocked: false },
    { id: 'b5', name: 'Mestre do Controle', desc: 'Despesas < 70% da renda', icon: '⚡', unlocked: false },
    { id: 'b6', name: 'Poupador', desc: 'Guardou dinheiro por 3 meses', icon: '💰', unlocked: false },
  ];
}

// ══════════════════════════════════════════════════════════════════════
// ESTADO
// ══════════════════════════════════════════════════════════════════════
let state = {
  user: null, txs: [], goals: [], tasks: buildTasks(), badges: buildBadges(), taskPoints: 0, budgets: {}, wealth: null,
  profile: { dreams: '', debtOld: '', debtNext: '', objectives: '' },
  currentPage: 'dashboard', monthOffset: 0, theme: 'dark',
  filters: { type: 'all', cat: 'all', month: 'all', q: '' },
};
let charts = {};

(function initTheme() {
  const t = localStorage.getItem('cofre-theme') || 'dark';
  state.theme = t;
  document.body.classList.toggle('light-mode', t === 'light');
  if (localStorage.getItem('cofre-sidebar') === 'collapsed') document.addEventListener('DOMContentLoaded', () => $('sidebar')?.classList.add('collapsed'));
})();

// ══════════════════════════════════════════════════════════════════════
// UTILITÁRIOS
// ══════════════════════════════════════════════════════════════════════
const $ = (id) => document.getElementById(id);
const $$ = (sel) => document.querySelectorAll(sel);
const pad = (n) => String(n).padStart(2, '0');
const localDateStr = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayStr = () => localDateStr();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v) => 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtK = (v) => { const a = Math.abs(v); const s = v < 0 ? '-' : ''; return a >= 1000 ? s + 'R$ ' + (a / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k' : s + 'R$ ' + Math.round(a); };
const pct = (v, d = 0) => (v == null || !isFinite(v)) ? '—' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: d }) + '%';
const sum = (list) => list.reduce((a, t) => a + (Number(t.amount) || 0), 0);
const round2 = (v) => Math.round(v * 100) / 100;

function parseMoney(str) {
  const s = String(str ?? '').trim().replace(/[R$\s]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) return parseFloat(s.replace(/\./g, '').replace(',', '.'));
  // Sem vírgula: "2.000" / "1.234.567" = separador de milhar (padrão BR); "50.5" / "10.99" = decimal
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) return parseFloat(s.replace(/\./g, ''));
  return parseFloat(s);
}
function catInfo(id) {
  return [...CATEGORIES.income, ...CATEGORIES.expense].find(c => c.id === id) || { id: 'other', em: '📦', label: 'Outros', color: '#64718a' };
}
const catBg = (c) => `background:${c.color}22`;
function getLevel(score) { return LEVELS.find(l => score >= l.min && score <= l.max) || LEVELS[0]; }
function totals(list) {
  const income = sum(list.filter(t => t.type === 'income'));
  const expense = sum(list.filter(t => t.type === 'expense'));
  return { income, expense, balance: income - expense };
}
function cssVar(name) { return getComputedStyle(document.body).getPropertyValue(name).trim(); }
function dateLabel(iso, opts = { day: '2-digit', month: 'short' }) { return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR', opts); }

// Mês relativo ao atual
function monthInfo(off) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + off, 1);
  const y = d.getFullYear(), m = d.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const isCurrent = off === 0, isFuture = off > 0;
  return { y, m, key: `${y}-${pad(m + 1)}`, label: `${MONTH_NAMES[m]} ${y}`, short: MONTH_SHORT[m], daysInMonth, isCurrent, isFuture,
    daysElapsed: isCurrent ? now.getDate() : (isFuture ? 0 : daysInMonth) };
}
const txsOfKey = (key) => state.txs.filter(t => (t.date || '').slice(0, 7) === key);
const dayOf = (t) => parseInt((t.date || '').slice(8, 10), 10);
// Compatível com a v1: getMonthTx(txs, offset)
function getMonthTx(txs, offset) { const k = monthInfo(offset).key; return txs.filter(t => (t.date || '').slice(0, 7) === k); }

function getStreak(txs) {
  if (!txs.length) return 0;
  const days = new Set(txs.map(t => t.date));
  let streak = 0; const d = new Date();
  if (!days.has(localDateStr(d))) d.setDate(d.getDate() - 1); // hoje ainda pode ser lançado: não zera o streak de ontem
  while (days.has(localDateStr(d))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}
const goalRatio = (g) => (g.target > 0 ? g.current / g.target : 0);
function scoreParts(txs, goals) {
  const tot = totals(getMonthTx(txs, 0));
  const p = tot.income > 0 ? tot.expense / tot.income : 1;
  const ctrl = Math.round(Math.max(0, Math.min(100, (1 - p) * 150)));
  const cons = Math.min(100, txs.length * 4);
  const gp = goals.length > 0 ? Math.round(goals.reduce((a, g) => a + Math.min(1, goalRatio(g)), 0) / goals.length * 100) : 50;
  return { ctrl, cons, gp };
}
function calcScore(txs, goals, taskPoints) {
  if (!txs.length) return 0;
  const { ctrl, cons, gp } = scoreParts(txs, goals);
  return Math.min(1000, Math.round((ctrl * 0.4 + cons * 0.35 + gp * 0.25) * 10) + taskPoints);
}

// ══════════════════════════════════════════════════════════════════════
// MOTOR DE ANÁLISE — separa fatos, cálculos, leitura e recomendações
// ══════════════════════════════════════════════════════════════════════
function classify(ratio, hasIncome, hasData) {
  if (!hasData) return 'neutral';
  if (!hasIncome) return 'critical';
  if (ratio < 0.7) return 'healthy';
  if (ratio < 0.9) return 'warning';
  return 'critical';
}
const STATUS_TXT = { healthy: 'Saudável', warning: 'Atenção', critical: 'Crítico', neutral: 'Sem dados' };

function byCategory(list) {
  const map = {};
  list.filter(t => t.type === 'expense').forEach(t => { const c = catInfo(t.cat); map[c.id] = (map[c.id] || 0) + t.amount; });
  return map;
}

function analyze(off = state.monthOffset) {
  const mi = monthInfo(off), pmi = monthInfo(off - 1);
  const list = txsOfKey(mi.key), prevList = txsOfKey(pmi.key);
  const tot = totals(list), prevTot = totals(prevList);
  const hasData = list.length > 0;

  // Comparação justa: mesmo intervalo de dias do mês anterior
  const cut = mi.isCurrent ? mi.daysElapsed : mi.daysInMonth;
  const curCut = totals(list.filter(t => dayOf(t) <= cut));
  const prevCut = totals(prevList.filter(t => dayOf(t) <= Math.min(cut, pmi.daysInMonth)));

  const fixedExp = sum(list.filter(t => t.type === 'expense' && t.recurring));
  const varExp = tot.expense - fixedExp;

  // Fixos do mês anterior que ainda não apareceram neste mês (estimativa)
  const keyOf = (t) => (t.cat + '|' + String(t.desc || '').trim().toLowerCase());
  const curFixedKeys = new Set(list.filter(t => t.recurring).map(keyOf));
  const pendingFixed = mi.isCurrent ? prevList.filter(t => t.type === 'expense' && t.recurring && !curFixedKeys.has(keyOf(t))) : [];
  const pendingFixedSum = sum(pendingFixed);

  const dailyVar = mi.daysElapsed > 0 ? varExp / mi.daysElapsed : 0;
  const projExpense = mi.isCurrent ? tot.expense + dailyVar * (mi.daysInMonth - mi.daysElapsed) + pendingFixedSum : tot.expense;
  const projReliable = mi.isCurrent && mi.daysElapsed >= 7;

  const ratio = tot.income > 0 ? tot.expense / tot.income : null;
  const projRatio = tot.income > 0 ? projExpense / tot.income : null;
  const savingsRate = tot.income > 0 ? tot.balance / tot.income : null;
  const statusRatio = projReliable && projRatio != null ? Math.max(ratio, projRatio) : ratio;
  const status = classify(statusRatio, tot.income > 0, hasData);
  const statusByProjection = projReliable && projRatio != null && classify(projRatio, true, true) !== classify(ratio, true, true) && projRatio > ratio;

  const catCur = byCategory(list), catPrev = byCategory(prevList);
  const cats = Object.keys({ ...catCur, ...catPrev }).map(id => ({ id, info: catInfo(id), cur: catCur[id] || 0, prev: catPrev[id] || 0 }))
    .filter(c => c.cur > 0 || c.prev > 0).sort((a, b) => b.cur - a.cur || b.prev - a.prev);

  const topExpenses = list.filter(t => t.type === 'expense').sort((a, b) => b.amount - a.amount).slice(0, 5);

  // Média dos 3 meses anteriores (referência)
  const last3 = [1, 2, 3].map(i => totals(txsOfKey(monthInfo(off - i).key)));
  const last3WithData = last3.filter(t => t.income || t.expense);
  const avg3Exp = last3WithData.length ? last3WithData.reduce((a, t) => a + t.expense, 0) / last3WithData.length : null;
  const avg3Inc = last3WithData.length ? last3WithData.reduce((a, t) => a + t.income, 0) / last3WithData.length : null;

  // Tendência 6 meses terminando no mês selecionado
  const trend = [];
  for (let i = 5; i >= 0; i--) { const m = monthInfo(off - i); trend.push({ ...m, ...totals(txsOfKey(m.key)) }); }

  // Dias da semana (últimos 90 dias até o fim do mês selecionado ou hoje)
  const end = mi.isCurrent ? new Date() : new Date(mi.y, mi.m, mi.daysInMonth);
  const start = new Date(end); start.setDate(start.getDate() - 89);
  const wdSum = [0, 0, 0, 0, 0, 0, 0], wdCount = [0, 0, 0, 0, 0, 0, 0];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) wdCount[d.getDay()]++;
  const sIso = localDateStr(start), eIso = localDateStr(end);
  state.txs.filter(t => t.type === 'expense' && t.date >= sIso && t.date <= eIso).forEach(t => { wdSum[new Date(t.date + 'T00:00:00').getDay()] += t.amount; });
  const weekday = wdSum.map((s, i) => wdCount[i] ? s / wdCount[i] : 0);

  return { mi, pmi, list, prevList, tot, prevTot, hasData, cut, curCut, prevCut, fixedExp, varExp, pendingFixed, pendingFixedSum,
    dailyVar, projExpense, projReliable, ratio, projRatio, savingsRate, status, statusByProjection, cats, topExpenses,
    avg3Exp, avg3Inc, trend, weekday };
}

function deltaHtml(cur, prev, goodWhenDown = true) {
  if (!prev) return '<span class="delta flat">sem base</span>';
  const d = (cur - prev) / prev;
  if (Math.abs(d) < 0.005) return '<span class="delta flat">= igual</span>';
  const up = d > 0;
  const cls = up ? (goodWhenDown ? 'up-bad' : 'up-good') : (goodWhenDown ? 'down-good' : 'down-bad');
  return `<span class="delta ${cls}">${up ? '▲' : '▼'} ${pct(Math.abs(d))}</span>`;
}

function recommendations(a) {
  const r = [];
  const { tot } = a;
  if (!a.hasData) return [{ t: 'Comece lançando', d: 'Registre receitas e despesas deste mês para gerar análises.' }];
  if (tot.income === 0 && tot.expense > 0) r.push({ t: 'Lance suas receitas', d: 'Há despesas sem nenhuma receita no mês. Sem a renda registrada não dá para medir o quanto está comprometido.', lvl: 'danger' });
  if (a.ratio != null && a.ratio >= 0.9) r.push({ t: 'Corte necessário', d: `${pct(a.ratio)} da renda já está comprometido. Para voltar a 80% seria preciso reduzir ${fmt(tot.expense - tot.income * 0.8)} nas despesas.`, lvl: 'danger' });
  else if (a.projReliable && a.projRatio != null && a.projRatio >= 0.9) r.push({ t: 'Ritmo vai estourar', d: `No ritmo atual, as despesas fecham o mês em ~${fmt(a.projExpense)} (${pct(a.projRatio)} da renda). Segure ${fmt(Math.max(0, a.projExpense - tot.income * 0.8))} até o fim do mês.`, lvl: 'warning' });
  const top = a.cats[0];
  if (top && tot.expense > 0 && top.cur / tot.expense >= 0.3) r.push({ t: `${top.info.label} pesa demais`, d: `É ${pct(top.cur / tot.expense)} das despesas. Reduzir 15% libera ${fmt(top.cur * 0.15)} por mês.`, lvl: 'warning' });
  const jump = a.cats.find(c => c.prev > 0 && c.cur - c.prev > 100 && (c.cur - c.prev) / c.prev > 0.3);
  if (jump) r.push({ t: `${jump.info.label} subiu`, d: `${fmt(jump.cur)} contra ${fmt(jump.prev)} no mês anterior (+${fmt(jump.cur - jump.prev)}).`, lvl: 'warning' });
  if (tot.income > 0 && a.fixedExp / tot.income > 0.5) r.push({ t: 'Fixos altos', d: `Gastos fixos consomem ${pct(a.fixedExp / tot.income)} da renda. Acima de 50%, sobra pouco espaço para poupar. Vale renegociar contratos.`, lvl: 'warning' });
  if (a.savingsRate != null && a.savingsRate >= 0 && a.savingsRate < 0.1 && tot.income > 0) r.push({ t: 'Poupança abaixo de 10%', d: `Para guardar 10% da renda, o saldo do mês precisaria ser ${fmt(tot.income * 0.1)} (hoje: ${fmt(tot.balance)}).` });
  if (a.pendingFixedSum > 0) r.push({ t: 'Fixos ainda não lançados', d: `${a.pendingFixed.length} gasto(s) fixo(s) do mês passado ainda não apareceram (${fmt(a.pendingFixedSum)}). Já estão na projeção.` });
  if (!state.goals.length && a.avg3Exp) r.push({ t: 'Crie a reserva de emergência', d: `Referência: 6 meses do seu gasto médio = ${fmt(a.avg3Exp * 6)}.` });
  const g = goalPlans().find(p => p.remaining > 0 && p.monthly > 0);
  if (g && tot.balance > 0) r.push({ t: `Direcione o saldo para “${g.goal.name}”`, d: `A meta precisa de ${fmt(g.monthly)}/mês até o prazo. O saldo atual do mês é ${fmt(tot.balance)}.`, lvl: 'good' });
  if (!r.length) r.push({ t: 'Mantenha o ritmo', d: 'Nenhum ponto crítico detectado nos lançamentos deste mês.', lvl: 'good' });
  return r;
}

function goalPlans() {
  const today = new Date(todayStr() + 'T00:00:00');
  return state.goals.map(g => {
    const dl = new Date((g.deadline || todayStr()) + 'T00:00:00');
    const days = Math.max(0, Math.ceil((dl - today) / 86400000));
    const months = Math.max(1, days / 30.44);
    const remaining = Math.max(0, g.target - g.current);
    const since = new Date(today); since.setDate(since.getDate() - 90);
    const linked = state.txs.filter(t => t.goalId && t.goalId == g.id && t.type === 'income');
    const pace90 = sum(linked.filter(t => t.date >= localDateStr(since))) / 3;
    const monthsAtPace = pace90 > 0 ? remaining / pace90 : null;
    return { goal: g, days, months, remaining, monthly: remaining / months, linked, pace90, monthsAtPace, ratio: goalRatio(g) };
  });
}

// ══════════════════════════════════════════════════════════════════════
// TOAST
// ══════════════════════════════════════════════════════════════════════
function showToast(msg, icon = '📋') {
  const c = $('toast-container'); if (!c) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(icon)}</span><span>${esc(msg)}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(-8px)'; setTimeout(() => t.remove(), 300); }, 3200);
}

// ══════════════════════════════════════════════════════════════════════
// AUTENTICAÇÃO — "Manter conectado"
// ══════════════════════════════════════════════════════════════════════
function showLoginError(msg) { const el = $('login-error'); el.textContent = msg; el.classList.remove('hidden'); }
function hideLoginError() { $('login-error').classList.add('hidden'); }
function switchLoginTab(tab) {
  hideLoginError();
  const login = tab === 'entrar';
  $('tab-login').classList.toggle('active', login);
  $('tab-register').classList.toggle('active', !login);
  $('form-login').classList.toggle('hidden', !login);
  $('form-register').classList.toggle('hidden', login);
}
function rememberChoice() { const r = $('remember-me') ? $('remember-me').checked : true; localStorage.setItem('cofre-remember', r ? '1' : '0'); return r; }
async function applyPersistence() {
  const P = firebase.auth.Auth.Persistence;
  try { await auth.setPersistence(rememberChoice() ? P.LOCAL : P.SESSION); } catch (e) { console.warn('Persistência:', e); }
}
async function ensureUserDoc(user) {
  if (!user) return;
  try {
    const ref = db.collection('users').doc(user.uid);
    const d = await ref.get();
    if (!d.exists) await ref.set({ name: user.displayName || 'Usuário', email: user.email, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
  } catch (e) { console.warn('users doc:', e); }
}
const AUTH_MSGS = {
  'auth/user-not-found': 'Conta não encontrada. Crie uma conta.', 'auth/wrong-password': 'Senha incorreta.',
  'auth/invalid-email': 'E-mail inválido.', 'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.', 'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.', 'auth/network-request-failed': 'Sem conexão. Verifique a internet.',
};
async function handleLogin() {
  hideLoginError();
  const email = $('login-email').value.trim(), password = $('login-password').value;
  if (!email || !password) { showLoginError('Preencha e-mail e senha.'); return; }
  try {
    await applyPersistence();
    localStorage.setItem('cofre-last-email', email);
    await auth.signInWithEmailAndPassword(email, password);
  } catch (err) { showLoginError(AUTH_MSGS[err.code] || err.message); }
}
async function handleRegister() {
  hideLoginError();
  const name = $('reg-name').value.trim(), email = $('reg-email').value.trim();
  const password = $('reg-password').value, password2 = $('reg-password2').value;
  if (!name || !email || !password) { showLoginError('Preencha todos os campos.'); return; }
  if (password !== password2) { showLoginError('As senhas não coincidem.'); return; }
  if (password.length < 6) { showLoginError('A senha precisa ter pelo menos 6 caracteres.'); return; }
  try {
    await applyPersistence();
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    await cred.user.updateProfile({ displayName: name });
    if (state.user) { state.user.name = name; renderAll(); }
    localStorage.setItem('cofre-last-email', email);
    await ensureUserDoc(cred.user);
  } catch (err) { showLoginError(AUTH_MSGS[err.code] || err.message); }
}
// IMPORTANTE: o popup precisa abrir no MESMO toque do usuário, sem nenhum "await" antes.
// Qualquer espera antes faz o Safari/Chrome do celular bloquear a janela do Google.
// A persistência é aplicada antes (ao carregar a página e ao mudar o checkbox).
function handleGoogleLogin() {
  hideLoginError();
  rememberChoice();
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  auth.signInWithPopup(provider)
    .then(res => ensureUserDoc(res.user))
    .catch(err => {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') return;
      if (err.code === 'auth/popup-blocked') { showLoginError('O navegador bloqueou a janela do Google. Permita pop-ups para este site e toque de novo.'); return; }
      showLoginError('Erro ao entrar com Google: ' + (AUTH_MSGS[err.code] || err.message));
    });
}
async function handleForgotPassword() {
  const email = $('login-email').value.trim();
  if (!email) { showLoginError('Digite seu e-mail acima e toque de novo em "Esqueci a senha".'); return; }
  try { await auth.sendPasswordResetEmail(email); showToast('Enviamos um link de redefinição para o seu e-mail.', '📧'); }
  catch (err) { showLoginError(AUTH_MSGS[err.code] || err.message); }
}
function handleLogout() { if (confirm('Sair da conta neste aparelho?')) { closeProfileModal(); auth.signOut(); } }

document.addEventListener('DOMContentLoaded', () => {
  const r = localStorage.getItem('cofre-remember');
  if ($('remember-me')) $('remember-me').checked = r !== '0';
  applyPersistence(); // já deixa a persistência definida antes de qualquer login
  if ($('remember-me')) $('remember-me').addEventListener('change', applyPersistence);
  const last = localStorage.getItem('cofre-last-email');
  if (last && $('login-email')) $('login-email').value = last;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllSheets(); });
});
auth.getRedirectResult().then(res => res && res.user && ensureUserDoc(res.user)).catch(err => {
  if (err && err.code) showLoginError('Erro ao entrar com Google: ' + (AUTH_MSGS[err.code] || err.message));
});

function hideBoot() { const b = $('boot-screen'); if (b) b.remove(); }

auth.onAuthStateChanged(async (user) => {
  if (user) {
    state.user = { uid: user.uid, name: user.displayName || (user.email || 'Usuário').split('@')[0], email: user.email };
    $('login-screen').classList.add('hidden');
    $('main-app').classList.remove('hidden');
    await loadUserData();
    hideBoot();
    renderAll();
  } else {
    stopUserData();
    state.user = null;
    resetLocalState();
    $('main-app').classList.add('hidden');
    $('login-screen').classList.remove('hidden');
    hideBoot();
  }
});

// ══════════════════════════════════════════════════════════════════════
// FIRESTORE — mesma coleção/documento/formato (userData/{uid})
// ══════════════════════════════════════════════════════════════════════
let dataReady = false;
let unsubUserData = null;

function resetLocalState() {
  state.txs = []; state.goals = []; state.tasks = buildTasks(); state.badges = buildBadges(); state.taskPoints = 0; state.budgets = {}; state.wealth = null;
  state.profile = { dreams: '', debtOld: '', debtNext: '', objectives: '' };
}
function applyUserDoc(doc) {
  if (doc.exists) {
    const data = doc.data();
    state.txs = Array.isArray(data.txs) ? data.txs : [];
    state.goals = Array.isArray(data.goals) ? data.goals : [];
    state.tasks = data.tasks && data.tasks.length ? data.tasks : buildTasks();
    state.badges = data.badges && data.badges.length ? data.badges : buildBadges();
    state.taskPoints = data.taskPoints || 0;
    state.profile = data.profile || { dreams: '', debtOld: '', debtNext: '', objectives: '' };
    state.budgets = data.budgets && typeof data.budgets === 'object' && !Array.isArray(data.budgets) ? data.budgets : {};
    state.wealth = data.wealth && typeof data.wealth === 'object' && !Array.isArray(data.wealth) ? data.wealth : null;
  } else resetLocalState();
}
function showDataError(show) {
  let el = $('data-error-banner');
  if (!show) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement('div');
  el.id = 'data-error-banner';
  el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#b3261e;color:#fff;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;font-size:14px;text-align:center;';
  el.innerHTML = 'Não foi possível carregar seus dados. Nada será gravado para não apagar o histórico. <button style="margin-left:8px;padding:4px 10px;border-radius:6px;border:0;cursor:pointer" onclick="location.reload()">Tentar de novo</button>';
  document.body.appendChild(el);
}
function loadUserData() {
  if (!state.user) return Promise.resolve();
  const uid = state.user.uid;
  if (unsubUserData) unsubUserData();
  dataReady = false;
  return new Promise((resolve) => {
    let first = true;
    unsubUserData = db.collection('userData').doc(uid).onSnapshot((doc) => {
      if (!doc.metadata.hasPendingWrites) {
        applyUserDoc(doc); dataReady = true; showDataError(false);
        if (!first) renderAll();
      }
      if (first) { first = false; resolve(); }
    }, (err) => {
      console.error('Error loading data:', err);
      dataReady = false; resetLocalState(); showDataError(true);
      if (first) { first = false; resolve(); }
    });
  });
}
function stopUserData() { if (unsubUserData) { unsubUserData(); unsubUserData = null; } dataReady = false; }
function canWrite() {
  if (dataReady) return true;
  showToast('Seus dados ainda não carregaram. Nada foi alterado.', '⚠️');
  return false;
}
async function saveUserData() {
  if (!state.user || !dataReady) return false;
  try {
    await db.collection('userData').doc(state.user.uid).set({
      txs: state.txs, goals: state.goals, tasks: state.tasks, badges: state.badges,
      taskPoints: state.taskPoints, profile: state.profile, budgets: state.budgets || {}, wealth: state.wealth || null,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return true;
  } catch (err) {
    console.error('Error saving data:', err);
    showToast('Erro ao salvar na nuvem. Verifique a conexão e tente de novo.', '⚠️');
    return false;
  }
}

// ══════════════════════════════════════════════════════════════════════
// NAVEGAÇÃO
// ══════════════════════════════════════════════════════════════════════
function navigateTo(page) {
  closeAllSheets();
  state.currentPage = page;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  const inBar = ['dashboard', 'extract', 'quest'].includes(page);
  $$('.bn-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page || (!inBar && b.dataset.page === 'more')));
  renderPage(page);
  window.scrollTo({ top: 0 });
}
function shiftMonth(dir) {
  state.monthOffset = dir === 0 ? 0 : state.monthOffset + dir;
  renderAll();
}
function toggleSidebar() {
  const s = $('sidebar'); s.classList.toggle('collapsed');
  localStorage.setItem('cofre-sidebar', s.classList.contains('collapsed') ? 'collapsed' : 'open');
}
function openExtract(opts = {}) {
  state.filters = { type: opts.type || 'all', cat: opts.cat || 'all', month: opts.month ? monthInfo(state.monthOffset).key : (opts.monthKey || 'all'), q: '' };
  if ($('filter-q')) $('filter-q').value = '';
  navigateTo('extract');
}

// ══════════════════════════════════════════════════════════════════════
// SHEETS (detalhes ao tocar em qualquer card)
// ══════════════════════════════════════════════════════════════════════
function openOverlay(id) { document.body.classList.add('modal-open'); $(id).classList.add('active'); }
function closeOverlay(id) { $(id).classList.remove('active'); if (!document.querySelector('.sheet-overlay.active')) document.body.classList.remove('modal-open'); }
function openSheet(title, html) { $('sheet-title').textContent = title; $('sheet-body').innerHTML = html; $('sheet-body').scrollTop = 0; openOverlay('sheet'); }
function closeSheet() { closeOverlay('sheet'); }
function closeAllSheets() { $$('.sheet-overlay.active').forEach(o => o.classList.remove('active')); document.body.classList.remove('modal-open'); }

const sec = (tag, label, body) => `<div class="an-sec"><h4><i class="t-${tag}">${tag === 'fato' ? 'FATO' : tag === 'calc' ? 'CÁLCULO' : tag === 'rec' ? 'RECOMENDAÇÃO' : 'LEITURA'}</i>${label}</h4>${body}</div>`;
const kv = (k, v, cls = '') => `<div class="kv"><span>${k}</span><b class="${cls}">${v}</b></div>`;
const alertBox = (lvl, title, text, onclick = '') => `<${onclick ? 'button' : 'div'} class="alert ${lvl || 'info'}" ${onclick ? `onclick="${onclick}"` : ''}><span class="alert-ico">${lvl === 'danger' ? '⚠' : lvl === 'warning' ? '△' : lvl === 'good' ? '✓' : 'ℹ'}</span><span><b>${esc(title)}</b>${esc(text)}</span></${onclick ? 'button' : 'div'}>`;

function statusMessage(a) {
  const { tot } = a;
  if (a.status === 'neutral') return 'Ainda não há lançamentos neste mês.';
  if (tot.income === 0) return `Há ${fmt(tot.expense)} em despesas e nenhuma receita registrada no mês.`;
  const base = `Você já comprometeu ${pct(a.ratio)} da renda do mês.`;
  if (a.statusByProjection) return base + ` O status considera a projeção: no ritmo atual, o mês fecha em ${pct(a.projRatio)}.`;
  if (a.status === 'healthy') return base + ' Sobra margem para poupar e investir.';
  if (a.status === 'warning') return base + ' Pouca margem: qualquer imprevisto zera o saldo.';
  return base + ' As despesas estão no limite ou acima da renda.';
}

function openHealthSheet(off = 0) {
  const a = analyze(off);
  const { tot } = a;
  const level = a.status;
  const sRatio = a.projReliable && a.projRatio != null ? Math.max(a.ratio ?? 0, a.projRatio) : a.ratio;
  let html = `<div class="status-big ${level}"><span class="dot"></span><div><b>${STATUS_TXT[level]} · ${esc(a.mi.label)}</b><p>${esc(statusMessage(a))}</p></div></div>`;
  html += sec('fato', 'O que foi lançado', kv('Receitas', fmt(tot.income), 'c-green') + kv('Despesas', fmt(tot.expense), 'c-red') + kv('Saldo', fmt(tot.balance), tot.balance >= 0 ? 'c-green' : 'c-red') + kv('Lançamentos', a.list.length));
  let calc = kv('Comprometido da renda', pct(a.ratio)) + kv('Taxa de poupança', pct(a.savingsRate));
  if (a.mi.isCurrent) {
    calc += kv('Gasto variável médio/dia', fmt(a.dailyVar));
    calc += kv('Projeção de despesas no mês', a.projReliable ? fmt(a.projExpense) : fmt(a.projExpense) + ' *');
    calc += kv(`Mesmo período do mês anterior (dias 1–${a.cut})`, fmt(a.prevCut.expense));
  } else if (a.avg3Exp != null) calc += kv('Média de despesas (3 meses antes)', fmt(a.avg3Exp));
  html += sec('calc', 'Indicadores', calc + (a.mi.isCurrent && !a.projReliable ? '<p class="note">* Projeção ainda instável: menos de 7 dias de mês. Não entra no status.</p>' : ''));
  const on = (l) => level === l ? 'on' : '';
  html += sec('leitura', 'Como o status é definido', `<div class="scale"><div class="s1 ${on('healthy')}">Saudável<br>&lt; 70%</div><div class="s2 ${on('warning')}">Atenção<br>70–90%</div><div class="s3 ${on('critical')}">Crítico<br>≥ 90%</div></div>
    <p class="note">Percentual de despesas sobre receitas do mês${a.mi.isCurrent ? ', usando o maior entre o realizado e o projetado (a partir do 7º dia)' : ''}. Valor considerado: <b>${pct(sRatio)}</b>.</p>`);
  html += sec('rec', 'O que fazer', recommendations(a).slice(0, 3).map(r => alertBox(r.lvl || 'info', r.t, ' ' + r.d)).join(''));
  html += `<div class="btn-row"><button class="btn btn-ghost" onclick="navigateTo('analytics')">Ver análises completas</button></div>
    <p class="note">Baseado apenas no que foi lançado no app. Lançamentos esquecidos distorcem o resultado.</p>`;
  openSheet('Saúde financeira', html);
}

function openStreakSheet() {
  const s = getStreak(state.txs);
  const today = state.txs.some(t => t.date === todayStr());
  openSheet('Sequência de dias', sec('fato', 'Sua sequência', kv('Dias seguidos com lançamento', s) + kv('Lançou hoje?', today ? 'Sim' : 'Ainda não', today ? 'c-green' : 'c-gold')) +
    '<p class="note">Conta dias consecutivos com pelo menos um lançamento. Se você ainda não lançou hoje, a sequência de ontem continua valendo até o fim do dia.</p>' +
    `<div class="btn-row"><button class="btn btn-primary" onclick="closeSheet();openTxModal()">Lançar agora</button></div>`);
}

function openCategorySheet() {
  const a = analyze();
  if (!a.cats.length) { openSheet('Categorias', '<div class="empty"><div class="ico">📊</div>Sem despesas neste mês.</div>'); return; }
  const total = a.tot.expense || 1;
  const rows = a.cats.map(c => `<button class="cat-row" onclick="openExtract({month:true,type:'expense',cat:'${c.id}'})">
      <span class="cat-ico" style="${catBg(c.info)}">${c.info.em}</span>
      <span class="cat-main"><span class="cat-top"><span>${esc(c.info.label)}</span><span>${pct(c.cur / total)}</span></span><span class="bar"><i style="width:${Math.round(c.cur / total * 100)}%;background:${c.info.color}"></i></span></span>
      <span class="cat-val">${fmt(c.cur)}<small>${deltaHtml(c.cur, c.prev)}</small></span></button>`).join('');
  openSheet(`Categorias · ${a.mi.label}`, sec('fato', 'Despesas por categoria (toque para ver lançamentos)', rows) +
    '<p class="note">Variação comparada ao mês anterior inteiro.</p>');
}

function weeksOf(a) {
  const w = [0, 0, 0, 0, 0].map((_, i) => ({ n: i + 1, inc: 0, exp: 0, from: i * 7 + 1, to: Math.min((i + 1) * 7, a.mi.daysInMonth) }));
  a.list.forEach(t => { const i = Math.min(4, Math.floor((dayOf(t) - 1) / 7)); if (t.type === 'income') w[i].inc += t.amount; else w[i].exp += t.amount; });
  return w.filter(x => x.from <= a.mi.daysInMonth);
}
function openWeeklySheet() {
  const a = analyze();
  const rows = weeksOf(a).map(w => `<div class="compare-row"><span>Sem ${w.n} <span class="muted">(${w.from}–${w.to})</span></span><span class="mono c-green">${fmt(w.inc)}</span><span class="mono c-red">${fmt(w.exp)}</span></div>`).join('');
  openSheet(`Semanas · ${a.mi.label}`, sec('fato', 'Entradas e saídas por semana', rows) + kv('Total', `${fmt(a.tot.income)} / ${fmt(a.tot.expense)}`));
}

function openKpiSheet(kind) {
  const a = analyze(), { tot } = a;
  if (kind === 'savings') {
    openSheet('Taxa de poupança', sec('calc', 'Fórmula', kv('Receitas', fmt(tot.income)) + kv('− Despesas', fmt(tot.expense)) + kv('= Saldo', fmt(tot.balance)) + kv('Saldo ÷ Receitas', pct(a.savingsRate, 1))) +
      sec('leitura', 'Referência', '<p class="note">Acima de 20%: forte. Entre 10% e 20%: razoável. Abaixo de 10%: frágil. Negativo: está consumindo patrimônio ou crédito.</p>'));
  } else if (kind === 'projection') {
    let body = kv('Despesas lançadas até hoje', fmt(tot.expense)) + kv('Variável médio por dia', fmt(a.dailyVar)) + kv('Dias restantes', a.mi.daysInMonth - a.mi.daysElapsed) + kv('Fixos do mês passado ainda não lançados', fmt(a.pendingFixedSum)) + kv('= Projeção', fmt(a.projExpense), 'c-gold');
    if (tot.income) body += kv('Projeção ÷ renda', pct(a.projRatio));
    let html = sec('calc', 'Como estimo o fechamento do mês', body);
    if (a.pendingFixed.length) html += sec('fato', 'Fixos pendentes (baseado no mês anterior)', a.pendingFixed.map(t => kv(esc(t.desc), fmt(t.amount))).join(''));
    html += `<p class="note">Estimativa, não fato. ${a.projReliable ? '' : 'Com menos de 7 dias de mês ela oscila bastante.'}</p>`;
    openSheet('Projeção do mês', html);
  } else if (kind === 'daily') {
    openSheet('Gasto médio por dia', sec('calc', 'Cálculo', kv('Despesas do mês', fmt(tot.expense)) + kv('Dias considerados', a.mi.daysElapsed || a.mi.daysInMonth) + kv('Média por dia', fmt(tot.expense / Math.max(1, a.mi.daysElapsed || a.mi.daysInMonth)))));
  }
}

function openCompareSheet() {
  const a = analyze();
  const range = a.mi.isCurrent ? `dias 1 a ${a.cut}` : 'mês inteiro';
  openSheet('Comparação justa', sec('leitura', 'Por que “justa”', `<p class="note">No mês em andamento, comparar com o mês anterior inteiro distorce tudo. Aqui comparo o <b>mesmo intervalo de dias</b> (${range}) nos dois meses.</p>`) +
    sec('fato', `${a.mi.label} × ${a.pmi.label} (${range})`,
      `<div class="compare-row"><span></span><span class="muted">${a.mi.short}</span><span class="muted">${a.pmi.short}</span></div>
       <div class="compare-row"><span>Receitas</span><span class="mono">${fmt(a.curCut.income)}</span><span class="mono">${fmt(a.prevCut.income)}</span></div>
       <div class="compare-row"><span>Despesas</span><span class="mono">${fmt(a.curCut.expense)}</span><span class="mono">${fmt(a.prevCut.expense)}</span></div>
       <div class="compare-row"><span>Saldo</span><span class="mono">${fmt(a.curCut.balance)}</span><span class="mono">${fmt(a.prevCut.balance)}</span></div>`) +
    (a.avg3Exp != null ? sec('calc', 'Referência de médio prazo', kv('Média mensal de despesas (3 meses anteriores)', fmt(a.avg3Exp)) + kv('Média mensal de receitas (3 meses anteriores)', fmt(a.avg3Inc))) : ''));
}
function openTrendSheet() {
  const a = analyze();
  const rows = a.trend.map(m => `<div class="compare-row"><span>${m.short}/${String(m.y).slice(2)}</span><span class="mono c-green">${fmtK(m.income)}</span><span class="mono ${m.balance >= 0 ? '' : 'c-red'}">${fmtK(m.balance)}</span></div>`).join('');
  openSheet('Últimos 6 meses', sec('fato', 'Receitas e saldo por mês', `<div class="compare-row"><span></span><span class="muted">Receitas</span><span class="muted">Saldo</span></div>` + rows) +
    sec('calc', 'Resumo', kv('Saldo acumulado no período', fmt(a.trend.reduce((s, m) => s + m.balance, 0))) + kv('Meses positivos', a.trend.filter(m => m.balance > 0).length + ' de 6')));
}
function openFixedSheet() {
  const a = analyze();
  const fixed = a.list.filter(t => t.type === 'expense' && t.recurring);
  openSheet('Fixo × variável', sec('fato', a.mi.label, kv('Fixos', fmt(a.fixedExp), 'c-blue') + kv('Variáveis', fmt(a.varExp), 'c-gold')) +
    sec('calc', 'Peso na renda', kv('Fixos ÷ renda', pct(a.tot.income ? a.fixedExp / a.tot.income : null)) + kv('Variáveis ÷ renda', pct(a.tot.income ? a.varExp / a.tot.income : null))) +
    (fixed.length ? sec('fato', 'Gastos fixos do mês', fixed.map(txItemHtml).join('')) : '') +
    '<p class="note">Marque “Gasto fixo” ao lançar contas que se repetem (aluguel, internet, assinaturas) para esta análise ficar precisa.</p>');
}
function openWeekdaySheet() {
  const a = analyze();
  const max = Math.max(...a.weekday, 1);
  const rows = a.weekday.map((v, i) => `<div class="compare-row"><span>${WEEKDAYS[i]}</span><span class="bar" style="width:120px"><i style="width:${Math.round(v / max * 100)}%"></i></span><span class="mono">${fmt(v)}</span></div>`).join('');
  const top = a.weekday.indexOf(Math.max(...a.weekday));
  openSheet('Gastos por dia da semana', sec('calc', 'Média de despesa por dia (últimos 90 dias)', rows) +
    (a.weekday[top] > 0 ? sec('leitura', 'Padrão', `<p class="note"><b>${WEEKDAYS[top]}</b> é o dia mais caro. Isso é uma correlação no seu histórico, não uma causa: vale observar o que costuma acontecer nesse dia.</p>`) : ''));
}

function openMoreSheet() {
  openSheet('Mais', `<div class="more-grid">
    <button onclick="navigateTo('rota')"><i>◆</i>A meta<small>Rota e patrimônio</small></button>
    <button onclick="navigateTo('analytics')"><i>◎</i>Análises<small>Gráficos e recomendações</small></button>
    <button onclick="closeSheet();openBudgetSheet()"><i>🛡</i>Limites<small>Escudo por categoria</small></button>
    <button onclick="navigateTo('monthly')"><i>◷</i>Mensal<small>Fixos e variáveis</small></button>
    <button onclick="navigateTo('goals')"><i>◉</i>Metas<small>${state.goals.length} meta(s)</small></button>
    <button onclick="navigateTo('insights')"><i>✦</i>Insights<small>Leitura automática</small></button>
    <button onclick="navigateTo('tasks')"><i>⬡</i>Tarefas<small>${state.tasks.filter(t => !t.done).length} pendente(s)</small></button>
    <button onclick="navigateTo('score')"><i>◆</i>Score<small>${calcScore(state.txs, state.goals, state.taskPoints)} pts</small></button>
    <button onclick="closeSheet();openProfileModal()"><i>⚙</i>Perfil<small>Dados, tema, conta</small></button></div>`);
}

function openInstallSheet() {
  closeProfileModal();
  openSheet('Instalar na tela inicial', sec('leitura', 'Por que instalar', '<p class="note">Abre como app, em tela cheia, e o login fica salvo no aparelho. Evite abrir o link por dentro do WhatsApp ou Instagram: esses navegadores internos apagam a sessão.</p>') +
    sec('fato', 'iPhone (Safari)', '<p class="note">Toque em <b>Compartilhar</b> (quadrado com seta) → <b>Adicionar à Tela de Início</b>. Na primeira vez, entre com “Manter conectado” marcado.</p>') +
    sec('fato', 'Android (Chrome)', '<p class="note">Toque no menu <b>⋮</b> → <b>Instalar app</b> (ou “Adicionar à tela inicial”).</p>'));
}

// ══════════════════════════════════════════════════════════════════════
// TAREFAS & CONQUISTAS (mesma regra da versão anterior)
// ══════════════════════════════════════════════════════════════════════
function checkAndCompleteTasks() {
  const streak = getStreak(state.txs);
  const tot = totals(getMonthTx(state.txs, 0));
  const today = todayStr();
  const todayTxs = state.txs.filter(t => t.date === today);
  const yd = new Date(); yd.setDate(yd.getDate() - 1);
  const ydStr = localDateStr(yd);
  const ydExp = sum(state.txs.filter(t => t.date === ydStr && t.type === 'expense'));
  const tdExp = sum(todayTxs.filter(t => t.type === 'expense'));
  const checks = {
    daily: todayTxs.length > 0, streak3: streak >= 3, streak7: streak >= 7,
    lessYest: ydExp > 0 && tdExp < ydExp,
    zeroDay: todayTxs.filter(t => t.type === 'expense').length === 0 && todayTxs.length > 0,
    ctrl80: tot.income > 0 && (tot.expense / tot.income) < 0.8,
    posMth: tot.balance > 0, hasGoal: state.goals.length > 0, goal50: state.goals.some(g => goalRatio(g) >= 0.5),
  };
  let added = 0;
  state.tasks = state.tasks.map(t => {
    if (!t.done && checks[t.type]) { added += t.reward; showToast(`+${t.reward} pts — "${t.title}" concluída!`, '🏆'); return { ...t, done: true }; }
    return t;
  });
  state.taskPoints += added;
}
function checkBadges() {
  const streak = getStreak(state.txs);
  const tot = totals(getMonthTx(state.txs, 0));
  const conds = {
    b1: state.txs.length >= 1, b2: streak >= 7, b3: tot.balance > 0, b4: state.goals.some(g => g.current >= g.target && g.target > 0),
    b5: tot.income > 0 && (tot.expense / tot.income) < 0.7,
    b6: [0, 1, 2].filter(i => totals(getMonthTx(state.txs, -i)).balance > 0).length >= 3,
  };
  state.badges = state.badges.map(b => {
    if (!b.unlocked && conds[b.id]) { showToast(`Conquista desbloqueada: ${b.name}!`, '🏅'); return { ...b, unlocked: true }; }
    return b;
  });
}

// ══════════════════════════════════════════════════════════════════════
// LANÇAMENTOS (criar, editar, excluir)
// ══════════════════════════════════════════════════════════════════════
let txType = 'expense', txCat = '', editingTxId = null;

function fillGoalSelect(selected = '') {
  $('tx-goal-id').innerHTML = '<option value="">Nenhuma</option>' + state.goals.map(g => `<option value="${g.id}" ${String(g.id) === String(selected) ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
}
function openTxModal(tx = null, opts = {}) {
  closeSheet();
  editingTxId = tx && !opts.duplicate ? tx.id : null;
  txType = tx ? tx.type : 'expense';
  txCat = tx ? tx.cat : '';
  $('tx-modal-title').textContent = editingTxId ? 'Editar lançamento' : (opts.duplicate ? 'Duplicar lançamento' : 'Novo lançamento');
  $('tx-save-btn').textContent = editingTxId ? 'Salvar alterações' : 'Confirmar lançamento';
  $('tx-amount').value = tx ? String(tx.amount).replace('.', ',') : '';
  $('tx-desc').value = tx ? (tx.desc || '') : '';
  $('tx-date').value = tx && !opts.duplicate ? tx.date : todayStr();
  $('tx-recurring').checked = tx ? !!tx.recurring : false;
  fillGoalSelect(tx ? tx.goalId : '');
  updateTxTypeUI(); renderTxCats();
  openOverlay('tx-modal');
  if (!tx) setTimeout(() => $('tx-amount').focus(), 250);
}
function closeTxModal() { closeOverlay('tx-modal'); editingTxId = null; }
function setTxType(type) { txType = type; txCat = ''; updateTxTypeUI(); renderTxCats(); }
function updateTxTypeUI() {
  $('tx-type-income').className = 'seg-btn' + (txType === 'income' ? ' active inc' : '');
  $('tx-type-expense').className = 'seg-btn' + (txType === 'expense' ? ' active exp' : '');
  $('tx-goal-field').style.display = txType === 'income' && state.goals.length ? '' : 'none';
}
function renderTxCats() {
  $('tx-cat-grid').innerHTML = CATEGORIES[txType].map(c =>
    `<button type="button" class="cat-tag ${txCat === c.id ? 'active' : ''}" onclick="selectTxCat('${c.id}')"><span class="cat-emoji">${c.em}</span>${esc(c.label)}</button>`).join('');
}
function selectTxCat(id) { txCat = id; renderTxCats(); }

function goalApply(goalId, amount, sign) {
  if (!goalId) return;
  state.goals = state.goals.map(g => g.id == goalId ? { ...g, current: Math.max(0, round2(g.current + sign * amount)) } : g);
}

async function saveTx() {
  if (!canWrite()) return;
  const amount = parseMoney($('tx-amount').value);
  const descRaw = $('tx-desc').value.trim();
  const date = $('tx-date').value;
  const recurring = $('tx-recurring').checked;
  const goalId = txType === 'income' ? $('tx-goal-id').value : '';
  if (!amount || !isFinite(amount) || amount <= 0) { alert('Digite um valor válido.'); return; }
  if (!txCat) { alert('Selecione uma categoria.'); return; }
  if (!date) { alert('Selecione uma data.'); return; }
  const desc = descRaw || catInfo(txCat).label;
  const amt = round2(amount);

  if (editingTxId) {
    const old = state.txs.find(t => t.id === editingTxId);
    if (!old) { closeTxModal(); return; }
    if (old.goalId && old.type === 'income') goalApply(old.goalId, old.amount, -1);
    const upd = { ...old, type: txType, amount: amt, desc, cat: txCat, date, recurring, goalId };
    state.txs = state.txs.map(t => t.id === editingTxId ? upd : t);
    if (goalId) goalApply(goalId, amt, +1);
    showToast('Lançamento atualizado.', '✏️');
  } else {
    state.txs.unshift({ id: Date.now(), type: txType, amount: amt, desc, cat: txCat, date, recurring, goalId });
    if (goalId) { goalApply(goalId, amt, +1); showToast('Valor aplicado à meta vinculada.', '🎯'); }
    showToast(txType === 'income' ? `Receita de ${fmt(amt)} registrada!` : `Despesa de ${fmt(amt)} registrada!`, txType === 'income' ? '💚' : '📋');
  }
  checkAndCompleteTasks(); checkBadges();
  saveUserData();
  closeTxModal();
  renderAll();
}

async function deleteTx(id) {
  if (!canWrite()) return;
  const tx = state.txs.find(t => t.id === id);
  if (!tx) return;
  const linked = tx.goalId && tx.type === 'income' && state.goals.some(g => g.id == tx.goalId);
  if (!confirm(linked ? 'Excluir este lançamento? O valor também será retirado da meta vinculada.' : 'Excluir este lançamento?')) return;
  state.txs = state.txs.filter(t => t.id !== id);
  if (linked) goalApply(tx.goalId, tx.amount, -1);
  checkAndCompleteTasks(); checkBadges();
  saveUserData();
  closeSheet();
  showToast('Lançamento excluído.', '🗑️');
  renderAll();
}

function openTxSheet(id) {
  const tx = state.txs.find(t => t.id === id); if (!tx) return;
  const c = catInfo(tx.cat);
  const goal = tx.goalId ? state.goals.find(g => g.id == tx.goalId) : null;
  const sameCat = state.txs.filter(t => t.cat === tx.cat && t.type === tx.type && (t.date || '').slice(0, 7) === tx.date.slice(0, 7));
  openSheet('Lançamento', `<div class="status-big neutral" style="color:var(--text)"><span class="cat-ico" style="${catBg(c)};width:44px;height:44px;font-size:1.3rem">${c.em}</span>
      <div><b>${esc(tx.desc)}</b><p class="mono ${tx.type === 'income' ? 'c-green' : ''}" style="font-size:1.3rem">${tx.type === 'income' ? '+' : '−'} ${fmt(tx.amount)}</p></div></div>` +
    sec('fato', 'Detalhes', kv('Tipo', tx.type === 'income' ? 'Receita' : 'Despesa') + kv('Categoria', esc(c.label)) + kv('Data', dateLabel(tx.date, { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' })) +
      kv('Gasto fixo', tx.recurring ? 'Sim' : 'Não') + (goal ? kv('Meta vinculada', esc(goal.name)) : '')) +
    sec('calc', 'Contexto', kv(`Total em ${esc(c.label)} no mês`, fmt(sum(sameCat))) + kv('Peso deste lançamento', pct(sum(sameCat) ? tx.amount / sum(sameCat) : null))) +
    `<div class="btn-row"><button class="btn btn-ghost" onclick='openTxModal(state.txs.find(t=>t.id===${tx.id}))'>✏️ Editar</button>
     <button class="btn btn-ghost" onclick='openTxModal(state.txs.find(t=>t.id===${tx.id}),{duplicate:true})'>⧉ Duplicar</button></div>
     <div class="btn-row"><button class="btn btn-danger" onclick="deleteTx(${tx.id})">Excluir</button></div>`);
}

// ══════════════════════════════════════════════════════════════════════
// METAS
// ══════════════════════════════════════════════════════════════════════
function openGoalModal() {
  closeSheet();
  ['goal-name', 'goal-target', 'goal-current', 'goal-deadline'].forEach(id => $(id).value = '');
  openOverlay('goal-modal');
}
function closeGoalModal() { closeOverlay('goal-modal'); }
async function saveGoal() {
  if (!canWrite()) return;
  const name = $('goal-name').value.trim();
  const target = parseMoney($('goal-target').value) || 0;
  const current = parseMoney($('goal-current').value) || 0;
  const deadline = $('goal-deadline').value;
  if (!name || !target || !deadline) { alert('Preencha nome, valor e prazo.'); return; }
  if (target <= 0 || current < 0) { alert('Os valores devem ser positivos.'); return; }
  state.goals.push({ id: Date.now(), name, target: round2(target), current: round2(current), deadline });
  checkAndCompleteTasks(); checkBadges();
  saveUserData();
  closeGoalModal();
  showToast(`Meta "${name}" criada!`, '🎯');
  renderAll();
}
async function deleteGoal(id) {
  if (!canWrite()) return;
  if (!confirm('Excluir esta meta? Os lançamentos vinculados continuam no extrato.')) return;
  state.goals = state.goals.filter(g => g.id !== id);
  saveUserData(); closeSheet(); renderAll();
}
async function adjustGoal(id) {
  if (!canWrite()) return;
  const v = parseMoney($('goal-adjust').value);
  if (!v || !isFinite(v)) { alert('Digite um valor (negativo para retirar).'); return; }
  goalApply(id, v, +1);
  checkAndCompleteTasks(); checkBadges();
  saveUserData(); renderAll(); openGoalSheet(id);
  showToast('Meta atualizada.', '🎯');
}
function openGoalSheet(id) {
  const p = goalPlans().find(x => x.goal.id === id); if (!p) return;
  const g = p.goal;
  const barCls = p.ratio >= 0.8 ? '' : p.ratio >= 0.5 ? 'warn' : 'bad';
  let html = `<div class="goal-top"><div><div class="goal-name">${esc(g.name)}</div><div class="goal-amounts">${fmt(g.current)} de ${fmt(g.target)}</div></div><div class="goal-pct">${pct(Math.min(1, p.ratio))}</div></div>
    <div class="bar ${barCls}" style="margin-bottom:16px"><i style="width:${Math.min(100, Math.round(p.ratio * 100))}%"></i></div>`;
  html += sec('fato', 'Situação', kv('Falta', fmt(p.remaining)) + kv('Prazo', dateLabel(g.deadline, { day: '2-digit', month: 'short', year: 'numeric' })) + kv('Dias restantes', p.days));
  html += sec('calc', 'Plano', kv('Precisa guardar por mês', p.remaining ? fmt(p.monthly) : 'Concluída', 'c-gold') +
    kv('Ritmo atual (receitas vinculadas, 90 dias)', p.pace90 ? fmt(p.pace90) + '/mês' : 'sem aportes vinculados') +
    (p.monthsAtPace != null && p.remaining ? kv('No ritmo atual, conclui em', `${Math.ceil(p.monthsAtPace)} mês(es)`, p.monthsAtPace > p.months ? 'c-red' : 'c-green') : ''));
  if (p.remaining && p.pace90 && p.monthsAtPace > p.months) html += alertBox('warning', 'Ritmo insuficiente', ` Faltam ${fmt(p.monthly - p.pace90)}/mês para cumprir o prazo.`);
  html += `<div class="section-label">Ajustar valor guardado</div><div class="field-row"><label class="field"><span>Valor (use − para retirar)</span><input id="goal-adjust" type="text" inputmode="decimal" placeholder="0,00" /></label></div>
    <div class="btn-row"><button class="btn btn-primary" onclick="adjustGoal(${g.id})">Aplicar</button></div>
    <p class="note">Dica: ao lançar uma receita, vincule-a à meta e o valor entra aqui automaticamente.</p>`;
  if (p.linked.length) html += sec('fato', 'Receitas vinculadas', p.linked.slice(0, 10).map(txItemHtml).join(''));
  html += `<div class="btn-row"><button class="btn btn-danger" onclick="deleteGoal(${g.id})">Excluir meta</button></div>`;
  openSheet('Meta', html);
}

// ══════════════════════════════════════════════════════════════════════
// PERFIL & CONFIGURAÇÕES
// ══════════════════════════════════════════════════════════════════════
function initials(name) { return (name || '?').split(/\s+/).filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?'; }
function openProfileModal() {
  closeSheet();
  $('prof-dreams').value = state.profile.dreams || '';
  $('prof-debt-old').value = state.profile.debtOld || '';
  $('prof-debt-next').value = state.profile.debtNext || '';
  $('prof-objectives').value = state.profile.objectives || '';
  $('profile-name').textContent = state.user?.name || '—';
  $('profile-email').textContent = state.user?.email || '—';
  $('profile-avatar').textContent = initials(state.user?.name);
  updateThemeUI();
  openOverlay('profile-modal');
}
function closeProfileModal() { closeOverlay('profile-modal'); }
async function saveProfile() {
  if (!canWrite()) return;
  state.profile = { dreams: $('prof-dreams').value.trim(), debtOld: $('prof-debt-old').value.trim(), debtNext: $('prof-debt-next').value.trim(), objectives: $('prof-objectives').value.trim() };
  saveUserData();
  showToast('Perfil atualizado!', '✨');
  closeProfileModal(); renderAll();
}
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.body.classList.toggle('light-mode', state.theme === 'light');
  localStorage.setItem('cofre-theme', state.theme);
  updateThemeUI(); renderAll();
}
function updateThemeUI() {
  const light = state.theme === 'light';
  $('theme-label').textContent = light ? 'Modo escuro' : 'Modo claro';
  $('theme-icon').textContent = light ? '🌙' : '☀️';
}
async function handleChangePassword() {
  if (!state.user?.email) return;
  try { await auth.sendPasswordResetEmail(state.user.email); showToast('E-mail de redefinição enviado.', '📧'); }
  catch (err) { alert('Erro ao enviar e-mail: ' + err.message); }
}

// ══════════════════════════════════════════════════════════════════════
// RENDER — COMPONENTES
// ══════════════════════════════════════════════════════════════════════
function txItemHtml(tx) {
  const c = catInfo(tx.cat);
  return `<button class="tx-item" onclick="openTxSheet(${Number(tx.id)})">
    <span class="tx-icon" style="${catBg(c)}">${c.em}</span>
    <span class="tx-info"><span class="tx-desc">${esc(tx.desc)}</span><span class="tx-cat">${esc(c.label)}${tx.recurring ? ' · Fixo' : ''}${tx.goalId ? ' · 🎯' : ''}</span></span>
    <span class="tx-amount ${tx.type}">${tx.type === 'income' ? '+' : '−'} ${fmt(tx.amount)}<small>${dateLabel(tx.date)}</small></span></button>`;
}
const emptyHtml = (ico, txt) => `<div class="empty"><div class="ico">${ico}</div>${txt}</div>`;
function kpiHtml(label, value, note, onclick, valueCls = '', right = '') {
  return `<button class="kpi" onclick="${onclick}"><span class="kpi-label"><span>${label}</span>${right}</span><span class="kpi-value ${valueCls}" style="display:block">${value}</span><span class="kpi-note" style="display:block">${note}</span></button>`;
}
function catRowsHtml(a, limit = 5) {
  const total = a.tot.expense || 1;
  const B = state.budgets || {};
  if (!a.cats.filter(c => c.cur > 0).length) return emptyHtml('📊', 'Sem despesas neste mês.');
  return a.cats.filter(c => c.cur > 0).slice(0, limit).map(c => {
    const lim = Number(B[c.id]) || 0;
    const p = lim ? c.cur / lim : c.cur / total;
    const color = lim ? (p >= 1 ? 'var(--red)' : p >= 0.8 ? 'var(--gold)' : c.info.color) : c.info.color;
    const right = lim ? `<span class="${p >= 1 ? 'c-red' : p >= 0.8 ? 'c-gold' : ''}">${pct(p)} do limite</span>` : `<span>${pct(c.cur / total)}</span>`;
    return `<button class="cat-row" onclick="event.stopPropagation();openExtract({month:true,type:'expense',cat:'${c.id}'})">
    <span class="cat-ico" style="${catBg(c.info)}">${c.info.em}</span>
    <span class="cat-main"><span class="cat-top"><span>${esc(c.info.label)}</span>${right}</span><span class="bar"><i style="width:${Math.min(100, Math.round(p * 100))}%;background:${color}"></i></span></span>
    <span class="cat-val">${fmtK(c.cur)}<small>${lim ? 'de ' + fmtK(lim) : deltaHtml(c.cur, c.prev)}</small></span></button>`;
  }).join('');
}

// ══════════════════════════════════════════════════════════════════════
// RENDER — INÍCIO
// ══════════════════════════════════════════════════════════════════════
function renderHealthPill(a0) {
  const a = a0 || analyze(0);
  const el = $('health-pill');
  el.className = 'health-pill ' + a.status;
  $('health-label').textContent = STATUS_TXT[a.status] + (a.status !== 'neutral' && a.ratio != null ? ` · ${pct(a.ratio)}` : '');
}

function renderDashboard() {
  const a = analyze(), { tot, mi } = a;
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  $('dash-greeting').textContent = `${hello}, ${(state.user?.name || '').split(' ')[0]}`;
  $('dash-subtitle').textContent = mi.isCurrent ? `Dia ${mi.daysElapsed} de ${mi.daysInMonth}` : 'Mês ' + (mi.isFuture ? 'futuro' : 'encerrado');
  $('dash-month-label').textContent = mi.label;

  const used = a.ratio != null ? Math.min(1, a.ratio) : 0;
  const barCls = a.ratio == null ? 'blue' : a.ratio < 0.7 ? '' : a.ratio < 0.9 ? 'warn' : 'bad';
  const hero = $('dash-hero');
  hero.className = 'hero card-click' + (tot.balance < 0 ? ' neg' : '');
  hero.innerHTML = `<span class="hero-label"><span>Saldo de ${esc(mi.short)}</span><span>extrato ›</span></span>
    <span class="hero-value" style="display:block;color:${tot.balance < 0 ? 'var(--red)' : 'var(--text)'}">${fmt(tot.balance)}</span>
    <span class="hero-meta"><span>Entrou <b class="c-green">${fmt(tot.income)}</b></span><span>Saiu <b class="c-red">${fmt(tot.expense)}</b></span></span>
    <span class="bar ${barCls}" style="display:block"><i style="width:${Math.round(used * 100)}%"></i></span>
    <span class="hero-meta" style="margin-top:6px"><span>${a.ratio != null ? pct(a.ratio) + ' da renda comprometido' : 'Sem receita lançada'}</span></span>`;

  let kpis = kpiHtml('Receitas', fmt(tot.income), mi.isCurrent ? `vs dias 1–${a.cut} de ${a.pmi.short}` : `vs ${a.pmi.short}`, "openExtract({month:true,type:'income'})", 'c-green', deltaHtml(a.curCut.income, a.prevCut.income, false));
  kpis += kpiHtml('Despesas', fmt(tot.expense), mi.isCurrent ? `vs dias 1–${a.cut} de ${a.pmi.short}` : `vs ${a.pmi.short}`, "openExtract({month:true,type:'expense'})", 'c-red', deltaHtml(a.curCut.expense, a.prevCut.expense, true));
  kpis += kpiHtml('Poupança', pct(a.savingsRate), 'do que entrou ficou', "openKpiSheet('savings')", a.savingsRate == null ? '' : a.savingsRate >= 0.2 ? 'c-green' : a.savingsRate >= 0 ? 'c-gold' : 'c-red');
  kpis += mi.isCurrent
    ? kpiHtml('Projeção do mês', fmt(a.projExpense), a.projReliable ? 'despesas estimadas' : 'estimativa inicial', "openKpiSheet('projection')", a.projRatio != null && a.projRatio >= 0.9 ? 'c-red' : 'c-gold')
    : kpiHtml('Média por dia', fmt(tot.expense / Math.max(1, mi.daysInMonth)), 'de despesa', "openKpiSheet('daily')");
  $('dash-kpis').innerHTML = kpis;

  // Alertas clicáveis
  let al = '';
  if (mi.isCurrent && state.txs.length && !state.txs.some(t => t.date === todayStr())) al += alertBox('warning', 'Nada lançado hoje', ' Mantenha a sequência de dias.', 'openTxModal()');
  if (mi.isCurrent && a.pendingFixedSum > 0) al += alertBox('info', `${a.pendingFixed.length} fixo(s) ainda não lançado(s)`, ` ${fmt(a.pendingFixedSum)} com base no mês passado.`, "openKpiSheet('projection')");
  if (a.status === 'critical') al += alertBox('danger', 'Saúde crítica', ' Toque para ver a análise e o que fazer.', 'openHealthSheet(state.monthOffset)');
  $('dash-alerts').innerHTML = al;

  $('dash-cats').innerHTML = catRowsHtml(a, 4);

  const w = weeksOf(a);
  renderChart('chart-dash-weekly', 'bar', {
    labels: w.map(x => 'Sem ' + x.n),
    datasets: [
      { label: 'Receitas', data: w.map(x => x.inc), backgroundColor: cssVar('--green'), borderRadius: 6, maxBarThickness: 22 },
      { label: 'Despesas', data: w.map(x => x.exp), backgroundColor: cssVar('--red'), borderRadius: 6, maxBarThickness: 22 },
    ]
  });

  const recent = [...state.txs].sort((x, y) => (y.date || '').localeCompare(x.date || '') || y.id - x.id).slice(0, 6);
  $('dash-recent-tx').innerHTML = recent.length ? recent.map(txItemHtml).join('') : emptyHtml('📋', 'Nenhum lançamento ainda.<br>Toque em + para começar.');
}

// ══════════════════════════════════════════════════════════════════════
// RENDER — EXTRATO
// ══════════════════════════════════════════════════════════════════════
function renderExtract() {
  const f = state.filters;
  if (document.activeElement !== $('filter-q')) $('filter-q').value = f.q || '';
  f.q = $('filter-q').value.trim();
  // opções
  const months = [...new Set(state.txs.map(t => (t.date || '').slice(0, 7)))].filter(Boolean).sort().reverse();
  if (f.month !== 'all' && !months.includes(f.month)) months.unshift(f.month);
  $('filter-month').innerHTML = '<option value="all">Todos os meses</option>' + months.map(k => `<option value="${k}">${MONTH_SHORT[+k.slice(5) - 1]}/${k.slice(0, 4)}</option>`).join('');
  $('filter-cat').innerHTML = '<option value="all">Categorias</option>' + [...CATEGORIES.expense, ...CATEGORIES.income].map(c => `<option value="${c.id}">${c.em} ${esc(c.label)}</option>`).join('');
  $('filter-type').value = f.type; $('filter-cat').value = f.cat; $('filter-month').value = f.month;
  ['filter-type', 'filter-cat', 'filter-month'].forEach(id => $(id).onchange = () => { f.type = $('filter-type').value; f.cat = $('filter-cat').value; f.month = $('filter-month').value; renderExtract(); });

  const q = f.q.toLowerCase();
  let list = state.txs.filter(t => (f.type === 'all' || t.type === f.type) && (f.cat === 'all' || t.cat === f.cat) &&
    (f.month === 'all' || (t.date || '').startsWith(f.month)) && (!q || String(t.desc || '').toLowerCase().includes(q) || catInfo(t.cat).label.toLowerCase().includes(q)));
  list = [...list].sort((x, y) => (y.date || '').localeCompare(x.date || '') || y.id - x.id);

  const tt = totals(list);
  $('extract-summary').innerHTML = `${list.length} lançamento(s) · <span class="c-green">${fmt(tt.income)}</span> · <span class="c-red">${fmt(tt.expense)}</span>`;
  const chips = [];
  if (f.type !== 'all') chips.push(['type', f.type === 'income' ? 'Receitas' : 'Despesas']);
  if (f.cat !== 'all') chips.push(['cat', catInfo(f.cat).label]);
  if (f.month !== 'all') chips.push(['month', `${MONTH_SHORT[+f.month.slice(5) - 1]}/${f.month.slice(0, 4)}`]);
  $('filter-chips').innerHTML = chips.map(([k, l]) => `<button class="chip-x" onclick="clearFilter('${k}')">${esc(l)} ✕</button>`).join('');

  if (!list.length) { $('extract-list').innerHTML = emptyHtml('🔎', 'Nenhum lançamento com esses filtros.'); return; }
  const groups = {};
  list.forEach(t => (groups[t.date] = groups[t.date] || []).push(t));
  $('extract-list').innerHTML = Object.entries(groups).map(([d, items]) => {
    const net = totals(items).balance;
    return `<div class="day-head"><span>${dateLabel(d, { weekday: 'short', day: '2-digit', month: 'short' })}</span><b class="${net >= 0 ? 'c-green' : 'c-red'}">${net >= 0 ? '+' : '−'} ${fmt(Math.abs(net))}</b></div><div class="extract-group">${items.map(txItemHtml).join('')}</div>`;
  }).join('');
}
function clearFilter(k) { state.filters[k] = 'all'; renderExtract(); }

// ══════════════════════════════════════════════════════════════════════
// RENDER — ANÁLISES
// ══════════════════════════════════════════════════════════════════════
function renderAnalytics() {
  const a = analyze(), { tot, mi } = a;
  $('an-month-label').textContent = mi.label;
  $('an-sub').textContent = a.hasData ? `${a.list.length} lançamentos em ${mi.label}` : 'Sem lançamentos neste mês';

  let k = kpiHtml('Comprometido', pct(a.ratio), 'despesas ÷ receitas', 'openHealthSheet(state.monthOffset)', a.status === 'healthy' ? 'c-green' : a.status === 'warning' ? 'c-gold' : a.status === 'critical' ? 'c-red' : '');
  k += kpiHtml('Poupança', pct(a.savingsRate), fmt(tot.balance), "openKpiSheet('savings')");
  k += kpiHtml('Fixos', fmt(a.fixedExp), tot.income ? pct(a.fixedExp / tot.income) + ' da renda' : '—', 'openFixedSheet()', 'c-blue');
  k += mi.isCurrent ? kpiHtml('Projeção', fmt(a.projExpense), a.projReliable ? 'despesas no mês' : 'estimativa inicial', "openKpiSheet('projection')", 'c-gold')
    : kpiHtml('vs média 3m', a.avg3Exp != null ? fmt(tot.expense - a.avg3Exp) : '—', 'despesas acima/abaixo', 'openCompareSheet()', a.avg3Exp != null && tot.expense > a.avg3Exp ? 'c-red' : 'c-green');
  $('an-kpis').innerHTML = k;

  const range = mi.isCurrent ? `dias 1–${a.cut}` : 'mês inteiro';
  $('an-compare').innerHTML = `<div class="compare-row"><span class="muted">${range}</span><span class="muted">${mi.short}</span><span class="muted">${a.pmi.short}</span></div>
    <div class="compare-row"><span>Receitas ${deltaHtml(a.curCut.income, a.prevCut.income, false)}</span><span class="mono">${fmtK(a.curCut.income)}</span><span class="mono">${fmtK(a.prevCut.income)}</span></div>
    <div class="compare-row"><span>Despesas ${deltaHtml(a.curCut.expense, a.prevCut.expense)}</span><span class="mono">${fmtK(a.curCut.expense)}</span><span class="mono">${fmtK(a.prevCut.expense)}</span></div>
    <div class="compare-row"><span>Saldo</span><span class="mono ${a.curCut.balance < 0 ? 'c-red' : ''}">${fmtK(a.curCut.balance)}</span><span class="mono ${a.prevCut.balance < 0 ? 'c-red' : ''}">${fmtK(a.prevCut.balance)}</span></div>`;

  const cats = a.cats.filter(c => c.cur > 0);
  renderChart('chart-cat-doughnut', 'doughnut', {
    labels: cats.length ? cats.map(c => c.info.label) : ['Sem dados'],
    datasets: [{ data: cats.length ? cats.map(c => c.cur) : [1], backgroundColor: cats.length ? cats.map(c => c.info.color) : [cssVar('--line-2')], borderWidth: 0, hoverOffset: 6 }]
  }, { cutout: '68%', plugins: { legend: { display: false }, tooltip: { enabled: cats.length > 0, callbacks: { label: (c) => ` ${c.label}: ${fmt(c.raw)}` } } } });
  const ct = tot.expense || 1;
  $('chart-cat-legend').innerHTML = cats.length ? cats.slice(0, 6).map(c => `<span><i style="background:${c.info.color}"></i>${esc(c.info.label)} ${pct(c.cur / ct)}</span>`).join('') : '<span>Sem despesas</span>';

  renderChart('chart-income-expense', 'bar', {
    labels: a.trend.map(m => m.short),
    datasets: [
      { label: 'Receitas', data: a.trend.map(m => Math.round(m.income)), backgroundColor: cssVar('--green'), borderRadius: 5, maxBarThickness: 18 },
      { label: 'Despesas', data: a.trend.map(m => Math.round(m.expense)), backgroundColor: cssVar('--red'), borderRadius: 5, maxBarThickness: 18 },
      { type: 'line', label: 'Saldo', data: a.trend.map(m => Math.round(m.balance)), borderColor: cssVar('--gold'), backgroundColor: cssVar('--gold'), tension: .35, pointRadius: 3, borderWidth: 2 },
    ]
  });

  const fx = a.fixedExp, vr = a.varExp, all = fx + vr || 1;
  $('an-fixed').innerHTML = tot.expense ? `<div class="bar blue" style="height:12px"><i style="width:${Math.round(fx / all * 100)}%"></i></div>
    ${kv('<span class="c-blue">●</span> Fixos', fmt(fx) + ' · ' + pct(fx / all))}${kv('<span class="c-gold">●</span> Variáveis', fmt(vr) + ' · ' + pct(vr / all))}` : emptyHtml('📊', 'Sem despesas.');

  renderChart('chart-weekday', 'bar', {
    labels: WEEKDAYS,
    datasets: [{ data: a.weekday.map(v => Math.round(v)), backgroundColor: a.weekday.map(v => v === Math.max(...a.weekday) && v > 0 ? cssVar('--red') : cssVar('--blue')), borderRadius: 5, maxBarThickness: 22 }]
  });

  $('an-top').innerHTML = a.topExpenses.length ? a.topExpenses.map(txItemHtml).join('') : emptyHtml('🧾', 'Sem despesas.');
  $('an-recs').innerHTML = recommendations(a).map(r => alertBox(r.lvl || 'info', r.t, ' ' + r.d)).join('');
}

// ══════════════════════════════════════════════════════════════════════
// RENDER — MENSAL, METAS, INSIGHTS, TAREFAS, SCORE
// ══════════════════════════════════════════════════════════════════════
function renderMonthly() {
  const a = analyze(), { mi } = a;
  $('monthly-month-label').textContent = mi.label;
  const fixed = a.list.filter(t => t.recurring && t.type === 'expense');
  const variable = a.list.filter(t => !t.recurring && t.type === 'expense');
  const maxV = Math.max(...a.cats.map(c => Math.max(c.cur, c.prev)), 1);
  $('monthly-compare').innerHTML = a.cats.length ? a.cats.map(c => {
    const diff = c.cur - c.prev;
    return `<button class="cat-row" onclick="openExtract({month:true,type:'expense',cat:'${c.id}'})"><span class="cat-ico" style="${catBg(c.info)}">${c.info.em}</span>
      <span class="cat-main"><span class="cat-top"><span>${esc(c.info.label)}</span><span>${a.pmi.short}: ${fmtK(c.prev)}</span></span>
      <span class="bar" style="display:block"><i style="width:${Math.round(c.cur / maxV * 100)}%;background:${c.info.color}"></i></span>
      <span class="bar" style="display:block;margin-top:3px;height:4px"><i style="width:${Math.round(c.prev / maxV * 100)}%;background:var(--dim-2)"></i></span></span>
      <span class="cat-val">${fmtK(c.cur)}<small class="${diff > 0 ? 'c-red' : 'c-green'}">${c.prev ? (diff > 0 ? '▲ ' : '▼ ') + fmtK(Math.abs(diff)) : 'novo'}</small></span></button>`;
  }).join('') : emptyHtml('📊', 'Sem dados para comparar.');
  $('monthly-fixed-total').textContent = fmt(sum(fixed));
  $('monthly-fixed-list').innerHTML = fixed.length ? fixed.map(txItemHtml).join('') : emptyHtml('📌', 'Nenhum gasto fixo neste mês.');
  $('monthly-var-total').textContent = fmt(sum(variable));
  $('monthly-var-list').innerHTML = variable.length ? variable.map(txItemHtml).join('') : emptyHtml('🧾', 'Nenhum gasto variável neste mês.');
}

function renderGoals() {
  const plans = goalPlans();
  if (!plans.length) { $('goals-list').innerHTML = emptyHtml('🎯', 'Nenhuma meta criada.<br>Toque em “+ Nova meta”.'); return; }
  $('goals-list').innerHTML = plans.map(p => {
    const g = p.goal, r = Math.min(1, p.ratio);
    const cls = p.ratio >= 0.8 ? '' : p.ratio >= 0.5 ? 'warn' : 'bad';
    return `<button class="goal-card" onclick="openGoalSheet(${Number(g.id)})">
      <span class="goal-top"><span><span class="goal-name" style="display:block">${esc(g.name)}</span><span class="goal-amounts">${fmt(g.current)} de ${fmt(g.target)}</span></span><span class="goal-pct">${pct(r)}</span></span>
      <span class="bar ${cls}" style="display:block"><i style="width:${Math.round(r * 100)}%"></i></span>
      <span class="goal-foot"><span>${p.remaining ? `Guardar ${fmt(p.monthly)}/mês` : '✓ Concluída'}</span><span>${p.days} dias · ${dateLabel(g.deadline, { month: 'short', year: '2-digit' })}</span></span>
      ${p.days < 30 && p.ratio < 0.8 && p.remaining ? `<span class="alert warning" style="margin:10px 0 0">△ ${p.days} dias restantes e faltam ${fmt(p.remaining)}.</span>` : ''}</button>`;
  }).join('');
}

function renderInsights() {
  const a = analyze(0);
  if (!state.txs.length) { $('insights-list').innerHTML = emptyHtml('✦', 'Adicione lançamentos para receber insights.'); return; }
  let html = `<button class="status-big ${a.status} card-click" onclick="openHealthSheet()"><span class="dot"></span><div><b>${STATUS_TXT[a.status]}</b><p>${esc(statusMessage(a))}</p></div></button>`;
  html += recommendations(a).map(r => alertBox(r.lvl || 'info', r.t, ' ' + r.d)).join('');
  const streak = getStreak(state.txs);
  if (streak >= 3) html += alertBox('good', `Sequência de ${streak} dias`, ' Você está lançando com consistência.', 'openStreakSheet()');
  if (state.profile.dreams) html += alertBox('info', 'Foco no sonho', ` Cada real poupado aproxima de: ${state.profile.dreams}.`);
  if (state.profile.debtOld) html += alertBox('warning', 'Dívidas antigas registradas', ` ${state.profile.debtOld}. Quitar as de juros mais altos primeiro costuma dar o maior retorno.`, 'openProfileModal()');
  if (state.profile.debtNext) html += alertBox('info', 'Compromissos futuros', ` ${state.profile.debtNext}. Reserve o valor antes que vença.`, 'openProfileModal()');
  $('insights-list').innerHTML = html;
}

function renderTasks() {
  const groups = {};
  state.tasks.forEach(t => (groups[t.group] = groups[t.group] || []).push(t));
  $('tasks-list').innerHTML = Object.entries(groups).map(([g, list]) => `<div class="task-group">${esc(g)}</div>` + list.map(t =>
    `<button class="task-item" onclick="openTaskSheet(${t.id})"><span class="task-check ${t.done ? 'done' : ''}">${t.done ? '✓' : ''}</span><span class="task-title ${t.done ? 'done' : ''}">${esc(t.title)}</span><span class="task-reward">+${t.reward}</span></button>`).join('')).join('');
  $('badges-grid').innerHTML = state.badges.map(b => `<button class="badge-card ${b.unlocked ? 'unlocked' : ''}" onclick="openBadgeSheet('${b.id}')"><div class="badge-icon">${b.icon}</div><div class="badge-name">${esc(b.name)}</div></button>`).join('');
}
function openTaskSheet(id) {
  const t = state.tasks.find(x => x.id === id); if (!t) return;
  openSheet('Tarefa', sec('fato', esc(t.title), kv('Recompensa', `+${t.reward} pts`) + kv('Situação', t.done ? 'Concluída' : 'Pendente', t.done ? 'c-green' : 'c-gold')) +
    sec('leitura', 'Como completar', `<p class="note">${esc(TASK_HELP[t.type] || '')} A tarefa é verificada sempre que você salva um lançamento ou meta.</p>`));
}
function openBadgeSheet(id) {
  const b = state.badges.find(x => x.id === id); if (!b) return;
  openSheet('Conquista', `<div class="empty"><div class="ico" style="font-size:3rem">${b.icon}</div><b>${esc(b.name)}</b><p class="muted">${esc(b.desc)}</p><p class="${b.unlocked ? 'c-green' : 'muted'}" style="margin-top:8px">${b.unlocked ? '✓ Desbloqueada' : 'Ainda bloqueada'}</p></div>`);
}

function renderScore() {
  const score = calcScore(state.txs, state.goals, state.taskPoints);
  const { ctrl, cons, gp } = scoreParts(state.txs, state.goals);
  const lv = getLevel(score);
  $('score-number').textContent = score;
  $('score-lv-icon').textContent = lv.icon;
  $('score-lv-name').textContent = lv.name;
  $('score-parts').innerHTML = kpiHtml('Consistência', cons + '%', 'peso 35%', "openScoreSheet('cons')") + kpiHtml('Controle', ctrl + '%', 'peso 40%', "openScoreSheet('ctrl')") + kpiHtml('Metas', gp + '%', 'peso 25%', "openScoreSheet('gp')");
  renderChart('chart-score-ring', 'doughnut', {
    datasets: [{ data: [score, 1000 - score], backgroundColor: [cssVar('--green'), cssVar('--line')], borderWidth: 0, circumference: 270, rotation: 225 }]
  }, { responsive: false, maintainAspectRatio: false, cutout: '82%', plugins: { legend: { display: false }, tooltip: { enabled: false } } });
}
function openScoreSheet(kind) {
  const { ctrl, cons, gp } = scoreParts(state.txs, state.goals);
  const txt = {
    cons: ['Consistência', `${cons}%`, `Cada lançamento soma 4 pontos, até 100%. Você tem ${state.txs.length} lançamento(s).`],
    ctrl: ['Controle', `${ctrl}%`, 'Baseado em despesas ÷ receitas do mês atual. Gastar até ~33% da renda dá 100%; gastar tudo dá 0%.'],
    gp: ['Metas', `${gp}%`, state.goals.length ? 'Média do progresso de todas as metas.' : 'Sem metas cadastradas: vale 50% por padrão.'],
  }[kind];
  openSheet(txt[0], sec('calc', 'Valor atual', kv(txt[0], txt[1])) + sec('leitura', 'Como é calculado', `<p class="note">${txt[2]}</p>`) +
    sec('leitura', 'Score total', `<p class="note">(Controle×40% + Consistência×35% + Metas×25%) × 10 + pontos de tarefas (${state.taskPoints}), limitado a 1000.</p>`));
}

// ══════════════════════════════════════════════════════════════════════
// GRÁFICOS
// ══════════════════════════════════════════════════════════════════════
function renderChart(canvasId, type, data, extraOpts = {}) {
  if (typeof Chart === 'undefined') return;
  if (charts[canvasId]) charts[canvasId].destroy();
  const canvas = $(canvasId);
  if (!canvas || !canvas.offsetParent) { delete charts[canvasId]; return; }
  const grid = cssVar('--line'), tick = cssVar('--dim');
  const defaults = {
    responsive: true, maintainAspectRatio: false, animation: { duration: 300 },
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${c.dataset.label ? c.dataset.label + ': ' : ''}${fmt(c.raw)}` } } },
    scales: type !== 'doughnut' ? {
      x: { grid: { display: false }, ticks: { color: tick, font: { size: 11, family: 'Manrope' } } },
      y: { grid: { color: grid }, border: { display: false }, ticks: { color: tick, font: { size: 10 }, callback: (v) => fmtK(v), maxTicksLimit: 5 } },
    } : undefined,
  };
  const opts = { ...defaults, ...extraOpts };
  if (extraOpts.plugins) opts.plugins = { ...defaults.plugins, ...extraOpts.plugins };
  charts[canvasId] = new Chart(canvas, { type, data, options: opts });
}

// ══════════════════════════════════════════════════════════════════════
// RENDER GERAL
// ══════════════════════════════════════════════════════════════════════
function renderAll() {
  if (!state.user) return;
  $('topbar-score-val').textContent = calcScore(state.txs, state.goals, state.taskPoints);
  const streak = getStreak(state.txs);
  $('streak-val').textContent = streak;
  $('streak-badge').style.opacity = streak ? 1 : .5;
  $('user-avatar').textContent = initials(state.user.name);
  const pending = state.tasks.filter(t => !t.done).length;
  $('tasks-badge').textContent = pending;
  $('tasks-badge').classList.toggle('hidden', !pending);
  renderHealthPill();
  renderPage(state.currentPage);
}
function renderPage(page) {
  try {
    switch (page) {
      case 'dashboard': renderDashboard(); break;
      case 'extract': renderExtract(); break;
      case 'analytics': renderAnalytics(); break;
      case 'monthly': renderMonthly(); break;
      case 'goals': renderGoals(); break;
      case 'insights': renderInsights(); break;
      case 'tasks': renderTasks(); break;
      case 'score': renderScore(); break;
    }
  } catch (e) { console.error('Render', page, e); }
}
let resizeT; window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => renderPage(state.currentPage), 200); });

// ══════════════════════════════════════════════════════════════════════
// EXPORTAÇÃO (somente leitura)
// ══════════════════════════════════════════════════════════════════════
function downloadFile(content, name, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportJSON() {
  if (!canWrite()) return;
  const payload = { app: 'Cofre.AI', exportedAt: new Date().toISOString(), user: { email: state.user.email, name: state.user.name },
    data: { txs: state.txs, goals: state.goals, tasks: state.tasks, badges: state.badges, taskPoints: state.taskPoints, profile: state.profile, budgets: state.budgets, wealth: state.wealth } };
  downloadFile(JSON.stringify(payload, null, 2), `cofre-backup-${todayStr()}.json`, 'application/json');
  showToast('Backup exportado!', '⬇️');
}
function exportCSV() {
  if (!canWrite()) return;
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const goalName = (id) => (state.goals.find(g => g.id == id) || {}).name || '';
  const rows = [['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor', 'Fixo', 'Meta'].map(q).join(';')];
  [...state.txs].sort((a, b) => (a.date || '').localeCompare(b.date || '')).forEach(t => {
    const v = (t.type === 'expense' ? -t.amount : t.amount).toFixed(2).replace('.', ',');
    rows.push([t.date, t.type === 'income' ? 'Receita' : 'Despesa', catInfo(t.cat).label, t.desc, v, t.recurring ? 'Sim' : 'Não', goalName(t.goalId)].map(q).join(';'));
  });
  downloadFile('﻿' + rows.join('\r\n'), `cofre-extrato-${todayStr()}.csv`, 'text/csv;charset=utf-8');
  showToast('Extrato exportado para Excel!', '📊');
}
