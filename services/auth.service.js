// src/backend/services/auth.service.js - Serviço de autenticação

const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const config = require('../config/app.config');
const logger = require('../utils/logger');
const { USER_TYPES } = require('../../shared/constants/status.constants');

class AuthService {
  constructor() {
    this.jwtSecret = config.jwt.secret;
    this.jwtExpiresIn = config.jwt.expiresIn;
    this.refreshExpiresIn = config.jwt.refreshExpiresIn;
    this.bcryptRounds = config.security.bcryptRounds;
  }

  /**
   * Gerar token JWT
   */
  generateToken(payload) {
    try {
      const tokenPayload = {
        id: payload.id,
        type: payload.type,
        nome: payload.nome,
        iat: Math.floor(Date.now() / 1000)
      };

      return jwt.sign(tokenPayload, this.jwtSecret, {
        expiresIn: this.jwtExpiresIn
      });

    } catch (error) {
      logger.error('Erro ao gerar token:', error);
      throw new Error('Erro ao gerar token de autenticação');
    }
  }

  /**
   * Gerar refresh token
   */
  generateRefreshToken(payload) {
    try {
      const refreshPayload = {
        id: payload.id,
        type: payload.type,
        refresh: true,
        iat: Math.floor(Date.now() / 1000)
      };

      return jwt.sign(refreshPayload, this.jwtSecret, {
        expiresIn: this.refreshExpiresIn
      });

    } catch (error) {
      logger.error('Erro ao gerar refresh token:', error);
      throw new Error('Erro ao gerar refresh token');
    }
  }

  /**
   * Verificar token JWT
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, this.jwtSecret);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Token expirado');
      } else if (error.name === 'JsonWebTokenError') {
        throw new Error('Token inválido');
      } else {
        logger.error('Erro ao verificar token:', error);
        throw new Error('Erro na verificação do token');
      }
    }
  }

  /**
   * Hash da senha
   */
  async hashPassword(password) {
    try {
      if (!password || password.length < 6) {
        throw new Error('Senha deve ter pelo menos 6 caracteres');
      }

      return await bcrypt.hash(password, this.bcryptRounds);
    } catch (error) {
      logger.error('Erro ao fazer hash da senha:', error);
      throw error;
    }
  }

  /**
   * Verificar senha
   */
  async verifyPassword(password, hashedPassword) {
    try {
      return await bcrypt.compare(password, hashedPassword);
    } catch (error) {
      logger.error('Erro ao verificar senha:', error);
      throw new Error('Erro na verificação da senha');
    }
  }

  /**
   * Validar força da senha
   */
  validatePasswordStrength(password) {
    const errors = [];

    if (!password) {
      errors.push('Senha é obrigatória');
      return { isValid: false, errors };
    }

    if (password.length < 6) {
      errors.push('Senha deve ter pelo menos 6 caracteres');
    }

    if (password.length > 128) {
      errors.push('Senha não pode ter mais que 128 caracteres');
    }

    // Verificar se contém pelo menos uma letra
    if (!/[a-zA-Z]/.test(password)) {
      errors.push('Senha deve conter pelo menos uma letra');
    }

    // Verificar se contém pelo menos um número (recomendação)
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    const strength = {
      score: 0,
      feedback: []
    };

    // Calcular pontuação de força
    if (password.length >= 8) strength.score += 1;
    if (hasNumber) strength.score += 1;
    if (hasSpecialChar) strength.score += 1;
    if (password.length >= 12) strength.score += 1;

    // Feedback baseado na pontuação
    if (strength.score === 0) {
      strength.feedback.push('Senha muito fraca');
    } else if (strength.score === 1) {
      strength.feedback.push('Senha fraca');
    } else if (strength.score === 2) {
      strength.feedback.push('Senha razoável');
    } else if (strength.score === 3) {
      strength.feedback.push('Senha boa');
    } else {
      strength.feedback.push('Senha forte');
    }

    // Sugestões de melhoria
    if (password.length < 8) {
      strength.feedback.push('Use pelo menos 8 caracteres');
    }
    if (!hasNumber) {
      strength.feedback.push('Inclua pelo menos um número');
    }
    if (!hasSpecialChar) {
      strength.feedback.push('Inclua pelo menos um caractere especial');
    }

    return {
      isValid: errors.length === 0,
      errors,
      strength
    };
  }

  /**
   * Extrair token do header Authorization
   */
  extractTokenFromHeader(authHeader) {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }

    return parts[1];
  }

  /**
   * Verificar permissões do usuário
   */
  hasPermission(user, requiredType) {
    if (!user || !user.type) {
      return false;
    }

    // Admin tem acesso a tudo
    if (user.type === USER_TYPES.ADMIN) {
      return true;
    }

    // Verificar tipo específico
    return user.type === requiredType;
  }

  /**
   * Gerar código de verificação (para autenticação por SMS/WhatsApp)
   */
  generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString(); // 6 dígitos
  }

  /**
   * Validar código de verificação
   */
  validateVerificationCode(inputCode, storedCode, expirationTime) {
    const now = Date.now();

    if (now > expirationTime) {
      return { isValid: false, error: 'Código expirado' };
    }

    if (inputCode !== storedCode) {
      return { isValid: false, error: 'Código inválido' };
    }

    return { isValid: true };
  }

  /**
   * Criar sessão de autenticação temporária
   */
  createTemporarySession(userId, type, durationMinutes = 15) {
    const expiresAt = Date.now() + (durationMinutes * 60 * 1000);
    
    const sessionData = {
      userId,
      type,
      temporary: true,
      expiresAt,
      createdAt: Date.now()
    };

    return {
      sessionToken: jwt.sign(sessionData, this.jwtSecret, { 
        expiresIn: `${durationMinutes}m` 
      }),
      expiresAt
    };
  }

  /**
   * Verificar se token é temporário
   */
  isTemporaryToken(decodedToken) {
    return decodedToken && decodedToken.temporary === true;
  }

  /**
   * Invalidar token (blacklist)
   * Nota: Em produção, implementar blacklist com Redis
   */
  invalidateToken(token) {
    try {
      // TODO: Implementar blacklist com Redis em produção
      logger.info('Token invalidado', { 
        token: token.substring(0, 20) + '...' 
      });
      return true;
    } catch (error) {
      logger.error('Erro ao invalidar token:', error);
      return false;
    }
  }

  /**
   * Verificar se token está na blacklist
   * Nota: Em produção, verificar blacklist no Redis
   */
  isTokenBlacklisted(token) {
    try {
      // TODO: Verificar blacklist no Redis em produção
      return false;
    } catch (error) {
      logger.error('Erro ao verificar blacklist:', error);
      return false;
    }
  }

  /**
   * Gerar dados de autenticação completos
   */
  generateAuthData(user) {
    try {
      const token = this.generateToken({
        id: user.id,
        type: user.type,
        nome: user.nome
      });

      const refreshToken = this.generateRefreshToken({
        id: user.id,
        type: user.type
      });

      return {
        token,
        refreshToken,
        expiresIn: this.jwtExpiresIn,
        tokenType: 'Bearer',
        user: {
          id: user.id,
          nome: user.nome,
          type: user.type,
          // Remover dados sensíveis
          ...Object.fromEntries(
            Object.entries(user).filter(([key]) => 
              !['password', 'refresh_token'].includes(key)
            )
          )
        }
      };
    } catch (error) {
      logger.error('Erro ao gerar dados de autenticação:', error);
      throw error;
    }
  }

  /**
   * Verificar rate limiting por usuário
   */
  checkRateLimit(userId, action, maxAttempts = 5, windowMinutes = 15) {
    // TODO: Implementar rate limiting com Redis em produção
    // Por enquanto, retornar sempre permitido
    return {
      allowed: true,
      remaining: maxAttempts,
      resetTime: Date.now() + (windowMinutes * 60 * 1000)
    };
  }

  /**
   * Log de eventos de autenticação
   */
  logAuthEvent(event, userId, details = {}) {
    logger.info(`Auth event: ${event}`, {
      userId,
      timestamp: new Date().toISOString(),
      ...details
    });
  }

  /**
   * Validar dados de login
   */
  validateLoginData(loginData) {
    const { telefone, password } = loginData;
    const errors = [];

    if (!telefone) {
      errors.push('Telefone é obrigatório');
    }

    if (!password) {
      errors.push('Senha é obrigatória');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Decodificar token sem verificar (para debug)
   */
  decodeTokenUnsafe(token) {
    try {
      return jwt.decode(token, { complete: true });
    } catch (error) {
      return null;
    }
  }

  /**
   * Obter informações do token
   */
  getTokenInfo(token) {
    try {
      const decoded = this.decodeTokenUnsafe(token);
      if (!decoded) return null;

      const { payload } = decoded;
      
      return {
        userId: payload.id,
        userType: payload.type,
        issuedAt: payload.iat ? new Date(payload.iat * 1000) : null,
        expiresAt: payload.exp ? new Date(payload.exp * 1000) : null,
        isExpired: payload.exp ? Date.now() > (payload.exp * 1000) : false,
        isTemporary: payload.temporary || false
      };
    } catch (error) {
      return null;
    }
  }
}

module.exports = AuthService;