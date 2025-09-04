// src/backend/utils/logger.js - Sistema de logging centralizado

const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Criar diretório de logs se não existir
const logDir = './logs';
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Formato customizado para logs
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Formato para console (desenvolvimento)
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss'
  }),
  winston.format.printf(({ level, message, timestamp, ...meta }) => {
    let log = `${timestamp} [${level}]: ${message}`;
    
    // Adicionar informações extras se existirem
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta, null, 2)}`;
    }
    
    return log;
  })
);

// Configuração dos transports
const transports = [
  // Log de aplicação geral
  new winston.transports.File({
    filename: path.join(logDir, 'app.log'),
    level: 'info',
    format: logFormat,
    maxsize: 10485760, // 10MB
    maxFiles: 5,
    tailable: true
  }),

  // Log de erros
  new winston.transports.File({
    filename: path.join(logDir, 'error.log'),
    level: 'error',
    format: logFormat,
    maxsize: 10485760, // 10MB
    maxFiles: 3,
    tailable: true
  }),

  // Log de acesso (para requests HTTP)
  new winston.transports.File({
    filename: path.join(logDir, 'access.log'),
    level: 'http',
    format: logFormat,
    maxsize: 10485760, // 10MB
    maxFiles: 3,
    tailable: true
  })
];

// Adicionar console transport apenas em desenvolvimento
if (process.env.NODE_ENV !== 'production') {
  transports.push(
    new winston.transports.Console({
      level: 'debug',
      format: consoleFormat
    })
  );
}

// Criar logger principal
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  transports,
  exitOnError: false
});

// Logger específico para operações de pedidos
const pedidoLogger = winston.createLogger({
  level: 'info',
  format: logFormat,
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'pedidos.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 3
    })
  ]
});

// Logger específico para WhatsApp/Webhook
const whatsappLogger = winston.createLogger({
  level: 'info',
  format: logFormat,
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'whatsapp.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 3
    })
  ]
});

// Logger específico para rastreamento GPS
const trackingLogger = winston.createLogger({
  level: 'info',
  format: logFormat,
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'tracking.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 2
    })
  ]
});

// Métodos auxiliares
const logWithContext = (level, message, context = {}) => {
  const logData = {
    message,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    service: 'pizzaria-passira-api',
    ...context
  };

  logger[level](logData);
};

// Função para log de requisições HTTP
const logRequest = (req, res, responseTime) => {
  const logData = {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    statusCode: res.statusCode,
    responseTime: `${responseTime}ms`,
    userId: req.user?.id || null,
    timestamp: new Date().toISOString()
  };

  logger.http('HTTP Request', logData);
};

// Função para log de pedidos
const logPedido = (action, pedidoData, context = {}) => {
  const logData = {
    action,
    pedidoId: pedidoData.id,
    clienteId: pedidoData.cliente_id || pedidoData.clienteId,
    total: pedidoData.total,
    status: pedidoData.status,
    timestamp: new Date().toISOString(),
    ...context
  };

  pedidoLogger.info('Pedido Action', logData);
  logger.info(`Pedido ${action}`, logData);
};

// Função para log do WhatsApp
const logWhatsApp = (action, data, context = {}) => {
  const logData = {
    action,
    from: data.From,
    body: data.Body ? data.Body.substring(0, 100) : null, // Primeiros 100 chars
    profileName: data.ProfileName,
    timestamp: new Date().toISOString(),
    ...context
  };

  whatsappLogger.info('WhatsApp Action', logData);
  logger.info(`WhatsApp ${action}`, logData);
};

// Função para log de rastreamento
const logTracking = (action, trackingData, context = {}) => {
  const logData = {
    action,
    entregadorId: trackingData.entregador_id || trackingData.entregadorId,
    pedidoId: trackingData.pedido_id || trackingData.pedidoId,
    latitude: trackingData.latitude,
    longitude: trackingData.longitude,
    timestamp: new Date().toISOString(),
    ...context
  };

  trackingLogger.info('Tracking Action', logData);
  logger.info(`Tracking ${action}`, logData);
};

// Função para log de erros com stack trace
const logError = (error, context = {}) => {
  const errorData = {
    message: error.message,
    stack: error.stack,
    name: error.name,
    code: error.code,
    timestamp: new Date().toISOString(),
    ...context
  };

  logger.error('Application Error', errorData);
};

// Middleware para capturar logs de requisição
const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  // Capturar quando a resposta termina
  const originalSend = res.send;
  res.send = function(body) {
    const responseTime = Date.now() - start;
    logRequest(req, res, responseTime);
    return originalSend.call(this, body);
  };
  
  next();
};

module.exports = {
  logger,
  logWithContext,
  logRequest,
  logPedido,
  logWhatsApp,
  logTracking,
  logError,
  requestLogger,
  
  // Loggers específicos para acesso direto se necessário
  pedidoLogger,
  whatsappLogger,
  trackingLogger,
  
  // Métodos de conveniência
  info: (message, context) => logWithContext('info', message, context),
  warn: (message, context) => logWithContext('warn', message, context),
  error: (message, context) => logWithContext('error', message, context),
  debug: (message, context) => logWithContext('debug', message, context)
};