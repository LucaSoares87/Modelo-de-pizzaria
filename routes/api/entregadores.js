// ==========================================

const express = require('express');
const router = express.Router();
const entregadoresController = require('../controllers/entregadoresController');
const { authenticateEntregador } = require('../middlewares/auth');

// Login do entregador
router.post('/login', entregadoresController.login);

// Rotas protegidas
router.use(authenticateEntregador);
router.get('/entregas', entregadoresController.getEntregas);
router.put('/entregas/:id/aceitar', entregadoresController.aceitarEntrega);
router.put('/entregas/:id/finalizar', entregadoresController.finalizarEntrega);
router.post('/localizacao', entregadoresController.updateLocalizacao);

module.exports = router;

// ==========================================