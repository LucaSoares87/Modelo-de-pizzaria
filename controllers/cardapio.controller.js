// src/backend/controllers/cardapio.controller.js - Controller do cardápio

const { asyncHandler } = require('../middleware/error.middleware');
const { CATEGORIAS_PRODUTO } = require('../../shared/constants/status.constants');
const logger = require('../utils/logger');

/**
 * Obter cardápio completo
 * GET /api/cardapio
 */
const getCardapio = asyncHandler(async (req, res) => {
  const db = req.app.get('db');
  
  try {
    // Buscar produtos por categoria
    const [pizzas, bebidas, sobremesas, especiais, promocoes] = await Promise.all([
      db.getProdutosByCategoria(CATEGORIAS_PRODUTO.PIZZA),
      db.getProdutosByCategoria(CATEGORIAS_PRODUTO.BEBIDA),
      db.getProdutosByCategoria(CATEGORIAS_PRODUTO.SOBREMESA),
      db.getProdutosByCategoria(CATEGORIAS_PRODUTO.ESPECIAL),
      db.getProdutosByCategoria(CATEGORIAS_PRODUTO.PROMOCAO)
    ]);

    const cardapio = {
      promocoes: promocoes.filter(p => p.disponivel),
      pizzas: pizzas.filter(p => p.disponivel),
      especiais: especiais.filter(p => p.disponivel),
      bebidas: bebidas.filter(p => p.disponivel),
      sobremesas: sobremesas.filter(p => p.disponivel)
    };

    // Adicionar informações extras
    const response = {
      success: true,
      cardapio,
      meta: {
        total_produtos: Object.values(cardapio).flat().length,
        categorias: Object.keys(cardapio).length,
        ultima_atualizacao: new Date().toISOString()
      }
    };

    logger.info('Cardápio consultado', {
      total_produtos: response.meta.total_produtos,
      ip: req.ip
    });

    res.json(response);

  } catch (error) {
    logger.error('Erro ao buscar cardápio:', error);
    throw error;
  }
});

/**
 * Obter produtos por categoria
 * GET /api/cardapio/categoria/:categoria
 */
const getProdutosByCategoria = asyncHandler(async (req, res) => {
  const { categoria } = req.params;
  const db = req.app.get('db');

  // Validar categoria
  const categoriasValidas = Object.values(CATEGORIAS_PRODUTO);
  if (!categoriasValidas.includes(categoria)) {
    return res.status(400).json({
      success: false,
      error: 'Categoria inválida',
      categorias_validas: categoriasValidas
    });
  }

  try {
    const produtos = await db.getProdutosByCategoria(categoria);
    const produtosDisponiveis = produtos.filter(p => p.disponivel);

    res.json({
      success: true,
      categoria,
      produtos: produtosDisponiveis,
      total: produtosDisponiveis.length
    });

    logger.info('Produtos por categoria consultados', {
      categoria,
      total: produtosDisponiveis.length
    });

  } catch (error) {
    logger.error('Erro ao buscar produtos por categoria:', error);
    throw error;
  }
});

/**
 * Obter produto específico
 * GET /api/cardapio/produto/:id
 */
const getProduto = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const db = req.app.get('db');

  if (!id || isNaN(id)) {
    return res.status(400).json({
      success: false,
      error: 'ID do produto inválido'
    });
  }

  try {
    const produto = await db.getProdutoById(parseInt(id));

    if (!produto) {
      return res.status(404).json({
        success: false,
        error: 'Produto não encontrado'
      });
    }

    if (!produto.disponivel) {
      return res.status(410).json({
        success: false,
        error: 'Produto indisponível no momento'
      });
    }

    res.json({
      success: true,
      produto
    });

  } catch (error) {
    logger.error('Erro ao buscar produto:', error);
    throw error;
  }
});

/**
 * Buscar produtos por nome
 * GET /api/cardapio/buscar?q=termo
 */
const buscarProdutos = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const db = req.app.get('db');

  if (!q || q.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: 'Termo de busca deve ter pelo menos 2 caracteres'
    });
  }

  try {
    const produtos = await db.buscarProdutos(q.trim());
    const produtosDisponiveis = produtos.filter(p => p.disponivel);

    res.json({
      success: true,
      termo_busca: q,
      produtos: produtosDisponiveis,
      total: produtosDisponiveis.length
    });

    logger.info('Busca de produtos realizada', {
      termo: q,
      resultados: produtosDisponiveis.length
    });

  } catch (error) {
    logger.error('Erro ao buscar produtos:', error);
    throw error;
  }
});

/**
 * Obter cardápio em formato simplificado (para WhatsApp)
 * GET /api/cardapio/whatsapp
 */
const getCardapioWhatsApp = asyncHandler(async (req, res) => {
  const db = req.app.get('db');

  try {
    const produtos = await db.getAllProdutos();
    const produtosDisponiveis = produtos.filter(p => p.disponivel);

    // Agrupar por categoria
    const cardapioSimplificado = produtosDisponiveis.reduce((acc, produto) => {
      if (!acc[produto.categoria]) {
        acc[produto.categoria] = [];
      }
      
      acc[produto.categoria].push({
        id: produto.id,
        nome: produto.nome,
        preco: produto.preco,
        descricao: produto.descricao?.substring(0, 100) // Limitar descrição
      });
      
      return acc;
    }, {});

    res.json({
      success: true,
      cardapio: cardapioSimplificado,
      formato: 'whatsapp'
    });

  } catch (error) {
    logger.error('Erro ao buscar cardápio para WhatsApp:', error);
    throw error;
  }
});

/**
 * Obter estatísticas do cardápio (admin)
 * GET /api/cardapio/stats
 */
const getCardapioStats = asyncHandler(async (req, res) => {
  const db = req.app.get('db');

  try {
    const produtos = await db.getAllProdutos();
    
    const stats = {
      total_produtos: produtos.length,
      produtos_disponiveis: produtos.filter(p => p.disponivel).length,
      produtos_indisponiveis: produtos.filter(p => !p.disponivel).length,
      por_categoria: {},
      preco_medio: 0,
      produto_mais_caro: null,
      produto_mais_barato: null
    };

    // Estatísticas por categoria
    produtos.forEach(produto => {
      if (!stats.por_categoria[produto.categoria]) {
        stats.por_categoria[produto.categoria] = {
          total: 0,
          disponiveis: 0,
          preco_medio: 0
        };
      }
      
      stats.por_categoria[produto.categoria].total++;
      if (produto.disponivel) {
        stats.por_categoria[produto.categoria].disponiveis++;
      }
    });

    // Preços
    const produtosDisponiveis = produtos.filter(p => p.disponivel);
    if (produtosDisponiveis.length > 0) {
      const precos = produtosDisponiveis.map(p => p.preco);
      stats.preco_medio = precos.reduce((a, b) => a + b, 0) / precos.length;
      stats.produto_mais_caro = produtosDisponiveis.reduce((a, b) => a.preco > b.preco ? a : b);
      stats.produto_mais_barato = produtosDisponiveis.reduce((a, b) => a.preco < b.preco ? a : b);
    }

    res.json({
      success: true,
      stats,
      gerado_em: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Erro ao gerar estatísticas do cardápio:', error);
    throw error;
  }
});

module.exports = {
  getCardapio,
  getProdutosByCategoria,
  getProduto,
  buscarProdutos,
  getCardapioWhatsApp,
  getCardapioStats
};