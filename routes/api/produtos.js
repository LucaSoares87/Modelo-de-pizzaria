const express = require('express');
const router = express.Router();
const produtosController = require('../controllers/produtosController');

router.get('/', produtosController.listar);
router.get('/promocoes', produtosController.getPromocoes);
router.get('/categoria/:categoria', produtosController.getPorCategoria);
router.get('/:id', produtosController.getById);

module.exports = router;