// validate-system.js - Script de Validação Completa do Sistema Pizzaria Passira

const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const axios = require('axios');

// Cores para output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

// Helpers de log
const log = {
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  test: (msg) => console.log(`${colors.cyan}🧪 ${msg}${colors.reset}`)
};

// Configuração dos testes
const config = {
  baseURL: 'http://localhost:3001',
  frontendURL: 'http://localhost',
  entregadorURL: 'http://localhost:8080',
  timeout: 5000
};

// Lista de arquivos essenciais

// Lista de arquivos essenciais (aceita caminhos alternativos)
const essentialFilesGroups = [
  // Backend
  ['Backend/server.js', 'server.js'],
  ['Backend/database.js', 'database.js'],
  ['Backend/passira.js', 'passira.js'],
  ['Backend/package.json', 'package.json'],

  // Frontend
  ['Frontend/index.html', 'frontend/index.html', 'index.html'],
  ['Frontend/entregador.html', 'frontend/entregador.html', 'entregador.html'],
  ['Frontend/manifest.json', 'frontend/manifest.json', 'manifest.json'],

  // Nginx
  ['Nginx/nginx.conf', 'nginx/nginx.conf', 'nginx.conf'],
  ['Nginx/webapp.conf', 'nginx/webapp.conf', 'webapp.conf'],
  ['Nginx/entregador.conf', 'nginx/entregador.conf', 'entregador.conf'],

  // Infraestrutura
  ['Infraestrutura/docker-compose.yml', 'docker-compose.yml'],
  ['Infraestrutura/cloudformation.yaml', 'cloudformation.yaml'],
  ['Infraestrutura/deploy-aws.sh', 'deploy-aws.sh'],

  // Configuração
  ['Configuração/Makefile.txt', 'Makefile.txt'],
  ['Configuração/README.md', 'README.md'],
  ['Documentação/INSTALLATION.md', 'INSTALLATION.md']
];


// Validação da estrutura de arquivos
async function validateFileStructure() {
  log.test('Validando estrutura de arquivos...');
  
  let missingFiles = [];
  let validFiles = [];
  
  for (const group of essentialFilesGroups) {
    try {
      await fs.access(file);
      validFiles.push(file);
      console.log(`  ✅ ${file}`);
    } catch {
      missingFiles.push(file);
      console.log(`  ❌ ${file} - FALTANDO`);
    }
  }
  
  const totalFiles = essentialFiles.length;
  const foundFiles = validFiles.length;
  const percentage = ((foundFiles / totalFiles) * 100).toFixed(2);
  
  console.log('\n📊 Resultado da Estrutura:');
  console.log(`  Total: ${totalFiles} arquivos`);
  console.log(`  Encontrados: ${foundFiles} arquivos`);
  console.log(`  Faltando: ${missingFiles.length} arquivos`);
  console.log(`  Cobertura: ${percentage}%`);
  
  return {
    total: totalFiles,
    found: foundFiles,
    missing: missingFiles,
    percentage: parseFloat(percentage)
  };
}

// Validação de dependências
async function validateDependencies() {
  log.test('Validando dependências do projeto...');
  
  try {
    const packageJson = JSON.parse(await fs.readFile('package.json', 'utf8'));
    const dependencies = Object.keys(packageJson.dependencies || {});
    const devDependencies = Object.keys(packageJson.devDependencies || {});
    
    console.log(`  📦 Dependências: ${dependencies.length}`);
    console.log(`  🔧 DevDependencies: ${devDependencies.length}`);
    
    // Verificar se as principais estão presentes
    const required = ['express', 'twilio', 'mssql', 'jsonwebtoken', 'bcrypt'];
    const missing = required.filter(dep => !dependencies.includes(dep));
    
    if (missing.length > 0) {
      log.warning(`  Dependências faltando: ${missing.join(', ')}`);
    } else {
      log.success('  Todas as dependências essenciais presentes');
    }
    
    return {
      dependencies: dependencies.length,
      devDependencies: devDependencies.length,
      missing: missing
    };
    
  } catch (error) {
    log.error('Erro ao ler package.json');
    return null;
  }
}

// Teste de conexão com Docker
async function testDocker() {
  log.test('Testando Docker...');
  
  try {
    const { stdout } = await execAsync('docker --version');
    console.log(`  ${stdout.trim()}`);
    
    const { stdout: psOutput } = await execAsync('docker ps --format "table {{.Names}}\\t{{.Status}}"');
    console.log('\n  Containers rodando:');
    console.log(psOutput.split('\n').map(line => `    ${line}`).join('\n'));
    
    return true;
  } catch (error) {
    log.error('  Docker não está rodando ou não está instalado');
    return false;
  }
}

// Teste de API
async function testAPI() {
  log.test('Testando API...');
  
  const endpoints = [
    { path: '/api/health', method: 'GET', description: 'Health Check' },
    { path: '/api/cardapio', method: 'GET', description: 'Cardápio' }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const endpoint of endpoints) {
    try {
      const response = await axios({
        method: endpoint.method,
        url: `${config.baseURL}${endpoint.path}`,
        timeout: config.timeout
      });
      
      if (response.status === 200) {
        console.log(`  ✅ ${endpoint.method} ${endpoint.path} - ${endpoint.description}`);
        passed++;
      } else {
        console.log(`  ⚠️ ${endpoint.method} ${endpoint.path} - Status: ${response.status}`);
        failed++;
      }
    } catch (error) {
      console.log(`  ❌ ${endpoint.method} ${endpoint.path} - ${error.message}`);
      failed++;
    }
  }
  
  return { passed, failed, total: endpoints.length };
}

// Teste de Frontend
async function testFrontend() {
  log.test('Testando Frontend...');
  
  const urls = [
    { url: config.frontendURL, name: 'Site Principal' },
    { url: config.entregadorURL, name: 'App Entregador' }
  ];
  
  for (const site of urls) {
    try {
      const response = await axios.get(site.url, { timeout: config.timeout });
      
      if (response.status === 200) {
        console.log(`  ✅ ${site.name}: ${site.url}`);
        
        // Verificar se contém elementos essenciais
        const html = response.data;
        if (html.includes('Pizzaria Passira')) {
          console.log(`     ✓ Marca encontrada`);
        }
        if (html.includes('cardapio') || html.includes('pedido')) {
          console.log(`     ✓ Elementos de pedido encontrados`);
        }
      }
    } catch (error) {
      console.log(`  ❌ ${site.name}: ${error.message}`);
    }
  }
}

// Validação de configuração
async function validateConfiguration() {
  log.test('Validando configuração...');
  
  try {
    const envExample = await fs.readFile('.env.example', 'utf8');
    const envVars = envExample.match(/^[A-Z_]+=/gm);
    
    console.log(`  📋 Variáveis de ambiente definidas: ${envVars.length}`);
    
    // Verificar se .env existe
    try {
      await fs.access('.env');
      console.log(`  ✅ Arquivo .env existe`);
    } catch {
      console.log(`  ⚠️ Arquivo .env não existe (use .env.example como template)`);
    }
    
    // Verificar variáveis críticas
    const critical = ['DB_PASSWORD', 'JWT_SECRET', 'TWILIO_ACCOUNT_SID'];
    const hasCritical = critical.every(v => envVars.some(ev => ev.startsWith(v)));
    
    if (hasCritical) {
      log.success('  Variáveis críticas presentes');
    } else {
      log.warning('  Algumas variáveis críticas podem estar faltando');
    }
    
    return envVars.length;
    
  } catch (error) {
    log.error('Erro ao validar configuração');
    return 0;
  }
}

// Teste de integração completa
async function integrationTest() {
  log.test('Teste de Integração Completa...');
  
  const tests = [
    {
      name: 'Cadastro de Cliente',
      test: async () => {
        const response = await axios.post(`${config.baseURL}/api/clientes/cadastro`, {
          nome: 'Teste Silva',
          cpf: '123.456.789-00',
          telefone: '+5582999887766',
          endereco: {
            cep: '57000-000',
            endereco: 'Rua Teste, 123',
            bairro: 'Centro',
            cidade: 'Maceió'
          }
        });
        return response.status === 201 || response.status === 200;
      }
    },
    {
      name: 'Webhook WhatsApp',
      test: async () => {
        const response = await axios.post(
          `${config.baseURL}/webhook/whatsapp`,
          'From=whatsapp:+5582999887766&Body=teste&ProfileName=Teste',
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        );
        return response.status === 200;
      }
    }
  ];
  
  for (const test of tests) {
    try {
      const result = await test.test();
      if (result) {
        console.log(`  ✅ ${test.name}`);
      } else {
        console.log(`  ⚠️ ${test.name} - Resposta inesperada`);
      }
    } catch (error) {
      console.log(`  ❌ ${test.name} - ${error.message}`);
    }
  }
}

// Relatório final
function generateReport(results) {
  console.log('\n' + '='.repeat(50));
  console.log(`${colors.magenta}📊 RELATÓRIO FINAL DE VALIDAÇÃO${colors.reset}`);
  console.log('='.repeat(50));
  
  const checks = [
    { name: 'Estrutura de Arquivos', value: results.files.percentage + '%', status: results.files.percentage === 100 },
    { name: 'Dependências', value: results.dependencies ? 'OK' : 'ERRO', status: !!results.dependencies },
    { name: 'Docker', value: results.docker ? 'Rodando' : 'Offline', status: results.docker },
    { name: 'API', value: `${results.api.passed}/${results.api.total}`, status: results.api.failed === 0 },
    { name: 'Configuração', value: results.config + ' vars', status: results.config > 0 }
  ];
  
  checks.forEach(check => {
    const status = check.status ? '✅' : '❌';
    const color = check.status ? colors.green : colors.red;
    console.log(`${status} ${check.name}: ${color}${check.value}${colors.reset}`);
  });
  
  // Score geral
  const totalScore = checks.filter(c => c.status).length;
  const maxScore = checks.length;
  const percentage = ((totalScore / maxScore) * 100).toFixed(0);
  
  console.log('\n' + '='.repeat(50));
  console.log(`${colors.cyan}SCORE FINAL: ${percentage}%${colors.reset}`);
  
  if (percentage >= 80) {
    console.log(`${colors.green}✅ Sistema pronto para produção!${colors.reset}`);
  } else if (percentage >= 60) {
    console.log(`${colors.yellow}⚠️ Sistema funcional, mas precisa de ajustes${colors.reset}`);
  } else {
    console.log(`${colors.red}❌ Sistema precisa de correções importantes${colors.reset}`);
  }
  
  console.log('='.repeat(50));
}

// Executar validação completa
async function runValidation() {
  console.log('\n' + '='.repeat(50));
  console.log(`${colors.cyan}🍕 PIZZARIA PASSIRA - VALIDAÇÃO DO SISTEMA${colors.reset}`);
  console.log('='.repeat(50));
  console.log(`📅 ${new Date().toLocaleString('pt-BR')}`);
  console.log('='.repeat(50) + '\n');
  
  const results = {
    files: await validateFileStructure(),
    dependencies: await validateDependencies(),
    docker: await testDocker(),
    api: { passed: 0, failed: 0, total: 0 },
    config: await validateConfiguration()
  };
  
  // Testes de API apenas se Docker estiver rodando
  if (results.docker) {
    results.api = await testAPI();
    await testFrontend();
    await integrationTest();
  } else {
    log.warning('Pulando testes de API - Docker não está rodando');
  }
  
  generateReport(results);
  
  return results;
}

// Executar se chamado diretamente
if (require.main === module) {
  runValidation().catch(error => {
    log.error(`Erro fatal: ${error.message}`);
    process.exit(1);
  });
}

// Exportar para uso em outros módulos
module.exports = {
  runValidation,
  validateFileStructure,
  validateDependencies,
  testDocker,
  testAPI,
  testFrontend,
  validateConfiguration,
  integrationTest
};