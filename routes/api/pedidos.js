// ==========================================

const express = require('express');
const router = express.Router();
const pedidosController = require('../controllers/pedidosController');
const { authenticate } = require('../middlewares/auth');
const { validatePedido } = require('../middlewares/validators');

// Rotas protegidas
router.use(authenticate);
router.post('/', validatePedido, pedidosController.criar);
router.get('/', pedidosController.listar);
router.get('/:id', pedidosController.getById);
router.put('/:id/status', pedidosController.updateStatus);
router.post('/:id/repetir', pedidosController.repetirPedido);

module.exports = router;

// ==========================================