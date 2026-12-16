'use strict';

/* =========================================================
   Constants
   ========================================================= */

let INCOME_CATEGORIES = [];
let EXPENSE_CATEGORIES = [];

const CATEGORY_COLORS = {
  Salary: '#10b981',
  Freelance: '#0ea5e9',
  Investments: '#8b5cf6',
  Business: '#f59e0b',
  Housing: '#6366f1',
  Groceries: '#10b981',
  Dining: '#f59e0b',
  Transport: '#0ea5e9',
  Utilities: '#8b5cf6',
  Health: '#ec4899',
  Entertainment: '#f97316',
  Shopping: '#14b8a6',
  Travel: '#ef4444',
  Other: '#64748b',
};

const ICONS = {
  income:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/></svg>',
  expense:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18"/><path d="M7 15h4"/></svg>',
  wallet:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.2A2.2 2.2 0 0 1 6.2 6h11.6A2.2 2.2 0 0 1 20 8.2v8.6a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 16.8V8.2Z"/><path d="M4 9h13"/><path d="M16.5 13.4h.01"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l.8 12.2a1.8 1.8 0 0 0 1.8 1.7h5.8a1.8 1.8 0 0 0 1.8-1.7L17.5 7"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
  alert:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 3.5 19h17L12 4Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>',
  info:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3 10h18"/></svg>',
  receipt:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6"/><path d="M9 12h6"/></svg>',
};

const ROUTES = {
  dashboard: { title: 'Overview' },
  income: { title: 'Income' },
  expenses: { title: 'Expenses' },
  budget: { title: 'Budget' },
};

/* =========================================================
   Dates
   ========================================================= */

const now = new Date();
const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
const NEXT_MONTH_KEY = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}`;
const NEXT_MONTH_LABEL = nextMonthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const SHORT_MONTH = nextMonthDate.toLocaleDateString('en-US', { month: 'short' });
const TODAY = toISODate(now);

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseISODate(value) {
  return new Date(`${value}T00:00:00`);
}

function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseISODate(value);
  if (Number.isNaN(parsed.getTime())) return false;
  return toISODate(parsed) === value;
}

function formatShortDate(value) {
  return parseISODate(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatMediumDate(value) {
  return parseISODate(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function monthLabelForDate(value) {
  return parseISODate(value).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/* =========================================================
   Formatting + small helpers
   ========================================================= */

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function money(value) {
  return currencyFormatter.format(value);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[character];
  });
}

function entryCount(count) {
  return `${count} ${count === 1 ? 'entry' : 'entries'}`;
}

function sumAmounts(entries) {
  return round2(entries.reduce((total, entry) => total + entry.amount, 0));
}

/* =========================================================
   State
   ========================================================= */

let state = { entries: [], budgets: {} };
let stateLoaded = false;
let loadingState = false;

async function requestJSON(url, { method = 'GET', body, keepalive = false } = {}) {
  const options = {
    method,
    keepalive,
    headers: { Accept: 'application/json' },
  };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  let payload = null;
  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }

  if (!response.ok) {
    throw new Error((payload && payload.error) || `Request failed with status ${response.status}.`);
  }

  return payload;
}

async function loadState() {
  const payload = await requestJSON('/api/state');

  if (!payload || !Array.isArray(payload.entries) || !payload.budgets) {
    throw new Error('The server returned an unexpected response.');
  }

  const categories = payload.categories || {};
  if (Array.isArray(categories.income)) INCOME_CATEGORIES = categories.income;
  if (Array.isArray(categories.expense)) EXPENSE_CATEGORIES = categories.expense;

  state = { entries: payload.entries, budgets: payload.budgets };
  stateLoaded = true;
}

async function startApp() {
  if (loadingState) return;
  loadingState = true;

  try {
    await loadState();
  } catch (error) {
    renderLoadError();
    return;
  } finally {
    loadingState = false;
  }

  updateSidebarSummary();
  render();
}

/* =========================================================
   Derived data
   ========================================================= */

function nextMonthEntries(type) {
  return state.entries.filter(
    (entry) => entry.type === type && entry.date.slice(0, 7) === NEXT_MONTH_KEY
  );
}

function expensesByCategory() {
  const totals = {};
  for (const entry of nextMonthEntries('expense')) {
    totals[entry.category] = (totals[entry.category] || 0) + entry.amount;
  }
  return totals;
}

function totalBudget() {
  return round2(
    EXPENSE_CATEGORIES.reduce((total, category) => total + (Number(state.budgets[category]) || 0), 0)
  );
}

function budgetPercent(spent, limit) {
  if (limit > 0) return (spent / limit) * 100;
  return spent > 0 ? 100 : 0;
}

/* =========================================================
   Page building blocks
   ========================================================= */

function pageHead(eyebrow, title, subtitle, actions = '') {
  return `
    <header class="page-head">
      <div>
        <p class="eyebrow">${eyebrow}</p>
        <h1>${title}</h1>
        <p class="page-sub">${subtitle}</p>
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </header>`;
}

function emptyState(icon, title, text, buttonLabel, extraClass = '') {
  return `
    <div class="empty ${extraClass}">
      <div class="empty-icon">${icon}</div>
      <h3>${title}</h3>
      <p>${text}</p>
      ${
        buttonLabel
          ? `<button class="btn btn-ghost btn-sm" type="button" data-focus-form>${buttonLabel}</button>`
          : ''
      }
    </div>`;
}

/* =========================================================
   Dashboard
   ========================================================= */

function renderDashboard() {
  const incomeEntries = nextMonthEntries('income');
  const expenseEntries = nextMonthEntries('expense');
  const income = sumAmounts(incomeEntries);
  const expenses = sumAmounts(expenseEntries);
  const net = round2(income - expenses);

  let netMeta = 'No activity recorded yet';
  if (incomeEntries.length || expenseEntries.length) {
    if (net < 0) {
      netMeta = `Spending exceeds income by ${money(Math.abs(net))}`;
    } else if (income > 0) {
      netMeta = `${Math.round((net / income) * 100)}% of income kept`;
    } else {
      netMeta = 'Add income to complete the picture';
    }
  }

  return `
    <div class="page">
      ${pageHead(
        'Dashboard',
        'Overview',
        `Your finances for <strong>${NEXT_MONTH_LABEL}</strong> at a glance.`,
        `<a class="btn btn-ghost btn-sm" href="#/income">Add income</a>
         <a class="btn btn-primary btn-sm" href="#/expenses">Add expense</a>`
      )}

      <section class="stat-grid" aria-label="Next month summary">
        <article class="stat-card">
          <div class="stat-top">
            <span class="stat-label">Total income</span>
            <span class="stat-icon income">${ICONS.income}</span>
          </div>
          <p class="stat-value">${money(income)}</p>
          <p class="stat-meta"><span class="dot green"></span>${entryCount(incomeEntries.length)} in ${SHORT_MONTH}</p>
        </article>

        <article class="stat-card">
          <div class="stat-top">
            <span class="stat-label">Total expenses</span>
            <span class="stat-icon expense">${ICONS.expense}</span>
          </div>
          <p class="stat-value">${money(expenses)}</p>
          <p class="stat-meta"><span class="dot red"></span>${entryCount(expenseEntries.length)} in ${SHORT_MONTH}</p>
        </article>

        <article class="stat-card net">
          <div class="stat-top">
            <span class="stat-label">Net balance</span>
            <span class="stat-icon">${ICONS.wallet}</span>
          </div>
          <p class="stat-value">${money(net)}</p>
          <p class="stat-meta">${netMeta}</p>
        </article>
      </section>

      <section class="dash-grid">
        ${renderBudgetSnapshot()}
        ${renderSpendingMix()}
      </section>

      ${renderActivityCard()}
    </div>`;
}

function renderBudgetSnapshot() {
  const spentMap = expensesByCategory();
  const totalSpent = sumAmounts(nextMonthEntries('expense'));
  const limit = totalBudget();
  const remaining = round2(limit - totalSpent);
  const percent = budgetPercent(totalSpent, limit);

  const rows = EXPENSE_CATEGORIES.map((name) => ({
    name,
    spent: round2(spentMap[name] || 0),
    limit: Number(state.budgets[name]) || 0,
  }))
    .filter((row) => row.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5)
    .map((row) => {
      const rowPercent = budgetPercent(row.spent, row.limit);
      return `
        <div class="snapshot-row">
          <div class="snapshot-row-top">
            <span class="snapshot-name">
              <span class="dot" style="background:${CATEGORY_COLORS[row.name]}"></span>${row.name}
            </span>
            <span class="snapshot-amount">${money(row.spent)} <span class="muted">/ ${money(row.limit)}</span></span>
          </div>
          <div class="bar sm ${rowPercent > 100 ? 'over' : ''}">
            <span style="width:${clamp(rowPercent, 0, 100)}%"></span>
          </div>
        </div>`;
    })
    .join('');

  return `
    <article class="card snapshot">
      <div class="card-head">
        <div>
          <h2>Budget snapshot</h2>
          <p>${NEXT_MONTH_LABEL} spending against your limits</p>
        </div>
        <a class="text-link" href="#/budget">Manage</a>
      </div>

      <div class="snapshot-summary">
        <div>
          <span class="mini-label">Remaining budget</span>
          <strong class="snapshot-value ${remaining < 0 ? 'negative' : ''}">${money(remaining)}</strong>
        </div>
        <div class="snapshot-right"><span>${money(totalSpent)}</span> of ${money(limit)} spent</div>
      </div>

      <div class="bar ${percent > 100 ? 'over' : ''}" aria-hidden="true">
        <span style="width:${clamp(percent, 0, 100)}%"></span>
      </div>

      <div class="snapshot-list">
        ${
          rows ||
          `<div class="mini-empty">No expenses recorded for ${SHORT_MONTH} yet. <a href="#/expenses">Add an expense</a></div>`
        }
      </div>
    </article>`;
}

function renderSpendingMix() {
  const spentMap = expensesByCategory();
  const totalSpent = sumAmounts(nextMonthEntries('expense'));
  const groups = EXPENSE_CATEGORIES.map((name) => ({
    name,
    amount: round2(spentMap[name] || 0),
    color: CATEGORY_COLORS[name],
  }))
    .filter((group) => group.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const header = `
    <div class="card-head">
      <div>
        <h2>Spending mix</h2>
        <p>Where your money is going in ${SHORT_MONTH}</p>
      </div>
    </div>`;

  if (!totalSpent || !groups.length) {
    return `
      <article class="card mix">
        ${header}
        <div class="mini-empty tall">No spending to show for ${SHORT_MONTH} yet.<br />Add an expense to see the breakdown.</div>
      </article>`;
  }

  let mix = groups.slice(0, 4);
  if (groups.length > 4) {
    const rest = round2(groups.slice(4).reduce((total, group) => total + group.amount, 0));
    mix = mix.concat({ name: 'Everything else', amount: rest, color: '#94a3b8' });
  }

  let cursor = 0;
  const stops = mix
    .map((item) => {
      const start = cursor;
      cursor += (item.amount / totalSpent) * 100;
      return `${item.color} ${start.toFixed(2)}% ${Math.min(cursor, 100).toFixed(2)}%`;
    })
    .join(', ');

  const legend = mix
    .map(
      (item) => `
        <li>
          <span class="dot" style="background:${item.color}"></span>
          <span class="legend-name">${item.name}</span>
          <span class="legend-pct">${Math.round((item.amount / totalSpent) * 100)}%</span>
          <span class="legend-amt">${money(item.amount)}</span>
        </li>`
    )
    .join('');

  return `
    <article class="card mix">
      ${header}
      <div class="mix-body">
        <div class="donut" style="background: conic-gradient(${stops})" role="img" aria-label="Spending breakdown by category">
          <div class="donut-center">
            <strong>${money(totalSpent)}</strong>
            <span>Total spent</span>
          </div>
        </div>
        <ul class="legend">${legend}</ul>
      </div>
    </article>`;
}

function renderActivityCard() {
  const entries = nextMonthEntries('income')
    .concat(nextMonthEntries('expense'))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  const rows = entries
    .map((entry) => {
      const isIncome = entry.type === 'income';
      return `
        <div class="activity-row">
          <span class="activity-date">${formatShortDate(entry.date)}</span>
          <div class="activity-main">
            <strong>${escapeHtml(entry.description)}</strong>
            <span class="cat-pill"><i style="background:${CATEGORY_COLORS[entry.category] || '#94a3b8'}"></i>${entry.category}</span>
          </div>
          <span class="activity-amount ${isIncome ? 'positive' : 'negative-amount'}">
            ${isIncome ? '+' : '−'}${money(entry.amount)}
          </span>
        </div>`;
    })
    .join('');

  return `
    <article class="card activity">
      <div class="card-head">
        <div>
          <h2>Next month's activity</h2>
          <p>Income and expenses recorded for ${NEXT_MONTH_LABEL}</p>
        </div>
        <a class="text-link" href="#/expenses">View expenses</a>
      </div>

      ${
        rows
          ? `<div class="table-head activity-head">
               <span>Date</span><span>Entry</span><span class="right">Amount</span>
             </div>
             <div class="activity-list">${rows}</div>`
          : emptyState(
              ICONS.receipt,
              'Nothing on the calendar',
              `Add income or expenses for ${NEXT_MONTH_LABEL} to see them here.`,
              ''
            )
      }
    </article>`;
}

/* =========================================================
   Income / Expenses
   ========================================================= */

function renderEntryPage(type) {
  const isIncome = type === 'income';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const entries = state.entries
    .filter((entry) => entry.type === type)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = sumAmounts(entries);
  const monthTotal = sumAmounts(nextMonthEntries(type));

  const options = categories.map((category) => `<option value="${category}">${category}</option>`).join('');

  const rows = entries
    .map((entry) => {
      const color = CATEGORY_COLORS[entry.category] || '#94a3b8';
      return `
        <div class="entry-row">
          <span class="entry-date">${formatMediumDate(entry.date)}</span>
          <div class="entry-desc">
            <strong title="${escapeHtml(entry.description)}">${escapeHtml(entry.description)}</strong>
            <span class="cat-pill"><i style="background:${color}"></i>${entry.category}</span>
          </div>
          <span class="entry-amount ${isIncome ? 'positive' : 'negative-amount'}">
            ${isIncome ? '+' : '−'}${money(entry.amount)}
          </span>
          <button
            class="icon-btn danger"
            type="button"
            data-delete-id="${entry.id}"
            aria-label="Delete ${escapeHtml(entry.description)}"
            title="Delete entry"
          >${ICONS.trash}</button>
        </div>`;
    })
    .join('');

  return `
    <div class="page">
      ${pageHead(
        isIncome ? 'Money in' : 'Money out',
        isIncome ? 'Income' : 'Expenses',
        `Record and review money ${isIncome ? 'coming in' : 'going out'}. Dashboard totals reflect <strong>${NEXT_MONTH_LABEL}</strong>.`,
        `<span class="pill-stat"><span>${SHORT_MONTH} total</span><strong class="${isIncome ? 'positive' : ''}">${money(monthTotal)}</strong></span>`
      )}

      <div class="split">
        <section class="card form-card">
          <div class="card-head">
            <div>
              <h2>Add ${isIncome ? 'income' : 'expense'}</h2>
              <p>${isIncome ? 'Log a payment you received or expect.' : 'Log a purchase or an upcoming bill.'}</p>
            </div>
          </div>

          <form class="entry-form" data-entry-form="${type}">
            <div class="field">
              <label for="description">Description</label>
              <input
                id="description"
                name="description"
                type="text"
                placeholder="${isIncome ? 'e.g. Monthly salary' : 'e.g. Weekly groceries'}"
                maxlength="80"
                autocomplete="off"
                required
              />
            </div>

            <div class="field-row">
              <div class="field">
                <label for="amount">Amount</label>
                <div class="input-affix">
                  <span aria-hidden="true">$</span>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    max="100000000"
                    step="0.01"
                    inputmode="decimal"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
              <div class="field">
                <label for="date">Date</label>
                <input id="date" name="date" type="date" value="${TODAY}" required />
              </div>
            </div>

            <div class="field">
              <label for="category">Category</label>
              <select id="category" name="category" required>${options}</select>
            </div>

            <button class="btn btn-primary btn-block" type="submit">
              Add ${isIncome ? 'income' : 'expense'}
            </button>
          </form>

          <p class="form-note">
            ${ICONS.info}
            <span>Dashboard totals are based on ${NEXT_MONTH_LABEL}. You can record an entry for any month.</span>
          </p>
        </section>

        <section class="card list-card">
          <div class="card-head">
            <div>
              <h2>All ${isIncome ? 'income' : 'expenses'}</h2>
              <p>${entryCount(entries.length)} · ${money(total)} total</p>
            </div>
            <span class="soft-badge">${SHORT_MONTH}: ${money(monthTotal)}</span>
          </div>

          ${
            rows
              ? `<div class="table-head entry-head">
                   <span>Date</span><span>Description</span><span class="right">Amount</span><span></span>
                 </div>
                 <div class="entry-list">${rows}</div>`
              : emptyState(
                  isIncome ? ICONS.income : ICONS.expense,
                  `No ${isIncome ? 'income' : 'expenses'} recorded`,
                  `Use the form to add your first ${isIncome ? 'income' : 'expense'} entry.`,
                  `Add ${isIncome ? 'income' : 'expense'}`
                )
          }
        </section>
      </div>
    </div>`;
}

/* =========================================================
   Budget
   ========================================================= */

function renderBudget() {
  const limit = totalBudget();
  const spent = sumAmounts(nextMonthEntries('expense'));
  const remaining = round2(limit - spent);
  const percent = budgetPercent(spent, limit);
  const spentMap = expensesByCategory();

  const rows = EXPENSE_CATEGORIES.map((category) =>
    renderBudgetRow(category, round2(spentMap[category] || 0))
  ).join('');

  return `
    <div class="page">
      ${pageHead('Planning', 'Budget', `Set monthly spending limits and track ${NEXT_MONTH_LABEL}.`)}

      <section class="budget-summary card" aria-label="Budget summary">
        <div class="summary-item">
          <span class="mini-label">Monthly limit</span>
          <strong data-budget-limit>${money(limit)}</strong>
        </div>
        <div class="summary-item">
          <span class="mini-label">Spent in ${SHORT_MONTH}</span>
          <strong data-budget-spent>${money(spent)}</strong>
        </div>
        <div class="summary-item">
          <span class="mini-label">Remaining</span>
          <strong data-budget-remaining class="${remaining < 0 ? 'negative' : ''}">${money(remaining)}</strong>
        </div>
        <div class="summary-bar">
          <div class="bar ${percent > 100 ? 'over' : ''}" aria-hidden="true">
            <span data-budget-bar style="width:${clamp(percent, 0, 100)}%"></span>
          </div>
        </div>
      </section>

      <section class="card budget-card">
        <div class="card-head">
          <div>
            <h2>Category limits</h2>
            <p>Changes save automatically as you type.</p>
          </div>
          <span class="soft-badge">${EXPENSE_CATEGORIES.length} categories</span>
        </div>

        <div class="budget-list">${rows}</div>
      </section>

      <p class="form-note">
        ${ICONS.info}
        <span>Limits apply to ${NEXT_MONTH_LABEL}. Spending is calculated from expense entries dated in that month.</span>
      </p>
    </div>`;
}

function renderBudgetRow(category, spent) {
  const limit = Number(state.budgets[category]) || 0;
  const remaining = round2(limit - spent);
  const percent = budgetPercent(spent, limit);
  const over = remaining < 0;

  return `
    <div class="budget-row ${over ? 'over' : ''}" data-category="${category}">
      <div class="budget-main">
        <div class="budget-info">
          <span class="dot lg" style="background:${CATEGORY_COLORS[category]}"></span>
          <div>
            <h3>${category}</h3>
            <p data-spent-label>${money(spent)} of ${money(limit)}</p>
          </div>
        </div>
        <div class="budget-input">
          <span aria-hidden="true">$</span>
          <input
            type="number"
            min="0"
            max="100000000"
            step="0.01"
            value="${limit}"
            data-budget-category="${category}"
            aria-label="Monthly spending limit for ${category}"
          />
        </div>
      </div>

      <div class="bar ${over ? 'over' : ''}" aria-hidden="true">
        <span style="width:${clamp(percent, 0, 100)}%"></span>
      </div>

      <div class="budget-foot">
        <span data-pct-label>${Math.round(percent)}% used</span>
        <span data-remain-label class="${over ? 'over-text' : ''}">
          ${over ? `Over by ${money(Math.abs(remaining))}` : `${money(remaining)} left`}
        </span>
      </div>
    </div>`;
}

/* =========================================================
   Live budget updates
   ========================================================= */

function updateBudgetRow(category) {
  const row = Array.from(document.querySelectorAll('.budget-row')).find(
    (element) => element.dataset.category === category
  );
  if (!row) return;

  const spent = round2(expensesByCategory()[category] || 0);
  const limit = Number(state.budgets[category]) || 0;
  const remaining = round2(limit - spent);
  const percent = budgetPercent(spent, limit);
  const over = remaining < 0;

  row.classList.toggle('over', over);

  const bar = row.querySelector('.bar');
  if (bar) {
    bar.classList.toggle('over', over);
    const fill = bar.querySelector('span');
    if (fill) fill.style.width = `${clamp(percent, 0, 100)}%`;
  }

  const spentLabel = row.querySelector('[data-spent-label]');
  if (spentLabel) spentLabel.textContent = `${money(spent)} of ${money(limit)}`;

  const percentLabel = row.querySelector('[data-pct-label]');
  if (percentLabel) percentLabel.textContent = `${Math.round(percent)}% used`;

  const remainLabel = row.querySelector('[data-remain-label]');
  if (remainLabel) {
    remainLabel.textContent = over ? `Over by ${money(Math.abs(remaining))}` : `${money(remaining)} left`;
    remainLabel.classList.toggle('over-text', over);
  }
}

function updateBudgetSummary() {
  const limit = totalBudget();
  const spent = sumAmounts(nextMonthEntries('expense'));
  const remaining = round2(limit - spent);
  const percent = budgetPercent(spent, limit);

  document.querySelectorAll('[data-budget-limit]').forEach((element) => {
    element.textContent = money(limit);
  });
  document.querySelectorAll('[data-budget-spent]').forEach((element) => {
    element.textContent = money(spent);
  });
  document.querySelectorAll('[data-budget-remaining]').forEach((element) => {
    element.textContent = money(remaining);
    element.classList.toggle('negative', remaining < 0);
  });

  const bar = document.querySelector('[data-budget-bar]');
  if (bar) {
    bar.style.width = `${clamp(percent, 0, 100)}%`;
    if (bar.parentElement) bar.parentElement.classList.toggle('over', percent > 100);
  }

  updateSidebarSummary();
}

function updateSidebarSummary() {
  const limit = totalBudget();
  const spent = sumAmounts(nextMonthEntries('expense'));
  const remaining = round2(limit - spent);
  const percent = budgetPercent(spent, limit);

  const value = document.getElementById('sideBudgetValue');
  const meta = document.getElementById('sideBudgetMeta');
  const bar = document.getElementById('sideBudgetBar');

  if (value) {
    value.textContent = money(remaining);
    value.classList.toggle('negative', remaining < 0);
  }
  if (meta) meta.textContent = `${money(spent)} spent of ${money(limit)}`;
  if (bar) bar.style.width = `${clamp(percent, 0, 100)}%`;
}

/* =========================================================
   Toasts
   ========================================================= */

let toastTimer = null;

function showToast(message, kind = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.innerHTML = `${kind === 'error' ? ICONS.alert : ICONS.check}<span>${escapeHtml(message)}</span>`;
  toast.className = `toast ${kind} show`;

  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('show');
  }, 2800);
}

/* =========================================================
   Form handling
   ========================================================= */

function setFormBusy(form, busy) {
  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = busy;
}

async function handleEntrySubmit(form, type) {
  if (type !== 'income' && type !== 'expense') return;

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const data = new FormData(form);
  const description = String(data.get('description') || '').trim().replace(/\s+/g, ' ');
  const amount = round2(Number(data.get('amount')));
  const category = String(data.get('category') || '');
  const date = String(data.get('date') || '');
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  if (
    !description ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !categories.includes(category) ||
    !isValidISODate(date)
  ) {
    showToast('Please double-check the details and try again.', 'error');
    return;
  }

  setFormBusy(form, true);

  try {
    const payload = await requestJSON('/api/entries', {
      method: 'POST',
      body: { type, description, amount, category, date },
    });

    state.entries.push(payload.entry);
    render();
    showToast(`${type === 'income' ? 'Income' : 'Expense'} added for ${monthLabelForDate(date)}.`);
  } catch (error) {
    setFormBusy(form, false);
    showToast(error.message || 'Could not save the entry.', 'error');
  }
}

/* =========================================================
   Routing + events
   ========================================================= */

const view = document.getElementById('view');
const sidebar = document.getElementById('sidebar');
const scrim = document.getElementById('scrim');
const menuBtn = document.getElementById('menuBtn');
const sidebarClose = document.getElementById('sidebarClose');

function currentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  return Object.prototype.hasOwnProperty.call(ROUTES, raw) ? raw : 'dashboard';
}

function render() {
  if (!stateLoaded) return;

  const route = currentRoute();

  document.querySelectorAll('.nav-item').forEach((item) => {
    const isActive = item.dataset.route === route;
    item.classList.toggle('active', isActive);
    if (isActive) {
      item.setAttribute('aria-current', 'page');
    } else {
      item.removeAttribute('aria-current');
    }
  });

  document.title = `Finora · ${ROUTES[route].title}`;

  if (route === 'income') {
    view.innerHTML = renderEntryPage('income');
  } else if (route === 'expenses') {
    view.innerHTML = renderEntryPage('expense');
  } else if (route === 'budget') {
    view.innerHTML = renderBudget();
  } else {
    view.innerHTML = renderDashboard();
  }

  updateSidebarSummary();
  closeSidebar();
}

function openSidebar() {
  if (!sidebar || !scrim || !menuBtn) return;
  sidebar.classList.add('open');
  scrim.hidden = false;
  menuBtn.setAttribute('aria-expanded', 'true');
  document.body.classList.add('nav-open');
}

function closeSidebar() {
  if (!sidebar || !scrim || !menuBtn) return;
  sidebar.classList.remove('open');
  scrim.hidden = true;
  menuBtn.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('nav-open');
}

function renderLoadError() {
  view.innerHTML = `
    <div class="page">
      <article class="card">
        <div class="empty">
          <div class="empty-icon">${ICONS.alert}</div>
          <h3>Couldn't load your data</h3>
          <p>The finance server did not respond. Make sure it is running, then try again.</p>
          <button class="btn btn-ghost btn-sm" type="button" data-retry-load>Try again</button>
        </div>
      </article>
    </div>`;
}

async function handleDelete(id, button) {
  const entry = state.entries.find((item) => item.id === id);
  if (!entry) return;

  if (button) button.disabled = true;

  try {
    await requestJSON(`/api/entries/${encodeURIComponent(id)}`, { method: 'DELETE' });

    state.entries = state.entries.filter((item) => item.id !== id);
    render();
    showToast(`${entry.type === 'income' ? 'Income' : 'Expense'} entry deleted.`);
  } catch (error) {
    if (button) button.disabled = false;
    showToast(error.message || 'Could not delete the entry.', 'error');
  }
}

function focusEntryForm() {
  const formCard = document.querySelector('.form-card');
  if (formCard) formCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const description = document.getElementById('description');
  if (description) description.focus({ preventScroll: true });
}

view.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-entry-form]');
  if (!form) return;
  event.preventDefault();
  handleEntrySubmit(form, form.dataset.entryForm);
});

view.addEventListener('click', (event) => {
  if (event.target.closest('[data-retry-load]')) {
    startApp();
    return;
  }

  const deleteButton = event.target.closest('[data-delete-id]');
  if (deleteButton) {
    handleDelete(deleteButton.dataset.deleteId, deleteButton);
    return;
  }

  const focusButton = event.target.closest('[data-focus-form]');
  if (focusButton) {
    focusEntryForm();
  }
});

const budgetSaveTimers = new Map();

async function saveBudget(category, { keepalive = false } = {}) {
  const value = round2(Number(state.budgets[category]) || 0);

  try {
    const payload = await requestJSON(`/api/budgets/${encodeURIComponent(category)}`, {
      method: 'PATCH',
      body: { value },
      keepalive,
    });

    if (payload && payload.budgets) state.budgets = payload.budgets;
  } catch (error) {
    showToast(error.message || 'Could not save the budget.', 'error');

    try {
      await loadState();
      updateSidebarSummary();
      render();
    } catch (reloadError) {
      renderLoadError();
    }
  }
}

function scheduleBudgetSave(category) {
  const timer = budgetSaveTimers.get(category);
  if (timer) window.clearTimeout(timer);

  budgetSaveTimers.set(
    category,
    window.setTimeout(() => {
      budgetSaveTimers.delete(category);
      saveBudget(category);
    }, 400)
  );
}

function flushBudgetSaves({ keepalive = false } = {}) {
  for (const [category, timer] of budgetSaveTimers) {
    window.clearTimeout(timer);
    saveBudget(category, { keepalive });
  }
  budgetSaveTimers.clear();
}

view.addEventListener('input', (event) => {
  const input = event.target.closest('input[data-budget-category]');
  if (!input) return;

  const raw = input.value.trim();
  if (raw === '') return;

  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return;

  const category = input.dataset.budgetCategory;
  state.budgets[category] = round2(value);
  updateBudgetRow(category);
  updateBudgetSummary();
  scheduleBudgetSave(category);
});

view.addEventListener('change', (event) => {
  const input = event.target.closest('input[data-budget-category]');
  if (!input) return;

  const category = input.dataset.budgetCategory;
  const raw = input.value.trim();
  const value = raw === '' ? 0 : Number(raw);

  if (!Number.isFinite(value) || value < 0) {
    input.value = String(Number(state.budgets[category]) || 0);
    return;
  }

  const rounded = round2(value);
  state.budgets[category] = rounded;
  input.value = String(rounded);

  const timer = budgetSaveTimers.get(category);
  if (timer) {
    window.clearTimeout(timer);
    budgetSaveTimers.delete(category);
  }

  updateBudgetRow(category);
  updateBudgetSummary();
  saveBudget(category);
});

window.addEventListener('pagehide', () => flushBudgetSaves({ keepalive: true }));

if (menuBtn) menuBtn.addEventListener('click', openSidebar);
if (sidebarClose) sidebarClose.addEventListener('click', closeSidebar);
if (scrim) scrim.addEventListener('click', closeSidebar);

document.querySelectorAll('.nav-item').forEach((item) => {
  item.addEventListener('click', closeSidebar);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSidebar();
});

window.addEventListener('hashchange', render);

/* =========================================================
   Init
   ========================================================= */

function init() {
  const todayLabel = document.getElementById('todayLabel');
  if (todayLabel) {
    const todayText = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    todayLabel.innerHTML = `${ICONS.calendar}<span>${escapeHtml(todayText)}</span>`;
  }

  const topbarMonth = document.getElementById('topbarMonth');
  if (topbarMonth) topbarMonth.textContent = NEXT_MONTH_LABEL;

  startApp();
}

init();
