// ==========================================

const { v4: uuidv4 } = require('uuid');
const whatsappService = require('../services/whatsappService');
const notificationService = require('../services/notificationService');

class PedidosController {
  async criar(req, res, next) {
    try {
      const { itens, endereco_entrega, forma_pagamento, observacoes } = req.body;
      const db = req.app.get('db');
      const clienteId = req.user.id;

      // Calcular total
      let total = 0;
      for (const item of itens) {
        const produto = await db.getProdutoById(item.produto_id);
        if (!produto) {
          return res.status(400).json({ 
            error: `Produto ${item.produto_id} não encontrado` 
          });
        }
        total += produto.preco * item.quantidade;
      }

      // Taxa de entrega
      const taxaEntrega = 2.00;
      total += taxaEntrega;

      // Criar pedido
      const pedido = await db.createPedido({
        cliente_id: clienteId,
        itens: JSON.stringify(itens),
        total,
        endereco_entrega: JSON.stringify(endereco_entrega),
        forma_pagamento,
        observacoes,
        status: 'confirmado'
      });

      // Buscar dados do cliente
      const cliente = await db.getClienteById(clienteId);

      // Enviar notificações
      await notificationService.notificarPedidoConfirmado(pedido, cliente);

      res.status(201).json({
        message: 'Pedido criado com sucesso',
        pedido: {
          id: pedido.id,
          total: pedido.total,
          status: pedido.status,
          previsao_entrega: '30-45 minutos'
        }
      });

    } catch (error) {
      next(error);
    }
  }

  async listar(req, res, next) {
    try {
      const db = req.app.get('db');
      const pedidos = await db.getPedidosByCliente(req.user.id);
      
      res.json(pedidos.map(p => ({
        id: p.id,
        itens: JSON.parse(p.itens),
        total: p.total,
        status: p.status,
        endereco_entrega: JSON.parse(p.endereco_entrega),
        forma_pagamento: p.forma_pagamento,
        created_at: p.created_at
      })));

    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const db = req.app.get('db');
      const pedido = await db.getPedidoById(id);

      if (!pedido) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      // Verificar se o pedido pertence ao cliente
      if (pedido.cliente_id !== req.user.id) {
        return res.status(403).json({ error: 'Acesso negado' });
      }

      res.json({
        id: pedido.id,
        itens: JSON.parse(pedido.itens),
        total: pedido.total,
        status: pedido.status,
        endereco_entrega: JSON.parse(pedido.endereco_entrega),
        forma_pagamento: pedido.forma_pagamento,
        observacoes: pedido.observacoes,
        created_at: pedido.created_at,
        updated_at: pedido.updated_at
      });

    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const db = req.app.get('db');

      const statusValidos = ['confirmado', 'preparando', 'pronto', 'em_entrega', 'entregue', 'cancelado'];
      if (!statusValidos.includes(status)) {
        return res.status(400).json({ error: 'Status inválido' });
      }

      await db.updatePedidoStatus(id, status);

      // Notificar cliente sobre mudança de status
      const pedido = await db.getPedidoById(id);
      const cliente = await db.getClienteById(pedido.cliente_id);
      await notificationService.notificarMudancaStatus(pedido, cliente, status);

      res.json({ message: 'Status atualizado com sucesso' });

    } catch (error) {
      next(error);
    }
  }

  async repetirPedido(req, res, next) {
    try {
      const { id } = req.params;
      const db = req.app.get('db');
      
      // Buscar pedido original
      const pedidoOriginal = await db.getPedidoById(id);
      
      if (!pedidoOriginal) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      // Verificar se pertence ao cliente
      if (pedidoOriginal.cliente_id !== req.user.id) {
        return res.status(403).json({ error: 'Acesso negado' });
      }

      // Criar novo pedido baseado no original
      const novoPedido = await db.createPedidoFromTemplate(pedidoOriginal);

      // Notificar
      const cliente = await db.getClienteById(req.user.id);
      await notificationService.notificarPedidoConfirmado(novoPedido, cliente);

      res.status(201).json({
        message: 'Pedido repetido com sucesso',
        pedido: {
          id: novoPedido.id,
          total: novoPedido.total,
          status: novoPedido.status
        }
      });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PedidosController();

// ==========================================