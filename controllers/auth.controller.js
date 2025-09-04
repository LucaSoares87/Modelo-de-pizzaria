// src/backend/controllers/auth.controller.js - Controller de autenticação

const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { asyncHandler } = require('../middleware/error.middleware');
const AuthService = require('../services/auth.service');
const { validateClienteData, validateEntregadorData } = require('../utils/validator');
const logger = require('../utils/logger');
const config = require('../config/app.config');

const authService = new AuthService();

/**
 * Cadastro de cliente
 * POST /api/auth/cliente/cadastro
 */
const cadastroCliente = asyncHandler(async (req, res) => {
  const { nome, cpf, telefone, endereco, password } = req.body;

  // Validar dados
  const validation = validateClienteData({ nome, cpf, telefone, endereco });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      error: 'Dados inválidos',
      errors: validation.errors
    });
  }

  const db = req.app.get('db');

  try {
    // Verificar se já existe cliente com este telefone
    const clienteExistente = await db.findClienteByTelefone(telefone);
    if (clienteExistente) {
      return res.status(409).json({
        success: false,
        error: 'Já existe um cliente cadastrado com este telefone'
      });
    }

    // Verificar CPF se fornecido
    if (cpf) {
      const clienteComCPF = await db.findClienteByCPF(cpf);
      if (clienteComCPF) {
        return res.status(409).json({
          success: false,
          error: 'Já existe um cliente cadastrado com este CPF'
        });
      }
    }

    // Hash da senha se fornecida
    let hashedPassword = null;
    if (password) {
      hashedPassword = await bcrypt.hash(password, config.security.bcryptRounds);
    }

    // Criar cliente
    const novoCliente = await db.createCliente({
      nome,
      cpf,
      telefone,
      endereco: JSON.stringify(endereco),
      password: hashedPassword
    });

    // Gerar token
    const token = authService.generateToken({
      id: novoCliente.id,
      type: 'cliente',
      nome: novoCliente.nome
    });

    const refreshToken = authService.generateRefreshToken({
      id: novoCliente.id,
      type: 'cliente'
    });

    // Remover dados sensíveis
    delete novoCliente.password;

    logger.info('Cliente cadastrado', {
      clienteId: novoCliente.id,
      nome: novoCliente.nome,
      telefone: novoCliente.telefone
    });

    res.status(201).json({
      success: true,
      message: 'Cliente cadastrado com sucesso',
      cliente: novoCliente,
      token,
      refreshToken,
      expiresIn: config.jwt.expiresIn
    });

  } catch (error) {
    logger.error('Erro no cadastro de cliente:', error);
    throw error;
  }
});

/**
 * Login de cliente
 * POST /api/auth/cliente/login
 */
const loginCliente = asyncHandler(async (req, res) => {
  const { telefone, password } = req.body;

  if (!telefone) {
    return res.status(400).json({
      success: false,
      error: 'Telefone é obrigatório'
    });
  }

  const db = req.app.get('db');

  try {
    // Buscar cliente
    const cliente = await db.findClienteByTelefone(telefone);
    if (!cliente) {
      return res.status(404).json({
        success: false,
        error: 'Cliente não encontrado'
      });
    }

    // Verificar senha se fornecida
    if (password && cliente.password) {
      const senhaValida = await bcrypt.compare(password, cliente.password);
      if (!senhaValida) {
        return res.status(401).json({
          success: false,
          error: 'Senha incorreta'
        });
      }
    }

    // Gerar tokens
    const token = authService.generateToken({
      id: cliente.id,
      type: 'cliente',
      nome: cliente.nome
    });

    const refreshToken = authService.generateRefreshToken({
      id: cliente.id,
      type: 'cliente'
    });

    // Atualizar último login
    await db.updateClienteLastLogin(cliente.id);

    // Remover dados sensíveis
    delete cliente.password;

    logger.info('Cliente fez login', {
      clienteId: cliente.id,
      nome: cliente.nome,
      ip: req.ip
    });

    res.json({
      success: true,
      message: 'Login realizado com sucesso',
      cliente,
      token,
      refreshToken,
      expiresIn: config.jwt.expiresIn
    });

  } catch (error) {
    logger.error('Erro no login de cliente:', error);
    throw error;
  }
});

/**
 * Cadastro de entregador
 * POST /api/auth/entregador/cadastro
 */
const cadastroEntregador = asyncHandler(async (req, res) => {
  const { nome, telefone, email, veiculo, cnh, password } = req.body;

  // Validar dados
  const validation = validateEntregadorData({ nome, telefone, email, veiculo, cnh });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      error: 'Dados inválidos',
      errors: validation.errors
    });
  }

  if (!password || password.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Senha deve ter pelo menos 6 caracteres'
    });
  }

  const db = req.app.get('db');

  try {
    // Verificar se já existe
    const entregadorExistente = await db.findEntregadorByTelefone(telefone);
    if (entregadorExistente) {
      return res.status(409).json({
        success: false,
        error: 'Já existe um entregador cadastrado com este telefone'
      });
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(password, config.security.bcryptRounds);

    // Criar entregador
    const novoEntregador = await db.createEntregador({
      nome,
      telefone,
      email,
      veiculo,
      cnh,
      password: hashedPassword,
      status: 'offline'
    });

    // Gerar token
    const token = authService.generateToken({
      id: novoEntregador.id,
      type: 'entregador',
      nome: novoEntregador.nome
    });

    // Remover dados sensíveis
    delete novoEntregador.password;

    logger.info('Entregador cadastrado', {
      entregadorId: novoEntregador.id,
      nome: novoEntregador.nome,
      telefone: novoEntregador.telefone
    });

    res.status(201).json({
      success: true,
      message: 'Entregador cadastrado com sucesso',
      entregador: novoEntregador,
      token,
      expiresIn: config.jwt.expiresIn
    });

  } catch (error) {
    logger.error('Erro no cadastro de entregador:', error);
    throw error;
  }
});

/**
 * Login de entregador
 * POST /api/auth/entregador/login
 */
const loginEntregador = asyncHandler(async (req, res) => {
  const { telefone, password } = req.body;

  if (!telefone || !password) {
    return res.status(400).json({
      success: false,
      error: 'Telefone e senha são obrigatórios'
    });
  }

  const db = req.app.get('db');

  try {
    // Buscar entregador
    const entregador = await db.findEntregadorByTelefone(telefone);
    if (!entregador) {
      return res.status(404).json({
        success: false,
        error: 'Entregador não encontrado'
      });
    }

    // Verificar senha
    const senhaValida = await bcrypt.compare(password, entregador.password);
    if (!senhaValida) {
      return res.status(401).json({
        success: false,
        error: 'Senha incorreta'
      });
    }

    // Verificar se está ativo
    if (entregador.ativo === false) {
      return res.status(403).json({
        success: false,
        error: 'Conta de entregador desativada'
      });
    }

    // Gerar token
    const token = authService.generateToken({
      id: entregador.id,
      type: 'entregador',
      nome: entregador.nome
    });

    // Atualizar status para disponível
    await db.updateEntregadorStatus(entregador.id, 'disponivel');

    // Remover dados sensíveis
    delete entregador.password;
    entregador.status = 'disponivel';

    logger.info('Entregador fez login', {
      entregadorId: entregador.id,
      nome: entregador.nome,
      ip: req.ip
    });

    res.json({
      success: true,
      message: 'Login realizado com sucesso',
      entregador,
      token,
      expiresIn: config.jwt.expiresIn
    });

  } catch (error) {
    logger.error('Erro no login de entregador:', error);
    throw error;
  }
});

/**
 * Refresh token
 * POST /api/auth/refresh
 */
const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    return res.status(400).json({
      success: false,
      error: 'Refresh token é obrigatório'
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    
    // Gerar novo token
    const newToken = authService.generateToken({
      id: decoded.id,
      type: decoded.type,
      nome: decoded.nome
    });

    res.json({
      success: true,
      token: newToken,
      expiresIn: config.jwt.expiresIn
    });

  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Refresh token inválido ou expirado'
    });
  }
});

/**
 * Verificar token
 * GET /api/auth/verify
 */
const verifyToken = asyncHandler(async (req, res) => {
  // Token já foi verificado pelo middleware de autenticação
  res.json({
    success: true,
    user: req.user,
    message: 'Token válido'
  });
});

/**
 * Logout
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const user = req.user;

  try {
    // Se for entregador, atualizar status para offline
    if (user.type === 'entregador') {
      const db = req.app.get('db');
      await db.updateEntregadorStatus(user.id, 'offline');
    }

    logger.info('Usuário fez logout', {
      userId: user.id,
      type: user.type,
      nome: user.nome
    });

    res.json({
      success: true,
      message: 'Logout realizado com sucesso'
    });

  } catch (error) {
    logger.error('Erro no logout:', error);
    throw error;
  }
});

module.exports = {
  cadastroCliente,
  loginCliente,
  cadastroEntregador,
  loginEntregador,
  refreshToken,
  verifyToken,
  logout
};