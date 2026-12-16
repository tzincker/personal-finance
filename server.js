'use strict';

const path = require('node:path');
const express = require('express');
const store = require('./lib/store');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

/* =========================================================
   API
   ========================================================= */

app.get('/api/state', (req, res) => {
  res.json({
    ...store.getState(),
    categories: {
      income: store.INCOME_CATEGORIES,
      expense: store.EXPENSE_CATEGORIES,
    },
  });
});

app.post(
  '/api/entries',
  asyncHandler(async (req, res) => {
    const entry = await store.addEntry(req.body);
    res.status(201).json({ entry });
  })
);

app.delete(
  '/api/entries/:id',
  asyncHandler(async (req, res) => {
    const entry = await store.deleteEntry(req.params.id);

    if (!entry) {
      res.status(404).json({ error: 'Entry not found.' });
      return;
    }

    res.json({ deleted: entry });
  })
);

app.patch(
  '/api/budgets/:category',
  asyncHandler(async (req, res) => {
    const value = req.body && typeof req.body === 'object' ? req.body.value : undefined;
    const result = await store.setBudget(req.params.category, value);
    res.json(result);
  })
);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

/* =========================================================
   Static frontend
   ========================================================= */

app.use(express.static(PUBLIC_DIR));

/* =========================================================
   Error handling
   ========================================================= */

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Request body must be valid JSON.' });
    return;
  }

  const status = Number(error.status);
  const statusCode = status >= 400 && status < 600 ? status : 500;

  if (statusCode >= 500) console.error(error);

  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal server error.' : error.message,
  });
});

/* =========================================================
   Startup
   ========================================================= */

async function start() {
  await store.init();

  const server = app.listen(PORT, HOST, () => {
    console.log(`Finora running at http://${HOST}:${PORT}`);
    console.log(`SQLite database: ${store.DATABASE_FILE}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down.`);
    server.close(() => {
      store.close();
      process.exit(0);
    });
    setTimeout(() => {
      store.close();
      process.exit(1);
    }, 2000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('Failed to start Finora:', error.message);
  process.exit(1);
});
