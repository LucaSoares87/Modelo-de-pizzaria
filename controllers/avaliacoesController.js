// ==========================================

class AvaliacoesController {
  async criar(req, res, next) {
    try {
      const { pedido_id, nota, comentario } = req.body;
      const cliente_id = req.user.id;
      const db = req.app.get('db');

      // Verificar se o pedido existe e pertence ao cliente
      const pedido = await db.getPedidoById(pedido_id);
      if (!pedido) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      if (pedido.cliente_id !== cliente_id) {
        return res.status(403).json({ error: 'Acesso negado' });
      }

      // Verificar se já existe avaliação
      const avaliacaoExistente = await db.getAvaliacaoByPedido(pedido_id);
      if (avaliacaoExistente) {
        return res.status(409).json({ error: 'Pedido já avaliado' });
      }

      // Criar avaliação
      const avaliacao = await db.createAvaliacao({
        pedido_id,
        cliente_id,
        nota,
        comentario
      });

      res.status(201).json({
        message: 'Avaliação criada com sucesso',
        avaliacao
      });

    } catch (error) {
      next(error);
    }
  }

  async getPorProduto(req, res, next) {
    try {
      const { produtoId } = req.params;
      const db = req.app.get('db');

      const avaliacoes = await db.getAvaliacoesByProduto(produtoId);
      res.json(avaliacoes);

    } catch (error) {
      next(error);
    }
  }

  async getMediaProduto(req, res, next) {
    try {
      const { produtoId } = req.params;
      const db = req.app.get('db');

      const media = await db.getMediaAvaliacoes(produtoId);
      res.json({ media: media || 0 });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AvaliacoesController();