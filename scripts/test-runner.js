#!/usr/bin/env node
// scripts/test-runner.js - Runner avançado para testes da Pizzaria Passira

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

class TestRunner {
  constructor() {
    this.testSuites = new Map([
      ['unit', {
        description: '🧪 Testes Unitários',
        pattern: 'tests/unit/**/*.test.js',
        timeout: 10000,
        parallel: true
      }],
      ['integration', {
        description: '🔗 Testes de Integração',
        pattern: 'tests/integration/**/*.test.js',
        timeout: 30000,
        parallel: false,
        setup: this.setupIntegrationTests.bind(this)
      }],
      ['e2e', {
        description: '🎯 Testes End-to-End',
        pattern: 'tests/e2e/**/*.test.js',
        timeout: 60000,
        parallel: false,
        setup: this.setupE2ETests.bind(this)
      }],
      ['api', {
        description: '🌐 Testes de API',
        pattern: 'tests/api/**/*.test.js',
        timeout: 20000,
        parallel: true
      }],
      ['performance', {
        description: '⚡ Testes de Performance',
        pattern: 'tests/performance/**/*.test.js',
        timeout: 120000,
        parallel: false
      }]
    ]);
  }

  async run(suiteNames = ['all'], options = {}) {
    console.log('🚀 Iniciando Test Runner da Pizzaria Passira\n');
    
    const suitesToRun = suiteNames.includes('all') ? 
      Array.from(this.testSuites.keys()) : 
      suiteNames;

    let totalResults = {
      passed: 0,
      failed: 0,
      skipped: 0,
      duration: 0,
      coverage: null
    };

    for (const suiteName of suitesToRun) {
      if (!this.testSuites.has(suiteName)) {
        console.error(`❌ Suite de teste "${suiteName}" não encontrada`);
        continue;
      }

      const suite = this.testSuites.get(suiteName);
      console.log(`\n${suite.description}`);
      console.log('='.repeat(50));

      try {
        if (suite.setup) {
          console.log('⚙️  Executando setup...');
          await suite.setup();
        }

        const result = await this.runTestSuite(suiteName, suite, options);
        
        totalResults.passed += result.passed;
        totalResults.failed += result.failed;
        totalResults.skipped += result.skipped;
        totalResults.duration += result.duration;
        
        if (result.coverage && !totalResults.coverage) {
          totalResults.coverage = result.coverage;
        }

        if (result.failed > 0) {
          console.log(`❌ ${result.failed} teste(s) falharam`);
          if (options.failFast) {
            break;
          }
        } else {
          console.log(`✅ Todos os ${result.passed} testes passaram`);
        }

      } catch (error) {
        console.error(`💥 Erro ao executar suite ${suiteName}:`, error.message);
        totalResults.failed += 1;
      }
    }

    this.printFinalReport(totalResults);
    
    if (totalResults.failed > 0) {
      process.exit(1);
    }
  }

  async runTestSuite(suiteName, suite, options) {
    const startTime = Date.now();
    
    const jestArgs = [
      '--testPathPattern', suite.pattern,
      '--testTimeout', suite.timeout.toString(),
      '--verbose'
    ];

    if (options.coverage || suiteName === 'unit') {
      jestArgs.push('--coverage');
    }

    if (options.watch) {
      jestArgs.push('--watch');
    }

    if (suite.parallel === false) {
      jestArgs.push('--runInBand');
    }

    if (options.updateSnapshots) {
      jestArgs.push('--updateSnapshot');
    }

    return new Promise((resolve, reject) => {
      const jest = spawn('npx', ['jest', ...jestArgs], {
        stdio: 'inherit',
        env: {
          ...process.env,
          NODE_ENV: 'test'
        }
      });

      jest.on('close', (code) => {
        const duration = Date.now() - startTime;
        
        if (code === 0) {
          resolve({
            passed: this.extractTestCount('passed'),
            failed: 0,
            skipped: 0,
            duration,
            coverage: this.getCoverageInfo()
          });
        } else {
          resolve({
            passed: this.extractTestCount('passed'),
            failed: this.extractTestCount('failed') || 1,
            skipped: this.extractTestCount('skipped'),
            duration,
            coverage: null
          });
        }
      });

      jest.on('error', reject);
    });
  }

  async setupIntegrationTests() {
    console.log('🔧 Configurando testes de integração...');
    
    // Verificar se Docker está rodando
    try {
      await this.execCommand('docker --version');
    } catch (error) {
      throw new Error('Docker não está instalado ou não está rodando');
    }

    // Subir banco de teste se necessário
    try {
      await this.execCommand('docker-compose -f docker-compose.test.yml up -d db-test');
      await this.waitForDatabase();
    } catch (error) {
      console.warn('⚠️  Não foi possível subir banco de teste automaticamente');
    }
  }

  async setupE2ETests() {
    console.log('🎯 Configurando testes E2E...');
    
    // Subir ambiente completo de teste
    try {
      await this.execCommand('docker-compose -f docker-compose.test.yml up -d');
      await this.waitForServices();
    } catch (error) {
      console.warn('⚠️  Ambiente E2E deve ser configurado manualmente');
    }
  }

  async waitForDatabase() {
    console.log('⏳ Aguardando banco de dados...');
    
    let attempts = 0;
    const maxAttempts = 30;
    
    while (attempts < maxAttempts) {
      try {
        await this.execCommand('docker-compose -f docker-compose.test.yml exec -T db-test sqlcmd -Q "SELECT 1"');
        console.log('✅ Banco de dados pronto');
        return;
      } catch (error) {
        attempts++;
        await this.sleep(1000);
      }
    }
    
    throw new Error('Timeout aguardando banco de dados');
  }

  async waitForServices() {
    console.log('⏳ Aguardando todos os serviços...');
    
    const services = ['api', 'webapp', 'nginx'];
    
    for (const service of services) {
      let ready = false;
      let attempts = 0;
      
      while (!ready && attempts < 20) {
        try {
          const result = await this.execCommand(`curl -f http://localhost:${this.getServicePort(service)}/health`);
          ready = true;
          console.log(`✅ ${service} pronto`);
        } catch (error) {
          attempts++;
          await this.sleep(1500);
        }
      }
      
      if (!ready) {
        console.warn(`⚠️  ${service} não respondeu no tempo esperado`);
      }
    }
  }

  getServicePort(service) {
    const ports = {
      'api': 3001,
      'webapp': 80,
      'nginx': 80
    };
    return ports[service] || 3000;
  }

  extractTestCount(type) {
    // Esta função deveria extrair informações dos logs do Jest
    // Por simplicidade, retornando valores fixos
    return 0;
  }

  getCoverageInfo() {
    try {
      const coveragePath = path.join(process.cwd(), 'coverage/coverage-summary.json');
      if (fs.existsSync(coveragePath)) {
        const coverage = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
        return coverage.total;
      }
    } catch (error) {
      console.warn('⚠️  Não foi possível ler informações de cobertura');
    }
    return null;
  }

  printFinalReport(results) {
    console.log('\n' + '='.repeat(60));
    console.log('📊 RELATÓRIO FINAL DE TESTES');
    console.log('='.repeat(60));
    
    console.log(`✅ Testes que passaram: ${results.passed}`);
    console.log(`❌ Testes que falharam: ${results.failed}`);
    console.log(`⏭️  Testes ignorados: ${results.skipped}`);
    console.log(`⏱️  Tempo total: ${(results.duration / 1000).toFixed(2)}s`);
    
    if (results.coverage) {
      console.log('\n📈 COBERTURA DE CÓDIGO:');
      console.log(`   Linhas: ${results.coverage.lines.pct}%`);
      console.log(`   Funções: ${results.coverage.functions.pct}%`);
      console.log(`   Branches: ${results.coverage.branches.pct}%`);
      console.log(`   Statements: ${results.coverage.statements.pct}%`);
    }
    
    const total = results.passed + results.failed + results.skipped;
    const passRate = total > 0 ? ((results.passed / total) * 100).toFixed(1) : 0;
    
    console.log(`\n🎯 Taxa de sucesso: ${passRate}%`);
    
    if (results.failed === 0) {
      console.log('\n🎉 TODOS OS TESTES PASSARAM! 🎉');
    } else {
      console.log(`\n💥 ${results.failed} teste(s) falharam`);
      console.log('📝 Verifique os logs acima para detalhes');
    }
    
    console.log('\n📚 Comandos úteis:');
    console.log('   npm run test:unit -- --watch     # Testes unitários em modo watch');
    console.log('   npm run test:coverage            # Cobertura detalhada');
    console.log('   npm run test:debug                # Debug de testes');
    console.log('='.repeat(60));
  }

  async execCommand(command) {
    return new Promise((resolve, reject) => {
      const [cmd, ...args] = command.split(' ');
      const child = spawn(cmd, args, { stdio: 'pipe' });
      
      let stdout = '';
      let stderr = '';
      
      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });
      
      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });
      
      child.on('close', (code) => {
        if (code === 0) {
          resolve({ stdout, stderr });
        } else {
          reject(new Error(`Command failed: ${command}\n${stderr}`));
        }
      });
    });
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Método para executar testes específicos
  async runSpecificTest(testPath, options = {}) {
    console.log(`🎯 Executando teste específico: ${testPath}`);
    
    const jestArgs = [
      testPath,
      '--verbose'
    ];
    
    if (options.debug) {
      jestArgs.push('--detectOpenHandles', '--forceExit');
    }
    
    return this.runJest(jestArgs);
  }

  async runJest(args) {
    return new Promise((resolve, reject) => {
      const jest = spawn('npx', ['jest', ...args], {
        stdio: 'inherit',
        env: { ...process.env, NODE_ENV: 'test' }
      });
      
      jest.on('close', resolve);
      jest.on('error', reject);
    });
  }

  // Método para gerar relatórios de cobertura
  async generateCoverageReport() {
    console.log('📊 Gerando relatório de cobertura...');
    
    await this.runJest([
      '--coverage',
      '--coverageReporters=text',
      '--coverageReporters=lcov',
      '--coverageReporters=html'
    ]);
    
    console.log('📄 Relatório HTML gerado em: coverage/lcov-report/index.html');
  }

  // Método para executar testes em modo CI/CD
  async runCIMode() {
    console.log('🤖 Executando em modo CI/CD');
    
    const results = await this.run(['all'], {
      coverage: true,
      failFast: false,
      ci: true
    });
    
    // Gerar artefatos para CI
    this.generateJUnitReport();
    this.generateCoverageArtifacts();
    
    return results;
  }

  generateJUnitReport() {
    // Implementar geração de relatório JUnit XML para integração com CI/CD
    console.log('📋 Gerando relatório JUnit...');
  }

  generateCoverageArtifacts() {
    console.log('📦 Preparando artefatos de cobertura...');
    
    // Copiar relatórios para diretório de artefatos
    const artifactDir = path.join(process.cwd(), 'test-artifacts');
    
    try {
      if (!fs.existsSync(artifactDir)) {
        fs.mkdirSync(artifactDir, { recursive: true });
      }
      
      // Copiar relatórios de cobertura
      if (fs.existsSync('coverage')) {
        fs.cpSync('coverage', path.join(artifactDir, 'coverage'), { recursive: true });
      }
      
      console.log('✅ Artefatos preparados em test-artifacts/');
    } catch (error) {
      console.warn('⚠️  Erro ao preparar artefatos:', error.message);
    }
  }
}

// CLI Interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const runner = new TestRunner();
  
  const command = args[0] || 'all';
  const options = {
    coverage: args.includes('--coverage'),
    watch: args.includes('--watch'),
    failFast: args.includes('--fail-fast'),
    updateSnapshots: args.includes('--update-snapshots'),
    debug: args.includes('--debug')
  };
  
  switch (command) {
    case 'ci':
      runner.runCIMode().catch(console.error);
      break;
    case 'coverage':
      runner.generateCoverageReport().catch(console.error);
      break;
    case 'specific':
      const testPath = args[1];
      if (!testPath) {
        console.error('❌ Especifique o caminho do teste');
        process.exit(1);
      }
      runner.runSpecificTest(testPath, options).catch(console.error);
      break;
    default:
      const suites = command === 'all' ? ['all'] : command.split(',');
      runner.run(suites, options).catch(console.error);
  }
}

module.exports = TestRunner;