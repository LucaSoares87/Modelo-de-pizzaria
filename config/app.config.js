// src/backend/config/app.config.js - Configurações centralizadas da aplicação

require('dotenv').config();

const config = {
  // Configurações do servidor
  server: {
    port: process.env.PORT || 3001,
    host: process.env.HOST || '0.0.0.0',
    environment: process.env.NODE_ENV || 'development'
  },

  // Configurações do banco de dados
  database: {
    type: process.env.DB_TYPE || 'sqlserver',
    server: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME || 'pizzaria_passira_db',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'PassiraDB2024!',
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true,
      enableArithAbort: true,
      connectionTimeout: 60000,
      requestTimeout: 60000
    }
  },

  // Configurações do Redis
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    prefix: process.env.REDIS_PREFIX || 'pizzaria:',
    ttl: parseInt(process.env.REDIS_TTL) || 3600
  },

  // Configurações do JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'pizzaria-passira-jwt-secret-2024',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },

  // Configurações do Twilio/WhatsApp
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    whatsappNumber: process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886'
  },

  // URLs da aplicação
  urls: {
    frontend: process.env.FRONTEND_URL || 'http://localhost',
    api: process.env.API_URL || 'http://localhost:3001',
    webhookBase: process.env.WEBHOOK_BASE_URL || 'http://localhost:3001'
  },

  // Configurações da empresa
  empresa: {
    nome: process.env.EMPRESA_NOME || 'Pizzaria Passira',
    telefone: process.env.EMPRESA_TELEFONE || '+5581983171714',
    whatsapp: process.env.EMPRESA_WHATSAPP || '+5581983171714',
    endereco: process.env.EMPRESA_ENDERECO || 'Passira, PE',
    taxaEntregaPadrao: parseFloat(process.env.DELIVERY_TAXA_PADRAO) || 2.00
  },

  // Configurações de upload
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB
    allowedTypes: (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/webp').split(','),
    destination: process.env.UPLOAD_DESTINATION || './uploads'
  },

  // Configurações de rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 15 * 60 * 1000, // 15 minutos
    max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // 100 requests por IP
    webhookMax: parseInt(process.env.WEBHOOK_RATE_LIMIT_MAX) || 30 // 30 webhooks por minuto
  },

  // Configurações de logs
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || './logs/app.log',
    maxSize: process.env.LOG_MAX_SIZE || '10m',
    maxFiles: parseInt(process.env.LOG_MAX_FILES) || 5
  },

  // Configurações de segurança
  security: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS) || 12,
    corsOrigins: process.env.CORS_ORIGINS ? 
      process.env.CORS_ORIGINS.split(',') : 
      ['http://localhost:3000', 'http://localhost', 'https://pizzaria-passira.com'],
    helmetEnabled: process.env.HELMET_ENABLED !== 'false'
  },

  // Configurações AWS (para deploy)
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    s3Bucket: process.env.AWS_S3_BUCKET || 'pizzaria-passira-uploads'
  }
};

// Validações básicas
const requiredEnvVars = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0 && config.server.environment === 'production') {
  console.error('❌ Variáveis de ambiente obrigatórias não encontradas:', missingVars);
  process.exit(1);
}

// Função para verificar configurações
config.validate = () => {
  const errors = [];

  if (!config.twilio.accountSid || !config.twilio.authToken) {
    errors.push('Configurações do Twilio são obrigatórias');
  }

  if (!config.jwt.secret || config.jwt.secret.length < 32) {
    errors.push('JWT_SECRET deve ter pelo menos 32 caracteres');
  }

  if (errors.length > 0) {
    throw new Error(`Configurações inválidas: ${errors.join(', ')}`);
  }

  return true;
};

// Função para obter configuração por ambiente
config.getByEnv = (key) => {
  const envKey = `${config.server.environment.toUpperCase()}_${key}`;
  return process.env[envKey] || process.env[key];
};

module.exports = config;