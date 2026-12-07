import {
  accounts,
  login,
  createAccount,
  seedDemoAccounts,
  exportAccountsJson,
  importAccountsJson,
} from './bank.js';

let currentUser = null;
let historyFilter = 'all';

const el = {
  authView: document.getElementById('authView'),
  bankView: document.getElementById('bankView'),
  loginPanel: document.getElementById('loginPanel'),
  createPanel: document.getElementById('createPanel'),
  loginForm: document.getElementById('loginForm'),
  loginUid: document.getElementById('loginUid'),
  loginPass: document.getElementById('loginPass'),
  loginMsg: document.getElementById('loginMsg'),
  btnShowCreate: document.getElementById('btnShowCreate'),
  createForm: document.getElementById('createForm'),
  createName: document.getElementById('createName'),
  createPass: document.getElementById('createPass'),
  createMsg: document.getElementById('createMsg'),
  btnBackLogin: document.getElementById('btnBackLogin'),
  btnSeedDemo: document.getElementById('btnSeedDemo'),
  registeredList: document.getElementById('registeredList'),
  btnExportJson: document.getElementById('btnExportJson'),
  inputImportJson: document.getElementById('inputImportJson'),

  userAvatar: document.getElementById('userAvatar'),
  dashName: document.getElementById('dashName'),
  dashUid: document.getElementById('dashUid'),
  dashUidBtn: document.getElementById('dashUidBtn'),
  welcomeBanner: document.getElementById('welcomeBanner'),
  dashBalance: document.getElementById('dashBalance'),
  btnLogout: document.getElementById('btnLogout'),

  homeAmount: document.getElementById('homeAmount'),
  homeMsg: document.getElementById('homeMsg'),
  btnDeposit: document.getElementById('btnDeposit'),
  btnWithdraw: document.getElementById('btnWithdraw'),

  trAmount: document.getElementById('trAmount'),
  trReceiverId: document.getElementById('trReceiverId'),
  receiverChips: document.getElementById('receiverChips'),
  trMsg: document.getElementById('trMsg'),
  btnTransfer: document.getElementById('btnTransfer'),

  historyFilterGroup: document.getElementById('historyFilterGroup'),
  historyBody: document.getElementById('historyBody'),
  btnRefreshHistory: document.getElementById('btnRefreshHistory'),
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setMsg(node, text, kind = '') {
  node.textContent = text;
  node.classList.remove('is-error', 'is-success');
  if (kind === 'error') node.classList.add('is-error');
  if (kind === 'success') node.classList.add('is-success');
}

function formatMoney(num) {
  return `₹${Number(num || 0).toLocaleString('en-IN')}`;
}

function renderRegisteredList() {
  const list = Object.values(accounts);
  if (list.length === 0) {
    el.registeredList.innerHTML =
      '<div class="empty-state">No accounts yet. Create one or click <strong>Load Demo Users</strong>.</div>';
    return;
  }

  el.registeredList.innerHTML = list
    .map(
      (acct) => `
      <div class="acct-row">
        <div class="acct-meta">
          <span class="acct-name">${escapeHtml(acct.name)}</span>
          <span class="acct-uid">UID: ${escapeHtml(acct.uid)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="acct-bal">${formatMoney(acct.balance)}</span>
          <button type="button" class="chip" data-fill-uid="${escapeHtml(acct.uid)}">Use ID</button>
        </div>
      </div>
    `
    )
    .join('');
}

function renderDashboard(bannerText = '') {
  if (!currentUser) return;
  el.authView.classList.add('hidden');
  el.bankView.classList.remove('hidden');

  el.userAvatar.textContent = (currentUser.name[0] || 'U').toUpperCase();
  el.dashName.textContent = currentUser.name;
  el.dashUid.textContent = currentUser.uid;
  el.dashBalance.textContent = formatMoney(currentUser.balance);
  el.welcomeBanner.textContent =
    bannerText || `Signed in as ${currentUser.name} (UID ${currentUser.uid})`;

  renderReceiverChips();
  renderHistory();
}

function renderReceiverChips() {
  if (!currentUser) return;
  const others = Object.values(accounts).filter((a) => a.uid !== currentUser.uid);
  if (others.length === 0) {
    el.receiverChips.innerHTML = '<span class="card-sub" style="margin:0;">No other accounts available yet.</span>';
    return;
  }
  el.receiverChips.innerHTML = others
    .map(
      (a) =>
        `<button type="button" class="chip" data-pick-rid="${escapeHtml(a.uid)}">${escapeHtml(a.name)} (${escapeHtml(a.uid)})</button>`
    )
    .join('');
}

function renderHistory() {
  if (!currentUser) return;
  const rows = currentUser.history
    .slice()
    .reverse()
    .filter((item) => historyFilter === 'all' || item.type === historyFilter);

  if (rows.length === 0) {
    el.historyBody.innerHTML =
      '<tr><td colspan="6" class="empty-state">No matching transactions found.</td></tr>';
    return;
  }

  const badgeClass = (type) => {
    if (type === 'deposit') return 'badge-deposit';
    if (type === 'received') return 'badge-received';
    if (type === 'withdraw') return 'badge-withdraw';
    if (type === 'transfer') return 'badge-transfer';
    return 'badge-created';
  };

  el.historyBody.innerHTML = rows
    .map(
      (h) => `
      <tr>
        <td>${escapeHtml(h.date)}</td>
        <td>${escapeHtml(h.time)}</td>
        <td><span class="badge ${badgeClass(h.type)}">${escapeHtml(h.type)}</span></td>
        <td>${h.amount ? formatMoney(h.amount) : '—'}</td>
        <td>${formatMoney(h.balance)}</td>
        <td>${escapeHtml(h.note)}</td>
      </tr>
    `
    )
    .join('');
}

function showAuthView() {
  currentUser = null;
  el.bankView.classList.add('hidden');
  el.authView.classList.remove('hidden');
  el.loginUid.value = '';
  el.loginPass.value = '';
  setMsg(el.loginMsg, '');
  setMsg(el.homeMsg, '');
  setMsg(el.trMsg, '');
  renderRegisteredList();
}

// Auth Event Listeners
el.loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const res = login(el.loginUid.value, el.loginPass.value);
  if (!res.success) {
    setMsg(el.loginMsg, res.msg, 'error');
    if (res.cause === 'uid') {
      el.loginUid.value = '';
      el.loginPass.value = '';
      el.loginUid.focus();
    } else {
      el.loginPass.value = '';
      el.loginPass.focus();
    }
    return;
  }
  currentUser = res.user;
  setMsg(el.loginMsg, '');
  renderDashboard();
});

el.btnShowCreate.addEventListener('click', () => {
  el.loginPanel.classList.add('hidden');
  el.createPanel.classList.remove('hidden');
  setMsg(el.createMsg, '');
  el.createName.focus();
});

el.btnBackLogin.addEventListener('click', () => {
  el.createPanel.classList.add('hidden');
  el.loginPanel.classList.remove('hidden');
  setMsg(el.loginMsg, '');
});

el.createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const res = createAccount(el.createName.value, el.createPass.value);
  if (!res.success) {
    setMsg(el.createMsg, res.msg, 'error');
    if (res.cause === 'name') {
      el.createName.value = '';
      el.createName.focus();
    } else {
      el.createPass.value = '';
      el.createPass.focus();
    }
    return;
  }
  currentUser = res.user;
  el.createName.value = '';
  el.createPass.value = '';
  el.createPanel.classList.add('hidden');
  el.loginPanel.classList.remove('hidden');
  renderRegisteredList();
  renderDashboard(`Account created successfully — UID: ${currentUser.uid}`);
  setMsg(el.homeMsg, `Welcome! Your generated User ID is ${currentUser.uid}`, 'success');
});

el.btnSeedDemo.addEventListener('click', () => {
  seedDemoAccounts();
  renderRegisteredList();
  setMsg(el.loginMsg, 'Loaded demo users (UID 1001 & 1002, password: 1234)', 'success');
});

el.registeredList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-fill-uid]');
  if (!btn) return;
  el.createPanel.classList.add('hidden');
  el.loginPanel.classList.remove('hidden');
  el.loginUid.value = btn.dataset.fillUid;
  el.loginPass.focus();
});

// Dashboard Event Listeners
el.btnLogout.addEventListener('click', showAuthView);

el.dashUidBtn.addEventListener('click', async () => {
  if (!currentUser) return;
  try {
    await navigator.clipboard.writeText(currentUser.uid);
    el.welcomeBanner.textContent = `Copied UID ${currentUser.uid} to clipboard!`;
  } catch {
    el.welcomeBanner.textContent = `Your UID is ${currentUser.uid}`;
  }
});

document.querySelectorAll('[data-amt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cur = Number.parseInt(el.homeAmount.value || '0', 10) || 0;
    el.homeAmount.value = String(cur + Number.parseInt(btn.dataset.amt, 10));
  });
});

el.btnDeposit.addEventListener('click', () => {
  if (!currentUser) return;
  const res = currentUser.deposit(el.homeAmount.value);
  el.homeAmount.value = '';
  if (!res.success) {
    setMsg(el.homeMsg, res.msg, 'error');
    return;
  }
  setMsg(el.homeMsg, res.msg, 'success');
  renderDashboard();
});

el.btnWithdraw.addEventListener('click', () => {
  if (!currentUser) return;
  const res = currentUser.withdraw(el.homeAmount.value);
  el.homeAmount.value = '';
  if (!res.success) {
    setMsg(el.homeMsg, res.msg, 'error');
    return;
  }
  setMsg(el.homeMsg, res.msg, 'success');
  renderDashboard();
});

el.receiverChips.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pick-rid]');
  if (!btn) return;
  el.trReceiverId.value = btn.dataset.pickRid;
});

el.btnTransfer.addEventListener('click', () => {
  if (!currentUser) return;
  const res = currentUser.transfer(el.trAmount.value, el.trReceiverId.value);
  if (!res.success) {
    setMsg(el.trMsg, res.msg, 'error');
    return;
  }
  el.trAmount.value = '';
  el.trReceiverId.value = '';
  setMsg(el.trMsg, res.msg, 'success');
  renderDashboard();
});

// Tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tabId = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `tab-${tabId}`);
    });
    if (tabId === 'history') renderHistory();
    if (tabId === 'transfer') renderReceiverChips();
  });
});

el.historyFilterGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  historyFilter = btn.dataset.filter;
  el.historyFilterGroup.querySelectorAll('.chip').forEach((c) => {
    c.classList.toggle('active', c === btn);
  });
  renderHistory();
});

el.btnRefreshHistory.addEventListener('click', renderHistory);

// JSON Export / Import
el.btnExportJson.addEventListener('click', () => {
  const blob = new Blob([exportAccountsJson()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'account_details.json';
  a.click();
  URL.revokeObjectURL(url);
});

el.inputImportJson.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    importAccountsJson(text);
    renderRegisteredList();
    if (currentUser && accounts[currentUser.uid]) {
      currentUser = accounts[currentUser.uid];
      renderDashboard('Imported account_details.json successfully');
    } else {
      setMsg(el.loginMsg, 'Imported account_details.json successfully', 'success');
    }
  } catch (err) {
    setMsg(el.loginMsg, `Import failed: ${err.message}`, 'error');
  } finally {
    e.target.value = '';
  }
});

// Initialize with demo accounts if completely empty on first visit
if (Object.keys(accounts).length === 0) {
  seedDemoAccounts();
}
renderRegisteredList();
