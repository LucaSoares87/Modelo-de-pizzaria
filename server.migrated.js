// src/server.migrated.js - opcional para testar a rota nova /api usando o roteador modular
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bodyParser = require('body-parser');
const rateLimit = require('express-rate-limit');

const { validateEnv } = require('../validateEnv');
const dbFactory = require('../database');

(async () => {
  const ENV = validateEnv(process.env);
  const app = express();
  app.use(cors());
  app.use(helmet());
  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));
  app.use('/api', rateLimit({ windowMs: Number(ENV.RATE_GENERAL_WINDOW_MS), max: Number(ENV.RATE_GENERAL_MAX) }));

  // DB
  let db = null;
  try {
    if (dbFactory && typeof dbFactory.initialize === 'function') {
      await dbFactory.initialize();
      db = dbFactory;
      console.log('DB conectado e pronto.');
    } else {
      console.warn('database.js sem initialize(); usando memória.');
      db = { getCardapio: async()=>[], getProdutoById: async()=>null };
    }
  } catch (e) {
    console.warn('Falha ao iniciar DB, seguindo em modo degradado:', e.message);
    db = { getCardapio: async()=>[], getProdutoById: async()=>null };
  }

  app.set('db', db);
  app.use('/api', require('./routes'));

  const port = Number(ENV.PORT) || 3001;
  app.listen(port, () => console.log(`[migrated] API na porta ${port}`));
})();