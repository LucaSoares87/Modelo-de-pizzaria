// src/backend/config/jwt.config.js - Configurações JWT

require('dotenv').config();
const crypto = require('crypto');

const config = {
  // Chave secreta principal
  secret: process.env.JWT_SECRET || generateRandomSecret(),
  
  // Configurações de expiração
  expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  
  // Configurações do token
  issuer: process.env.JWT_ISSUER || 'pizzaria-passira',
  audience: process.env.JWT_AUDIENCE || 'pizzaria-passira-app',
  
  // Algoritmo de assinatura
  algorithm: process.env.JWT_ALGORITHM || 'HS256',
  
  // Configurações de refresh token
  refresh: {
    secret: process.env.JWT_REFRESH_SECRET || generateRandomSecret(),
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    algorithm: 'HS256'
  },
  
  // Configurações por tipo de usuário
  userTypes: {
    cliente: {
      expiresIn: process.env.JWT_CLIENTE_EXPIRES_IN || '24h',
      refreshExpiresIn: process.env.JWT_CLIENTE_REFRESH_EXPIRES_IN || '7d',
      permissions: ['read:own_orders', 'create:orders', 'read:menu']
    },
    
    entregador: {
      expiresIn: process.env.JWT_ENTREGADOR_EXPIRES_IN || '8h',
      refreshExpiresIn: process.env.JWT_ENTREGADOR_REFRESH_EXPIRES_IN || '3d',
      permissions: ['read:assigned_orders', 'update:order_status', 'update:location']
    },
    
    admin: {
      expiresIn: process.env.JWT_ADMIN_EXPIRES_IN || '4h',
      refreshExpiresIn: process.env.JWT_ADMIN_REFRESH_EXPIRES_IN || '1d',
      permissions: ['*']
    }
  },

  // Configurações de segurança
  security: {
    // Incluir claims de segurança
    includeIssuedAt: true,
    includeNotBefore: false,
    includeJwtId: false,
    
    // Validações
    validateIssuer: process.env.JWT_VALIDATE_ISSUER !== 'false',
    validateAudience: process.env.JWT_VALIDATE_AUDIENCE !== 'false',
    validateLifetime: true,
    
    // Clock tolerance (em segundos)
    clockTolerance: parseInt(process.env.JWT_CLOCK_TOLERANCE) || 30,
    
    // Rate limiting para tokens
    rateLimit: {
      maxTokensPerUser: parseInt(process.env.JWT_MAX_TOKENS_PER_USER) || 5,
      windowMs: parseInt(process.env.JWT_RATE_WINDOW) || 15 * 60 * 1000 // 15 min
    }
  },

  // Headers customizados
  headers: {
    typ: 'JWT',
    alg: process.env.JWT_ALGORITHM || 'HS256'
  },

  // Configurações por ambiente
  environments: {
    development: {
      secret: process.env.DEV_JWT_SECRET || 'dev-secret-key-pizzaria-passira-2024',
      expiresIn: '24h',
      security: {
        validateIssuer: false,
        validateAudience: false
      }
    },
    
    test: {
      secret: 'test-jwt-secret-key-pizzaria-passira-2024',
      expiresIn: '1h',
      refreshExpiresIn: '2h',
      security: {
        validateIssuer: false,
        validateAudience: false,
        clockTolerance: 60
      }
    },
    
    production: {
      secret: process.env.PROD_JWT_SECRET,
      expiresIn: '2h',
      refreshExpiresIn: '24h',
      security: {
        validateIssuer: true,
        validateAudience: true,
        clockTolerance: 10
      }
    }
  }
};

/**
 * Gerar chave secreta aleatória
 */
function generateRandomSecret() {
  return crypto.randomBytes(64).toString('hex');
}

/**
 * Obter configuração JWT baseada no ambiente
 */
function getJWTConfig(environment = null) {
  const env = environment || process.env.NODE_ENV || 'development';
  const envConfig = config.environments[env] || {};
  
  return {
    ...config,
    ...envConfig,
    security: {
      ...config.security,
      ...envConfig.security
    }
  };
}

/**
 * Validar configurações JWT
 */
function validateJWTConfig(jwtConfig = null) {
  const conf = jwtConfig || getJWTConfig();
  const errors = [];
  
  if (!conf.secret || conf.secret.length < 32) {
    errors.push('JWT_SECRET deve ter pelo menos 32 caracteres');
  }
  
  if (conf.refresh.secret && conf.refresh.secret === conf.secret) {
    errors.push('JWT_REFRESH_SECRET deve ser diferente do JWT_SECRET');
  }
  
  if (!['HS256', 'HS384', 'HS512', 'RS256', 'RS384', 'RS512'].includes(conf.algorithm)) {
    errors.push('Algoritmo JWT não suportado');
  }
  
  // Validar tempo de expiração
  const timeRegex = /^\d+[smhdw]$/;
  if (!timeRegex.test(conf.expiresIn)) {
    errors.push('Formato de expiração JWT inválido (ex: 1h, 30m, 7d)');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configurações JWT inválidas: ${errors.join(', ')}`);
  }
  
  return true;
}

/**
 * Obter configuração para tipo de usuário específico
 */
function getUserTypeConfig(userType) {
  const baseConfig = getJWTConfig();
  const userConfig = baseConfig.userTypes[userType];
  
  if (!userConfig) {
    throw new Error(`Tipo de usuário '${userType}' não configurado`);
  }
  
  return {
    ...baseConfig,
    expiresIn: userConfig.expiresIn,
    refreshExpiresIn: userConfig.refreshExpiresIn,
    permissions: userConfig.permissions
  };
}

/**
 * Gerar payload padrão do JWT
 */
function generatePayload(userData, userType = 'cliente') {
  const now = Math.floor(Date.now() / 1000);
  const config = getJWTConfig();
  
  const payload = {
    // Subject (usuário)
    sub: userData.id.toString(),
    
    // Dados do usuário
    id: userData.id,
    nome: userData.nome,
    type: userType,
    
    // Claims padrão
    iss: config.issuer,
    aud: config.audience,
    iat: now
  };
  
  // Claims opcionais de segurança
  if (config.security.includeNotBefore) {
    payload.nbf = now;
  }
  
  if (config.security.includeJwtId) {
    payload.jti = crypto.randomUUID();
  }
  
  // Permissões do tipo de usuário
  const userTypeConfig = config.userTypes[userType];
  if (userTypeConfig && userTypeConfig.permissions) {
    payload.permissions = userTypeConfig.permissions;
  }
  
  return payload;
}

/**
 * Verificar se token tem permissão específica
 */
function hasPermission(decodedToken, permission) {
  if (!decodedToken.permissions) {
    return false;
  }
  
  // Admin tem todas as permissões
  if (decodedToken.permissions.includes('*')) {
    return true;
  }
  
  return decodedToken.permissions.includes(permission);
}

/**
 * Converter tempo em string para segundos
 */
function timeToSeconds(timeStr) {
  const match = timeStr.match(/^(\d+)([smhdw])$/);
  if (!match) {
    throw new Error('Formato de tempo inválido');
  }
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  const multipliers = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
    w: 7 * 24 * 60 * 60
  };
  
  return value * multipliers[unit];
}

/**
 * Verificar se token está próximo do vencimento
 */
function isTokenExpiringSoon(decodedToken, thresholdMinutes = 15) {
  if (!decodedToken.exp) {
    return false;
  }
  
  const now = Math.floor(Date.now() / 1000);
  const thresholdSeconds = thresholdMinutes * 60;
  
  return (decodedToken.exp - now) <= thresholdSeconds;
}

/**
 * Limpar claims sensíveis para logs
 */
function sanitizeTokenForLogging(decodedToken) {
  const { id, type, nome, iat, exp, iss, aud } = decodedToken;
  
  return {
    id,
    type,
    nome: nome ? nome.split(' ')[0] : undefined, // Apenas primeiro nome
    iat: iat ? new Date(iat * 1000).toISOString() : undefined,
    exp: exp ? new Date(exp * 1000).toISOString() : undefined,
    iss,
    aud
  };
}

/**
 * Blacklist de tokens (para implementação com Redis)
 */
const tokenBlacklist = {
  // TODO: Implementar com Redis em produção
  add: (tokenId, expiresAt) => {
    // Adicionar token à blacklist
    console.log(`Token ${tokenId} adicionado à blacklist até ${expiresAt}`);
  },
  
  has: (tokenId) => {
    // Verificar se token está na blacklist
    return false;
  },
  
  cleanup: () => {
    // Limpar tokens expirados da blacklist
    console.log('Limpando tokens expirados da blacklist');
  }
};

module.exports = {
  config,
  getJWTConfig,
  validateJWTConfig,
  getUserTypeConfig,
  generatePayload,
  hasPermission,
  timeToSeconds,
  isTokenExpiringSoon,
  sanitizeTokenForLogging,
  tokenBlacklist,
  generateRandomSecret
};