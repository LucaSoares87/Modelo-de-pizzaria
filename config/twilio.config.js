// src/backend/config/twilio.config.js - Configurações do Twilio

require('dotenv').config();

const config = {
  // Credenciais principais
  accountSid: process.env.TWILIO_ACCOUNT_SID,
  authToken: process.env.TWILIO_AUTH_TOKEN,
  
  // WhatsApp
  whatsapp: {
    number: process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886',
    sandbox: process.env.TWILIO_SANDBOX === 'true',
    webhookUrl: process.env.TWILIO_WEBHOOK_URL || 'http://localhost:3001/webhook/whatsapp'
  },

  // SMS
  sms: {
    number: process.env.TWILIO_SMS_NUMBER,
    serviceSid: process.env.TWILIO_SMS_SERVICE_SID
  },

  // Voice
  voice: {
    number: process.env.TWILIO_VOICE_NUMBER,
    applicationSid: process.env.TWILIO_VOICE_APP_SID
  },

  // Configurações de retry
  retry: {
    maxAttempts: parseInt(process.env.TWILIO_MAX_RETRIES) || 3,
    delayMs: parseInt(process.env.TWILIO_RETRY_DELAY) || 1000,
    backoffMultiplier: parseFloat(process.env.TWILIO_BACKOFF_MULTIPLIER) || 2
  },

  // Rate limiting
  rateLimit: {
    messagesPerSecond: parseInt(process.env.TWILIO_RATE_LIMIT) || 1,
    burstLimit: parseInt(process.env.TWILIO_BURST_LIMIT) || 10
  },

  // Webhook security
  webhook: {
    validateSignature: process.env.TWILIO_VALIDATE_WEBHOOK !== 'false',
    timeout: parseInt(process.env.TWILIO_WEBHOOK_TIMEOUT) || 10000
  },

  // Templates de mensagens
  templates: {
    welcome: {
      pt: 'Olá! Bem-vindo à *Pizzaria Passira*! 🍕\n\nFaça seu pedido pelo site:\n👉 {{frontend_url}}\n\nOu fale com nosso atendimento:\n📞 {{phone}}',
      en: 'Hello! Welcome to *Pizzaria Passira*! 🍕\n\nPlace your order at:\n👉 {{frontend_url}}\n\nOr call us:\n📞 {{phone}}'
    },
    
    orderConfirmed: {
      pt: '✅ *Pedido Confirmado!*\n\nPedido: #{{order_id}}\nTotal: R$ {{total}}\nEstimativa: {{estimate}}\n\n🔗 Acompanhe em tempo real:\n{{tracking_link}}',
      en: '✅ *Order Confirmed!*\n\nOrder: #{{order_id}}\nTotal: R$ {{total}}\nEstimate: {{estimate}}\n\n🔗 Track in real time:\n{{tracking_link}}'
    },
    
    orderUpdate: {
      pt: '📱 *Atualização do Pedido #{{order_id}}*\n\nStatus: {{status_label}}\n{{status_icon}} {{status_description}}\n\n🔗 {{tracking_link}}',
      en: '📱 *Order Update #{{order_id}}*\n\nStatus: {{status_label}}\n{{status_icon}} {{status_description}}\n\n🔗 {{tracking_link}}'
    },
    
    orderDelivered: {
      pt: '🎉 *Pedido Entregue!*\n\nSeu pedido #{{order_id}} foi entregue com sucesso!\n\nObrigado por escolher a Pizzaria Passira! ❤️\n\nAvalie sua experiência: {{review_link}}',
      en: '🎉 *Order Delivered!*\n\nYour order #{{order_id}} has been delivered successfully!\n\nThank you for choosing Pizzaria Passira! ❤️\n\nRate your experience: {{review_link}}'
    },
    
    cardapio: {
      pt: '🍕 *Cardápio Pizzaria Passira*\n\n*PIZZAS*\n{{pizzas}}\n\n*BEBIDAS*\n{{bebidas}}\n\n*PROMOÇÕES*\n{{promocoes}}\n\n📞 Faça seu pedido: {{phone}}\n🌐 Site: {{frontend_url}}',
      en: '🍕 *Pizzaria Passira Menu*\n\n*PIZZAS*\n{{pizzas}}\n\n*DRINKS*\n{{bebidas}}\n\n*PROMOTIONS*\n{{promocoes}}\n\n📞 Order now: {{phone}}\n🌐 Website: {{frontend_url}}'
    }
  },

  // Configurações por ambiente
  environments: {
    development: {
      accountSid: process.env.DEV_TWILIO_ACCOUNT_SID || process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.DEV_TWILIO_AUTH_TOKEN || process.env.TWILIO_AUTH_TOKEN,
      whatsapp: {
        number: 'whatsapp:+14155238886', // Sandbox
        sandbox: true
      },
      webhook: {
        validateSignature: false // Desabilitar validação em dev
      }
    },
    
    test: {
      accountSid: 'TEST_ACCOUNT_SID',
      authToken: 'TEST_AUTH_TOKEN',
      whatsapp: {
        number: 'whatsapp:+15005550006', // Número de teste do Twilio
        sandbox: true
      },
      webhook: {
        validateSignature: false
      }
    },
    
    production: {
      accountSid: process.env.PROD_TWILIO_ACCOUNT_SID || process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.PROD_TWILIO_AUTH_TOKEN || process.env.TWILIO_AUTH_TOKEN,
      whatsapp: {
        number: process.env.PROD_TWILIO_WHATSAPP_NUMBER,
        sandbox: false
      },
      webhook: {
        validateSignature: true
      }
    }
  }
};

/**
 * Obter configuração baseada no ambiente
 */
function getTwilioConfig(environment = null) {
  const env = environment || process.env.NODE_ENV || 'development';
  const envConfig = config.environments[env] || {};
  
  return {
    ...config,
    ...envConfig,
    whatsapp: {
      ...config.whatsapp,
      ...envConfig.whatsapp
    },
    webhook: {
      ...config.webhook,
      ...envConfig.webhook
    }
  };
}

/**
 * Validar configurações do Twilio
 */
function validateTwilioConfig(twilioConfig = null) {
  const conf = twilioConfig || getTwilioConfig();
  const errors = [];
  
  if (!conf.accountSid) {
    errors.push('TWILIO_ACCOUNT_SID é obrigatório');
  }
  
  if (!conf.authToken) {
    errors.push('TWILIO_AUTH_TOKEN é obrigatório');
  }
  
  if (!conf.whatsapp.number) {
    errors.push('TWILIO_WHATSAPP_NUMBER é obrigatório');
  }
  
  if (conf.accountSid && !conf.accountSid.startsWith('AC')) {
    errors.push('TWILIO_Account SID deve começar com "AC"');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configurações do Twilio inválidas: ${errors.join(', ')}`);
  }
  
  return true;
}

/**
 * Formatar número de telefone para Twilio
 */
function formatPhoneNumber(phone, type = 'whatsapp') {
  if (!phone) return null;
  
  // Remover caracteres especiais
  let cleanPhone = phone.replace(/\D/g, '');
  
  // Adicionar código do país se não tiver
  if (!cleanPhone.startsWith('55') && cleanPhone.length === 11) {
    cleanPhone = '55' + cleanPhone;
  }
  
  // Formato final baseado no tipo
  switch (type) {
    case 'whatsapp':
      return `whatsapp:+${cleanPhone}`;
    case 'sms':
      return `+${cleanPhone}`;
    default:
      return cleanPhone;
  }
}

/**
 * Interpolar variáveis em template
 */
function interpolateTemplate(template, variables) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] || match;
  });
}

/**
 * Obter template de mensagem
 */
function getMessageTemplate(templateName, language = 'pt', variables = {}) {
  const template = config.templates[templateName];
  if (!template) {
    throw new Error(`Template '${templateName}' não encontrado`);
  }
  
  const text = template[language] || template.pt;
  return interpolateTemplate(text, variables);
}

/**
 * Configurações de webhook URLs
 */
function getWebhookUrls(baseUrl) {
  return {
    whatsapp: `${baseUrl}/webhook/whatsapp`,
    sms: `${baseUrl}/webhook/sms`,
    voice: `${baseUrl}/webhook/voice`,
    status: `${baseUrl}/webhook/twilio-status`
  };
}

/**
 * Status codes do Twilio
 */
const statusCodes = {
  // Message Status
  MESSAGE_QUEUED: 'queued',
  MESSAGE_SENT: 'sent',
  MESSAGE_DELIVERED: 'delivered',
  MESSAGE_READ: 'read',
  MESSAGE_FAILED: 'failed',
  MESSAGE_UNDELIVERED: 'undelivered',
  
  // Error Codes
  ERROR_INVALID_NUMBER: 21211,
  ERROR_RATE_LIMIT: 20429,
  ERROR_INSUFFICIENT_BALANCE: 20003,
  ERROR_BLOCKED_NUMBER: 21610
};

module.exports = {
  config,
  getTwilioConfig,
  validateTwilioConfig,
  formatPhoneNumber,
  interpolateTemplate,
  getMessageTemplate,
  getWebhookUrls,
  statusCodes
};