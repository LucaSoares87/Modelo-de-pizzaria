// dependency-mapper.js - Mapear todas as dependências do projeto
// Execute: node scripts/dependency-mapper.js

const fs = require('fs');
const path = require('path');

class DependencyMapper {
  constructor() {
    this.dependencies = new Map();
    this.files = new Set();
    this.broken = new Set();
  }

  async analyzeProject(rootDir = '.') {
    console.log('🔍 Analisando dependências do projeto...\n');
    
    await this.scanDirectory(rootDir);
    await this.analyzeDependencies();
    this.generateReport();
    this.generateMigrationPlan();
  }

  async scanDirectory(dir, level = 0) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      // Ignorar node_modules, .git, etc.
      if (this.shouldIgnore(item)) continue;
      
      if (stat.isDirectory()) {
        await this.scanDirectory(fullPath, level + 1);
      } else if (this.isCodeFile(item)) {
        this.files.add(fullPath);
      }
    }
  }

  shouldIgnore(name) {
    const ignored = [
      'node_modules', '.git', '.env', 'logs', 
      'uploads', 'coverage', 'dist', 'build'
    ];
    return ignored.includes(name) || name.startsWith('.');
  }

  isCodeFile(filename) {
    const extensions = ['.js', '.json', '.html', '.css', '.md', '.yml', '.yaml'];
    return extensions.some(ext => filename.endsWith(ext));
  }

  async analyzeDependencies() {
    console.log('📊 Analisando dependências...\n');
    
    for (const file of this.files) {
      await this.analyzeFile(file);
    }
  }

  async analyzeFile(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const deps = this.extractDependencies(content, filePath);
      
      if (deps.length > 0) {
        this.dependencies.set(filePath, deps);
        
        // Verificar se dependências existem
        deps.forEach(dep => {
          if (!this.dependencyExists(dep, filePath)) {
            this.broken.add(`${filePath} -> ${dep}`);
          }
        });
      }
    } catch (error) {
      console.error(`❌ Erro ao analisar ${filePath}:`, error.message);
    }
  }

  extractDependencies(content, filePath) {
    const deps = [];
    
    // Require statements
    const requireRegex = /require\(['"`]([^'"`]+)['"`]\)/g;
    let match;
    while ((match = requireRegex.exec(content)) !== null) {
      if (!match[1].startsWith('.')) continue; // Apenas dependências locais
      deps.push(this.resolvePath(match[1], filePath));
    }
    
    // Import statements
    const importRegex = /import.*?from\s+['"`]([^'"`]+)['"`]/g;
    while ((match = importRegex.exec(content)) !== null) {
      if (!match[1].startsWith('.')) continue;
      deps.push(this.resolvePath(match[1], filePath));
    }
    
    // HTML script/link tags
    const scriptRegex = /<script[^>]+src=['"`]([^'"`]+)['"`]/g;
    while ((match = scriptRegex.exec(content)) !== null) {
      if (match[1].startsWith('http') || match[1].startsWith('//')) continue;
      deps.push(this.resolvePath(match[1], filePath));
    }
    
    const linkRegex = /<link[^>]+href=['"`]([^'"`]+)['"`]/g;
    while ((match = linkRegex.exec(content)) !== null) {
      if (match[1].startsWith('http') || match[1].startsWith('//')) continue;
      deps.push(this.resolvePath(match[1], filePath));
    }
    
    return [...new Set(deps)]; // Remove duplicatas
  }

  resolvePath(relativePath, fromFile) {
    const dir = path.dirname(fromFile);
    const resolved = path.resolve(dir, relativePath);
    
    // Tentar com extensões comuns se arquivo não existe
    if (!fs.existsSync(resolved)) {
      const extensions = ['.js', '.json', '/index.js'];
      for (const ext of extensions) {
        const withExt = resolved + ext;
        if (fs.existsSync(withExt)) {
          return withExt;
        }
      }
    }
    
    return resolved;
  }

  dependencyExists(depPath, fromFile) {
    if (fs.existsSync(depPath)) return true;
    
    // Verificar se é um módulo do node_modules
    const relativePath = path.relative(path.dirname(fromFile), depPath);
    return !relativePath.startsWith('..');
  }

  generateReport() {
    console.log('📋 RELATÓRIO DE DEPENDÊNCIAS\n');
    console.log('='.repeat(50));
    
    console.log(`\n📁 Arquivos analisados: ${this.files.size}`);
    console.log(`🔗 Arquivos com dependências: ${this.dependencies.size}`);
    console.log(`❌ Dependências quebradas: ${this.broken.size}\n`);
    
    if (this.broken.size > 0) {
      console.log('⚠️  DEPENDÊNCIAS QUEBRADAS:');
      console.log('-'.repeat(30));
      this.broken.forEach(dep => console.log(`❌ ${dep}`));
      console.log();
    }
    
    console.log('📊 TOP ARQUIVOS MAIS REFERENCIADOS:');
    console.log('-'.repeat(40));
    
    const referenced = new Map();
    this.dependencies.forEach((deps) => {
      deps.forEach(dep => {
        const count = referenced.get(dep) || 0;
        referenced.set(dep, count + 1);
      });
    });
    
    [...referenced.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .forEach(([file, count]) => {
        console.log(`${count}x - ${file}`);
      });
  }

  generateMigrationPlan() {
    console.log('\n🚀 PLANO DE MIGRAÇÃO SEGURA\n');
    console.log('='.repeat(50));
    
    const plan = this.createMigrationPlan();
    
    console.log('📋 Etapas sugeridas:\n');
    plan.forEach((step, index) => {
      console.log(`${index + 1}. ${step.title}`);
      console.log(`   📁 ${step.description}`);
      console.log(`   ⚠️  Risco: ${step.risk}`);
      if (step.files) {
        console.log(`   📄 Arquivos: ${step.files.join(', ')}`);
      }
      console.log();
    });
    
    // Gerar script de migração
    this.generateMigrationScript(plan);
  }

  createMigrationPlan() {
    return [
      {
        title: 'Criar nova estrutura de diretórios',
        description: 'Criar pastas src/, tests/, docs/ sem mover arquivos',
        risk: 'BAIXO',
        command: 'mkdir -p src/{backend,frontend,shared} tests/{unit,integration,e2e} docs'
      },
      {
        title: 'Mover arquivos de configuração',
        description: 'Mover .env.example, docker-compose.yml para raiz',
        risk: 'BAIXO',
        files: ['.env.example', 'docker-compose.yml', 'Makefile.txt']
      },
      {
        title: 'Consolidar backend',
        description: 'Mover server.js, database.js para src/backend/',
        risk: 'MÉDIO',
        files: ['server.js', 'database.js', 'passira.js']
      },
      {
        title: 'Reorganizar frontend',
        description: 'Mover HTML, CSS, JS para src/frontend/',
        risk: 'BAIXO',
        files: ['Frontend/']
      },
      {
        title: 'Ajustar imports e requires',
        description: 'Atualizar todos os caminhos de importação',
        risk: 'ALTO',
        command: 'node scripts/update-imports.js'
      },
      {
        title: 'Testar integração',
        description: 'Executar testes para verificar se tudo funciona',
        risk: 'BAIXO',
        command: 'npm test && docker-compose up -d'
      }
    ];
  }

  generateMigrationScript(plan) {
    const script = `#!/bin/bash
# migrate-structure.sh - Script de migração segura
# Gerado automaticamente pelo dependency-mapper.js

set -e  # Parar em caso de erro

echo "🚀 Iniciando migração da estrutura do projeto..."

# Backup
echo "💾 Criando backup..."
cp -r . ../backup-$(date +%Y%m%d-%H%M%S)

${plan.map((step, i) => `
# Etapa ${i + 1}: ${step.title}
echo "📋 ${step.title}..."
${step.command || '# Executar manualmente'}
`).join('')}

echo "✅ Migração concluída!"
echo "⚠️  Execute os testes para verificar a integridade:"
echo "   npm test"
echo "   docker-compose up -d"
`;

    fs.writeFileSync('migrate-structure.sh', script);
    console.log('📄 Script de migração criado: migrate-structure.sh');
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  const mapper = new DependencyMapper();
  mapper.analyzeProject().catch(console.error);
}

module.exports = DependencyMapper;