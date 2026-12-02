/* ===================================================================
   COFRE.AI — Inteligência Financeira Premium
   Pure Vanilla JS + Firebase (Auth + Firestore)
   =================================================================== */

// ══════════════════════════════════════════════════════════════════════
// 🔥 FIREBASE CONFIG — Substitua com suas credenciais do Firebase
// ══════════════════════════════════════════════════════════════════════
const firebaseConfig = {
  apiKey: "AIzaSyB2X-I4kHw__UQOl-LOAXpzw23atbNgb-Y",
  authDomain: "otimizaai-b0ed2.firebaseapp.com",
  projectId: "otimizaai-b0ed2",
  storageBucket: "otimizaai-b0ed2.firebasestorage.app",
  messagingSenderId: "246317740572",
  appId: "1:246317740572:web:a6e7c5c250a1af5e09a5d9",
  measurementId: "G-3S726SMEEB"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// ══════════════════════════════════════════════════════════════════════
// CONSTANTS
// ══════════════════════════════════════════════════════════════════════
const MONTH_NAMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MONTH_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

const CATEGORIES = {
  income: [
    { id: 'salary', label: 'Salário', em: '💰', cls: 'background:rgba(0,208,132,0.1)' },
    { id: 'freelance', label: 'Freela', em: '💼', cls: 'background:rgba(76,139,245,0.1)' },
    { id: 'invest', label: 'Invest.', em: '📈', cls: 'background:rgba(76,139,245,0.1)' },
    { id: 'extra', label: 'Extra', em: '🎁', cls: 'background:rgba(138,143,154,0.15)' },
  ],
  expense: [
    { id: 'food', label: 'Alimentação', em: '🍽️', cls: 'background:rgba(245,158,11,0.1)' },
    { id: 'market', label: 'Mercado', em: '🛒', cls: 'background:rgba(245,158,11,0.1)' },
    { id: 'transport', label: 'Transporte', em: '🚗', cls: 'background:rgba(76,139,245,0.1)' },
    { id: 'housing', label: 'Moradia', em: '🏠', cls: 'background:rgba(155,109,255,0.1)' },
    { id: 'health', label: 'Saúde', em: '💊', cls: 'background:rgba(0,208,132,0.1)' },
    { id: 'leisure', label: 'Lazer', em: '🎮', cls: 'background:rgba(255,107,107,0.1)' },
    { id: 'edu', label: 'Educação', em: '📚', cls: 'background:rgba(155,109,255,0.1)' },
    { id: 'taxi', label: 'Operação Táxi', em: '🚕', cls: 'background:rgba(232,184,75,0.15)' },
    { id: 'other', label: 'Outros', em: '📦', cls: 'background:rgba(138,143,154,0.15)' },
  ],
};

const LEVELS = [
  { min: 0, max: 199, name: 'Iniciante', icon: '🌱', desc: 'Você está começando! Registre transações diariamente.' },
  { min: 200, max: 499, name: 'Controlador', icon: '📊', desc: 'Bom começo! Continue monitorando seus gastos.' },
  { min: 500, max: 799, name: 'Estratégico', icon: '⚡', desc: 'Você domina suas finanças. Foco nas metas agora!' },
  { min: 800, max: 1000, name: 'Mestre Financeiro', icon: '🏆', desc: 'Excelência financeira! Você é um exemplo a seguir.' },
];

const CHART_COLORS = ['#f5c542', '#4c8bf5', '#9b6dff', '#00d084', '#ff6b6b', '#00b8d9', '#ff7043', '#8a8f9a'];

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
// APP STATE
// ══════════════════════════════════════════════════════════════════════
let state = {
  user: null,
  txs: [],
  goals: [],
  tasks: buildTasks(),
  badges: buildBadges(),
  taskPoints: 0,
  currentPage: 'dashboard',
  dashOffset: 0,
  monthlyOffset: 0,
  profile: {
    dreams: '',
    debtOld: '',
    debtNext: '',
    objectives: ''
  },
  theme: 'dark'
};

// Carregar tema do localStorage imediatamente
(function() {
  const savedTheme = localStorage.getItem('cofre-theme') || 'dark';
  document.body.classList.toggle('light-mode', savedTheme === 'light');
  state.theme = savedTheme;
})();

// Chart instances
let charts = {};

// ══════════════════════════════════════════════════════════════════════
// UTILITIES
// ══════════════════════════════════════════════════════════════════════
const fmt = (v) => 'R$ ' + (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Data LOCAL (toISOString usa UTC: em Noronha, após 22h, "hoje" virava amanhã)
const localDateStr = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const todayStr = () => localDateStr();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (id) => document.getElementById(id);
const $$ = (sel) => document.querySelectorAll(sel);

function catInfo(id) {
  const all = [...CATEGORIES.income, ...CATEGORIES.expense];
  return all.find(c => c.id === id) || { em: '📦', label: 'Outros', cls: 'background:rgba(138,143,154,0.15)' };
}

function getLevel(score) {
  return LEVELS.find(l => score >= l.min && score <= l.max) || LEVELS[0];
}

function getMonthTx(txs, offset) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offset);
  return txs.filter(t => {
    const td = new Date(t.date + 'T00:00:00');
    return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth();
  });
}

function totals(list) {
  const income = list.filter(t => t.type === 'income').reduce((a, b) => a + b.amount, 0);
  const expense = list.filter(t => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
  return { income, expense, balance: income - expense };
}

function getStreak(txs) {
  if (!txs.length) return 0;
  const days = new Set(txs.map(t => t.date));
  let streak = 0;
  const d = new Date();
  while (true) {
    const s = localDateStr(d);
    if (days.has(s)) { streak++; d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

const goalRatio = (g) => (g.target > 0 ? g.current / g.target : 0);

function scoreParts(txs, goals) {
  const tot = totals(getMonthTx(txs, 0));
  const pct = tot.income > 0 ? tot.expense / tot.income : 1;
  const ctrl = Math.round(Math.max(0, Math.min(100, (1 - pct) * 150)));
  const cons = Math.min(100, txs.length * 4);
  const gp = goals.length > 0 ? Math.round(goals.reduce((a, g) => a + Math.min(1, goalRatio(g)), 0) / goals.length * 100) : 50;
  return { ctrl, cons, gp };
}

function calcScore(txs, goals, taskPoints) {
  if (!txs.length) return 0;
  const { ctrl, cons, gp } = scoreParts(txs, goals);
  const base = Math.round((ctrl * 0.4 + cons * 0.35 + gp * 0.25) * 10);
  return Math.min(1000, base + taskPoints);
}

// ══════════════════════════════════════════════════════════════════════
// TOAST NOTIFICATIONS
// ══════════════════════════════════════════════════════════════════════
function showToast(msg, icon = '📋') {
  const container = $('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span class="toast-icon">${esc(icon)}</span><span>${esc(msg)}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100%)'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// ══════════════════════════════════════════════════════════════════════
// FIREBASE AUTH
// ══════════════════════════════════════════════════════════════════════
function showLoginError(msg) {
  const el = $('login-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideLoginError() {
  $('login-error').classList.add('hidden');
}

function switchLoginTab(tab) {
  hideLoginError();
  if (tab === 'entrar') {
    $('tab-login').classList.add('active');
    $('tab-register').classList.remove('active');
    $('form-login').classList.remove('hidden');
    $('form-register').classList.add('hidden');
  } else {
    $('tab-login').classList.remove('active');
    $('tab-register').classList.add('active');
    $('form-login').classList.add('hidden');
    $('form-register').classList.remove('hidden');
  }
}

async function handleLogin() {
  hideLoginError();
  const email = $('login-email').value.trim();
  const password = $('login-password').value;

  if (!email || !password) { showLoginError('Preencha e-mail e senha.'); return; }

  try {
    await auth.signInWithEmailAndPassword(email, password);
  } catch (err) {
    const msgs = {
      'auth/user-not-found': 'Conta não encontrada. Crie uma conta.',
      'auth/wrong-password': 'Senha incorreta.',
      'auth/invalid-email': 'E-mail inválido.',
      'auth/invalid-credential': 'Credenciais inválidas. Verifique e-mail e senha.',
      'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.',
    };
    showLoginError(msgs[err.code] || err.message);
  }
}

async function handleRegister() {
  hideLoginError();
  const name = $('reg-name').value.trim();
  const email = $('reg-email').value.trim();
  const password = $('reg-password').value;
  const password2 = $('reg-password2').value;

  if (!name || !email || !password) { showLoginError('Preencha todos os campos.'); return; }
  if (password !== password2) { showLoginError('As senhas não coincidem.'); return; }
  if (password.length < 6) { showLoginError('A senha precisa ter pelo menos 6 caracteres.'); return; }

  try {
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    await cred.user.updateProfile({ displayName: name });
    // Save user profile in Firestore
    await db.collection('users').doc(cred.user.uid).set({
      name: name,
      email: email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (err) {
    const msgs = {
      'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
      'auth/invalid-email': 'E-mail inválido.',
      'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    };
    showLoginError(msgs[err.code] || err.message);
  }
}

async function handleGoogleLogin() {
  hideLoginError();
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    // Forçar seleção de conta para evitar login automático indesejado
    provider.setCustomParameters({ prompt: 'select_account' });
    
    const result = await auth.signInWithPopup(provider);
    const user = result.user;
    
    // Salvar/atualizar perfil do usuário no Firestore
    const userDoc = await db.collection('users').doc(user.uid).get();
    if (!userDoc.exists) {
      await db.collection('users').doc(user.uid).set({
        name: user.displayName || 'Usuário',
        email: user.email,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    showToast(`Bem-vindo, ${user.displayName}!`, '👋');
  } catch (err) {
    console.error('Erro Google Login:', err);
    if (err.code !== 'auth/popup-closed-by-user') {
      showLoginError('Erro ao entrar com Google: ' + err.message);
    }
  }
}

function handleLogout() {
  auth.signOut();
}

// Enter key handlers
document.addEventListener('DOMContentLoaded', () => {
  $('login-password').addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });
  $('reg-password2').addEventListener('keydown', e => { if (e.key === 'Enter') handleRegister(); });
});

// ══════════════════════════════════════════════════════════════════════
// FIREBASE AUTH STATE LISTENER
// ══════════════════════════════════════════════════════════════════════
auth.onAuthStateChanged(async (user) => {
  if (user) {
    state.user = {
      uid: user.uid,
      name: user.displayName || 'Usuário',
      email: user.email,
    };
    $('login-screen').style.display = 'none';
    $('main-app').classList.add('active');
    await loadUserData();
    renderAll();
  } else {
    stopUserData();
    state.user = null;
    resetLocalState();
    $('login-screen').style.display = 'flex';
    $('main-app').classList.remove('active');
  }
});

// ══════════════════════════════════════════════════════════════════════
// FIRESTORE DATA — mesma coleção/documento/formato de antes (userData/{uid})
// ══════════════════════════════════════════════════════════════════════
// dataReady só fica true quando o documento foi lido com sucesso.
// Sem isso, uma falha de rede na leitura deixava o estado vazio e o próximo
// lançamento SOBRESCREVIA todo o histórico na nuvem.
let dataReady = false;
let unsubUserData = null;

function resetLocalState() {
  state.txs = [];
  state.goals = [];
  state.tasks = buildTasks();
  state.badges = buildBadges();
  state.taskPoints = 0;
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
  } else {
    resetLocalState();
  }
}

function showDataError(show) {
  let el = document.getElementById('data-error-banner');
  if (!show) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement('div');
  el.id = 'data-error-banner';
  el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#b3261e;color:#fff;padding:10px 14px;font-size:14px;text-align:center;';
  el.innerHTML = 'Não foi possível carregar seus dados. Nada será gravado para não apagar o histórico. <button style="margin-left:8px;padding:4px 10px;border-radius:6px;border:0;cursor:pointer" onclick="location.reload()">Tentar de novo</button>';
  document.body.appendChild(el);
}

// Escuta o documento em tempo real: celular e computador ficam sincronizados,
// evitando que um aparelho com dados antigos sobrescreva lançamentos do outro.
function loadUserData() {
  if (!state.user) return Promise.resolve();
  const uid = state.user.uid;
  if (unsubUserData) unsubUserData();
  dataReady = false;
  return new Promise((resolve) => {
    let first = true;
    unsubUserData = db.collection('userData').doc(uid).onSnapshot((doc) => {
      if (!doc.metadata.hasPendingWrites) {
        applyUserDoc(doc);
        dataReady = true;
        showDataError(false);
        if (!first) renderAll();
      }
      if (first) { first = false; resolve(); }
    }, (err) => {
      console.error('Error loading data:', err);
      dataReady = false;
      resetLocalState();
      showDataError(true);
      if (first) { first = false; resolve(); }
    });
  });
}

function stopUserData() {
  if (unsubUserData) { unsubUserData(); unsubUserData = null; }
  dataReady = false;
}

function canWrite() {
  if (dataReady) return true;
  showToast('Seus dados ainda não carregaram. Nada foi alterado.', '⚠️');
  return false;
}

async function saveUserData() {
  if (!state.user || !dataReady) return false;
  const uid = state.user.uid;
  try {
    await db.collection('userData').doc(uid).set({
      txs: state.txs,
      goals: state.goals,
      tasks: state.tasks,
      badges: state.badges,
      taskPoints: state.taskPoints,
      profile: state.profile,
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
// NAVIGATION
// ══════════════════════════════════════════════════════════════════════
function navigateTo(page) {
  state.currentPage = page;

  // Update pages
  $$('.page').forEach(p => p.classList.remove('active'));
  const target = $('page-' + page);
  if (target) target.classList.add('active');

  // Update sidebar
  $$('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.page === page);
  });

  // Update bottom nav
  $$('.bottom-nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.page === page);
  });

  // Render specific page
  renderPage(page);
}

// ══════════════════════════════════════════════════════════════════════
// GAMIFICATION — TASKS & BADGES
// ══════════════════════════════════════════════════════════════════════
function checkAndCompleteTasks() {
  const streak = getStreak(state.txs);
  const tot = totals(getMonthTx(state.txs, 0));
  const today = todayStr();
  const todayTxs = state.txs.filter(t => t.date === today);

  const yd = new Date(); yd.setDate(yd.getDate() - 1);
  const ydStr = localDateStr(yd);
  const ydExp = state.txs.filter(t => t.date === ydStr && t.type === 'expense').reduce((a, b) => a + b.amount, 0);
  const tdExp = todayTxs.filter(t => t.type === 'expense').reduce((a, b) => a + b.amount, 0);

  const checks = {
    daily: todayTxs.length > 0,
    streak3: streak >= 3,
    streak7: streak >= 7,
    lessYest: ydExp > 0 && tdExp < ydExp,
    zeroDay: todayTxs.filter(t => t.type === 'expense').length === 0 && todayTxs.length > 0,
    ctrl80: tot.income > 0 && (tot.expense / tot.income) < 0.8,
    posMth: tot.balance > 0,
    hasGoal: state.goals.length > 0,
    goal50: state.goals.some(g => goalRatio(g) >= 0.5),
  };

  let addedPts = 0;
  state.tasks = state.tasks.map(t => {
    if (!t.done && checks[t.type]) {
      addedPts += t.reward;
      showToast(`+${t.reward} pts — "${t.title}" concluída! 🎉`, '🏆');
      return { ...t, done: true };
    }
    return t;
  });
  state.taskPoints += addedPts;
}

function checkBadges() {
  const streak = getStreak(state.txs);
  const tot = totals(getMonthTx(state.txs, 0));

  const conds = {
    b1: state.txs.length >= 1,
    b2: streak >= 7,
    b3: tot.balance > 0,
    b4: state.goals.some(g => g.current >= g.target),
    b5: tot.income > 0 && (tot.expense / tot.income) < 0.7,
    b6: (() => {
      let positiveMonths = 0;
      for (let i = 0; i < 3; i++) { if (totals(getMonthTx(state.txs, -i)).balance > 0) positiveMonths++; }
      return positiveMonths >= 3;
    })(),
  };

  state.badges = state.badges.map(b => {
    if (!b.unlocked && conds[b.id]) {
      showToast(`Conquista desbloqueada: ${b.name}!`, '🏅');
      return { ...b, unlocked: true };
    }
    return b;
  });
}

// ══════════════════════════════════════════════════════════════════════
// TRANSACTION MODAL
// ══════════════════════════════════════════════════════════════════════
let txType = 'income';
let txCat = '';

function openTxModal() {
  txType = 'income';
  txCat = '';
  $('tx-amount').value = '';
  $('tx-desc').value = '';
  $('tx-date').value = todayStr();
  $('tx-recurring').checked = false;
  
  // Popular select de metas
  const goalSelect = $('tx-goal-id');
  goalSelect.innerHTML = '<option value="">Nenhuma meta selecionada</option>' + 
    state.goals.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('');
    
  updateTxTypeUI();
  renderTxCats();
  document.body.classList.add('modal-open');
  $('tx-modal').classList.add('active');
}

function closeTxModal(e) {
  if (e && e.target !== $('tx-modal')) return;
  document.body.classList.remove('modal-open');
  $('tx-modal').classList.remove('active');
}

function setTxType(type) {
  txType = type;
  txCat = '';
  updateTxTypeUI();
  renderTxCats();
}

function updateTxTypeUI() {
  const incBtn = $('tx-type-income');
  const expBtn = $('tx-type-expense');
  incBtn.className = 'type-btn' + (txType === 'income' ? ' active-income' : '');
  expBtn.className = 'type-btn' + (txType === 'expense' ? ' active-expense' : '');
}

function renderTxCats() {
  const cats = CATEGORIES[txType];
  const grid = $('tx-cat-grid');
  grid.innerHTML = cats.map(c => `
    <button class="cat-tag ${txCat === c.id ? 'active' : ''}" onclick="selectTxCat('${c.id}')">
      <span class="cat-emoji">${c.em}</span>${c.label}
    </button>
  `).join('');
}

function selectTxCat(id) {
  txCat = id;
  renderTxCats();
}

async function saveTx() {
  const amount = parseFloat($('tx-amount').value);
  const descRaw = $('tx-desc').value.trim();
  const date = $('tx-date').value;
  const recurring = $('tx-recurring').checked;
  const goalId = $('tx-goal-id').value;

  if (!canWrite()) return;
  if (!amount || amount <= 0) { alert('Digite um valor válido.'); return; }
  if (!txCat) { alert('Selecione uma categoria.'); return; }
  if (!date) { alert('Selecione uma data.'); return; }

  const info = catInfo(txCat);
  const desc = descRaw || info.label;

  const tx = { id: Date.now(), type: txType, amount: Math.round(amount * 100) / 100, desc, cat: txCat, date, recurring, goalId };
  state.txs.unshift(tx);

  // Se houver meta vinculada, aumenta o progresso da meta
  if (goalId && txType === 'income') {
    state.goals = state.goals.map(g => {
      if (g.id == goalId) {
        return { ...g, current: Math.round((g.current + tx.amount) * 100) / 100 };
      }
      return g;
    });
    showToast(`O valor foi aplicado à meta vinculada!`, '🎯');
  }

  checkAndCompleteTasks();
  checkBadges();
  saveUserData();

  closeTxModal({ target: $('tx-modal') });
  showToast(
    txType === 'income' ? `Receita de ${fmt(amount)} registrada!` : `Despesa de ${fmt(amount)} registrada!`,
    txType === 'income' ? '💚' : '📋'
  );
  renderAll();
}

async function deleteTx(id) {
  if (!canWrite()) return;
  const tx = state.txs.find(t => t.id === id);
  if (!tx) return;
  const linked = tx.goalId && tx.type === 'income' && state.goals.some(g => g.id == tx.goalId);
  if (!confirm(linked ? 'Excluir esta transação? O valor também será retirado da meta vinculada.' : 'Excluir esta transação?')) return;
  state.txs = state.txs.filter(t => t.id !== id);
  // Antes, excluir um aporte deixava o valor "fantasma" na meta
  if (linked) {
    state.goals = state.goals.map(g => g.id == tx.goalId ? { ...g, current: Math.max(0, Math.round((g.current - tx.amount) * 100) / 100) } : g);
  }
  checkAndCompleteTasks();
  checkBadges();
  saveUserData();
  renderAll();
}

// ══════════════════════════════════════════════════════════════════════
// GOAL MODAL
// ══════════════════════════════════════════════════════════════════════
function openGoalModal() {
  $('goal-name').value = '';
  $('goal-target').value = '';
  $('goal-current').value = '';
  $('goal-deadline').value = '';
  document.body.classList.add('modal-open');
  $('goal-modal').classList.add('active');
}

function closeGoalModal(e) {
  if (e && e.target !== $('goal-modal')) return;
  document.body.classList.remove('modal-open');
  $('goal-modal').classList.remove('active');
}

async function saveGoal() {
  const name = $('goal-name').value.trim();
  const target = parseFloat($('goal-target').value) || 0;
  const current = parseFloat($('goal-current').value) || 0;
  const deadline = $('goal-deadline').value;

  if (!canWrite()) return;
  if (!name || !target || !deadline) { alert('Preencha nome, valor e prazo.'); return; }
  if (target <= 0 || current < 0) { alert('Os valores devem ser positivos.'); return; }

  const goal = { id: Date.now(), name, target, current, deadline };
  state.goals.push(goal);

  checkAndCompleteTasks();
  checkBadges();
  saveUserData();

  closeGoalModal({ target: $('goal-modal') });
  showToast(`Meta "${name}" criada com sucesso!`, '🎯');
  renderAll();
}

async function deleteGoal(id) {
  if (!canWrite()) return;
  if (!confirm('Excluir esta meta?')) return;
  state.goals = state.goals.filter(g => g.id !== id);
  saveUserData();
  renderAll();
}

// ══════════════════════════════════════════════════════════════════════
// PROFILE & SETTINGS
// ══════════════════════════════════════════════════════════════════════
function openProfileModal() {
  $('prof-dreams').value = state.profile.dreams || '';
  $('prof-debt-old').value = state.profile.debtOld || '';
  $('prof-debt-next').value = state.profile.debtNext || '';
  $('prof-objectives').value = state.profile.objectives || '';
  
  updateThemeUI();
  document.body.classList.add('modal-open');
  $('profile-modal').classList.add('active');
}

function closeProfileModal(e) {
  if (e && e.target !== $('profile-modal')) return;
  document.body.classList.remove('modal-open');
  $('profile-modal').classList.remove('active');
}

async function saveProfile() {
  if (!canWrite()) return;
  state.profile = {
    dreams: $('prof-dreams').value.trim(),
    debtOld: $('prof-debt-old').value.trim(),
    debtNext: $('prof-debt-next').value.trim(),
    objectives: $('prof-objectives').value.trim(),
  };
  
  saveUserData();
  showToast('Perfil de inteligência atualizado! 🧠', '✨');
  closeProfileModal({ target: $('profile-modal') });
  renderAll();
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.body.classList.toggle('light-mode', state.theme === 'light');
  localStorage.setItem('cofre-theme', state.theme);
  updateThemeUI();
}

function updateThemeUI() {
  const isLight = state.theme === 'light';
  $('theme-label').textContent = isLight ? 'Alterar para Modo Escuro' : 'Alterar para Modo Claro';
  $('theme-icon').textContent = isLight ? '🌙' : '☀️';
}

async function handleChangePassword() {
  if (!state.user?.email) return;
  try {
    await auth.sendPasswordResetEmail(state.user.email);
    showToast('Email de recuperação enviado! Verifique sua caixa de entrada.', '📧');
  } catch (err) {
    alert('Erro ao enviar email: ' + err.message);
  }
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — DASHBOARD
// ══════════════════════════════════════════════════════════════════════
function dashMonth(dir) {
  state.dashOffset += dir;
  renderDashboard();
}

function renderDashboard() {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + state.dashOffset);
  const monthStr = MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
  const isCurrentMonth = state.dashOffset === 0;
  const firstName = (state.user?.name || '').split(' ')[0];

  // Greeting
  $('dash-greeting').textContent = `Olá, ${firstName}! 👋`;
  $('dash-subtitle').textContent = isCurrentMonth ? 'Resumo do mês atual' : `Resumo de ${monthStr}`;
  $('dash-month-label').textContent = monthStr;

  const mTx = getMonthTx(state.txs, state.dashOffset);
  const tot = totals(mTx);
  const noData = state.txs.length === 0;
  const pct = tot.income > 0 ? tot.expense / tot.income : 0;

  // Health badge
  const healthEl = $('dash-health');
  if (noData) {
    healthEl.className = 'health-badge neutral'; healthEl.textContent = '● Aguardando dados';
  } else if (pct < 0.7) {
    healthEl.className = 'health-badge healthy'; healthEl.textContent = '● Saudável';
  } else if (pct < 0.9) {
    healthEl.className = 'health-badge warning'; healthEl.textContent = '● Atenção';
  } else {
    healthEl.className = 'health-badge critical'; healthEl.textContent = '● Crítico';
  }

  // Insight
  const catMap = {};
  mTx.filter(t => t.type === 'expense').forEach(t => {
    const l = catInfo(t.cat).label;
    catMap[l] = (catMap[l] || 0) + t.amount;
  });
  const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

  let iTitle, iText;
  if (noData) {
    iTitle = 'Bem-vindo ao Cofre.AI!';
    iText = 'Adicione sua primeira transação usando o botão + abaixo. Seus insights aparecerão aqui automaticamente.';
  } else if (sorted.length > 0) {
    const top = sorted[0];
    const tp = tot.expense > 0 ? Math.round(top[1] / tot.expense * 100) : 0;
    iTitle = `Maior gasto: ${top[0]} (${tp}%)`;
    iText = `Você gastou ${fmt(top[1])} em ${top[0]}. ${tot.balance >= 0 ? `Saldo positivo de ${fmt(tot.balance)} — continue assim!` : `Suas despesas superam as receitas em ${fmt(Math.abs(tot.balance))}. Reveja seus gastos.`}`;
  } else {
    iTitle = 'Nenhuma despesa registrada';
    iText = `Você tem ${fmt(tot.income)} em receitas. Adicione despesas para análises completas.`;
  }
  $('dash-insight-title').textContent = iTitle;
  $('dash-insight-text').textContent = iText;

  // Alerts
  let alertsHtml = '';
  if (isCurrentMonth && state.txs.length > 0) {
    const todayTxs = state.txs.filter(t => t.date === todayStr());
    if (todayTxs.length === 0) {
      alertsHtml = `<div class="alert-card warning"><span>⏰</span><span>Você ainda não registrou nenhuma transação hoje. Mantenha o streak!</span></div>`;
    }
  }
  $('dash-alerts').innerHTML = alertsHtml;

  // Stats
  $('dash-stats').innerHTML = `
    <div class="stat-card balance">
      <div class="stat-label">Saldo do mês</div>
      <div class="stat-value ${tot.balance >= 0 ? 'stat-positive' : 'stat-negative'}">${fmt(tot.balance)}</div>
      <div class="stat-note ${tot.balance >= 0 ? 'stat-positive' : 'stat-negative'}">
        ${noData ? 'Sem transações' : tot.balance >= 0 ? 'Saldo positivo' : 'Saldo negativo — atenção!'}
      </div>
    </div>
    <div class="stat-card income">
      <div class="stat-label">Receitas</div>
      <div class="stat-value">${fmt(tot.income)}</div>
      <div class="stat-note stat-neutral">${noData ? 'Nenhuma receita' : `${mTx.filter(t => t.type === 'income').length} receita(s)`}</div>
    </div>
    <div class="stat-card expense">
      <div class="stat-label">Despesas</div>
      <div class="stat-value stat-negative">${fmt(tot.expense)}</div>
      <div class="stat-note stat-neutral">${noData ? 'Nenhuma despesa' : `${mTx.filter(t => t.type === 'expense').length} despesa(s)`}</div>
    </div>
  `;

  // Weekly chart
  const wi = [0, 0, 0, 0], we = [0, 0, 0, 0];
  mTx.forEach(t => {
    const day = new Date(t.date + 'T00:00:00').getDate();
    const w = Math.min(3, Math.floor((day - 1) / 7));
    if (t.type === 'income') wi[w] += t.amount; else we[w] += t.amount;
  });
  renderChart('chart-dash-weekly', 'bar', {
    labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
    datasets: [
      { label: 'Receitas', data: wi, backgroundColor: 'rgba(0,208,132,0.7)', borderRadius: 6, borderSkipped: false },
      { label: 'Despesas', data: we, backgroundColor: 'rgba(255,107,107,0.7)', borderRadius: 6, borderSkipped: false },
    ]
  });

  // Recent transactions
  const recent = [...state.txs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  if (recent.length) {
    $('dash-recent-tx').innerHTML = recent.map(tx => txItemHtml(tx)).join('');
  } else {
    $('dash-recent-tx').innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>Nenhuma transação ainda.<br>Toque em + para começar.</p></div>`;
  }
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — MONTHLY
// ══════════════════════════════════════════════════════════════════════
function monthlyMonth(dir) {
  state.monthlyOffset += dir;
  renderMonthly();
}

function renderMonthly() {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + state.monthlyOffset);
  const monthStr = MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
  $('monthly-month-label').textContent = monthStr;

  const mTx = getMonthTx(state.txs, state.monthlyOffset);
  const fixed = mTx.filter(t => t.recurring && t.type === 'expense');
  const variable = mTx.filter(t => !t.recurring && t.type === 'expense');

  const prev = getMonthTx(state.txs, state.monthlyOffset - 1);
  const cC = {}, cP = {};
  mTx.filter(t => t.type === 'expense').forEach(t => { const l = catInfo(t.cat).label; cC[l] = (cC[l] || 0) + t.amount; });
  prev.filter(t => t.type === 'expense').forEach(t => { const l = catInfo(t.cat).label; cP[l] = (cP[l] || 0) + t.amount; });
  const allC = [...new Set([...Object.keys(cC), ...Object.keys(cP)])];
  const maxV = allC.length ? Math.max(...allC.map(c => Math.max(cC[c] || 0, cP[c] || 0)), 1) : 1;

  if (allC.length === 0) {
    $('monthly-compare').innerHTML = `<div class="empty-state">Sem dados para comparar ainda</div>`;
  } else {
    $('monthly-compare').innerHTML = allC.map(c => {
      const curr = cC[c] || 0, pr = cP[c] || 0, diff = curr - pr;
      const currW = Math.round(curr / maxV * 100);
      const prW = Math.round(pr / maxV * 100);
      return `
        <div class="compare-row">
          <div class="compare-cat">${esc(c)}</div>
          <div class="compare-bars">
            <div class="fluid-bar bg-dark"><div class="fluid-bar-fill info" style="width:${currW}%"></div></div>
            <div class="fluid-bar bg-dark" style="margin-top:4px"><div class="fluid-bar-fill" style="background:var(--bg-5);width:${prW}%"></div></div>
          </div>
          <div class="font-mono" style="font-size:0.75rem;color:var(--text-dim);white-space:nowrap">${fmt(curr)}</div>
          <div class="font-mono" style="font-size:0.75rem;white-space:nowrap;min-width:80px;text-align:right;color:${diff > 0 ? 'var(--destructive)' : 'var(--primary)'}">
            ${pr > 0 ? `${diff > 0 ? '↑ +' : '↓ '}${fmt(Math.abs(diff))}` : '—'}
          </div>
        </div>
      `;
    }).join('');
  }

  $('monthly-fixed-total').textContent = fmt(fixed.reduce((a, b) => a + b.amount, 0));
  $('monthly-fixed-list').innerHTML = fixed.length ? fixed.map(tx => txItemHtml(tx)).join('') : '<div class="empty-state">Nenhum gasto fixo registrado</div>';

  $('monthly-var-total').textContent = fmt(variable.reduce((a, b) => a + b.amount, 0));
  $('monthly-var-list').innerHTML = variable.length ? variable.map(tx => txItemHtml(tx)).join('') : '<div class="empty-state">Nenhum gasto variável registrado</div>';
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — ANALYTICS
// ══════════════════════════════════════════════════════════════════════
function renderAnalytics() {
  const now = new Date();

  // Category doughnut
  const catMap = {};
  state.txs.filter(t => t.type === 'expense').forEach(t => {
    const l = catInfo(t.cat).label;
    catMap[l] = (catMap[l] || 0) + t.amount;
  });
  const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  const catTotal = entries.reduce((a, b) => a + b[1], 0);

  renderChart('chart-cat-doughnut', 'doughnut', {
    labels: entries.length ? entries.map(e => e[0]) : ['Sem dados'],
    datasets: [{
      data: entries.length ? entries.map(e => e[1]) : [1],
      backgroundColor: entries.length ? CHART_COLORS.slice(0, entries.length) : ['rgba(255,255,255,0.05)'],
      borderWidth: 0, hoverOffset: 6,
    }]
  }, {
    cutout: '68%',
    plugins: { legend: { display: false }, tooltip: { enabled: entries.length > 0 } }
  });

  // Legend
  const legendEl = $('chart-cat-legend');
  if (entries.length) {
    legendEl.innerHTML = entries.map((e, i) =>
      `<span class="legend-item"><span class="legend-dot" style="background:${CHART_COLORS[i]}"></span>${e[0]} ${Math.round(e[1] / catTotal * 100)}%</span>`
    ).join('');
  } else {
    legendEl.innerHTML = '<span style="color:var(--text-dim);font-size:0.8125rem;">Sem despesas ainda</span>';
  }

  // Balance line
  const lbls = [], lData = [], bI = [], bE = [];
  for (let i = 5; i >= 0; i--) {
    const d2 = new Date(now.getFullYear(), now.getMonth() - i);
    lbls.push(MONTH_SHORT[d2.getMonth()]);
    const t = totals(getMonthTx(state.txs, -i));
    lData.push(Math.round(t.balance));
    bI.push(Math.round(t.income));
    bE.push(Math.round(t.expense));
  }

  renderChart('chart-balance-line', 'line', {
    labels: lbls,
    datasets: [{
      data: lData, borderColor: '#00d084', backgroundColor: 'rgba(0,208,132,0.08)',
      fill: true, tension: 0.4, pointBackgroundColor: '#00d084', pointRadius: 4, borderWidth: 2,
    }]
  });

  // Income vs Expense bar
  renderChart('chart-income-expense', 'bar', {
    labels: lbls,
    datasets: [
      { label: 'Receitas', data: bI, backgroundColor: 'rgba(0,208,132,0.7)', borderRadius: 5, borderSkipped: false },
      { label: 'Despesas', data: bE, backgroundColor: 'rgba(255,107,107,0.7)', borderRadius: 5, borderSkipped: false },
    ]
  });
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — GOALS
// ══════════════════════════════════════════════════════════════════════
function renderGoals() {
  if (state.goals.length === 0) {
    $('goals-list').innerHTML = `<div class="empty-state"><div class="empty-icon">🎯</div><p>Nenhuma meta criada.<br>Clique em "+ Nova meta" para começar.</p></div>`;
    return;
  }

  $('goals-list').innerHTML = state.goals.map(g => {
    const pct = Math.min(100, Math.round(goalRatio(g) * 100));
    const rem = Math.max(0, g.target - g.current);
    const days = Math.max(0, Math.ceil((new Date(g.deadline + 'T00:00:00') - new Date(todayStr() + 'T00:00:00')) / 86400000));
    const dl = new Date(g.deadline + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    const barClass = pct >= 80 ? 'primary' : pct >= 50 ? 'warning' : 'destructive';

    return `
      <div class="goal-card">
        <div class="goal-header">
          <div>
            <div class="goal-name">${esc(g.name)}</div>
            <div class="goal-amounts">${fmt(g.current)} de ${fmt(g.target)}</div>
          </div>
          <div class="goal-meta">
            <div class="goal-deadline">prazo: ${dl}</div>
            <button class="goal-delete" onclick="deleteGoal(${g.id})">✕</button>
          </div>
        </div>
        <div class="goal-progress">
          <div class="fluid-bar bg-dark">
            <div class="fluid-bar-fill ${barClass}" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="goal-footer">
          <div class="goal-pct">${pct}% concluído</div>
          <div class="goal-remaining">Faltam ${fmt(rem)}</div>
        </div>
        ${days < 30 && pct < 80 ? `
          <div class="goal-warning"><span>⚠</span><span>${days} dias restantes! Faltam ${fmt(rem)} para atingir a meta.</span></div>
        ` : ''}
      </div>
    `;
  }).join('');
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — INSIGHTS
// ══════════════════════════════════════════════════════════════════════
function renderInsights() {
  if (!state.txs.length) {
    $('insights-list').innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><p>Adicione transações para receber insights personalizados sobre suas finanças.</p></div>`;
    return;
  }

  const tot = totals(getMonthTx(state.txs, 0));
  const pct = tot.income > 0 ? tot.expense / tot.income : 0;
  const catMap = {};
  getMonthTx(state.txs, 0).filter(t => t.type === 'expense').forEach(t => {
    const l = catInfo(t.cat).label;
    catMap[l] = (catMap[l] || 0) + t.amount;
  });
  const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  const streak = getStreak(state.txs);

  const items = [];
  items.push({ type: 'info', icon: '◎', title: 'Resumo do mês', text: `Você recebeu ${fmt(tot.income)} e gastou ${fmt(tot.expense)}. Saldo atual: ${fmt(tot.balance)}.` });

  if (tot.income === 0) items.push({ type: 'warning', icon: '△', title: 'Nenhuma receita registrada', text: 'Adicione suas receitas para ter uma visão completa do seu orçamento.' });
  else if (pct > 0.9) items.push({ type: 'danger', icon: '⚠', title: 'Alerta: gastos muito altos!', text: `Suas despesas são ${Math.round(pct * 100)}% da renda. Reveja seus gastos urgente.` });
  else if (pct > 0.75) items.push({ type: 'warning', icon: '△', title: 'Atenção com os gastos', text: `Suas despesas representam ${Math.round(pct * 100)}% da renda. Tente manter abaixo de 75%.` });
  else if (pct > 0) items.push({ type: 'info', icon: '✓', title: 'Excelente controle!', text: `Despesas em ${Math.round(pct * 100)}% da renda. Continue assim!` });

  if (sorted.length > 0) {
    const top = sorted[0];
    const tp = tot.expense > 0 ? Math.round(top[1] / tot.expense * 100) : 0;
    items.push({ type: 'warning', icon: '↑', title: `Maior gasto: ${top[0]}`, text: `${top[0]} representa ${tp}% dos seus gastos (${fmt(top[1])}).` });
  }
  if (tot.balance > 500) items.push({ type: 'info', icon: '◆', title: 'Sugestão: invista o saldo', text: `Você tem ${fmt(tot.balance)} disponível. Considere investir.` });
  if (!state.goals.length) items.push({ type: 'info', icon: '🎯', title: 'Crie uma meta financeira', text: 'Definir metas ajuda a manter o foco e alcançar objetivos.' });
  if (streak >= 3) items.push({ type: 'info', icon: '🔥', title: `Streak de ${streak} dias!`, text: 'Você está registrando suas finanças consistentemente!' });

  // IA - Insights baseados no Perfil
  if (state.profile.dreams) items.push({ type: 'info', icon: '✨', title: 'Foco no sonho', text: `Lembre-se: economizar agora te aproxima de: ${state.profile.dreams}.` });
  if (state.profile.debtOld) items.push({ type: 'warning', icon: '📉', title: 'Radar de dívidas', text: 'Você mencionou pendências antigas. Priorizar a quitação delas trará paz financeira.' });

  $('insights-list').innerHTML = items.map(ins => {
    if (ins.type === 'info') {
      return `<div class="insight-card"><div class="insight-icon">${ins.icon}</div><div><div class="insight-title">${esc(ins.title)}</div><div class="insight-text">${esc(ins.text)}</div></div></div>`;
    } else {
      const cls = ins.type === 'danger' ? 'danger' : 'warning';
      return `<div class="alert-card ${cls}"><span>${ins.icon}</span><span><strong>${esc(ins.title)}:</strong> ${esc(ins.text)}</span></div>`;
    }
  }).join('');
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — TASKS
// ══════════════════════════════════════════════════════════════════════
function renderTasks() {
  const groups = {};
  state.tasks.forEach(t => { if (!groups[t.group]) groups[t.group] = []; groups[t.group].push(t); });

  let html = '';
  for (const [g, list] of Object.entries(groups)) {
    html += `<div class="task-group-label">${g}</div>`;
    html += list.map(t => `
      <div class="task-item">
        <div class="task-check ${t.done ? 'done' : ''}">${t.done ? '✓' : ''}</div>
        <div class="task-info">
          <div class="task-title ${t.done ? 'done' : ''}">${t.title}</div>
          <div class="task-status">${t.done ? 'Concluída ✓' : 'Pendente'}</div>
        </div>
        <div class="task-reward">+${t.reward} pts</div>
      </div>
    `).join('');
  }
  $('tasks-list').innerHTML = html;

  // Badges
  $('badges-grid').innerHTML = state.badges.map(b => `
    <div class="badge-card ${b.unlocked ? 'unlocked' : ''}">
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
    </div>
  `).join('');
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — SCORE
// ══════════════════════════════════════════════════════════════════════
function renderScore() {
  const score = calcScore(state.txs, state.goals, state.taskPoints);
  const { ctrl, cons, gp } = scoreParts(state.txs, state.goals);
  const lv = getLevel(score);

  $('score-number').textContent = score;
  $('score-lv-icon').textContent = lv.icon;
  $('score-lv-name').textContent = lv.name;
  $('score-consistency').textContent = cons + '%';
  $('score-control').textContent = ctrl + '%';
  $('score-goals').textContent = gp + '%';

  // Score ring chart
  renderChart('chart-score-ring', 'doughnut', {
    datasets: [{
      data: [score, 1000 - score],
      backgroundColor: ['#00d084', 'rgba(255,255,255,0.06)'],
      borderWidth: 0,
      circumference: 270,
      rotation: 225,
    }]
  }, {
    responsive: false,
    maintainAspectRatio: false,
    cutout: '80%',
    plugins: { legend: { display: false }, tooltip: { enabled: false } }
  });
}

// ══════════════════════════════════════════════════════════════════════
// RENDERING — COMMON HELPERS
// ══════════════════════════════════════════════════════════════════════
function txItemHtml(tx) {
  const info = catInfo(tx.cat);
  const sign = tx.type === 'income' ? '+' : '-';
  const d = new Date(tx.date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

  return `
    <div class="tx-item">
      <div class="tx-icon" style="${info.cls}">${info.em}</div>
      <div class="tx-info">
        <div class="tx-desc">${esc(tx.desc)}</div>
        <div class="tx-cat">${info.label}${tx.recurring ? ' · Fixo' : ''}</div>
      </div>
      <div class="tx-date">${d}</div>
      <div class="tx-amount ${tx.type}">${sign} ${fmt(tx.amount)}</div>
      <button class="tx-delete" onclick="deleteTx(${tx.id})">✕</button>
    </div>
  `;
}

// ══════════════════════════════════════════════════════════════════════
// CHART HELPER
// ══════════════════════════════════════════════════════════════════════
function renderChart(canvasId, type, data, extraOpts = {}) {
  if (charts[canvasId]) {
    charts[canvasId].destroy();
  }

  const canvas = $(canvasId);
  if (!canvas) return;

  const defaultOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: type !== 'doughnut' ? {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8a8f9a', font: { size: 11 } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8a8f9a', font: { size: 11 } } },
    } : undefined,
  };

  const opts = { ...defaultOpts, ...extraOpts };
  if (extraOpts.plugins) {
    opts.plugins = { ...defaultOpts.plugins, ...extraOpts.plugins };
  }

  charts[canvasId] = new Chart(canvas, { type, data, options: opts });
}

// ──────── RENDER PAGES ────────
function renderExtract() {
  const filterType = $('filter-type').value;
  let filtered = state.txs;
  
  if (filterType !== 'all') {
    filtered = filtered.filter(t => t.type === filterType);
  }
  
  // Ordenar por data (mais recente primeiro)
  filtered = [...filtered].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (filtered.length === 0) {
    $('extract-list').innerHTML = `<div class="empty-state">Sem transações encontradas</div>`;
    return;
  }

  // Agrupar por data para visual estilo extrato
  let html = '';
  let lastDate = '';
  
  filtered.forEach(tx => {
    if (tx.date !== lastDate) {
      const dt = new Date(tx.date + 'T00:00:00');
      const label = dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
      html += `<div class="extract-group-date">${label}</div>`;
      lastDate = tx.date;
    }
    html += txItemHtml(tx);
  });
  
  $('extract-list').innerHTML = html;
}

function renderAll() {
  if (!state.user) return;

  // Update topbar
  const score = calcScore(state.txs, state.goals, state.taskPoints);
  $('topbar-score-val').textContent = score;

  const streak = getStreak(state.txs);
  $('streak-val').textContent = streak;
  const streakBadge = $('streak-badge');
  streakBadge.classList.toggle('empty', streak === 0);

  const initials = state.user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  $('user-avatar').textContent = initials;

  // Update tasks badge
  const pending = state.tasks.filter(t => !t.done).length;
  const tasksBadge = $('tasks-badge');
  if (pending > 0) {
    tasksBadge.textContent = pending;
    tasksBadge.classList.remove('hidden');
  } else {
    tasksBadge.classList.add('hidden');
  }

  // Render current page
  renderPage(state.currentPage);
}

function renderPage(page) {
  switch (page) {
    case 'dashboard': renderDashboard(); break;
    case 'monthly': renderMonthly(); break;
    case 'analytics': renderAnalytics(); break;
    case 'extract': renderExtract(); break;
    case 'goals': renderGoals(); break;
    case 'insights': renderInsights(); break;
    case 'tasks': renderTasks(); break;
    case 'score': renderScore(); break;
  }
}

// ══════════════════════════════════════════════════════════════════════
// EXPORTAÇÃO (somente leitura — não altera nada na nuvem)
// ══════════════════════════════════════════════════════════════════════
function downloadFile(content, name, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportJSON() {
  if (!canWrite()) return; // garante que os dados carregaram
  const payload = {
    app: 'Cofre.AI', exportedAt: new Date().toISOString(), user: { email: state.user.email, name: state.user.name },
    data: { txs: state.txs, goals: state.goals, tasks: state.tasks, badges: state.badges, taskPoints: state.taskPoints, profile: state.profile }
  };
  downloadFile(JSON.stringify(payload, null, 2), `cofre-backup-${todayStr()}.json`, 'application/json');
  showToast('Backup exportado!', '⬇️');
}

function exportCSV() {
  if (!canWrite()) return;
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const goalName = (id) => (state.goals.find(g => g.id == id) || {}).name || '';
  const rows = [['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor', 'Fixo', 'Meta'].map(q).join(';')];
  [...state.txs].sort((a, b) => a.date.localeCompare(b.date)).forEach(t => {
    const v = (t.type === 'expense' ? -t.amount : t.amount).toFixed(2).replace('.', ',');
    rows.push([t.date, t.type === 'income' ? 'Receita' : 'Despesa', catInfo(t.cat).label, t.desc, v, t.recurring ? 'Sim' : 'Não', goalName(t.goalId)].map(q).join(';'));
  });
  downloadFile('\ufeff' + rows.join('\r\n'), `cofre-extrato-${todayStr()}.csv`, 'text/csv;charset=utf-8');
  showToast('Extrato exportado para Excel!', '📊');
}
