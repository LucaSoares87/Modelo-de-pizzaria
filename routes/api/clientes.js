// ==========================================

const express = require('express');
const router = express.Router();
const clientesController = require('../controllers/clientesController');
const { authenticate } = require('../middlewares/auth');
const { validateCliente } = require('../middlewares/validators');

// Rotas públicas
router.post('/cadastro', validateCliente, clientesController.cadastrar);
router.post('/login', clientesController.login);

// Rotas protegidas
router.use(authenticate);
router.get('/perfil', clientesController.getPerfil);
router.put('/perfil', validateCliente, clientesController.updatePerfil);
router.get('/pedidos', clientesController.getMeusPedidos);

module.exports = router;

// ==========================================