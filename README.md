# Finora — Personal Finance Dashboard

A responsive personal finance dashboard served by an Express API. Entries and budgets are persisted to a SQLite database on the server, so your data survives refreshes, browser restarts and different browsers.

## Sections

- **Dashboard** — next month's total income, total expenses and net balance, plus a budget snapshot, spending mix and upcoming activity.
- **Income** — add income entries with a description, amount, category and date, and manage the full income list.
- **Expenses** — add expense entries with a description, amount, category and date, and manage the full expense list.
- **Budget** — set a monthly spending limit for each expense category. Limits save automatically and show spending progress and over-budget states for the upcoming month.

The app ships with a small set of demo entries for next month. They are written to the database on first start, so you can edit or delete them like any other entry.

## Run it

```bash
npm install
npm start
```

Then visit <http://127.0.0.1:3000>.

For development with automatic restarts:

```bash
npm run dev
```

## Data storage

State lives in a SQLite database at `data/finora.sqlite`, which is created automatically on first start and is ignored by git. It is accessed through `better-sqlite3` in WAL mode, with three tables:

- `entries` — income and expense entries
- `budgets` — one monthly limit per expense category
- `meta` — bookkeeping such as the initial seed timestamp

If a `data/finance.json` from the earlier JSON-file version exists on first start, its entries and budgets are imported into SQLite automatically and the old file is renamed to `finance.json.migrated`.

- Set `FINORA_DB_FILE=/path/to/finora.sqlite` to use a different database location.
- Set `FINORA_LEGACY_JSON_FILE=/path/to/finance.json` to change where the legacy JSON import looks.
- Set `PORT` (default `3000`) or `HOST` (default `127.0.0.1`) to change where the server listens.
- To start fresh, stop the server, delete `data/finora.sqlite` (plus any `-wal` / `-shm` files), and start it again.

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/state` | Returns `{ entries, budgets, categories }`. |
| `POST` | `/api/entries` | Creates an entry. Body: `{ type, description, amount, category, date }`. |
| `DELETE` | `/api/entries/:id` | Deletes an entry by id. |
| `PATCH` | `/api/budgets/:category` | Updates one category limit. Body: `{ value }`. |

Validation happens on the server: amounts must be positive, dates must be valid `YYYY-MM-DD`, descriptions are limited to 80 characters, and categories must match the entry type.

## Notes

- The dashboard is intentionally scoped to **next month**; its month is calculated from your current date (for example, in December it shows January).
- Forms default to today's date. To have a new entry appear in the dashboard, pick a date in the upcoming month. The form includes a reminder of which month the dashboard reflects.
- The demo data is generated relative to the month the server first starts.

## Structure

```
server.js            Express app, API routes and error handling
lib/store.js         Seed data, validation, SQLite schema and queries
public/index.html    Markup, sidebar navigation and page shell
public/styles.css    Design system, layout and responsive styles
public/app.js        State loading, rendering, forms and routing
data/finora.sqlite   Runtime database (created automatically, gitignored)
```
