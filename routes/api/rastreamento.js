// ==========================================

const express = require('express');
const router = express.Router();
const rastreamentoController = require('../controllers/rastreamentoController');

// Rastreamento público (sem autenticação)
router.get('/:pedidoId', rastreamentoController.getRastreamento);
router.get('/:pedidoId/status', rastreamentoController.getStatus);

module.exports = router;

// ==========================================