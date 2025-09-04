const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ ok: true, uptime: process.uptime(), port: process.env.PORT });
});

router.get('/', (req, res) => {
  res.json({
    name: 'Pizzaria Passira API',
    version: process.env.npm_package_version || '1.0.0',
    endpoints: {
      health: '/api/health',
      produtos: '/api/produtos',
      cardapio: '/api/cardapio'
    }
  });
});

router.get('/cardapio', async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const produtos = await db.getCardapio();
    res.json({
      promocoes: produtos.filter(p => p.categoria === 'promocao'),
      pizzas: produtos.filter(p => p.categoria === 'pizza'),
      bebidas: produtos.filter(p => p.categoria === 'bebida'),
      chinesa: produtos.filter(p => p.categoria === 'chinesa'),
      parmegiana: produtos.filter(p => p.categoria === 'parmegiana'),
      petiscos: produtos.filter(p => p.categoria === 'petisco')
    });
  } catch (e) { next(e); }
});

router.use('/produtos', require('./produtos'));

// Placeholders for gradual refactor
router.use('/clientes', (req,res)=>res.status(501).json({error:'Em refatoração'}));
router.use('/pedidos', (req,res)=>res.status(501).json({error:'Em refatoração'}));
router.use('/entregadores', (req,res)=>res.status(501).json({error:'Em refatoração'}));
router.use('/rastreamento', (req,res)=>res.status(501).json({error:'Em refatoração'}));
router.use('/avaliacoes', (req,res)=>res.status(501).json({error:'Em refatoração'}));
router.use('/webhook', (req,res)=>res.status(501).json({error:'Em refatoração'}));

module.exports = router;