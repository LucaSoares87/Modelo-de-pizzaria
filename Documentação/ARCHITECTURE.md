# 🏗️ Arquitetura do Sistema - Pizzaria Passira

## 📋 Visão Geral

O Sistema de Delivery da Pizzaria Passira é uma aplicação full-stack moderna projetada para oferecer uma experiência completa de pedidos online com rastreamento em tempo real via WhatsApp.

## 🏛️ Arquitetura de Alto Nível

```mermaid
graph TB
    Client[👤 Cliente] --> WebApp[🌐 WebApp]
    Client --> WhatsApp[📱 WhatsApp]
    Entregador[🏍️ Entregador] --> PWA[📱 PWA Entregador]
    
    WebApp --> Nginx[🔄 Nginx Proxy]
    PWA --> Nginx
    WhatsApp --> Twilio[☁️ Twilio API]
    
    Nginx --> API[⚙️ Backend API]
    Twilio --> API
    
    API --> Database[(🗄️ Database)]
    API --> Redis[(📦 Redis Cache)]
    API --> WebSocket[🔌 WebSocket]
    
    WebSocket --> Client
    WebSocket --> PWA
    
    API --> AWS[☁️ AWS Services]
```

## 🎯 Princípios Arquiteturais

### 1. **Separation of Concerns**
- **Frontend**: Interface do usuário e experiência
- **Backend**: Lógica de negócio e APIs
- **Database**: Persistência e integridade dos dados
- **Proxy**: Roteamento e segurança

### 2. **Microserviços Orientados**
```
┌─ Presentation Layer ─────────────────┐
│  WebApp │ PWA Entregador │ WhatsApp   │
├─ API Gateway ────────────────────────┤
│           Nginx Proxy                │
├─ Application Layer ──────────────────┤
│  Auth │ Orders │ Tracking │ Webhook   │
├─ Business Layer ─────────────────────┤
│  WhatsApp Service │ Database Service │
├─ Data Layer ─────────────────────────┤
│  SQL Server │ Redis │ File Storage   │
└──────────────────────────────────────┘
```

### 3. **Event-Driven Architecture**
- WebSocket para comunicação em tempo real
- Event sourcing para rastreamento de pedidos
- Pub/Sub pattern para notificações

## 🗄️ Modelagem de Dados

### Entidades Principais

#### Clientes
```sql
CREATE TABLE clientes (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nome NVARCHAR(100) NOT NULL,
    cpf NVARCHAR(14) UNIQUE,
    telefone NVARCHAR(20) NOT NULL UNIQUE,
    endereco NTEXT, -- JSON
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);
```

#### Pedidos
```sql
CREATE TABLE pedidos (
    id INT IDENTITY(1,1) PRIMARY KEY,
    cliente_id INT NOT NULL,
    itens NTEXT NOT NULL, -- JSON
    total DECIMAL(10,2) NOT NULL,
    status NVARCHAR(20) DEFAULT 'confirmado',
    endereco_entrega NTEXT NOT NULL, -- JSON
    forma_pagamento NVARCHAR(20) NOT NULL,
    observacoes NTEXT,
    entregador_id INT,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (entregador_id) REFERENCES entregadores(id)
);
```

#### Rastreamento
```sql
CREATE TABLE entregador_locations (
    id INT IDENTITY(1,1) PRIMARY KEY,
    entregador_id INT NOT NULL,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    accuracy INT,
    timestamp DATETIME2 DEFAULT GETDATE(),
    
    FOREIGN KEY (entregador_id) REFERENCES entregadores(id)
);
```

## 🔄 Fluxo de Dados

### 1. **Ciclo de Vida do Pedido**

```mermaid
sequenceDiagram
    participant C as Cliente
    participant W as WhatsApp
    participant API as Backend API
    participant DB as Database
    participant E as Entregador
    participant WS as WebSocket
    
    C->>W: Envia mensagem "oi"
    W->>API: Webhook Twilio
    API->>DB: Criar/buscar cliente
    API->>W: Resposta automática
    
    C->>API: Fazer pedido (web)
    API->>DB: Salvar pedido
    API->>WS: Notificar criação
    API->>C: Link rastreamento
    
    E->>API: Aceitar pedido
    API->>DB: Atualizar status
    API->>WS: Notificar mudança
    
    E->>API: Enviar localização
    API->>WS: Broadcast localização
    WS->>C: Atualização tempo real
```

### 2. **Rastreamento em Tempo Real**

```mermaid
graph LR
    E[Entregador PWA] -->|GPS| API[Backend API]
    API -->|Validate| DB[(Database)]
    API -->|Broadcast| WS[WebSocket Server]
    WS -->|Real-time| C1[Cliente 1]
    WS -->|Real-time| C2[Cliente 2]
    WS -->|Real-time| CN[Cliente N]
```

## 🔐 Segurança

### 1. **Autenticação e Autorização**
- **JWT Tokens** para autenticação stateless
- **Role-based access** (cliente, entregador, admin)
- **Token refresh** automático

### 2. **Proteção de APIs**
- **Rate Limiting**: 100 req/15min geral, 30 req/min webhook
- **Input Validation** com Joi
- **SQL Injection** prevenção via prepared statements
- **CORS** configurado para domínios específicos

### 3. **Proteção de Dados**
- **Criptografia** de dados sensíveis
- **HTTPS** obrigatório em produção
- **Headers de segurança** (CSP, HSTS, etc.)

## 📊 Performance e Escalabilidade

### 1. **Otimizações**
- **Redis Cache** para sessões e dados frequentes
- **Connection Pooling** para database
- **Gzip** compression no Nginx
- **Static Assets** caching

### 2. **Monitoramento**
```javascript
// Métricas coletadas
{
  "api_response_time": "< 200ms",
  "database_queries": "< 100ms",
  "websocket_connections": "concurrent",
  "error_rate": "< 1%",
  "memory_usage": "< 80%",
  "cpu_usage": "< 70%"
}
```

### 3. **Escalabilidade**
- **Horizontal scaling** via Docker containers
- **Load balancing** com Nginx
- **Database replication** (master/slave)
- **CDN** para assets estáticos

## 🔧 Tecnologias e Decisões

### Backend Stack
| Tecnologia | Versão | Justificativa |
|------------|--------|---------------|
| Node.js | 18+ | Performance e ecosystem |
| Express.js | 4.18+ | Simplicidade e maturidade |
| SQL Server | 2019+ | Robustez empresarial |
| Redis | 7+ | Cache e sessões |
| JWT | 9+ | Autenticação stateless |

### Frontend Stack
| Tecnologia | Versão | Justificativa |
|------------|--------|---------------|
| HTML5 | - | Semântica e acessibilidade |
| CSS3 | - | Flexibilidade visual |
| Vanilla JS | ES2020+ | Performance e simplicidade |
| PWA | - | Experiência mobile-first |

### Infrastructure
| Tecnologia | Versão | Justificativa |
|------------|--------|---------------|
| Docker | 20+ | Containerização |
| Nginx | 1.20+ | Proxy e load balancing |
| AWS ECS | - | Orquestração cloud |
| CloudFormation | - | Infrastructure as Code |

## 🚀 Deployment e DevOps

### 1. **Estratégia de Deploy**
```yaml
# Blue-Green Deployment
Production:
  Blue: "Versão atual em produção"
  Green: "Nova versão em staging"
  
Process:
  1. Deploy Green environment
  2. Run health checks
  3. Switch traffic to Green
  4. Monitor for issues
  5. Rollback to Blue if needed
```

### 2. **Pipeline CI/CD**
```yaml
stages:
  - lint: "ESLint + Prettier"
  - test: "Unit + Integration + E2E"
  - security: "SAST + Dependency check"
  - build: "Docker images"
  - deploy: "AWS ECS"
  - monitor: "Health checks"
```

### 3. **Monitoramento e Logging**
```javascript
// Estrutura de logs
{
  "timestamp": "2024-01-01T12:00:00Z",
  "level": "info",
  "service": "pizzaria-api",
  "traceId": "abc123",
  "userId": "12345",
  "event": "order_created",
  "data": { "orderId": "67890", "total": 45.00 }
}
```

## 🔮 Roadmap Técnico

### Versão 1.1
- [ ] API rate limiting per-user
- [ ] Database connection pooling otimizado
- [ ] Testes automatizados completos
- [ ] Métricas Prometheus/Grafana

### Versão 1.2
- [ ] Microserviços decompostos
- [ ] Message queuing (RabbitMQ/SQS)
- [ ] Database sharding
- [ ] Multi-tenant architecture

### Versão 2.0
- [ ] Event sourcing completo
- [ ] CQRS implementation
- [ ] GraphQL API
- [ ] Machine Learning recommendations

## 📝 Convenções de Código

### 1. **Naming Conventions**
```javascript
// Variáveis e funções: camelCase
const userName = 'João';
function createOrder() {}

// Classes: PascalCase
class DatabaseService {}

// Constantes: UPPER_SNAKE_CASE
const MAX_RETRY_ATTEMPTS = 3;

// Arquivos: kebab-case
// user-service.js, order-controller.js
```

### 2. **Error Handling**
```javascript
// Sempre usar try-catch para async/await
async function createOrder(data) {
  try {
    const result = await database.createOrder(data);
    return { success: true, data: result };
  } catch (error) {
    logger.error('Error creating order', error);
    throw new ApiError('Failed to create order', 500);
  }
}
```

### 3. **API Response Format**
```javascript
// Success
{
  "success": true,
  "data": {...},
  "message": "Order created successfully"
}

// Error
{
  "success": false,
  "error": "INVALID_INPUT",
  "message": "Required fields are missing",
  "details": {...}
}
```

## 🔍 Troubleshooting

### Problemas Comuns

#### 1. **Database Connection Issues**
```bash
# Verificar conectividade
docker-compose exec api ping sqlserver

# Logs do container
docker-compose logs sqlserver

# Teste de conexão manual
npm run db:test-connection
```

#### 2. **WebSocket Connection Problems**
```javascript
// Client-side debug
const ws = new WebSocket('ws://localhost:3001/ws/tracking');
ws.onopen = () => console.log('Connected');
ws.onerror = (error) => console.error('WS Error:', error);
ws.onclose = (event) => console.log('Closed:', event.code);
```

#### 3. **Twilio Webhook Failures**
```bash
# Testar webhook localmente
curl -X POST http://localhost:3001/webhook/whatsapp \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=whatsapp:+5582999887766&Body=teste"
```

---

**Última atualização**: Janeiro 2024  
**Versão do documento**: 1.0  
**Mantenedor**: Equipe de Desenvolvimento Pizzaria Passira