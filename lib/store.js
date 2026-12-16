'use strict';

const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

/* =========================================================
   Configuration
   ========================================================= */

const INCOME_CATEGORIES = Object.freeze([
  'Salary',
  'Freelance',
  'Investments',
  'Business',
  'Other',
]);

const EXPENSE_CATEGORIES = Object.freeze([
  'Housing',
  'Groceries',
  'Dining',
  'Transport',
  'Utilities',
  'Health',
  'Entertainment',
  'Shopping',
  'Travel',
  'Other',
]);

const DEFAULT_BUDGETS = Object.freeze({
  Housing: 1800,
  Groceries: 600,
  Dining: 200,
  Transport: 150,
  Utilities: 200,
  Health: 100,
  Entertainment: 80,
  Shopping: 250,
  Travel: 300,
  Other: 150,
});

const MAX_AMOUNT = 100000000;
const MAX_DESCRIPTION = 80;

const DATABASE_FILE = process.env.FINORA_DB_FILE
  ? path.resolve(process.env.FINORA_DB_FILE)
  : path.join(__dirname, '..', 'data', 'finora.sqlite');

// Data written by the previous JSON-file version of the store.
const LEGACY_JSON_FILE = process.env.FINORA_LEGACY_JSON_FILE
  ? path.resolve(process.env.FINORA_LEGACY_JSON_FILE)
  : path.join(__dirname, '..', 'data', 'finance.json');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    description TEXT NOT NULL,
    amount REAL NOT NULL CHECK (amount > 0),
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_entries_date ON entries (date);
  CREATE INDEX IF NOT EXISTS idx_entries_type_date ON entries (type, date);

  CREATE TABLE IF NOT EXISTS budgets (
    category TEXT PRIMARY KEY,
    amount REAL NOT NULL CHECK (amount >= 0)
  );

  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`;

/* =========================================================
   Helpers
   ========================================================= */

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
  }
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  return toISODate(parsed) === value;
}

function nextMonthISO(day) {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const key = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}`;
  return `${key}-${String(day).padStart(2, '0')}`;
}

/* =========================================================
   Seed data (previously hardcoded in public/app.js)
   ========================================================= */

function createSeedState() {
  const entries = [
    { type: 'income', description: 'Monthly salary', amount: 5400, category: 'Salary', date: nextMonthISO(1) },
    { type: 'income', description: 'Freelance project', amount: 950, category: 'Freelance', date: nextMonthISO(12) },
    { type: 'income', description: 'Dividend payout', amount: 120, category: 'Investments', date: nextMonthISO(20) },
    { type: 'expense', description: 'Rent payment', amount: 1750, category: 'Housing', date: nextMonthISO(2) },
    { type: 'expense', description: 'Grocery run', amount: 184.6, category: 'Groceries', date: nextMonthISO(5) },
    { type: 'expense', description: 'Electricity & water', amount: 142.75, category: 'Utilities', date: nextMonthISO(8) },
    { type: 'expense', description: 'Monthly transit pass', amount: 92, category: 'Transport', date: nextMonthISO(3) },
    { type: 'expense', description: 'Dinner with friends', amount: 76.5, category: 'Dining', date: nextMonthISO(9) },
    { type: 'expense', description: 'Gym membership', amount: 45, category: 'Health', date: nextMonthISO(4) },
    { type: 'expense', description: 'Streaming subscriptions', amount: 32.99, category: 'Entertainment', date: nextMonthISO(6) },
    { type: 'expense', description: 'New running shoes', amount: 129.99, category: 'Shopping', date: nextMonthISO(14) },
    { type: 'expense', description: 'Weekend trip', amount: 320, category: 'Travel', date: nextMonthISO(18) },
  ].map((entry) => ({ id: randomUUID(), ...entry }));

  return { entries, budgets: { ...DEFAULT_BUDGETS } };
}

/* =========================================================
   Normalisation (used for legacy JSON import)
   ========================================================= */

function normalizeStoredEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;

  const type = entry.type === 'income' || entry.type === 'expense' ? entry.type : null;
  if (!type) return null;

  const description = typeof entry.description === 'string' ? entry.description.trim().slice(0, MAX_DESCRIPTION) : '';
  const amount = round2(Number(entry.amount));
  const date = typeof entry.date === 'string' ? entry.date : '';
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  if (!description || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT || !isValidISODate(date)) {
    return null;
  }

  const category = categories.includes(entry.category) ? entry.category : 'Other';

  return {
    id: typeof entry.id === 'string' && entry.id ? entry.id : randomUUID(),
    type,
    description,
    amount,
    category,
    date,
  };
}

function normalizeBudgets(raw) {
  const budgets = {};

  for (const category of EXPENSE_CATEGORIES) {
    const candidate = raw && typeof raw === 'object' ? Number(raw[category]) : NaN;
    budgets[category] =
      Number.isFinite(candidate) && candidate >= 0 && candidate <= MAX_AMOUNT
        ? round2(candidate)
        : DEFAULT_BUDGETS[category];
  }

  return budgets;
}

function normalizeLegacyState(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) {
    throw new Error('missing entries array');
  }

  return {
    entries: raw.entries.map(normalizeStoredEntry).filter(Boolean),
    budgets: normalizeBudgets(raw.budgets),
  };
}

/* =========================================================
   Database
   ========================================================= */

let db = null;
let statements = null;

function assertReady() {
  if (!db || !statements) throw new Error('The store has not been initialised.');
}

function readLegacyState() {
  let raw;

  try {
    raw = fs.readFileSync(LEGACY_JSON_FILE, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    console.warn(`Could not read legacy JSON data file: ${error.message}`);
    return null;
  }

  try {
    const legacy = normalizeLegacyState(JSON.parse(raw));
    console.log(`Migrating ${legacy.entries.length} entries from ${LEGACY_JSON_FILE}`);
    return legacy;
  } catch (error) {
    console.warn(`Skipping legacy JSON data file (${error.message}); starting with demo data.`);
    return null;
  }
}

function insertEntries(entries) {
  const seenIds = new Set();

  for (const entry of entries) {
    const id = seenIds.has(entry.id) ? randomUUID() : entry.id;
    seenIds.add(id);

    statements.insertEntry.run({
      id,
      type: entry.type,
      description: entry.description,
      amount: entry.amount,
      category: entry.category,
      date: entry.date,
    });
  }
}

function ensureBudgets() {
  for (const category of EXPENSE_CATEGORIES) {
    statements.ensureBudget.run(category, DEFAULT_BUDGETS[category]);
  }
}

function seedDatabase() {
  const legacy = readLegacyState();
  const initial = legacy || createSeedState();

  const seed = db.transaction(() => {
    insertEntries(initial.entries);

    for (const category of EXPENSE_CATEGORIES) {
      statements.upsertBudget.run(category, round2(initial.budgets[category]));
    }

    statements.setMeta.run('seeded', new Date().toISOString());
  });

  seed();

  if (legacy) {
    try {
      fs.renameSync(LEGACY_JSON_FILE, `${LEGACY_JSON_FILE}.migrated`);
    } catch (error) {
      console.warn(`Could not rename legacy data file: ${error.message}`);
    }
  }
}

function readBudgets() {
  const stored = new Map(statements.listBudgets.all().map((row) => [row.category, row.amount]));
  const budgets = {};

  for (const category of EXPENSE_CATEGORIES) {
    const value = stored.get(category);
    budgets[category] =
      Number.isFinite(value) && value >= 0 && value <= MAX_AMOUNT
        ? round2(value)
        : DEFAULT_BUDGETS[category];
  }

  return budgets;
}

function init() {
  if (db) return getState();

  fs.mkdirSync(path.dirname(DATABASE_FILE), { recursive: true });

  db = new Database(DATABASE_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);

  statements = {
    listEntries: db.prepare(
      'SELECT id, type, description, amount, category, date FROM entries ORDER BY rowid'
    ),
    findEntry: db.prepare(
      'SELECT id, type, description, amount, category, date FROM entries WHERE id = ?'
    ),
    insertEntry: db.prepare(
      'INSERT INTO entries (id, type, description, amount, category, date) VALUES (@id, @type, @description, @amount, @category, @date)'
    ),
    deleteEntry: db.prepare('DELETE FROM entries WHERE id = ?'),
    listBudgets: db.prepare('SELECT category, amount FROM budgets'),
    ensureBudget: db.prepare('INSERT OR IGNORE INTO budgets (category, amount) VALUES (?, ?)'),
    upsertBudget: db.prepare(
      'INSERT INTO budgets (category, amount) VALUES (?, ?) ON CONFLICT(category) DO UPDATE SET amount = excluded.amount'
    ),
    getMeta: db.prepare('SELECT value FROM meta WHERE key = ?'),
    setMeta: db.prepare(
      'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    ),
  };

  if (statements.getMeta.get('seeded')) {
    ensureBudgets();
  } else {
    seedDatabase();
  }

  return getState();
}

function close() {
  if (!db) return;
  db.close();
  db = null;
  statements = null;
}

function getState() {
  assertReady();

  return {
    entries: statements.listEntries.all(),
    budgets: readBudgets(),
  };
}

/* =========================================================
   Mutations
   ========================================================= */

function addEntry(input) {
  assertReady();

  if (!input || typeof input !== 'object') {
    throw new ValidationError('An entry payload is required.');
  }

  const type = input.type;
  if (type !== 'income' && type !== 'expense') {
    throw new ValidationError('Type must be "income" or "expense".');
  }

  const description =
    typeof input.description === 'string'
      ? input.description.trim().replace(/\s+/g, ' ').slice(0, MAX_DESCRIPTION)
      : '';
  if (!description) {
    throw new ValidationError('Description is required.');
  }

  const amount = round2(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ValidationError('Amount must be greater than zero.');
  }
  if (amount > MAX_AMOUNT) {
    throw new ValidationError(`Amount must be ${MAX_AMOUNT} or less.`);
  }

  const date = typeof input.date === 'string' ? input.date : '';
  if (!isValidISODate(date)) {
    throw new ValidationError('Date must be a valid ISO date (YYYY-MM-DD).');
  }

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!categories.includes(input.category)) {
    throw new ValidationError('Category is not valid for this entry type.');
  }

  const entry = {
    id: randomUUID(),
    type,
    description,
    amount,
    category: input.category,
    date,
  };

  statements.insertEntry.run(entry);

  return entry;
}

function deleteEntry(id) {
  assertReady();

  const entry = statements.findEntry.get(id);
  if (!entry) return null;

  statements.deleteEntry.run(id);

  return entry;
}

function setBudget(category, value) {
  assertReady();

  if (!EXPENSE_CATEGORIES.includes(category)) {
    throw new ValidationError('Unknown budget category.');
  }

  const amount = round2(Number(value));
  if (!Number.isFinite(amount) || amount < 0) {
    throw new ValidationError('Budget must be zero or greater.');
  }
  if (amount > MAX_AMOUNT) {
    throw new ValidationError(`Budget must be ${MAX_AMOUNT} or less.`);
  }

  statements.upsertBudget.run(category, amount);

  return { category, value: amount, budgets: readBudgets() };
}

module.exports = {
  DATABASE_FILE,
  LEGACY_JSON_FILE,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  DEFAULT_BUDGETS,
  ValidationError,
  init,
  close,
  getState,
  addEntry,
  deleteEntry,
  setBudget,
};
