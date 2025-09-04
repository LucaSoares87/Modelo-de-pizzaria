// ==========================================

class RastreamentoController {
  async getRastreamento(req, res, next) {
    try {
      const { pedidoId } = req.params;
      const db = req.app.get('db');

      const pedido = await db.getPedidoById(pedidoId);
      if (!pedido) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      // Se tem entregador, buscar localização
      let localizacaoEntregador = null;
      if (pedido.entregador_id) {
        localizacaoEntregador = await db.getEntregadorLocation(pedido.entregador_id);
      }

      res.json({
        pedido: {
          id: pedido.id,
          status: pedido.status,
          previsao_entrega: this.calcularPrevisao(pedido),
          created_at: pedido.created_at
        },
        entregador: localizacaoEntregador
      });

    } catch (error) {
      next(error);
    }
  }

  async getStatus(req, res, next) {
    try {
      const { pedidoId } = req.params;
      const db = req.app.get('db');

      const pedido = await db.getPedidoById(pedidoId);
      if (!pedido) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      res.json({
        status: pedido.status,
        updated_at: pedido.updated_at
      });

    } catch (error) {
      next(error);
    }
  }

  calcularPrevisao(pedido) {
    const agora = new Date();
    const criacao = new Date(pedido.created_at);
    const tempoDecorrido = (agora - criacao) / 1000 / 60; // minutos

    switch (pedido.status) {
      case 'confirmado':
        return '40-50 minutos';
      case 'preparando':
        return '25-35 minutos';
      case 'pronto':
        return '15-25 minutos';
      case 'em_entrega':
        return '10-20 minutos';
      case 'entregue':
        return 'Entregue';
      default:
        return 'Calculando...';
    }
  }
}

module.exports = new RastreamentoController();

// ==========================================