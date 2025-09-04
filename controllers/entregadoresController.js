// ==========================================

class EntregadoresController {
  async login(req, res, next) {
    try {
      const { email, senha } = req.body;
      const db = req.app.get('db');
      const bcrypt = require('bcrypt');

      const entregador = await db.findEntregadorByEmail(email);
      if (!entregador) {
        return res.status(401).json({ error: 'Credenciais inválidas' });
      }

      const senhaValida = await bcrypt.compare(senha, entregador.senha);
      if (!senhaValida) {
        return res.status(401).json({ error: 'Credenciais inválidas' });
      }

      const token = jwt.sign(
        { id: entregador.id, email: entregador.email, tipo: 'entregador' },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.json({
        message: 'Login realizado com sucesso',
        entregador: {
          id: entregador.id,
          nome: entregador.nome,
          email: entregador.email
        },
        token
      });

    } catch (error) {
      next(error);
    }
  }

  async getEntregas(req, res, next) {
    try {
      const db = req.app.get('db');
      const entregas = await db.getEntregasPendentes();

      res.json(entregas.map(e => ({
        id: e.id,
        cliente: e.cliente_nome,
        endereco: JSON.parse(e.endereco_entrega),
        itens: JSON.parse(e.itens),
        total: e.total,
        forma_pagamento: e.forma_pagamento,
        observacoes: e.observacoes,
        created_at: e.created_at
      })));

    } catch (error) {
      next(error);
    }
  }

  async aceitarEntrega(req, res, next) {
    try {
      const { id } = req.params;
      const entregadorId = req.user.id;
      const db = req.app.get('db');

      await db.updatePedidoStatus(id, 'em_entrega', entregadorId);

      // Notificar cliente
      const pedido = await db.getPedidoById(id);
      const cliente = await db.getClienteById(pedido.cliente_id);
      await notificationService.notificarEmEntrega(pedido, cliente);

      res.json({ message: 'Entrega aceita com sucesso' });

    } catch (error) {
      next(error);
    }
  }

  async finalizarEntrega(req, res, next) {
    try {
      const { id } = req.params;
      const db = req.app.get('db');

      await db.updatePedidoStatus(id, 'entregue');

      // Notificar cliente
      const pedido = await db.getPedidoById(id);
      const cliente = await db.getClienteById(pedido.cliente_id);
      await notificationService.notificarEntregaConcluida(pedido, cliente);

      res.json({ message: 'Entrega finalizada com sucesso' });

    } catch (error) {
      next(error);
    }
  }

  async updateLocalizacao(req, res, next) {
    try {
      const { latitude, longitude } = req.body;
      const entregadorId = req.user.id;
      const db = req.app.get('db');

      await db.updateEntregadorLocation(entregadorId, { latitude, longitude });

      res.json({ message: 'Localização atualizada' });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = new EntregadoresController();

// ==========================================