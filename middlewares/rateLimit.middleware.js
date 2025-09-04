// src/backend/middleware/rateLimit.middleware.js - Middleware de rate limiting

const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

/**
 * Rate limiting geral para API
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests por IP
  message: {
    success: false,
    error: 'Muitas tentativas, tente novamente em alguns minutos',
    retryAfter: 900 // 15 minutos em segundos
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Rate limit excedido', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
      method: req.method
    });
    
    res.status(429).json({
      success: false,
      error: 'Muitas tentativas, tente novamente em alguns minutos',
      retryAfter: 900
    });
  }
});

/**
 * Rate limiting restritivo para autenticação
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // máximo 5 tentativas de login por IP
  message: {
    success: false,
    error: 'Muitas tentativas de login, tente novamente em 15 minutos',
    retryAfter: 900
  },
  skipSuccessfulRequests: true, // Não contar requests bem-sucedidos
  handler: (req, res) => {
    logger.warn('Rate limit de autenticação excedido', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
      body: req.body.telefone ? { telefone: req.body.telefone } : {}
    });
    
    res.status(429).json({
      success: false,
      error: 'Muitas tentativas de login, tente novamente em 15 minutos',
      retryAfter: 900
    });
  }
});

/**
 * Rate limiting para webhook do WhatsApp
 */
const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 30, // máximo 30 webhooks por minuto
  message: {
    success: false,
    error: 'Webhook rate limit exceeded'
  },
  keyGenerator: (req) => {
    // Rate limit por número de telefone de origem
    const from = req.body.From;
    return from ? from.replace('whatsapp:', '') : req.ip;
  },
  handler: (req, res) => {
    logger.warn('Rate limit de webhook excedido', {
      from: req.body.From,
      ip: req.ip,
      body: req.body.Body?.substring(0, 50)
    });
    
    res.status(429).json({
      success: false,
      error: 'Webhook rate limit exceeded'
    });
  }
});

/**
 * Rate limiting para criação de pedidos
 */
const pedidosLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 10, // máximo 10 pedidos por IP em 5 minutos
  message: {
    success: false,
    error: 'Muitos pedidos criados, aguarde alguns minutos',
    retryAfter: 300
  },
  keyGenerator: (req) => {
    // Rate limit por usuário logado ou IP
    return req.user?.id ? `user_${req.user.id}` : req.ip;
  },
  handler: (req, res) => {
    logger.warn('Rate limit de pedidos excedido', {
      userId: req.user?.id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.status(429).json({
      success: false,
      error: 'Muitos pedidos criados, aguarde alguns minutos',
      retryAfter: 300
    });
  }
});

/**
 * Rate limiting para rastreamento (público)
 */
const rastreamentoLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 20, // máximo 20 consultas por minuto por IP
  message: {
    success: false,
    error: 'Muitas consultas de rastreamento, aguarde um minuto',
    retryAfter: 60
  },
  handler: (req, res) => {
    logger.warn('Rate limit de rastreamento excedido', {
      ip: req.ip,
      pedidoId: req.params.pedidoId,
      userAgent: req.get('User-Agent')
    });
    
    res.status(429).json({
      success: false,
      error: 'Muitas consultas de rastreamento, aguarde um minuto',
      retryAfter: 60
    });
  }
});

/**
 * Rate limiting para atualização de localização de entregadores
 */
const locationLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 60, // máximo 60 atualizações por minuto (1 por segundo)
  message: {
    success: false,
    error: 'Muitas atualizações de localização, reduza a frequência'
  },
  keyGenerator: (req) => {
    // Rate limit por entregador
    return req.user?.id ? `entregador_${req.user.id}` : req.ip;
  },
  handler: (req, res) => {
    logger.warn('Rate limit de localização excedido', {
      entregadorId: req.user?.id,
      ip: req.ip
    });
    
    res.status(429).json({
      success: false,
      error: 'Muitas atualizações de localização, reduza a frequência'
    });
  }
});

/**
 * Rate limiting para busca no cardápio
 */
const searchLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 30, // máximo 30 buscas por minuto
  message: {
    success: false,
    error: 'Muitas buscas realizadas, aguarde um momento'
  },
  handler: (req, res) => {
    logger.warn('Rate limit de busca excedido', {
      ip: req.ip,
      query: req.query.q,
      userAgent: req.get('User-Agent')
    });
    
    res.status(429).json({
      success: false,
      error: 'Muitas buscas realizadas, aguarde um momento'
    });
  }
});

/**
 * Rate limiting personalizado baseado em usuário
 */
const createUserBasedLimiter = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutos
    max = 100,
    message = 'Rate limit exceeded',
    skipSuccessfulRequests = false
  } = options;

  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      error: message
    },
    skipSuccessfulRequests,
    keyGenerator: (req) => {
      // Priorizar usuário logado, senão usar IP
      if (req.user?.id) {
        return `user_${req.user.type}_${req.user.id}`;
      }
      return req.ip;
    },
    handler: (req, res) => {
      logger.warn('Rate limit personalizado excedido', {
        userId: req.user?.id,
        userType: req.user?.type,
        ip: req.ip,
        path: req.path,
        method: req.method
      });
      
      res.status(429).json({
        success: false,
        error: message
      });
    }
  });
};

/**
 * Rate limiting para diferentes tipos de usuário
 */
const createRoleBasedLimiter = () => {
  return (req, res, next) => {
    const userType = req.user?.type;
    
    let limiter;
    
    switch (userType) {
      case 'admin':
        // Admins têm limite mais alto
        limiter = rateLimit({
          windowMs: 15 * 60 * 1000,
          max: 1000,
          message: { success: false, error: 'Admin rate limit exceeded' }
        });
        break;
        
      case 'entregador':
        // Entregadores têm limite moderado
        limiter = rateLimit({
          windowMs: 15 * 60 * 1000,
          max: 300,
          message: { success: false, error: 'Entregador rate limit exceeded' }
        });
        break;
        
      case 'cliente':
      default:
        // Clientes têm limite padrão
        limiter = rateLimit({
          windowMs: 15 * 60 * 1000,
          max: 100,
          message: { success: false, error: 'Cliente rate limit exceeded' }
        });
        break;
    }
    
    return limiter(req, res, next);
  };
};

/**
 * Middleware para log de rate limiting
 */
const rateLimitLogger = (req, res, next) => {
  const originalSend = res.send;
  
  res.send = function(body) {
    // Log apenas se for rate limit (status 429)
    if (res.statusCode === 429) {
      logger.warn('Rate limit atingido', {
        ip: req.ip,
        path: req.path,
        method: req.method,
        userAgent: req.get('User-Agent'),
        userId: req.user?.id,
        timestamp: new Date().toISOString()
      });
    }
    
    return originalSend.call(this, body);
  };
  
  next();
};

/**
 * Rate limiting inteligente que se adapta baseado no comportamento
 */
const adaptiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: (req) => {
    // Diferentes limites baseados no endpoint
    const path = req.path;
    
    if (path.startsWith('/api/auth/')) return 5;
    if (path.startsWith('/api/pedidos')) return 20;
    if (path.startsWith('/api/rastreamento/')) return 50;
    if (path.startsWith('/api/cardapio/')) return 100;
    
    return 50; // Padrão
  },
  message: (req) => ({
    success: false,
    error: `Rate limit excedido para ${req.path}`,
    suggestion: 'Reduza a frequência das requisições'
  }),
  keyGenerator: (req) => {
    // Combinar IP + User-Agent para maior precisão
    const ua = req.get('User-Agent') || 'unknown';
    const uaHash = require('crypto').createHash('md5').update(ua).digest('hex').substring(0, 8);
    return `${req.ip}_${uaHash}`;
  }
});

/**
 * Rate limiting para uploads
 */
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // máximo 10 uploads por hora
  message: {
    success: false,
    error: 'Limite de uploads excedido, tente novamente em uma hora'
  },
  handler: (req, res) => {
    logger.warn('Rate limit de upload excedido', {
      ip: req.ip,
      userId: req.user?.id,
      fileName: req.file?.originalname
    });
    
    res.status(429).json({
      success: false,
      error: 'Limite de uploads excedido, tente novamente em uma hora'
    });
  }
});

/**
 * Middleware para whitelist de IPs (bypass rate limit)
 */
const ipWhitelist = (whitelistedIPs = []) => {
  return (req, res, next) => {
    const clientIP = req.ip || req.connection.remoteAddress;
    
    // IPs locais sempre permitidos em desenvolvimento
    const localIPs = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    if (isDevelopment && localIPs.includes(clientIP)) {
      return next();
    }
    
    if (whitelistedIPs.includes(clientIP)) {
      logger.info('IP na whitelist bypass rate limit', { ip: clientIP });
      return next();
    }
    
    next();
  };
};

/**
 * Rate limiting para APIs externas (webhook callbacks)
 */
const externalApiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100, // máximo 100 requests por minuto para APIs externas
  message: {
    success: false,
    error: 'External API rate limit exceeded'
  },
  keyGenerator: (req) => {
    // Rate limit por origem da API externa
    const apiKey = req.headers['x-api-key'] || req.headers['authorization'];
    return apiKey ? `external_${apiKey.substring(0, 10)}` : req.ip;
  }
});

/**
 * Rate limiting por método HTTP
 */
const createMethodBasedLimiter = () => {
  return (req, res, next) => {
    let limiter;
    
    switch (req.method) {
      case 'POST':
        // POST mais restritivo (criação de dados)
        limiter = rateLimit({
          windowMs: 5 * 60 * 1000, // 5 minutos
          max: 20,
          message: { success: false, error: 'POST rate limit exceeded' }
        });
        break;
        
      case 'PUT':
      case 'PATCH':
      case 'DELETE':
        // Operações de modificação moderadamente restritivas
        limiter = rateLimit({
          windowMs: 5 * 60 * 1000, // 5 minutos
          max: 30,
          message: { success: false, error: 'Modification rate limit exceeded' }
        });
        break;
        
      case 'GET':
      default:
        // GET menos restritivo (leitura)
        limiter = rateLimit({
          windowMs: 1 * 60 * 1000, // 1 minuto
          max: 60,
          message: { success: false, error: 'GET rate limit exceeded' }
        });
        break;
    }
    
    return limiter(req, res, next);
  };
};

/**
 * Rate limiting com headers customizados
 */
const rateLimitWithHeaders = (options = {}) => {
  return rateLimit({
    ...options,
    onLimitReached: (req, res) => {
      // Headers customizados quando rate limit é atingido
      res.set({
        'X-RateLimit-Policy': 'Pizzaria Passira API',
        'X-RateLimit-Suggestion': 'Reduza a frequência das requisições',
        'X-RateLimit-Contact': 'suporte@pizzaria-passira.com'
      });
      
      logger.warn('Rate limit atingido com headers customizados', {
        ip: req.ip,
        path: req.path,
        userAgent: req.get('User-Agent')
      });
    }
  });
};

module.exports = {
  // Limiters principais
  apiLimiter,
  authLimiter,
  webhookLimiter,
  pedidosLimiter,
  rastreamentoLimiter,
  locationLimiter,
  searchLimiter,
  uploadLimiter,
  externalApiLimiter,
  
  // Limiters avançados
  adaptiveLimiter,
  createUserBasedLimiter,
  createRoleBasedLimiter,
  createMethodBasedLimiter,
  rateLimitWithHeaders,
  
  // Middlewares utilitários
  rateLimitLogger,
  ipWhitelist
};