# 🍕 Sistema de Delivery Pizzaria Passira

<div align="center">

![Pizzaria Passira](https://img.shields.io/badge/Pizzaria-Passira-8B4513?style=for-the-badge&logo=pizza&logoColor=white)
![Version](https://img.shields.io/badge/version-1.0.0-green?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js)
![Docker](https://img.shields.io/badge/Docker-Ready-blue?style=for-the-badge&logo=docker)
![AWS](https://img.shields.io/badge/AWS-Compatible-orange?style=for-the-badge&logo=amazon-aws)

**Sistema integrado de delivery com WhatsApp, rastreamento GPS e plataforma web completa**

[📱 Demo](#-demo) •
[🚀 Instalação](#-instalação-rápida) •
[📖 Documentação](#-documentação) •
[🛠️ API](#️-api-reference) •
[🤝 Contribuir](#-contribuir)

</div>

---

## 📋 Sobre o Projeto

O **Sistema de Delivery da Pizzaria Passira** é uma solução completa e moderna para restaurantes que inclui:

- 🤖 **Chatbot WhatsApp** integrado com Twilio
- 🌐 **Plataforma Web** responsiva para pedidos
- 📱 **App PWA** para entregadores com GPS
- 🗺️ **Rastreamento em tempo real** dos pedidos
- 💳 **Múltiplas formas de pagamento**
- 📊 **Dashboard administrativo**
- ☁️ **Deploy AWS** automático

### 🏪 Específico para Pizzaria Passira

- 📞 **WhatsApp**: (81) 98317-1714
- 📍 **Localização**: Maceió - AL
- 🍕 **40+ sabores** de pizza
- 🎯 **Super Promoção**: Terça/Quarta/Quinta R$ 59,00

---

## ⚡ Instalação Rápida

### Pré-requisitos

- [Docker](https://docker.com/get-started) e Docker Compose
- [Node.js 18+](https://nodejs.org/) (para desenvolvimento)
- [AWS CLI](https://aws.amazon.com/cli/) (para deploy)

### 1. Clone o repositório

```bash
git clone https://github.com/pizzaria-passira/delivery-system.git
cd delivery-system
```

### 2. Configure o ambiente

```bash
# Copiar e configurar variáveis
cp .env.example .env
# Edite .env com suas configurações

# Usar Make para setup rápido
make quick-start
```

### 3. Acesse as aplicações

- 🌐 **Frontend**: http://localhost
- 🔧 **API**: http://localhost:3001
- 🏍️ **App Entregador**: http://localhost:8080

---

## 🎯 Funcionalidades

### 📱 WhatsApp Bot
- ✅ Reconhecimento automático de clientes
- ✅ Repetir último pedido com 1 clique
- ✅ Menu interativo personalizado
- ✅ Notificações automáticas de status
- ✅ Suporte a promoções automáticas

### 🌐 Plataforma Web
- ✅ Design responsivo mobile-first
- ✅ Cadastro obrigatório com validação
- ✅ Cardápio dinâmico com 40+ pizzas
- ✅ Carrinho de compras inteligente
- ✅ 5 formas de pagamento
- ✅ Sistema de avaliações

### 🏍️ App do Entregador (PWA)
- ✅ GPS em tempo real
- ✅ Instalação como app nativo
- ✅ Notificações push
- ✅ Funciona offline
- ✅ Interface otimizada mobile

### 🗺️ Rastreamento
- ✅ Link exclusivo por pedido
- ✅ Localização em tempo real
- ✅ Estimativa de tempo dinâmica
- ✅ Notificações automáticas

---

## 🏗️ Arquitetura

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   WhatsApp      │    │   Frontend      │    │  App Entregador │
│   (Twilio)      │    │   (React/HTML)  │    │     (PWA)       │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
               ┌─────────────────────────────────┐
               │         Nginx Proxy             │
               │    (Load Balancer + SSL)        │
               └─────────────────┬───────────────┘
                                 │
               ┌─────────────────────────────────┐
               │         Backend API             │
               │    (Node.js + Express)          │
               └─────────────────┬───────────────┘
                                 │
    ┌────────────────┬───────────┼───────────┬────────────────┐
    │                │           │           │                │
┌───▼────┐   ┌──────▼────┐   ┌─▼──▼─┐   ┌──▼─────┐   ┌─────▼──┐
│SQL     │   │   Redis   │   │ AWS  │   │Twilio  │   │ Logs   │
│Server  │   │  (Cache)  │   │ S3   │   │WhatsApp│   │Winston │
└────────┘   └───────────┘   └──────┘   └────────┘   └────────┘
```

---

## 🚀 Deploy

### Desenvolvimento Local

```bash
# Setup completo
make quick-start

# Ou passo a passo
make install
make setup-env
make docker-up
```

### Deploy AWS

```bash
# Configurar AWS CLI
aws configure

# Deploy automático
make deploy-aws

# Ou manual
chmod +x deploy-aws.sh
./deploy-aws.sh
```

### Deploy Manual (VPS)

```bash
# Ubuntu 20.04/22.04
sudo apt update && sudo apt install docker.io docker-compose nginx

# Clonar e configurar
git clone [repo] && cd delivery-system
cp .env.example .env
# Configure .env

# Iniciar serviços
docker-compose up -d

# Configurar SSL
sudo certbot --nginx -d pizzaria-passira.com
```

---

## 🛠️ API Reference

### Base URL
```
Local: http://localhost:3001/api
Produção: https://api.pizzaria-passira.com
```

### Endpoints Principais

#### Autenticação
```http
POST /api/clientes/cadastro
POST /api/clientes/login
```

#### Cardápio
```http
GET /api/cardapio
# Retorna: { promocoes: [], pizzas: [], especiais: [], bebidas: [] }
```

#### Pedidos
```http
POST /api/pedidos
GET /api/pedidos
GET /api/pedidos/:id/status
```

#### WhatsApp Webhook
```http
POST /webhook/whatsapp
# Twilio webhook para mensagens
```

#### Rastreamento
```http
GET /api/rastreamento/:pedidoId
# Público - sem autenticação
```

### Exemplo de Uso

```javascript
// Fazer pedido
const response = await fetch('/api/pedidos', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    itens: [
      { produto_id: 1, quantidade: 2 }
    ],
    endereco_entrega: { ... },
    forma_pagamento: 'pix'
  })
});
```

---

## 📱 WhatsApp Integration

### Configurar Twilio

1. **Criar conta**: [console.twilio.com](https://console.twilio.com)
2. **WhatsApp Sandbox**: Messaging → Try it out
3. **Webhook URL**: `https://api.pizzaria-passira.com/webhook/whatsapp`
4. **Testar**: Envie "join \<código\>" para +1 415 523 8886

### Mensagens Automáticas

**Cliente novo:**
```
Olá! Bem-vindo à *Pizzaria Passira*! 🍕

Faça seu pedido pelo site:
👉 https://pizzaria-passira.com

📞 Ou ligue: (81) 98317-1714
```

**Cliente cadastrado:**
```
Olá, [Nome]! Bem-vindo de volta! 🍕

Digite:
*1* - Repetir último pedido
*2* - Fazer novo pedido
```

---

## 🗄️ Banco de Dados

### Suporte Multi-Database

- ✅ **SQL Server** (principal)
- ✅ **MySQL** 
- ✅ **PostgreSQL**

### Configuração

```env
DB_TYPE=sqlserver
DB_HOST=localhost
DB_PORT=1433
DB_NAME=pizzaria_passira_db
DB_USER=sa
DB_PASSWORD=PassiraDB2024!
```

### Tabelas Principais

- `clientes` - Dados dos clientes
- `produtos` - Cardápio completo
- `pedidos` - Histórico de pedidos
- `avaliacoes` - Sistema de avaliações
- `entregadores` - Dados dos entregadores
- `conversation_states` - Estados do WhatsApp

---

## 🧪 Testes

### Executar Testes

```bash
# Todos os testes
make test

# Com coverage
make test-coverage

# Modo watch
make test-watch
```

### Testar WhatsApp

```bash
# Simular mensagem
make test-whatsapp

# Ou manual
curl -X POST http://localhost:3001/webhook/whatsapp \
  -d "From=whatsapp:+5581999887766&Body=oi"
```

### Testar API

```bash
# Health check
curl http://localhost:3001/api/health

# Cardápio
curl http://localhost:3001/api/cardapio
```

---

## 📊 Monitoramento

### Health Checks

```bash
# Verificar saúde
make health

# Monitor em tempo real
make monitor

# Ver logs
make logs
```

### Métricas (Opcional)

- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001
  - User: `admin` / Pass: `PassiraGrafana2024!`

```bash
# Iniciar monitoramento
docker-compose --profile monitoring up -d
```

---

## 🔧 Comandos Úteis

### Make Commands

```bash
make help              # Ver todos comandos
make quick-start       # Setup completo
make docker-up         # Subir containers  
make docker-down       # Parar containers
make db-backup         # Backup do banco
make deploy-aws        # Deploy na AWS
make clean             # Limpeza geral
```

### Docker Commands

```bash
# Ver logs específicos
docker-compose logs -f api

# Conectar ao banco
make db-connect

# Reiniciar serviço
docker-compose restart api
```

---

## 🔐 Segurança

### Headers de Segurança

- ✅ **HTTPS** obrigatório em produção
- ✅ **Rate limiting** por IP
- ✅ **CORS** configurado
- ✅ **Helmet.js** para headers
- ✅ **JWT** para autenticação

### Configurações

```nginx
# Headers automáticos
add_header X-Frame-Options "SAMEORIGIN";
add_header X-XSS-Protection "1; mode=block";
add_header X-Content-Type-Options "nosniff";
add_header Strict-Transport-Security "max-age=31536000";
```

---

## 🤝 Contribuir

### Como Contribuir

1. **Fork** o projeto
2. **Clone** seu fork
3. **Crie** uma branch para sua feature
4. **Commit** suas mudanças
5. **Push** para a branch
6. **Abra** um Pull Request

### Padrões de Code

```bash
# Linting
make lint

# Corrigir automaticamente
make lint-fix

# Testes
make test
```

### Estrutura de Commits

```
feat: adicionar nova funcionalidade
fix: corrigir bug
docs: atualizar documentação
style: mudanças de estilo/formatação
refactor: refatorar código
test: adicionar testes
```

---

## 📞 Suporte

### Contatos

- 📧 **Email**: suporte@pizzariapassira.com.br
- 📱 **WhatsApp**: (81) 98317-1714
- 💻 **GitHub**: [Issues](https://github.com/pizzaria-passira/delivery-system/issues)

### Documentação

- 📖 **Wiki**: [GitHub Wiki](https://github.com/pizzaria-passira/delivery-system/wiki)
- 🔧 **API Docs**: https://api.pizzaria-passira.com/docs
- 📚 **Postman**: [Collection](./docs/postman-collection.json)

---

## 📄 Licença

Este projeto está licenciado sob a **MIT License** - veja o arquivo [LICENSE](LICENSE) para detalhes.

---

## 🙏 Agradecimentos

- **Twilio** - Integração WhatsApp
- **AWS** - Infraestrutura cloud  
- **Docker** - Containerização
- **Node.js** - Runtime JavaScript
- **Nginx** - Proxy reverso

---

## 🗺️ Roadmap

### v1.1.0 (Próxima)
- [ ] Integração PagSeguro/PicPay
- [ ] Sistema de cupons
- [ ] Dashboard administrativo
- [ ] Relatórios avançados

### v1.2.0 (Futuro)
- [ ] App mobile nativo
- [ ] Integração iFood/Uber Eats
- [ ] Programa de fidelidade
- [ ] Chat em tempo real

### v2.0.0 (Longo Prazo)  
- [ ] Multi-tenant (várias pizzarias)
- [ ] IA para recomendações
- [ ] Análise preditiva
- [ ] Blockchain para delivery

---

<div align="center">

**🍕 Feito com ❤️ para a Pizzaria Passira - Maceió, AL**

[![GitHub stars](https://img.shields.io/github/stars/pizzaria-passira/delivery-system?style=social)](https://github.com/pizzaria-passira/delivery-system/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/pizzaria-passira/delivery-system?style=social)](https://github.com/pizzaria-passira/delivery-system/network)

[⬆️ Voltar ao topo](#-sistema-de-delivery-pizzaria-passira)

</div>