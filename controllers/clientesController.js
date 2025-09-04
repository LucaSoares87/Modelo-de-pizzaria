const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');

class ClientesController {
  async cadastrar(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { nome, cpf, telefone, endereco } = req.body;
      const db = req.app.get('db');

      // Verificar se cliente já existe
      const clienteExistente = await db.findClienteByCPF(cpf);
      if (clienteExistente) {
        return res.status(409).json({ 
          error: 'Cliente já cadastrado com este CPF' 
        });
      }

      // Criar cliente
      const novoCliente = await db.createCliente({
        nome,
        cpf,
        telefone,
        endereco: JSON.stringify(endereco)
      });

      // Gerar token JWT
      const token = jwt.sign(
        { id: novoCliente.id, cpf: novoCliente.cpf },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.status(201).json({
        message: 'Cliente cadastrado com sucesso',
        cliente: {
          id: novoCliente.id,
          nome: novoCliente.nome,
          telefone: novoCliente.telefone
        },
        token
      });

    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { cpf, telefone } = req.body;
      const db = req.app.get('db');

      const cliente = await db.findClienteByCredentials(cpf, telefone);
      if (!cliente) {
        return res.status(401).json({ 
          error: 'CPF ou telefone inválidos' 
        });
      }

      const token = jwt.sign(
        { id: cliente.id, cpf: cliente.cpf },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.json({
        message: 'Login realizado com sucesso',
        cliente: {
          id: cliente.id,
          nome: cliente.nome,
          telefone: cliente.telefone
        },
        token
      });

    } catch (error) {
      next(error);
    }
  }

  async getPerfil(req, res, next) {
    try {
      const db = req.app.get('db');
      const cliente = await db.getClienteById(req.user.id);

      if (!cliente) {
        return res.status(404).json({ error: 'Cliente não encontrado' });
      }

      res.json({
        id: cliente.id,
        nome: cliente.nome,
        cpf: cliente.cpf,
        telefone: cliente.telefone,
        endereco: JSON.parse(cliente.endereco || '{}'),
        created_at: cliente.created_at
      });

    } catch (error) {
      next(error);
    }
  }

  async updatePerfil(req, res, next) {
    try {
      const { nome, telefone, endereco } = req.body;
      const db = req.app.get('db');

      await db.updateCliente(req.user.id, {
        nome,
        telefone,
        endereco: JSON.stringify(endereco)
      });

      res.json({ message: 'Perfil atualizado com sucesso' });

    } catch (error) {
      next(error);
    }
  }

  async getMeusPedidos(req, res, next) {
    try {
      const db = req.app.get('db');
      const pedidos = await db.getPedidosByCliente(req.user.id);

      res.json(pedidos.map(p => ({
        id: p.id,
        itens: JSON.parse(p.itens),
        total: p.total,
        status: p.status,
        created_at: p.created_at
      })));

    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ClientesController();

// ==========================================