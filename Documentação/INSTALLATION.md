# 🍕 Pizzaria Passira — Guia de Instalação e Operação

Este guia cobre **ambiente local (Docker)** e **deploy na AWS (ECS/Fargate)**.  
O projeto inclui Backend (Node/Express), WebApp (NGINX estático), App do Entregador (PWA), NGINX, e integrações (Twilio/WhatsApp), além de banco **multi‑provider** (SQL Server/MySQL/PostgreSQL).

---

## ✅ Requisitos

- Docker + Docker Compose
- Node.js 18+ (para comandos utilitários)
- AWS CLI (para deploy em nuvem)
- Conta Twilio (WhatsApp) ou API equivalente
- Banco de dados de sua escolha (SQL Server/MySQL/PostgreSQL)

---

## 📦 1) Clonar e preparar

```bash
git clone <seu-repo>
cd pizzaria-passira
cp .env.example .env
# edite .env com credenciais do DB e do Twilio
```

### Principais variáveis do `.env`

```
# BACKEND
PORT=3001
JWT_SECRET=troque-isto

# BANCO (escolha um tipo)
DB_TYPE=sqlserver            # sqlserver | mysql | postgresql
DB_HOST=localhost
DB_PORT=1433                 # 1433 sqlserver | 3306 mysql | 5432 postgres
DB_NAME=pizzaria_passira_db
DB_USER=sa
DB_PASSWORD=PassiraDB2024!

# TWILIO
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
```

> O backend cria tabelas e **semeia** o cardápio da Passira automaticamente na primeira execução.

---

## 🐳 2) Rodar local com Docker

```bash
docker compose up -d
docker compose ps
```

Verifique:
- API: `http://localhost:3001/api/health`
- WebApp: `http://localhost` (frontend)
- App Entregador (PWA): `http://localhost/entregador`

### Testes rápidos
```bash
# simular mensagem no webhook
curl -X POST http://localhost:3001/webhook/whatsapp \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=whatsapp:+5581999999999&Body=oi&ProfileName=Teste"
```

---

## ☁️ 3) Deploy na AWS (ECS/Fargate)

### 3.1) Pré‑requisitos
```bash
aws configure set region us-east-1
```

### 3.2) Subir infraestrutura
O template **cloudformation.yaml** cria VPC (opcional), ALB, logs, ECS Cluster, Roles, e Services para `api`, `webapp` e `entregador`.

```bash
aws cloudformation create-stack \
  --stack-name pizzaria-passira-infra \
  --template-body file://cloudformation.yaml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameters ParameterKey=AppName,ParameterValue=pizzaria-passira
```

### 3.3) Buildar e enviar imagens
Você pode usar:
```bash
npm run deploy:aws
# (equivalente a executar ./deploy-aws.sh)
```

Isso cria/usa repositórios ECR:
- `pizzaria-passira-api`
- `pizzaria-passira-webapp`
- `pizzaria-passira-entregador`

### 3.4) Atualizar serviços ECS
Após o push, faça a atualização (rolling):
```bash
aws ecs update-service --cluster pizzaria-passira-cluster \
  --service pizzaria-passira-api --force-new-deployment
aws ecs update-service --cluster pizzaria-passira-cluster \
  --service pizzaria-passira-webapp --force-new-deployment
aws ecs update-service --cluster pizzaria-passira-cluster \
  --service pizzaria-passira-entregador --force-new-deployment
```

---

## 📲 4) Configurar Twilio (WhatsApp)

- **Webhook**: `https://api.seu-dominio.com/webhook/whatsapp` (método POST)
- **Remetente**: `TWILIO_WHATSAPP_NUMBER`
- O backend já envia e recebe mensagens conforme o estado da conversa.

---

## 🧪 5) Testes e Observabilidade

```bash
# testes de API
npm test
npm run test:coverage

# logs docker
docker compose logs -f api

# saúde do backend
curl -f http://localhost:3001/api/health
```

---

## 🔒 6) Produção — recomendações

- Use **secrets no SSM/Secrets Manager**; não salve credenciais no .env em produção.
- Ative HTTPS no ALB (certificado no ACM).
- Aumente limites de conexão no banco conforme volume.
- Mantenha **rate limit** do webhook (já implementado).
- Utilize **logs estruturados** no CloudWatch.
- Habilite **auto scaling** no ECS (TargetTracking).

---

## 📌 Endpoints úteis

- `GET /api/health` — status do serviço
- `POST /webhook/whatsapp` — recebimento WhatsApp
- `POST /api/clientes/cadastro` — cadastro simples
- `GET /api/produtos` — cardápio
- `POST /api/pedidos` — criar pedido

---

## 🆘 Troubleshooting

- API sem conectar no DB? Revise `DB_TYPE`, `DB_HOST`, `DB_PORT`, regras de SG/VPC.
- Mensagens não chegam? Confirme `TWILIO_*` e webhook público.
- Erros 502 no ALB? Veja healthchecks ECS e logs do container.