/**
 * PyBank Web Engine — Faithful browser port of Banker.py
 * Stores user accounts in localStorage using the same schema as account_details.json.
 */

const STORAGE_KEY = 'pybank_accounts_v1';

function formatDateTime(dateObj = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${pad(dateObj.getDate())}-${pad(dateObj.getMonth() + 1)}-${dateObj.getFullYear()}`;
  const time = `${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
  return { date, time };
}

function isAlphaWithSpaces(str) {
  const stripped = str.replace(/ /g, '');
  return stripped.length > 0 && /^[A-Za-z]+$/.test(stripped);
}

function isPositiveDigits(str) {
  return /^\d+$/.test(String(str).trim());
}

export class BankAccount {
  constructor(name, uid, password, initialData = null) {
    this.name = name;
    this.uid = String(uid);
    this.password = password;

    if (initialData) {
      this.balance = Number(initialData.balance) || 0;
      this.history = Array.isArray(initialData.history) ? initialData.history : [];
      this.block_details = initialData.block_details || {
        block_status: false,
        attempts: 0,
        unblock_time: 0,
      };
    } else {
      this.balance = 0;
      const { date, time } = formatDateTime();
      this.history = [
        {
          date,
          time,
          balance: 0,
          type: 'account created',
          amount: 0,
          note: 'Account Created Successfully',
        },
      ];
      this.block_details = {
        block_status: false,
        attempts: 0,
        unblock_time: 0,
      };
    }
  }

  getAmount(rawAmount) {
    const trimmed = String(rawAmount ?? '').trim();
    if (!isPositiveDigits(trimmed)) return false;
    const amount = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(amount) || amount <= 0) return false;
    if (amount > this.balance) return 0;
    return amount;
  }

  deposit(rawAmount) {
    const trimmed = String(rawAmount ?? '').trim();
    if (!isPositiveDigits(trimmed)) {
      return { success: false, msg: 'Invalid amount' };
    }
    const amount = Number.parseInt(trimmed, 10);
    if (amount <= 0) {
      return { success: false, msg: 'Invalid amount' };
    }
    this.balance += amount;
    const { date, time } = formatDateTime();
    this.history.push({
      date,
      time,
      amount,
      type: 'deposit',
      balance: this.balance,
      note: `${amount} deposited`,
    });
    saveData();
    return { success: true, msg: `${amount} Deposited` };
  }

  withdraw(rawAmount) {
    const amount = this.getAmount(rawAmount);
    if (amount === false) {
      return { success: false, msg: 'Invalid amount' };
    }
    if (amount === 0) {
      return { success: false, msg: 'Not enough Money' };
    }
    this.balance -= amount;
    const { date, time } = formatDateTime();
    this.history.push({
      date,
      time,
      amount,
      type: 'withdraw',
      balance: this.balance,
      note: `${amount} withdrawal`,
    });
    saveData();
    return { success: true, msg: `${amount} Withdrawn` };
  }

  transfer(rawAmount, receiverId) {
    const rid = String(receiverId ?? '').trim();
    if (!accounts[rid]) {
      return { success: false, msg: `${rid || '(empty)'} no account found` };
    }
    if (rid === this.uid) {
      return { success: false, msg: 'Can not transfer ourself' };
    }
    const receiver = accounts[rid];
    const amount = this.getAmount(rawAmount);
    if (amount === false) {
      return { success: false, msg: 'Invalid amount' };
    }
    if (amount === 0) {
      return { success: false, msg: 'Not enough Money' };
    }

    this.balance -= amount;
    receiver.balance += amount;
    const { date, time } = formatDateTime();

    this.history.push({
      date,
      time,
      amount,
      type: 'transfer',
      balance: this.balance,
      note: `${amount} transferred to ${receiver.name}`,
    });
    receiver.history.push({
      date,
      time,
      amount,
      type: 'received',
      balance: receiver.balance,
      note: `${amount} received from ${this.name}`,
    });
    saveData();
    return { success: true, msg: `${amount} transferred to ${receiver.name}` };
  }
}

export const accounts = {};

export function loadData() {
  Object.keys(accounts).forEach((k) => delete accounts[k]);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    for (const [uid, userData] of Object.entries(data)) {
      accounts[uid] = new BankAccount(userData.name, uid, userData.password, userData);
    }
  } catch (err) {
    console.error('Failed to load accounts:', err);
  }
}

export function saveData() {
  try {
    const data = {};
    for (const [uid, user] of Object.entries(accounts)) {
      data[uid] = {
        name: user.name,
        uid: user.uid,
        password: user.password,
        balance: user.balance,
        history: user.history,
        block_details: user.block_details,
      };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Failed to save accounts:', err);
  }
}

export function login(rawUid, password) {
  const uid = String(rawUid ?? '').trim();
  if (!accounts[uid]) {
    return { success: false, msg: 'No such User ID', cause: 'uid' };
  }
  const user = accounts[uid];

  if (user.block_details?.block_status) {
    const now = Date.now();
    const unblockTs = Number(user.block_details.unblock_time) || 0;
    if (now >= unblockTs) {
      user.block_details = { block_status: false, attempts: 0, unblock_time: 0 };
    } else {
      const remSec = Math.ceil((unblockTs - now) / 1000);
      const mins = Math.floor(remSec / 60);
      const secs = remSec % 60;
      return {
        success: false,
        msg: `Account blocked for ${mins}m ${secs}s`,
        cause: 'uid',
      };
    }
  }

  if (password !== user.password) {
    user.block_details.attempts = (user.block_details.attempts || 0) + 1;
    if (user.block_details.attempts >= 3) {
      user.block_details.block_status = true;
      user.block_details.attempts = 0;
      user.block_details.unblock_time = Date.now() + 60 * 60 * 1000;
      saveData();
      return { success: false, msg: 'Account Blocked for 1Hr', cause: 'pass' };
    }
    saveData();
    return {
      success: false,
      msg: `Wrong Password (${3 - user.block_details.attempts} attempts left)`,
      cause: 'pass',
    };
  }

  user.block_details = { block_status: false, attempts: 0, unblock_time: 0 };
  saveData();
  return { success: true, msg: '', cause: null, user };
}

export function createAccount(rawName, password) {
  const name = String(rawName ?? '').trim();
  if (!isAlphaWithSpaces(name)) {
    return { success: false, msg: 'Invalid name (letters and spaces only)', cause: 'name' };
  }
  if (!password) {
    return { success: false, msg: 'Create Password', cause: 'pass' };
  }

  let uid = String(Math.floor(1000 + Math.random() * 9001));
  while (accounts[uid]) {
    uid = String(Math.floor(1000 + Math.random() * 9001));
  }

  const user = new BankAccount(name, uid, password);
  accounts[uid] = user;
  saveData();
  return { success: true, msg: '', cause: null, user };
}

export function seedDemoAccounts() {
  if (!accounts['1001']) {
    const alice = new BankAccount('Alice Sharma', '1001', '1234');
    alice.balance = 5000;
    const { date, time } = formatDateTime();
    alice.history.push({
      date,
      time,
      amount: 5000,
      type: 'deposit',
      balance: 5000,
      note: '5000 deposited',
    });
    accounts['1001'] = alice;
  }
  if (!accounts['1002']) {
    const bob = new BankAccount('Bob Verma', '1002', '1234');
    bob.balance = 2500;
    const { date, time } = formatDateTime();
    bob.history.push({
      date,
      time,
      amount: 2500,
      type: 'deposit',
      balance: 2500,
      note: '2500 deposited',
    });
    accounts['1002'] = bob;
  }
  saveData();
}

export function exportAccountsJson() {
  const data = {};
  for (const [uid, user] of Object.entries(accounts)) {
    data[uid] = {
      name: user.name,
      uid: user.uid,
      password: user.password,
      balance: user.balance,
      history: user.history,
    };
  }
  return JSON.stringify(data, null, 4);
}

export function importAccountsJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid JSON structure');
  }
  for (const [uid, userData] of Object.entries(parsed)) {
    if (!userData || typeof userData.name !== 'string' || typeof userData.password !== 'string') {
      throw new Error(`Invalid account entry for UID ${uid}`);
    }
    accounts[uid] = new BankAccount(userData.name, uid, userData.password, userData);
  }
  saveData();
}

loadData();
