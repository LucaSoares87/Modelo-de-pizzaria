// src/backend/middleware/auth.middleware.js - Middleware de autenticação

const jwt = require('jsonwebtoken');
const { ApiError } = require('../utils/errors');

/**
 * Middleware para verificar token JWT
 */
const authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Token de acesso necessário'
      });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({
          success: false,
          error: 'Token inválido ou expirado'
        });
      }

      req.user = user;
      next();
    });
  } catch (error) {
    console.error('Erro no middleware de autenticação:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
};

/**
 * Middleware para verificar se usuário é cliente
 */
const requireCliente = (req, res, next) => {
  if (!req.user || req.user.type !== 'cliente') {
    return res.status(403).json({
      success: false,
      error: 'Acesso restrito a clientes'
    });
  }
  next();
};

/**
 * Middleware para verificar se usuário é entregador
 */
const requireEntregador = (req, res, next) => {
  if (!req.user || req.user.type !== 'entregador') {
    return res.status(403).json({
      success: false,
      error: 'Acesso restrito a entregadores'
    });
  }
  next();
};

/**
 * Middleware para verificar se usuário é admin
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.type !== 'admin') {
    return res.status(403).json({
      success: false,
      error: 'Acesso restrito a administradores'
    });
  }
  next();
};

/**
 * Middleware opcional - não falha se não houver token
 */
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      req.user = null;
    } else {
      req.user = user;
    }
    next();
  });
};

module.exports = {
  authenticateToken,
  requireCliente,
  requireEntregador,
  requireAdmin,
  optionalAuth
};