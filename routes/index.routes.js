// src/backend/routes/index.routes.js - Centralizador de todas as rotas

const express = require('express');
const router = express.Router();

// Importar todas as rotas
const authRoutes = require('./api/auth.routes');
const clientesRoutes = require('./api/clientes.routes');
const pedidosRoutes = require('./api/pedidos.routes');
const cardapioRoutes = require('./api/cardapio.routes');
const rastreamentoRoutes = require('./api/rastreamento.routes');

// Middleware de log para todas as rotas da API
router.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  next();
});

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'Pizzaria Passira API'
  });
});

// Registrar rotas da API
router.use('/auth', authRoutes);
router.use('/clientes', clientesRoutes);
router.use('/pedidos', pedidosRoutes);
router.use('/cardapio', cardapioRoutes);
router.use('/rastreamento', rastreamentoRoutes);

// Rota de teste para desenvolvimento
if (process.env.NODE_ENV === 'development') {
  router.get('/test', (req, res) => {
    res.json({ message: 'API funcionando em modo desenvolvimento' });
  });
}

// Middleware de erro 404 para rotas da API
router.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint não encontrado',
    path: req.originalUrl,
    method: req.method
  });
});

module.exports = router;