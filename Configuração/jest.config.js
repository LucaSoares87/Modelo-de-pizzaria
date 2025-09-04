// jest.config.js - Configuração completa do Jest para a Pizzaria Passira

module.exports = {
  // Ambiente de teste
  testEnvironment: 'node',
  
  // Diretórios de teste
  testMatch: [
    '**/tests/**/*.test.js',
    '**/tests/**/*.spec.js',
    '**/__tests__/**/*.js'
  ],
  
  // Cobertura de código
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html', 'json'],
  collectCoverageFrom: [
    'src/**/*.js',
    'Backend/**/*.js',
    '!**/node_modules/**',
    '!**/coverage/**',
    '!**/tests/**',
    '!**/*.config.js'
  ],
  
  // Limite mínimo de cobertura
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 75,
      lines: 80,
      statements: 80
    },
    // Limites específicos para módulos críticos
    './Backend/server.js': {
      branches: 80,
      functions: 85,
      lines: 90,
      statements: 90
    },
    './Backend/database.js': {
      branches: 75,
      functions: 80,
      lines: 85,
      statements: 85
    }
  },
  
  // Setup e teardown
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  globalSetup: '<rootDir>/tests/globalSetup.js',
  globalTeardown: '<rootDir>/tests/globalTeardown.js',
  
  // Timeouts
  testTimeout: 30000, // 30 segundos para testes de integração
  
  // Mock de módulos
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@backend/(.*)$': '<rootDir>/Backend/$1',
    '^@frontend/(.*)$': '<rootDir>/Frontend/$1'
  },
  
  // Transformações
  transform: {
    '^.+\\.js$': 'babel-jest'
  },
  
  // Arquivos a ignorar
  testPathIgnorePatterns: [
    '/node_modules/',
    '/coverage/',
    '/logs/',
    '/uploads/'
  ],
  
  // Variáveis de ambiente para testes
  setupFiles: ['<rootDir>/tests/env.setup.js'],
  
  // Relatórios detalhados
  verbose: true,
  
  // Executar testes em paralelo
  maxWorkers: '50%',
  
  // Limpar mocks automaticamente
  clearMocks: true,
  restoreMocks: true,
  
  // Detectar testes abertos (vazamentos de memória)
  detectOpenHandles: true,
  
  // Forçar saída após testes
  forceExit: true,
  
  // Configurações para diferentes tipos de teste
  projects: [
    {
      displayName: 'unit',
      testMatch: ['<rootDir>/tests/unit/**/*.test.js'],
      testEnvironment: 'node'
    },
    {
      displayName: 'integration', 
      testMatch: ['<rootDir>/tests/integration/**/*.test.js'],
      testEnvironment: 'node',
      setupFilesAfterEnv: ['<rootDir>/tests/integration/setup.js']
    },
    {
      displayName: 'e2e',
      testMatch: ['<rootDir>/tests/e2e/**/*.test.js'],
      testEnvironment: 'node',
      setupFilesAfterEnv: ['<rootDir>/tests/e2e/setup.js'],
      testTimeout: 60000 // 1 minuto para E2E
    }
  ]
};