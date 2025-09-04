const { isDiaPromocao } = require('../../passira');

class ProdutosController {
  async listar(req, res, next) {
    try {
      const db = req.app.get('db');
      const produtos = await db.getCardapio();
      res.json(produtos);
    } catch (error) { next(error); }
  }

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const db = req.app.get('db');
      const produto = await db.getProdutoById(id);
      if (!produto) return res.status(404).json({ error: 'Produto não encontrado' });
      res.json(produto);
    } catch (error) { next(error); }
  }

  async getPorCategoria(req, res, next) {
    try {
      const { categoria } = req.params;
      const db = req.app.get('db');
      const produtos = await db.getCardapio();
      res.json(produtos.filter(p => (p.categoria||'').toLowerCase() === categoria.toLowerCase()));
    } catch (error) { next(error); }
  }

  async getPromocoes(req, res, next) {
    try {
      const db = req.app.get('db');
      if (!isDiaPromocao()) {
        return res.json({ promocaoAtiva: false, message: 'Promoções disponíveis apenas terça, quarta e quinta!' });
      }
      const produtos = await db.getCardapio();
      const promocoes = produtos.filter(p => (p.categoria||'') === 'promocao');
      res.json({ promocaoAtiva: true, dia: new Date().toLocaleDateString('pt-BR'), promocoes });
    } catch (error) { next(error); }
  }
}

module.exports = new ProdutosController();