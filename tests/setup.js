// tests/setup.js - Configuração global dos testes

require('dotenv').config({ path: '.env.test' });

// Configurar timezone para consistência nos testes
process.env.TZ = 'America/Maceio';

// Mock do console em testes para reduzir ruído
const originalConsole = console;
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: originalConsole.warn,
  error: originalConsole.error
};

// Helper para restaurar console quando necessário
global.restoreConsole = () => {
  global.console = originalConsole;
};

// Configurar expect customizado
expect.extend({
  toBeValidPedido(received) {
    const pass = received && 
      typeof received.id === 'number' &&
      typeof received.cliente_id === 'number' &&
      typeof received.total === 'number' &&
      received.total > 0 &&
      ['confirmado', 'preparando', 'pronto', 'em_entrega', 'entregue'].includes(received.status);
    
    if (pass) {
      return {
        message: () => `expected ${JSON.stringify(received)} not to be a valid pedido`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${JSON.stringify(received)} to be a valid pedido`,
        pass: false,
      };
    }
  },

  toBeValidCliente(received) {
    const pass = received &&
      typeof received.nome === 'string' &&
      received.nome.length > 0 &&
      typeof received.telefone === 'string' &&
      received.telefone.includes('+55');
    
    return {
      message: () => pass ? 
        `expected ${JSON.stringify(received)} not to be a valid cliente` :
        `expected ${JSON.stringify(received)} to be a valid cliente`,
      pass,
    };
  },

  toBeValidProduct(received) {
    const pass = received &&
      typeof received.nome === 'string' &&
      typeof received.preco === 'number' &&
      received.preco > 0 &&
      typeof received.categoria === 'string';
    
    return {
      message: () => pass ?
        `expected ${JSON.stringify(received)} not to be a valid product` :
        `expected ${JSON.stringify(received)} to be a valid product`,
      pass,
    };
  }
});

// Mocks globais
global.mockTwilioClient = {
  messages: {
    create: jest.fn().mockResolvedValue({
      sid: 'TEST_MESSAGE_SID',
      status: 'sent'
    })
  }
};

// Mock do WebSocket
global.mockWebSocketServer = {
  clients: new Set(),
  on: jest.fn(),
  broadcast: jest.fn()
};

// Utilitários de teste
global.testUtils = {
  // Criar cliente de teste
  createTestCliente: (overrides = {}) => ({
    nome: 'João Silva Test',
    cpf: '123.456.789-00',
    telefone: '+5582999887766',
    endereco: {
      cep: '57000-000',
      endereco: 'Rua Teste, 123',
      bairro: 'Centro',
      cidade: 'Maceió',
      uf: 'AL'
    },
    ...overrides
  }),

  // Criar pedido de teste
  createTestPedido: (overrides = {}) => ({
    cliente_id: 1,
    itens: [
      { produto_id: 1, quantidade: 2, nome: 'Pizza Margherita', preco: 25.00 }
    ],
    total: 52.00, // 50.00 + 2.00 taxa
    endereco_entrega: JSON.stringify({
      rua: 'Rua Teste, 123',
      bairro: 'Centro',
      cidade: 'Maceió'
    }),
    forma_pagamento: 'dinheiro',
    status: 'confirmado',
    ...overrides
  }),

  // Criar produto de teste
  createTestProduto: (overrides = {}) => ({
    nome: 'Pizza Margherita Test',
    categoria: 'pizza',
    preco: 25.00,
    descricao: 'Pizza deliciosa para testes',
    disponivel: true,
    ...overrides
  }),

  // Delay para testes assíncronos
  delay: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

  // Gerar telefone brasileiro válido
  generateBrazilianPhone: () => {
    const ddd = Math.floor(Math.random() * 89) + 11; // 11-99
    const number = Math.floor(Math.random() * 900000000) + 900000000; // 9XXXXXXXX
    return `+55${ddd}${number}`;
  },

  // Gerar CPF válido (apenas formato)
  generateCPF: () => {
    const digits = Array(9).fill().map(() => Math.floor(Math.random() * 10));
    return `${digits.slice(0,3).join('')}.${digits.slice(3,6).join('')}.${digits.slice(6,9).join('')}-${Math.floor(Math.random() * 99).toString().padStart(2, '0')}`;
  }
};

// Limpar dados após cada teste
afterEach(() => {
  jest.clearAllMocks();
  
  // Limpar timers
  jest.clearAllTimers();
  
  // Restaurar mocks
  if (global.mockTwilioClient) {
    global.mockTwilioClient.messages.create.mockClear();
  }
});

// Configuração para testes de banco de dados
global.dbConfig = {
  test: {
    server: process.env.TEST_DB_HOST || 'localhost',
    port: parseInt(process.env.TEST_DB_PORT) || 1433,
    database: process.env.TEST_DB_NAME || 'pizzaria_passira_test_db',
    user: process.env.TEST_DB_USER || 'sa',
    password: process.env.TEST_DB_PASSWORD || 'TestDB2024!',
    options: {
      encrypt: true,
      trustServerCertificate: true,
      enableArithAbort: true
    }
  }
};

// Configurar variáveis de ambiente para teste
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-pizzaria-passira';
process.env.TWILIO_ACCOUNT_SID = 'TEST_TWILIO_ACCOUNT_SID';
process.env.TWILIO_AUTH_TOKEN = 'TEST_TWILIO_AUTH_TOKEN';
process.env.TWILIO_WHATSAPP_NUMBER = 'whatsapp:+14155238886';