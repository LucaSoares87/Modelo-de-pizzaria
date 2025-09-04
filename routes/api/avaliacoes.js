// ==========================================

const express = require('express');
const router = express.Router();
const avaliacoesController = require('../controllers/avaliacoesController');
const { authenticate } = require('../middlewares/auth');

// Criar avaliação (protegida)
router.post('/', authenticate, avaliacoesController.criar);

// Listar avaliações (pública)
router.get('/produto/:produtoId', avaliacoesController.getPorProduto);
router.get('/media/:produtoId', avaliacoesController.getMediaProduto);

module.exports = router;