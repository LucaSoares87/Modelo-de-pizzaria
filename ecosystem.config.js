// ecosystem.config.js - Configuração PM2 para Produção da Pizzaria Passira

module.exports = {
  apps: [
    {
      // ==================== API PRINCIPAL ====================
      name: 'pizzaria-passira-api',
      script: './server.js',
      instances: 'max', // Usar todos os cores disponíveis
      exec_mode: 'cluster', // Modo cluster para load balancing
      watch: false, // Em produção, não usar watch
      max_memory_restart: '1G',
      
      // Variáveis de ambiente
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
        
        // Database
        DB_TYPE: 'sqlserver',
        DB_HOST: process.env.DB_HOST || 'localhost',
        DB_PORT: 1433,
        DB_NAME: 'pizzaria_passira_db',
        DB_USER: process.env.DB_USER || 'sa',
        DB_PASSWORD: process.env.DB_PASSWORD || 'PassiraDB2024!',
        
        // JWT
        JWT_SECRET: process.env.JWT_SECRET || 'pizzaria-passira-jwt-2024',
        
        // Twilio
        TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
        TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
        TWILIO_WHATSAPP_NUMBER: process.env.TWILIO_WHATSAPP_NUMBER,
        
        // Redis
        REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
        
        // Empresa
        EMPRESA_NOME: 'Pizzaria Passira',
        EMPRESA_TELEFONE: '+5581983171714',
        EMPRESA_WHATSAPP: '+5581983171714'
      },
      
      // Ambiente de desenvolvimento
      env_development: {
        NODE_ENV: 'development',
        PORT: 3001,
        watch: true,
        ignore_watch: ['node_modules', 'logs', '.git'],
        watch_delay: 1000
      },
      
      // Ambiente de staging
      env_staging: {
        NODE_ENV: 'staging',
        PORT: 3001,
        instances: 2
      },
      
      // Logs
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      log_file: './logs/pm2-combined.log',
      time: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      
      // Restart policies
      min_uptime: '10s',
      listen_timeout: 3001,
      kill_timeout: 5000,
      restart_delay: 4000,
      autorestart: true,
      
      // Graceful reload
      wait_ready: true,
      max_restarts: 10,
      
      // Node.js arguments
      node_args: '--max-old-space-size=4096',
      
      // Interpretador
      interpreter: 'node',
      interpreter_args: '',
      
      // Cron restart (opcional - restart diário às 3AM)
      cron_restart: '0 3 * * *',
      
      // Monitoramento
      instance_var: 'INSTANCE_ID',
      
      // Auto restart em caso de mudança de memória
      events: {
        restart: 'exit'
      },
      
      // Health check interno
      health_check: {
        interval: 30000,
        timeout: 5000,
        max_consecutive_failures: 3,
        path: '/api/health'
      }
    },
    
    {
      // ==================== WORKER DE NOTIFICAÇÕES ====================
      name: 'pizzaria-passira-notifications',
      script: './workers/notifications.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      
      env: {
        NODE_ENV: 'production',
        WORKER_TYPE: 'notifications',
        
        // Redis para queue
        REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
        
        // Twilio
        TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
        TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
        TWILIO_WHATSAPP_NUMBER: process.env.TWILIO_WHATSAPP_NUMBER
      },
      
      error_file: './logs/worker-notifications-error.log',
      out_file: './logs/worker-notifications-out.log',
      
      autorestart: true,
      max_restarts: 5,
      min_uptime: '30s'
    },
    
    {
      // ==================== WORKER DE BACKUP ====================
      name: 'pizzaria-passira-backup',
      script: './workers/backup.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      
      env: {
        NODE_ENV: 'production',
        WORKER_TYPE: 'backup',
        
        // Database
        DB_TYPE: 'sqlserver',
        DB_HOST: process.env.DB_HOST || 'localhost',
        DB_PORT: 1433,
        DB_NAME: 'pizzaria_passira_db',
        DB_USER: process.env.DB_USER || 'sa',
        DB_PASSWORD: process.env.DB_PASSWORD || 'PassiraDB2024!',
        
        // S3 para backup
        AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
        AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
        AWS_S3_BUCKET: process.env.BACKUP_S3_BUCKET || 'pizzaria-passira-backups'
      },
      
      // Executar backup diariamente às 2AM
      cron_restart: '0 2 * * *',
      autorestart: false,
      
      error_file: './logs/worker-backup-error.log',
      out_file: './logs/worker-backup-out.log'
    }
  ],
  
  // ==================== DEPLOY CONFIGURATION ====================
  deploy: {
    production: {
      user: 'ubuntu',
      host: ['pizzaria-passira.com'],
      ref: 'origin/main',
      repo: 'git@github.com:pizzaria-passira/delivery-system.git',
      path: '/home/ubuntu/pizzaria-passira',
      'pre-deploy': 'git fetch --all',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
      'pre-setup': 'echo "Setting up production server..."',
      ssh_options: 'StrictHostKeyChecking=no',
      env: {
        NODE_ENV: 'production'
      }
    },
    
    staging: {
      user: 'ubuntu',
      host: ['staging.pizzaria-passira.com'],
      ref: 'origin/develop',
      repo: 'git@github.com:pizzaria-passira/delivery-system.git',
      path: '/home/ubuntu/pizzaria-passira-staging',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env staging',
      env: {
        NODE_ENV: 'staging'
      }
    }
  },
  
  // ==================== MONIT CONFIGURATION ====================
  monit: {
    http: true,
    port: 9615,
    username: 'admin',
    password: 'PassiraMonit2024!',
    https: {
      key: '/etc/ssl/private/pizzaria-passira.key',
      cert: '/etc/ssl/certs/pizzaria-passira.crt'
    }
  },
  
  // ==================== LOG ROTATION ====================
  logrotate: {
    max_size: '100M',
    retain: '30',
    compress: true,
    dateFormat: 'YYYY-MM-DD',
    workerInterval: '30',
    rotateInterval: '0 0 * * *', // Rotacionar diariamente
    rotateModule: true
  }
};

// ==================== HELPER SCRIPTS ====================

// Graceful shutdown handler
process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  await closeConnections();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  await closeConnections();
  process.exit(0);
});

async function closeConnections() {
  // Fechar conexões do banco, redis, etc
  console.log('Fechando conexões...');
}

// Ready signal for PM2
if (process.send) {
  process.send('ready');
}

// Export para uso em outros módulos
module.exports.startupMessage = () => {
  console.log(`
🍕 ====================================
   PIZZARIA PASSIRA - PM2 PRODUCTION
====================================
📱 WhatsApp: (81) 98317-1714
🌐 Website: https://pizzaria-passira.com
⚙️  Environment: ${process.env.NODE_ENV}
🚀 Instance: ${process.env.INSTANCE_ID || '0'}
====================================
  `);
};