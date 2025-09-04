// ============================================
// index.js - Arquivo Central de Mediação
// Conecta todos os módulos do sistema
// Localização: /index.js (raiz do projeto)
// ============================================

/**
 * ESTRUTURA ATUAL DO PROJETO:
 * 
 * /
 * ├── src/
 * │   ├── Backend/
 * │   ├── Frontend/
 * │   └── shared/
 * ├── Configuração/
 * ├── Documentação/
 * ├── Infraestrutura/
 * ├── routes/
 * ├── scripts/
 * └── tests/
 */

// ============================================
// CONFIGURAÇÃO DE PATHS
// ============================================

const path = require('path');
const fs = require('fs');

// Paths base do projeto
const PATHS = {
  // Diretórios principais
  ROOT: __dirname,
  SRC: path.join(__dirname, 'src'),
  BACKEND: path.join(__dirname, 'src', 'Backend'),
  FRONTEND: path.join(__dirname, 'src', 'Frontend'),
  SHARED: path.join(__dirname, 'src', 'shared'),
  
  // Configurações
  CONFIG_DIR: path.join(__dirname, 'Configuração'),
  BACKEND_CONFIG: path.join(__dirname, 'src', 'Backend', 'config'),
  
  // Infraestrutura
  INFRA: path.join(__dirname, 'Infraestrutura'),
  NGINX: path.join(__dirname, 'Infraestrutura', 'Nginx'),
  
  // Routes
  ROUTES: path.join(__dirname, 'routes'),
  API_ROUTES: path.join(__dirname, 'routes', 'api'),
  BACKEND_ROUTES: path.join(__dirname, 'src', 'Backend', 'routes'),
  
  // Scripts
  SCRIPTS: path.join(__dirname, 'scripts'),
  MAINTENANCE: path.join(__dirname, 'scripts', 'maintenance'),
  
  // Tests
  TESTS: path.join(__dirname, 'tests'),
  
  // Documentação
  DOCS: path.join(__dirname, 'Documentação')
};

// ============================================
// MAPEAMENTO DE ARQUIVOS IMPORTANTES
// ============================================

const FILES = {
  // Arquivos do servidor principal
  SERVER: {
    MAIN: path.join(PATHS.BACKEND, 'server.js'),
    DATABASE: path.join(PATHS.BACKEND, 'database.js'),
    PASSIRA: path.join(PATHS.BACKEND, 'passira.js'),
    PACKAGE: path.join(PATHS.BACKEND, 'package.json')
  },
  
  // Configurações
  CONFIG: {
    APP: path.join(PATHS.BACKEND_CONFIG, 'app.config.js'),
    DATABASE: path.join(PATHS.BACKEND_CONFIG, 'database.config.js'),
    JWT: path.join(PATHS.BACKEND_CONFIG, 'jwt.config.js'),
    TWILIO: path.join(PATHS.BACKEND_CONFIG, 'twilio.config.js'),
    ENV_VALIDATOR: path.join(PATHS.BACKEND_CONFIG, 'validateEnv.js'),
    ENV_EXAMPLE: path.join(PATHS.CONFIG_DIR, '.env.example'),
    MAKEFILE: path.join(PATHS.CONFIG_DIR, 'Makefile'),
    JEST: path.join(PATHS.CONFIG_DIR, 'jest.config.js')
  },
  
  // Controllers
  CONTROLLERS: {
    AUTH: path.join(PATHS.BACKEND, 'controllers', 'auth.controller.js'),
    AVALIACOES: path.join(PATHS.BACKEND, 'controllers', 'avaliacoesController.js'),
    CARDAPIO: path.join(PATHS.BACKEND, 'controllers', 'cardapio.controller.js'),
    CLIENTES: path.join(PATHS.BACKEND, 'controllers', 'clientesController.js'),
    ENTREGADORES: path.join(PATHS.BACKEND, 'controllers', 'entregadoresController.js'),
    PEDIDOS: path.join(PATHS.BACKEND, 'controllers', 'pedidosController.js'),
    PRODUTOS: path.join(PATHS.BACKEND, 'controllers', 'produtosController.js'),
    RASTREAMENTO: path.join(PATHS.BACKEND, 'controllers', 'rastreamentoController.js'),
    WEBHOOK: path.join(PATHS.BACKEND, 'controllers', 'webhookController.js')
  },
  
  // Middlewares
  MIDDLEWARES: {
    AUTH: path.join(PATHS.BACKEND, 'middlewares', 'auth.js'),
    AUTH_FULL: path.join(PATHS.BACKEND, 'middlewares', 'auth.middleware.js'),
    ERROR: path.join(PATHS.BACKEND, 'middlewares', 'error.middleware.js'),
    RATE_LIMIT: path.join(PATHS.BACKEND, 'middlewares', 'rateLimit.middleware.js'),
    TWILIO_VALIDATOR: path.join(PATHS.BACKEND, 'middlewares', 'twilioValidator.js'),
    VALIDATORS: path.join(PATHS.BACKEND, 'middlewares', 'validators.js')
  },
  
  // Services
  SERVICES: {
    AUTH: path.join(PATHS.BACKEND, 'services', 'auth.service.js'),
    DATABASE: path.join(PATHS.BACKEND, 'services', 'database.service.js'),
    NOTIFICATION: path.join(PATHS.BACKEND, 'services', 'notificationService.js'),
    TRACKING: path.join(PATHS.BACKEND, 'services', 'tracking.service.js'),
    WHATSAPP: path.join(PATHS.BACKEND, 'services', 'whatsappService.js')
  },
  
  // Models
  MODELS: {
    ENTREGADOR: path.join(PATHS.BACKEND, 'models', 'Entregador.model.js'),
    PEDIDO: path.join(PATHS.BACKEND, 'models', 'Pedido.model.js'),
    PRODUTO: path.join(PATHS.BACKEND, 'models', 'Produto.model.js')
  },
  
  // Utils
  UTILS: {
    BACKEND_LOGGER: path.join(PATHS.BACKEND, 'utils', 'logger.js'),
    BACKEND_VALIDATOR: path.join(PATHS.BACKEND, 'utils', 'validator.js'),
    BACKEND_HELPERS: path.join(PATHS.BACKEND, 'utils', 'helpers.js'),
    BACKEND_VALIDATORS: path.join(PATHS.BACKEND, 'utils', 'validators.js')
  },
  
  // Frontend
  FRONTEND: {
    INDEX: path.join(PATHS.FRONTEND, 'public', 'index.html'),
    ENTREGADOR: path.join(PATHS.FRONTEND, 'public', 'entregador.html'),
    RASTREAMENTO: path.join(PATHS.FRONTEND, 'public', 'rastreamento.html'),
    MANIFEST: path.join(PATHS.FRONTEND, 'public', 'manifest.json'),
    SERVICE_WORKER: path.join(PATHS.FRONTEND, 'public', 'sw.js'),
    
    // CSS
    CSS_MAIN: path.join(PATHS.FRONTEND, 'assets', 'css', 'main.css'),
    CSS_COMPONENTS: path.join(PATHS.FRONTEND, 'assets', 'css', 'components.css'),
    CSS_RESPONSIVE: path.join(PATHS.FRONTEND, 'assets', 'css', 'responsive.css'),
    
    // JS
    JS_APP: path.join(PATHS.FRONTEND, 'assets', 'js', 'app.js'),
    JS_API: path.join(PATHS.FRONTEND, 'assets', 'js', 'api.js'),
    JS_WEBSOCKET: path.join(PATHS.FRONTEND, 'assets', 'js', 'websocket.js'),
    JS_UTILS: path.join(PATHS.FRONTEND, 'assets', 'js', 'utils.js')
  },
  
  // Shared
  SHARED: {
    STATUS_CONSTANTS: path.join(PATHS.SHARED, 'constants', 'status.constants.js'),
    ERROR_CONSTANTS: path.join(PATHS.SHARED, 'constants', 'errors.constants.js'),
    LOGGER_UTILS: path.join(PATHS.SHARED, 'utils', 'logger.utils.js'),
    CRYPTO_UTILS: path.join(PATHS.SHARED, 'utils', 'crypto.utils.js'),
    DATE_UTILS: path.join(PATHS.SHARED, 'utils', 'date.utils.js')
  },
  
  // Infraestrutura
  INFRA: {
    DOCKER_COMPOSE: path.join(PATHS.INFRA, 'docker-compose.yml'),
    CLOUDFORMATION: path.join(PATHS.INFRA, 'cloudformation.yaml'),
    DEPLOY_SCRIPT: path.join(PATHS.INFRA, 'deploy-aws.sh'),
    UP_SCRIPT: path.join(PATHS.INFRA, 'up.ps1'),
    NGINX_CONF: path.join(PATHS.NGINX, 'nginx.conf'),
    WEBAPP_CONF: path.join(PATHS.NGINX, 'webapp.conf'),
    ENTREGADOR_CONF: path.join(PATHS.NGINX, 'entregador.conf')
  }
};

// ============================================
// CARREGADORES DE MÓDULOS
// ============================================

class ModuleLoader {
  static cache = new Map();
  
  /**
   * Carrega um módulo com cache
   */
  static load(modulePath) {
    if (!this.cache.has(modulePath)) {
      if (fs.existsSync(modulePath)) {
        try {
          this.cache.set(modulePath, require(modulePath));
        } catch (error) {
          console.error(`❌ Erro ao carregar ${modulePath}:`, error.message);
          return null;
        }
      } else {
        console.warn(`⚠️ Arquivo não encontrado: ${modulePath}`);
        return null;
      }
    }
    return this.cache.get(modulePath);
  }
  
  /**
   * Recarrega um módulo (limpa cache)
   */
  static reload(modulePath) {
    delete require.cache[require.resolve(modulePath)];
    this.cache.delete(modulePath);
    return this.load(modulePath);
  }
  
  /**
   * Carrega múltiplos módulos
   */
  static loadMultiple(modules) {
    const loaded = {};
    for (const [key, path] of Object.entries(modules)) {
      loaded[key] = this.load(path);
    }
    return loaded;
  }
}

// ============================================
// INICIALIZADOR DO SISTEMA
// ============================================

class SystemInitializer {
  constructor() {
    this.modules = {};
    this.isInitialized = false;
  }
  
  /**
   * Inicializa todos os módulos do sistema
   */
  async initialize() {
    console.log('🚀 Inicializando Sistema Pizzaria Passira...');
    
    try {
      // 1. Carregar configurações
      this.loadConfigurations();
      
      // 2. Inicializar banco de dados
      await this.initializeDatabase();
      
      // 3. Carregar modelos
      this.loadModels();
      
      // 4. Carregar serviços
      this.loadServices();
      
      // 5. Carregar controllers
      this.loadControllers();
      
      // 6. Carregar middlewares
      this.loadMiddlewares();
      
      // 7. Configurar rotas
      this.setupRoutes();
      
      // 8. Inicializar servidor
      await this.startServer();
      
      this.isInitialized = true;
      console.log('✅ Sistema inicializado com sucesso!');
      
    } catch (error) {
      console.error('❌ Erro ao inicializar sistema:', error);
      process.exit(1);
    }
  }
  
  loadConfigurations() {
    console.log('📋 Carregando configurações...');
    
    this.modules.config = {
      app: ModuleLoader.load(FILES.CONFIG.APP),
      database: ModuleLoader.load(FILES.CONFIG.DATABASE),
      jwt: ModuleLoader.load(FILES.CONFIG.JWT),
      twilio: ModuleLoader.load(FILES.CONFIG.TWILIO)
    };
  }
  
  async initializeDatabase() {
    console.log('🗄️ Inicializando banco de dados...');
    
    const databaseModule = ModuleLoader.load(FILES.SERVER.DATABASE);
    if (databaseModule && databaseModule.initialize) {
      this.modules.database = await databaseModule.initialize();
    }
  }
  
  loadModels() {
    console.log('📊 Carregando modelos...');
    
    this.modules.models = ModuleLoader.loadMultiple(FILES.MODELS);
  }
  
  loadServices() {
    console.log('⚙️ Carregando serviços...');
    
    this.modules.services = ModuleLoader.loadMultiple(FILES.SERVICES);
  }
  
  loadControllers() {
    console.log('🎮 Carregando controllers...');
    
    this.modules.controllers = ModuleLoader.loadMultiple(FILES.CONTROLLERS);
  }
  
  loadMiddlewares() {
    console.log('🔧 Carregando middlewares...');
    
    this.modules.middlewares = ModuleLoader.loadMultiple(FILES.MIDDLEWARES);
  }
  
  setupRoutes() {
    console.log('🛣️ Configurando rotas...');
    
    // Carregar arquivos de rotas
    const routeFiles = fs.readdirSync(PATHS.API_ROUTES)
      .filter(file => file.endsWith('.js'));
    
    this.modules.routes = {};
    for (const file of routeFiles) {
      const routeName = file.replace('.js', '');
      const routePath = path.join(PATHS.API_ROUTES, file);
      this.modules.routes[routeName] = ModuleLoader.load(routePath);
    }
  }
  
  async startServer() {
    console.log('🌐 Iniciando servidor...');
    
    const serverModule = ModuleLoader.load(FILES.SERVER.MAIN);
    if (serverModule && serverModule.start) {
      await serverModule.start(this.modules);
    }
  }
  
  /**
   * Obtém um módulo carregado
   */
  getModule(category, name) {
    return this.modules[category]?.[name];
  }
  
  /**
   * Obtém todos os módulos de uma categoria
   */
  getCategory(category) {
    return this.modules[category];
  }
}

// ============================================
// RESOLVEDOR DE CAMINHOS
// ============================================

class PathResolver {
  /**
   * Resolve caminho relativo para absoluto
   */
  static resolve(fromPath, toPath) {
    // Se toPath é absoluto, retorna ele mesmo
    if (path.isAbsolute(toPath)) {
      return toPath;
    }
    
    // Resolve baseado no diretório do arquivo chamador
    const fromDir = path.dirname(fromPath);
    return path.resolve(fromDir, toPath);
  }
  
  /**
   * Obtém caminho relativo entre dois arquivos
   */
  static relative(from, to) {
    const fromDir = path.dirname(from);
    let relativePath = path.relative(fromDir, to);
    
    // Adiciona ./ se não começar com . ou ..
    if (!relativePath.startsWith('.')) {
      relativePath = './' + relativePath;
    }
    
    // Normaliza para usar / em todas as plataformas
    return relativePath.replace(/\\/g, '/');
  }
  
  /**
   * Corrige imports em um arquivo
   */
  static fixImports(filePath, mappings) {
    const content = fs.readFileSync(filePath, 'utf8');
    let updated = content;
    
    for (const [oldPath, newPath] of Object.entries(mappings)) {
      // Corrige require
      updated = updated.replace(
        new RegExp(`require\\(['"\`]${oldPath}['"\`]\\)`, 'g'),
        `require('${newPath}')`
      );
      
      // Corrige import
      updated = updated.replace(
        new RegExp(`from ['"\`]${oldPath}['"\`]`, 'g'),
        `from '${newPath}'`
      );
    }
    
    if (updated !== content) {
      fs.writeFileSync(filePath, updated);
      return true;
    }
    
    return false;
  }
}

// ============================================
// EXPORTS CENTRALIZADOS
// ============================================

module.exports = {
  // Paths e arquivos
  PATHS,
  FILES,
  
  // Classes utilitárias
  ModuleLoader,
  SystemInitializer,
  PathResolver,
  
  // Função de inicialização rápida
  async initialize() {
    const system = new SystemInitializer();
    await system.initialize();
    return system;
  },
  
  // Helpers para acessar módulos específicos
  getConfig: (name) => ModuleLoader.load(FILES.CONFIG[name]),
  getController: (name) => ModuleLoader.load(FILES.CONTROLLERS[name]),
  getService: (name) => ModuleLoader.load(FILES.SERVICES[name]),
  getModel: (name) => ModuleLoader.load(FILES.MODELS[name]),
  getMiddleware: (name) => ModuleLoader.load(FILES.MIDDLEWARES[name]),
  
  // Verificação de integridade
  checkIntegrity() {
    const missing = [];
    const checkFiles = (obj, prefix = '') => {
      for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'string') {
          if (!fs.existsSync(value)) {
            missing.push(`${prefix}${key}: ${value}`);
          }
        } else if (typeof value === 'object') {
          checkFiles(value, `${prefix}${key}.`);
        }
      }
    };
    
    checkFiles(FILES);
    
    if (missing.length > 0) {
      console.log('❌ Arquivos faltando:');
      missing.forEach(file => console.log(`  - ${file}`));
      return false;
    }
    
    console.log('✅ Todos os arquivos essenciais estão presentes!');
    return true;
  }
};

// ============================================
// EXECUÇÃO DIRETA (para testes)
// ============================================

if (require.main === module) {
  // Verifica integridade
  module.exports.checkIntegrity();
  
  // Mostra estrutura
  console.log('\n📁 Estrutura do Projeto:');
  console.log('PATHS:', PATHS);
}