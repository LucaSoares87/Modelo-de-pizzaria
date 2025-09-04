// src/backend/middleware/error.middleware.js - Middleware de tratamento de erros

const logger = require('../utils/logger');

/**
 * Middleware de tratamento global de erros
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log do erro
  logger.error('Erro na aplicação:', {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Erro de validação do Joi
  if (err.name === 'ValidationError') {
    const message = err.details ? err.details.map(detail => detail.message) : [err.message];
    error = {
      statusCode: 400,
      message: 'Dados inválidos',
      errors: message
    };
  }

  // Erro de JWT
  if (err.name === 'JsonWebTokenError') {
    error = {
      statusCode: 401,
      message: 'Token inválido'
    };
  }

  if (err.name === 'TokenExpiredError') {
    error = {
      statusCode: 401,
      message: 'Token expirado'
    };
  }

  // Erro de banco de dados
  if (err.code === 'ENOTFOUND') {
    error = {
      statusCode: 500,
      message: 'Erro de conexão com banco de dados'
    };
  }

  // Erro de SQL
  if (err.number) {
    error = {
      statusCode: 500,
      message: 'Erro na operação do banco de dados'
    };
  }

  // Erro do Twilio
  if (err.code && err.code.toString().startsWith('2')) {
    error = {
      statusCode: 500,
      message: 'Erro no serviço de mensagens'
    };
  }

  // Resposta padrão
  res.status(error.statusCode || err.statusCode || 500).json({
    success: false,
    error: error.message || 'Erro interno do servidor',
    ...(error.errors && { errors: error.errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

/**
 * Middleware para capturar rotas não encontradas
 */
const notFoundHandler = (req, res, next) => {
  const message = `Rota ${req.originalUrl} não encontrada`;
  
  logger.warn('Rota não encontrada:', {
    url: req.originalUrl,
    method: req.method,
    ip: req.ip
  });

  res.status(404).json({
    success: false,
    error: message
  });
};

/**
 * Middleware para tratar erros assíncronos
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler
};