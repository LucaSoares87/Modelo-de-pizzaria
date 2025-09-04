// src/backend/config/database.config.js - Configurações de banco de dados

require('dotenv').config();

const config = {
  database: {
    server: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME || 'pizzaria_passira_db',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'PassiraDB2024!',
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true,
      enableArithAbort: true,
      connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT) || 60000,
      requestTimeout: parseInt(process.env.DB_REQUEST_TIMEOUT) || 60000,
      pool: {
        max: parseInt(process.env.DB_POOL_MAX) || 10,
        min: parseInt(process.env.DB_POOL_MIN) || 0,
        idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT) || 30000
      }
    }
  },

  // Configurações específicas por ambiente
  environments: {
    development: {
      server: process.env.DEV_DB_HOST || 'localhost',
      port: parseInt(process.env.DEV_DB_PORT) || 1433,
      database: process.env.DEV_DB_NAME || 'pizzaria_passira_dev',
      user: process.env.DEV_DB_USER || 'sa',
      password: process.env.DEV_DB_PASSWORD || 'PassiraDB2024!',
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
      }
    },
    
    test: {
      server: process.env.TEST_DB_HOST || 'localhost',
      port: parseInt(process.env.TEST_DB_PORT) || 1433,
      database: process.env.TEST_DB_NAME || 'pizzaria_passira_test',
      user: process.env.TEST_DB_USER || 'sa',
      password: process.env.TEST_DB_PASSWORD || 'TestDB2024!',
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
      }
    },
    
    production: {
      server: process.env.PROD_DB_HOST,
      port: parseInt(process.env.PROD_DB_PORT) || 1433,
      database: process.env.PROD_DB_NAME,
      user: process.env.PROD_DB_USER,
      password: process.env.PROD_DB_PASSWORD,
      options: {
        encrypt: true,
        trustServerCertificate: false,
        enableArithAbort: true,
        connectionTimeout: 60000,
        requestTimeout: 60000
      }
    }
  },

  // Configurações MySQL (alternativa)
  mysql: {
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE || 'pizzaria_passira',
    connectionLimit: parseInt(process.env.MYSQL_CONNECTION_LIMIT) || 10,
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true
  },

  // Configurações PostgreSQL (alternativa)
  postgresql: {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT) || 5432,
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DATABASE || 'pizzaria_passira',
    ssl: process.env.PG_SSL === 'true',
    max: parseInt(process.env.PG_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000
  }
};

/**
 * Obter configuração de banco baseada no tipo
 */
function getDatabaseConfig(type = null) {
  const dbType = type || process.env.DB_TYPE || 'sqlserver';
  const environment = process.env.NODE_ENV || 'development';
  
  switch (dbType.toLowerCase()) {
    case 'sqlserver':
    case 'mssql':
      return config.environments[environment] || config.database;
      
    case 'mysql':
      return config.mysql;
      
    case 'postgresql':
    case 'postgres':
      return config.postgresql;
      
    default:
      throw new Error(`Tipo de banco de dados não suportado: ${dbType}`);
  }
}

/**
 * Validar configurações de banco
 */
function validateDatabaseConfig(dbConfig) {
  const errors = [];
  
  if (!dbConfig.server && !dbConfig.host) {
    errors.push('Host/Server do banco é obrigatório');
  }
  
  if (!dbConfig.database) {
    errors.push('Nome do banco é obrigatório');
  }
  
  if (!dbConfig.user) {
    errors.push('Usuário do banco é obrigatório');
  }
  
  if (!dbConfig.password) {
    errors.push('Senha do banco é obrigatória');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configurações de banco inválidas: ${errors.join(', ')}`);
  }
  
  return true;
}

/**
 * Obter string de conexão para logs (sem senha)
 */
function getConnectionString(dbConfig) {
  const host = dbConfig.server || dbConfig.host;
  const port = dbConfig.port;
  const database = dbConfig.database;
  const user = dbConfig.user;
  
  return `${user}@${host}:${port}/${database}`;
}

/**
 * Configurações de migração de banco
 */
const migrationConfig = {
  directory: './migrations',
  tableName: 'migrations',
  schemaName: 'dbo'
};

/**
 * Configurações de backup
 */
const backupConfig = {
  directory: './backups',
  frequency: 'daily', // daily, weekly, monthly
  retention: 30, // dias
  compression: true
};

module.exports = {
  config,
  getDatabaseConfig,
  validateDatabaseConfig,
  getConnectionString,
  migrationConfig,
  backupConfig
};