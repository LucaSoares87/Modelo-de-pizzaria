// update-imports.js - Atualizar automaticamente imports/requires após reorganização
// Execute: node scripts/update-imports.js

const fs = require('fs');
const path = require('path');

class ImportUpdater {
  constructor() {
    // Mapeamento da estrutura antiga para nova
    this.pathMapping = new Map([
      // Backend
      ['./server.js', '../backend/server.js'],
      ['./Backend/server.js', './server.js'],
      ['./Backend/database.js', './database.js'],
      ['./Backend/passira.js', './passira.js'],
      
      // Frontend
      ['./Frontend/', '../frontend/'],
      ['../Frontend/', './'],
      
      // Configurações
      ['./config/', '../config/'],
      ['../config/', './config/'],
      
      // Services
      ['./services/', './services/'],
      ['../services/', './services/'],
      
      // Routes
      ['./routes/', './routes/'],
      ['../routes/', './routes/']
    ]);
    
    this.updatedFiles = [];
    this.errors = [];
  }

  async updateAllImports(rootDir = '.') {
    console.log('🔄 Atualizando imports/requires...\n');
    
    await this.scanAndUpdate(rootDir);
    this.generateReport();
  }

  async scanAndUpdate(dir) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (this.shouldIgnore(item)) continue;
      
      if (stat.isDirectory()) {
        await this.scanAndUpdate(fullPath);
      } else if (this.isCodeFile(item)) {
        await this.updateFile(fullPath);
      }
    }
  }

  shouldIgnore(name) {
    return ['node_modules', '.git', 'logs', 'uploads', 'coverage'].includes(name);
  }

  isCodeFile(filename) {
    return ['.js', '.html', '.css'].some(ext => filename.endsWith(ext));
  }

  async updateFile(filePath) {
    try {
      const originalContent = fs.readFileSync(filePath, 'utf8');
      let content = originalContent;
      let hasChanges = false;
      
      // Atualizar requires
      content = content.replace(
        /require\(['"`]([^'"`]+)['"`]\)/g,
        (match, importPath) => {
          const newPath = this.mapPath(importPath, filePath);
          if (newPath !== importPath) {
            hasChanges = true;
            console.log(`  📝 ${filePath}: ${importPath} → ${newPath}`);
            return `require('${newPath}')`;
          }
          return match;
        }
      );
      
      // Atualizar imports ES6
      content = content.replace(
        /import\s+.*?\s+from\s+['"`]([^'"`]+)['"`]/g,
        (match, importPath) => {
          const newPath = this.mapPath(importPath, filePath);
          if (newPath !== importPath) {
            hasChanges = true;
            console.log(`  📝 ${filePath}: ${importPath} → ${newPath}`);
            return match.replace(importPath, newPath);
          }
          return match;
        }
      );
      
      // Atualizar src/href em HTML
      content = content.replace(
        /(src|href)=['"`]([^'"`]+)['"`]/g,
        (match, attr, resourcePath) => {
          if (resourcePath.startsWith('http') || resourcePath.startsWith('//')) {
            return match; // URLs externas
          }
          
          const newPath = this.mapPath(resourcePath, filePath);
          if (newPath !== resourcePath) {
            hasChanges = true;
            console.log(`  📝 ${filePath}: ${resourcePath} → ${newPath}`);
            return `${attr}="${newPath}"`;
          }
          return match;
        }
      );
      
      // Salvar se houve mudanças
      if (hasChanges) {
        fs.writeFileSync(filePath, content);
        this.updatedFiles.push(filePath);
      }
      
    } catch (error) {
      this.errors.push({ file: filePath, error: error.message });
    }
  }

  mapPath(originalPath, fromFile) {
    // Verificar mapeamentos diretos
    for (const [oldPath, newPath] of this.pathMapping) {
      if (originalPath === oldPath) {
        return newPath;
      }
      if (originalPath.startsWith(oldPath)) {
        return originalPath.replace(oldPath, newPath);
      }
    }
    
    // Lógica específica baseada na nova estrutura
    return this.inferNewPath(originalPath, fromFile);
  }

  inferNewPath(originalPath, fromFile) {
    const currentDir = path.dirname(fromFile);
    
    // Se arquivo está em src/backend/
    if (currentDir.includes('src/backend')) {
      if (originalPath.startsWith('./')) {
        return originalPath; // Mesmo diretório
      }
      if (originalPath.startsWith('../Frontend/')) {
        return originalPath.replace('../Frontend/', '../frontend/');
      }
    }
    
    // Se arquivo está em src/frontend/
    if (currentDir.includes('src/frontend')) {
      if (originalPath.startsWith('../Backend/')) {
        return originalPath.replace('../Backend/', '../backend/');
      }
    }
    
    // Padrões comuns de migração
    const migrations = [
      [/\.\/Backend\//, './src/backend/'],
      [/\.\/Frontend\//, './src/frontend/'],
      [/\.\/Nginx\//, './nginx/'],
      [/\.\/Infraestrutura\//, './infrastructure/']
    ];
    
    for (const [pattern, replacement] of migrations) {
      if (pattern.test(originalPath)) {
        return originalPath.replace(pattern, replacement);
      }
    }
    
    return originalPath; // Sem mudanças
  }

  generateReport() {
    console.log('\n📋 RELATÓRIO DE ATUALIZAÇÃO\n');
    console.log('='.repeat(50));
    
    console.log(`✅ Arquivos atualizados: ${this.updatedFiles.length}`);
    console.log(`❌ Erros encontrados: ${this.errors.length}\n`);
    
    if (this.updatedFiles.length > 0) {
      console.log('📝 ARQUIVOS MODIFICADOS:');
      console.log('-'.repeat(30));
      this.updatedFiles.forEach(file => {
        console.log(`✓ ${file}`);
      });
      console.log();
    }
    
    if (this.errors.length > 0) {
      console.log('❌ ERROS ENCONTRADOS:');
      console.log('-'.repeat(30));
      this.errors.forEach(({ file, error }) => {
        console.log(`❌ ${file}: ${error}`);
      });
      console.log();
    }
    
    console.log('⚠️  PRÓXIMOS PASSOS:');
    console.log('1. Verificar se todos os imports estão corretos');
    console.log('2. Executar npm test para validar');
    console.log('3. Executar docker-compose up -d para testar');
  }

  // Método para reverter mudanças se necessário
  async createRollbackScript() {
    const script = `#!/bin/bash
# rollback-imports.sh - Reverter mudanças nos imports

echo "🔄 Revertendo mudanças nos imports..."

# Restaurar do backup
if [ -d "../backup-"* ]; then
    BACKUP_DIR=$(ls -td ../backup-* | head -1)
    echo "📦 Restaurando do backup: $BACKUP_DIR"
    
    # Restaurar apenas os arquivos modificados
    ${this.updatedFiles.map(file => `cp "$BACKUP_DIR/${file}" "${file}"`).join('\n    ')}
    
    echo "✅ Rollback concluído!"
else
    echo "❌ Nenhum backup encontrado!"
    exit 1
fi
`;
    
    fs.writeFileSync('rollback-imports.sh', script);
    console.log('📄 Script de rollback criado: rollback-imports.sh');
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  const updater = new ImportUpdater();
  updater.updateAllImports()
    .then(() => updater.createRollbackScript())
    .catch(console.error);
}

module.exports = ImportUpdater;