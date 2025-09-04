# 🤝 Guia de Contribuição - Pizzaria Passira

Bem-vindo! Este guia ajudará você a contribuir com o projeto de forma eficiente e seguindo nossas melhores práticas.

## 🎯 Como Contribuir

### 1. **Setup do Ambiente de Desenvolvimento**

```bash
# 1. Fork do projeto
git clone https://github.com/seu-usuario/pizzaria-passira-delivery.git
cd pizzaria-passira-delivery

# 2. Instalar dependências
npm install

# 3. Configurar ambiente
cp .env.example .env
# Configure as variáveis no .env

# 4. Subir ambiente local
make docker-up
# ou
docker-compose up -d

# 5. Verificar se tudo está funcionando
make test
npm run test:integration
```

### 2. **Fluxo de Desenvolvimento**

```mermaid
graph LR
    A[Fork Repo] --> B[Create Branch]
    B --> C[Write Code]
    C --> D[Write Tests]
    D --> E[Run Tests]
    E --> F{Tests Pass?}
    F -->|No| C
    F -->|Yes| G[Commit]
    G --> H[Push Branch]
    H --> I[Create PR]
    I --> J[Code Review]
    J --> K[Merge]
```

### 3. **Convenções de Branch**

```bash
# Feature nova
feature/nome-da-funcionalidade

# Correção de bug
fix/descricao-do-problema  

# Melhoria de performance
perf/otimizacao-database

# Refatoração
refactor/reorganizar-services

# Documentação
docs/atualizar-readme

# Exemplo
git checkout -b feature/rastreamento-tempo-real
```

## 📝 Padrões de Código

### 1. **JavaScript Style Guide**

```javascript
// ✅ Bom
const calculateTotal = (items, deliveryFee = 2.00) => {
  return items.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0) + deliveryFee;
};

// ❌ Evitar
function calc(i,f){
var t=0;for(var x=0;x<i.length;x++){t+=i[x].p*i[x].q}return t+f
}
```

### 2. **Estrutura de Funções**

```javascript
/**
 * Cria um novo pedido para o cliente
 * @param {Object} orderData - Dados do pedido
 * @param {number} orderData.clienteId - ID do cliente
 * @param {Array} orderData.itens - Lista de itens do pedido
 * @param {string} orderData.formaPagamento - Forma de pagamento
 * @returns {Promise<Object>} Pedido criado com link de rastreamento
 * @throws {ValidationError} Quando dados são inválidos
 */
async function createOrder(orderData) {
  // 1. Validação de entrada
  if (!orderData || !orderData.clienteId) {
    throw new ValidationError('Cliente ID é obrigatório');
  }

  // 2. Lógica principal
  try {
    const pedido = await database.createPedido(orderData);
    const trackingLink = generateTrackingLink(pedido.id);
    
    // 3. Side effects
    await notificationService.sendOrderConfirmation(pedido);
    
    return {
      ...pedido,
      trackingLink
    };
  } catch (error) {
    logger.error('Erro ao criar pedido', { orderData, error });
    throw error;
  }
}
```

### 3. **Tratamento de Erros**

```javascript
// ✅ Estrutura recomendada
class OrderService {
  async createOrder(data) {
    try {
      this.validateOrderData(data);
      const result = await this.database.createOrder(data);
      return { success: true, data: result };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw new ApiError(error.message, 400);
      }
      
      logger.error('Unexpected error creating order', error);
      throw new ApiError('Internal server error', 500);
    }
  }
}
```

## 🧪 Testes

### 1. **Pirâmide de Testes**

```
        🔺 E2E Tests (Poucos)
       /  \  - Fluxo completo
      /____\  - Cenários críticos
     
     🔶 Integration Tests (Alguns)
    /  \    - API endpoints
   /____\   - Banco de dados
   
  🟩 Unit Tests (Muitos)
 /  \      - Funções puras
/_____\    - Lógica de negócio
```

### 2. **Escrevendo Testes**

```javascript
// tests/unit/order-service.test.js
describe('OrderService', () => {
  describe('createOrder', () => {
    test('deve criar pedido com dados válidos', async () => {
      // Arrange
      const orderData = {
        clienteId: 1,
        itens: [{ produtoId: 1, quantidade: 2 }],
        formaPagamento: 'pix'
      };
      
      mockDatabase.createOrder.mockResolvedValue({ id: 1, ...orderData });
      
      // Act
      const result = await orderService.createOrder(orderData);
      
      // Assert
      expect(result.success).toBe(true);
      expect(result.data.id).toBe(1);
      expect(mockDatabase.createOrder).toHaveBeenCalledWith(orderData);
    });

    test('deve rejeitar pedido com dados inválidos', async () => {
      // Arrange
      const invalidData = { clienteId: null };
      
      // Act & Assert
      await expect(orderService.createOrder(invalidData))
        .rejects.toThrow('Cliente ID é obrigatório');
    });
  });
});
```

### 3. **Executando Testes**

```bash
# Todos os testes
npm test

# Testes unitários com watch
npm run test:unit -- --watch

# Testes de integração
npm run test:integration

# Cobertura de código
npm run test:coverage

# Teste específico
npm test -- --testPathPattern=order-service

# Debug de teste
npm run test:debug tests/unit/order-service.test.js
```

## 📋 Pull Request Guidelines

### 1. **Template de PR**

```markdown
## 📝 Descrição
Breve descrição das mudanças realizadas.

## 🎯 Tipo de Mudança
- [ ] 🐛 Bug fix (mudança que corrige um problema)
- [ ] ✨ Feature (mudança que adiciona funcionalidade)
- [ ] 💥 Breaking change (mudança que quebra compatibilidade)
- [ ] 📚 Documentation (mudanças apenas na documentação)
- [ ] 🔧 Refactoring (mudanças que não afetam funcionalidade)

## 🧪 Como Testar
1. Instalar dependências: `npm install`
2. Subir ambiente: `docker-compose up -d`
3. Executar testes: `npm test`
4. Testar funcionalidade: [descrever passos]

## 📸 Screenshots (se aplicável)
[Anexar capturas de tela]

## ✅ Checklist
- [ ] Código segue os padrões do projeto
- [ ] Testes foram escritos/atualizados
- [ ] Todos os testes passam
- [ ] Documentação foi atualizada
- [ ] PR é pequeno e focado em uma funcionalidade
```

### 2. **Processo de Review**

1. **Automated Checks** ✨
   - Linting (ESLint + Prettier)
   - Unit Tests
   - Integration Tests
   - Security Scan
   - Build Success

2. **Code Review** 👥
   - Pelo menos 1 aprovação necessária
   - Verificar padrões de código
   - Testar funcionalidade
   - Revisar testes

3. **Merge Strategy** 🔀
   - Squash and merge para features
   - Rebase para hot fixes
   - Merge commit para releases

## 🐛 Reportando Bugs

### 1. **Template de Bug Report**

```markdown
## 🐛 Descrição do Bug
Descrição clara e concisa do problema.

## 🔄 Passos para Reproduzir
1. Vá para '...'
2. Clique em '...'
3. Role para baixo até '...'
4. Veja o erro

## 💭 Comportamento Esperado
Descrição do que deveria acontecer.

## 📸 Screenshots
Se aplicável, adicione screenshots do problema.

## 🖥️ Ambiente
- OS: [Windows 10, macOS Big Sur, Ubuntu 20.04]
- Browser: [Chrome 90, Firefox 88]
- Node.js: [v16.14.0]
- Docker: [v20.10.8]

## 📋 Informações Adicionais
Contexto adicional sobre o problema.
```

## ✨ Sugerindo Melhorias

### 1. **Template de Feature Request**

```markdown
## 🎯 Problema a Resolver
Descrição clara do problema que a funcionalidade vai resolver.

## 💡 Solução Proposta
Descrição clara da solução desejada.

## 🔄 Alternativas Consideradas
Outras soluções que foram consideradas.

## 📊 Impacto Esperado
- Performance: [melhora/piora/neutro]
- UX: [melhora significativa/pequena melhora/neutro]
- Complexidade: [baixa/média/alta]

## 📝 Critérios de Aceitação
- [ ] Critério 1
- [ ] Critério 2
- [ ] Critério 3
```

## 🏗️ Arquitetura e Design

### 1. **Adicionando Nova Feature**

```bash
# 1. Planejar a feature
docs/features/nova-funcionalidade.md

# 2. Criar testes primeiro (TDD)
tests/unit/nova-funcionalidade.test.js

# 3. Implementar funcionalidade
src/services/nova-funcionalidade.service.js

# 4. Adicionar endpoint da API
src/routes/nova-funcionalidade.routes.js

# 5. Documentar API
docs/api/nova-funcionalidade.md

# 6. Atualizar documentação geral
README.md, ARCHITECTURE.md
```

### 2. **Modificando Database**

```sql
-- migrations/001_adicionar_nova_tabela.sql
CREATE TABLE nova_tabela (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nome NVARCHAR(100) NOT NULL,
    created_at DATETIME2 DEFAULT GETDATE()
);

-- Sempre incluir rollback
-- migrations/001_rollback.sql
DROP TABLE IF EXISTS nova_tabela;
```

### 3. **Performance Guidelines**

```javascript
// ✅ Otimizações recomendadas

// 1. Use async/await consistentemente
async function processOrders() {
  const orders = await database.getOrders();
  const processed = await Promise.all(
    orders.map(order => processOrder(order))
  );
  return processed;
}

// 2. Implemente caching quando apropriado
class ProductService {
  constructor() {
    this.cache = new Map();
    this.CACHE_TTL = 5 * 60 * 1000; // 5 minutos
  }
  
  async getProducts() {
    if (this.cache.has('products')) {
      const cached = this.cache.get('products');
      if (Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.data;
      }
    }
    
    const products = await database.getProducts();
    this.cache.set('products', {
      data: products,
      timestamp: Date.now()
    });
    
    return products;
  }
}

// 3. Use connection pooling
const pool = new sql.ConnectionPool({
  server: process.env.DB_HOST,
  database: process.env.DB_NAME,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
});
```

## 📊 Monitoramento e Observabilidade

### 1. **Logging Standards**

```javascript
// Estrutura padrão de logs
const logger = require('./utils/logger');

function createOrder(orderData) {
  const traceId = generateTraceId();
  
  logger.info('Creating order started', {
    traceId,
    userId: orderData.clienteId,
    itemCount: orderData.itens.length,
    total: orderData.total
  });
  
  try {
    // Lógica de criação
    const order = processOrder(orderData);
    
    logger.info('Order created successfully', {
      traceId,
      orderId: order.id,
      userId: orderData.clienteId,
      duration: Date.now() - startTime
    });
    
    return order;
  } catch (error) {
    logger.error('Failed to create order', {
      traceId,
      userId: orderData.clienteId,
      error: error.message,
      stack: error.stack,
      orderData: sanitizeForLogging(orderData)
    });
    throw error;
  }
}
```

### 2. **Métricas**

```javascript
// Coletando métricas personalizadas
const metrics = require('./utils/metrics');

// Contador de pedidos
metrics.increment('orders.created', 1, {
  status: 'success',
  paymentMethod: 'pix'
});

// Tempo de resposta
metrics.timing('api.response_time', responseTime, {
  endpoint: '/api/orders',
  method: 'POST'
});

// Gauge para conexões ativas
metrics.gauge('websocket.active_connections', activeConnections);
```

## 🔐 Segurança

### 1. **Input Validation**

```javascript
const Joi = require('joi');

// Schema de validação
const orderSchema = Joi.object({
  clienteId: Joi.number().integer().positive().required(),
  itens: Joi.array().items(
    Joi.object({
      produtoId: Joi.number().integer().positive().required(),
      quantidade: Joi.number().integer().min(1).max(10).required()
    })
  ).min(1).max(20).required(),
  formaPagamento: Joi.string().valid('dinheiro', 'pix', 'cartao').required(),
  observacoes: Joi.string().max(500).optional()
});

// Validar entrada
function validateOrderData(data) {
  const { error, value } = orderSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });
  
  if (error) {
    throw new ValidationError(error.details.map(d => d.message));
  }
  
  return value;
}
```

### 2. **Sanitização**

```javascript
// Sanitizar dados para logs
function sanitizeForLogging(data) {
  const sensitive = ['password', 'token', 'cpf', 'credit_card'];
  
  return JSON.parse(JSON.stringify(data, (key, value) => {
    if (sensitive.some(field => key.toLowerCase().includes(field))) {
      return '[REDACTED]';
    }
    return value;
  }));
}

// Sanitizar SQL (usar prepared statements)
async function getClienteById(id) {
  const request = pool.request();
  request.input('id', sql.Int, id);
  
  const result = await request.query(`
    SELECT id, nome, telefone, created_at 
    FROM clientes 
    WHERE id = @id
  `);
  
  return result.recordset[0];
}
```

## 🚀 Deploy e Release

### 1. **Versionamento Semântico**

```bash
# Patch: bug fixes (1.0.0 -> 1.0.1)
npm version patch

# Minor: new features (1.0.0 -> 1.1.0)
npm version minor

# Major: breaking changes (1.0.0 -> 2.0.0)
npm version major
```

### 2. **Release Notes Template**

```markdown
# 🚀 Release v1.2.0

## ✨ Novas Funcionalidades
- Rastreamento em tempo real via GPS
- Notificações push para entregadores
- Dashboard administrativo melhorado

## 🐛 Correções de Bug
- Corrigido cálculo de taxa de entrega para bairros específicos
- Resolvido problema de timeout em webhooks
- Fixado layout mobile no Safari

## 🔧 Melhorias
- Performance 20% melhor em consultas ao banco
- Redução de 15% no tamanho do bundle JavaScript
- Logs mais detalhados para debugging

## ⚠️ Breaking Changes
- API endpoint `/api/orders` agora retorna `created_at` em formato ISO
- Removido suporte para Node.js < 16

## 📋 Instruções de Atualização
1. Executar migrations: `npm run db:migrate`
2. Atualizar variáveis de ambiente (ver .env.example)
3. Reiniciar serviços: `docker-compose restart`

## 🙏 Contribuidores
- @joao-dev - Feature de rastreamento GPS
- @maria-ux - Melhorias no dashboard
- @carlos-devops - Otimizações de performance
```

### 3. **Hotfix Process**

```bash
# 1. Criar branch de hotfix da main
git checkout main
git pull origin main
git checkout -b hotfix/critical-bug-fix

# 2. Fazer correção mínima
# ... editar arquivos ...

# 3. Testar correção
npm test
npm run test:integration

# 4. Commit e push
git commit -m "fix: corrigir bug crítico de segurança"
git push origin hotfix/critical-bug-fix

# 5. Merge direto para main (fast-track)
# 6. Deploy imediato
# 7. Criar PR para develop branch
```

## 📚 Recursos e Referências

### 1. **Documentação Útil**
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [Express.js Security](https://expressjs.com/en/advanced/best-practice-security.html)
- [Jest Testing Framework](https://jestjs.io/docs/getting-started)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)

### 2. **Ferramentas Recomendadas**
- **VS Code Extensions**: ESLint, Prettier, GitLens, Docker
- **Browser DevTools**: React DevTools, Redux DevTools
- **API Testing**: Postman, Insomnia
- **Database**: SQL Server Management Studio, DBeaver

### 3. **Comandos Úteis**

```bash
# Desenvolvimento
npm run dev                    # Servidor em modo desenvolvimento
npm run test:watch            # Testes em modo watch
make docker-logs              # Ver logs dos containers
make db-connect               # Conectar ao banco

# Debug
npm run test:debug            # Debug de testes
npm run lint:fix             # Corrigir problemas de linting
docker-compose exec api sh   # Shell dentro do container

# Produção
make deploy-aws              # Deploy para AWS
make backup                  # Backup do banco
make rollback               # Rollback da última versão
```

## 🎨 Style Guide

### 1. **CSS/SCSS**

```css
/* ✅ BEM Methodology */
.order-card {
  padding: 1rem;
  border: 1px solid #e1e5e9;
  border-radius: 0.5rem;
}

.order-card__header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.order-card__status--confirmed {
  color: #28a745;
  font-weight: bold;
}

/* ✅ CSS Custom Properties */
:root {
  --primary-color: #ff6b35;
  --secondary-color: #004d40;
  --success-color: #28a745;
  --error-color: #dc3545;
  --border-radius: 0.5rem;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --spacing-lg: 2rem;
}
```

### 2. **HTML Semântico**

```html
<!-- ✅ Estrutura semântica -->
<main class="order-tracking">
  <header class="tracking-header">
    <h1>Rastreamento do Pedido #12345</h1>
    <nav aria-label="Status do pedido">
      <ol class="status-timeline">
        <li class="status-timeline__item status-timeline__item--completed">
          <span class="sr-only">Concluído:</span>
          Pedido Confirmado
        </li>
        <li class="status-timeline__item status-timeline__item--current">
          <span class="sr-only">Atual:</span>
          Em Preparação
        </li>
      </ol>
    </nav>
  </header>
  
  <section class="tracking-details" aria-labelledby="details-heading">
    <h2 id="details-heading">Detalhes da Entrega</h2>
    <!-- conteúdo -->
  </section>
</main>
```

## 🤔 FAQ

### **P: Como adiciono uma nova rota à API?**
```javascript
// 1. Criar controller
// src/controllers/novaRota.controller.js
exports.handler = async (req, res) => {
  // lógica aqui
};

// 2. Adicionar à routes
// src/routes/index.js
app.use('/api/nova-rota', require('./novaRota.routes'));

// 3. Criar testes
// tests/integration/novaRota.test.js
```

### **P: Como debuggar problemas de WebSocket?**
```javascript
// Client-side
const ws = new WebSocket('ws://localhost:3001/ws/tracking');
ws.addEventListener('open', () => console.log('Conectado'));
ws.addEventListener('error', (e) => console.error('Erro WS:', e));
ws.addEventListener('message', (e) => console.log('Mensagem:', e.data));

// Server-side logs
console.log('WebSocket connections:', wss.clients.size);
```

### **P: Como fazer rollback de uma migration?**
```bash
# Se usando migrations personalizadas
node scripts/migrate.js rollback

# Ou manualmente no banco
sqlcmd -S localhost -U sa -P password -d database -i rollback_001.sql
```

---

## 🙏 Agradecimentos

Obrigado por contribuir com o projeto da Pizzaria Passira! Sua ajuda é fundamental para melhorarmos continuamente nossa plataforma de delivery.

Para dúvidas ou sugestões sobre este guia, abra uma issue ou entre em contato:
- 📧 Email: dev@pizzaria-passira.com
- 💬 Slack: #desenvolvimento
- 📱 WhatsApp: (82) 98317-1714

---

**Última atualização**: Janeiro 2024  
**Versão**: 1.0  
**Próxima revisão**: Março 2024