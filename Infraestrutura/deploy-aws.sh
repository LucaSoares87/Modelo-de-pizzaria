#!/bin/bash

# deploy-aws.sh - Script de Deploy da Pizzaria Passira na AWS

set -e  # Exit on any error

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Funções de log
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Banner inicial
echo -e "${BLUE}"
cat << "EOF"
🍕 =======================================
   PIZZARIA PASSIRA - DEPLOY AWS
=======================================
EOF
echo -e "${NC}"

# Variáveis de configuração
APP_NAME="pizzaria-passira"
REGION="us-east-1"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"

log_info "Iniciando deploy da Pizzaria Passira na AWS..."
log_info "Account ID: $AWS_ACCOUNT_ID"
log_info "Region: $REGION"

# Verificar se AWS CLI está configurado
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    log_error "AWS CLI não está configurado. Execute 'aws configure' primeiro."
    exit 1
fi

# Verificar se Docker está rodando
if ! docker info > /dev/null 2>&1; then
    log_error "Docker não está rodando. Inicie o Docker primeiro."
    exit 1
fi

# 1. Criar repositórios ECR se não existirem
log_info "Verificando repositórios ECR..."

create_ecr_repo() {
    local repo_name=$1
    if ! aws ecr describe-repositories --repository-names $repo_name --region $REGION > /dev/null 2>&1; then
        log_info "Criando repositório ECR: $repo_name"
        aws ecr create-repository \
            --repository-name $repo_name \
            --region $REGION \
            --image-scanning-configuration scanOnPush=true > /dev/null
        log_success "Repositório $repo_name criado"
    else
        log_success "Repositório $repo_name já existe"
    fi
}

create_ecr_repo "${APP_NAME}-api"
create_ecr_repo "${APP_NAME}-webapp" 
create_ecr_repo "${APP_NAME}-entregador"

# 2. Build das imagens Docker
log_info "Fazendo build das imagens Docker..."

# Criar Dockerfile.api se não existir
if [ ! -f "Dockerfile.api" ]; then
    log_info "Criando Dockerfile.api..."
    cat > Dockerfile.api << 'EOL'
FROM node:18-alpine

# Instalar dependências do sistema
RUN apk add --no-cache python3 make g++ curl

WORKDIR /app

# Copiar package files
COPY package*.json ./

# Instalar dependências
RUN npm ci --only=production && npm cache clean --force

# Copiar código fonte
COPY . .

# Criar usuário não-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

RUN chown -R nodejs:nodejs /app
USER nodejs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["node", "server.js"]
EOL
fi

# Criar Dockerfile.webapp se não existir
if [ ! -f "Dockerfile.webapp" ]; then
    log_info "Criando Dockerfile.webapp..."
    cat > Dockerfile.webapp << 'EOL'
FROM nginx:alpine

# Copiar configuração do Nginx
COPY nginx/webapp.conf /etc/nginx/conf.d/default.conf

# Copiar arquivos do frontend
COPY frontend/ /usr/share/nginx/html/

# Criar diretório de logs
RUN mkdir -p /var/log/nginx

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
EOL
fi

# Criar Dockerfile.entregador se não existir  
if [ ! -f "Dockerfile.entregador" ]; then
    log_info "Criando Dockerfile.entregador..."
    cat > Dockerfile.entregador << 'EOL'
FROM nginx:alpine

# Copiar configuração do Nginx
COPY nginx/entregador.conf /etc/nginx/conf.d/default.conf

# Copiar app do entregador
COPY frontend/entregador.html /usr/share/nginx/html/index.html
COPY frontend/manifest.json /usr/share/nginx/html/manifest.json

# Criar ícones PWA (placeholders)
RUN mkdir -p /usr/share/nginx/html/icons

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
EOL
fi

# Build das imagens
log_info "Building imagem da API..."
docker build -f Dockerfile.api -t ${APP_NAME}-api:latest .

log_info "Building imagem do WebApp..."
docker build -f Dockerfile.webapp -t ${APP_NAME}-webapp:latest .

log_info "Building imagem do App Entregador..."
docker build -f Dockerfile.entregador -t ${APP_NAME}-entregador:latest .

log_success "Build das imagens concluído!"

# 3. Tag das imagens para ECR
log_info "Fazendo tag das imagens para ECR..."
docker tag ${APP_NAME}-api:latest $ECR_URI/${APP_NAME}-api:latest
docker tag ${APP_NAME}-webapp:latest $ECR_URI/${APP_NAME}-webapp:latest
docker tag ${APP_NAME}-entregador:latest $ECR_URI/${APP_NAME}-entregador:latest

# 4. Login no ECR
log_info "Fazendo login no ECR..."
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ECR_URI
log_success "Login no ECR realizado!"

# 5. Push das imagens
log_info "Enviando imagens para ECR..."
docker push $ECR_URI/${APP_NAME}-api:latest &
docker push $ECR_URI/${APP_NAME}-webapp:latest &
docker push $ECR_URI/${APP_NAME}-entregador:latest &

wait  # Aguardar todos os pushes terminarem
log_success "Imagens enviadas para ECR!"

# 6. Verificar se cluster ECS existe, criar se necessário
log_info "Verificando cluster ECS..."
if ! aws ecs describe-clusters --clusters ${APP_NAME}-cluster --region $REGION > /dev/null 2>&1; then
    log_info "Criando cluster ECS..."
    aws ecs create-cluster \
        --cluster-name ${APP_NAME}-cluster \
        --capacity-providers FARGATE FARGATE_SPOT \
        --default-capacity-provider-strategy capacityProvider=FARGATE,weight=1 \
        --region $REGION > /dev/null
    log_success "Cluster ECS criado!"
else
    log_success "Cluster ECS já existe!"
fi

# 7. Deploy CloudFormation se não existir
log_info "Verificando infraestrutura CloudFormation..."
if ! aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --region $REGION > /dev/null 2>&1; then
    log_info "Criando infraestrutura CloudFormation..."
    aws cloudformation create-stack \
        --stack-name ${APP_NAME}-infra \
        --template-body file://cloudformation.yaml \
        --parameters ParameterKey=AppName,ParameterValue=$APP_NAME \
        --capabilities CAPABILITY_IAM \
        --region $REGION

    log_info "Aguardando criação da infraestrutura..."
    aws cloudformation wait stack-create-complete \
        --stack-name ${APP_NAME}-infra \
        --region $REGION
    log_success "Infraestrutura criada!"
else
    log_success "Infraestrutura já existe!"
fi

# 8. Criar/Atualizar Task Definitions
log_info "Criando Task Definitions..."

# Task Definition para API
cat > task-def-api.json << EOF
{
  "family": "${APP_NAME}-api",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "${APP_NAME}-api",
      "image": "$ECR_URI/${APP_NAME}-api:latest",
      "essential": true,
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {"name": "NODE_ENV", "value": "production"},
        {"name": "PORT", "value": "3000"}
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/${APP_NAME}-api",
          "awslogs-region": "$REGION",
          "awslogs-stream-prefix": "ecs"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:3000/api/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 60
      }
    }
  ]
}
EOF

aws ecs register-task-definition --cli-input-json file://task-def-api.json --region $REGION > /dev/null
log_success "Task Definition API criada!"

# Task Definition para WebApp
cat > task-def-webapp.json << EOF
{
  "family": "${APP_NAME}-webapp",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [
    {
      "name": "${APP_NAME}-webapp",
      "image": "$ECR_URI/${APP_NAME}-webapp:latest",
      "essential": true,
      "portMappings": [
        {
          "containerPort": 80,
          "protocol": "tcp"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/${APP_NAME}-webapp",
          "awslogs-region": "$REGION",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
EOF

aws ecs register-task-definition --cli-input-json file://task-def-webapp.json --region $REGION > /dev/null
log_success "Task Definition WebApp criada!"

# 9. Criar/Atualizar Services
log_info "Criando/Atualizando Services ECS..."

# Obter IDs das subnets e security group
VPC_ID=$(aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --query "Stacks[0].Outputs[?OutputKey=='VPCId'].OutputValue" --output text --region $REGION)
SUBNET_1=$(aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --query "Stacks[0].Outputs[?OutputKey=='PublicSubnet1'].OutputValue" --output text --region $REGION)
SUBNET_2=$(aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --query "Stacks[0].Outputs[?OutputKey=='PublicSubnet2'].OutputValue" --output text --region $REGION)
SG_ID=$(aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --query "Stacks[0].Outputs[?OutputKey=='SecurityGroup'].OutputValue" --output text --region $REGION)
TG_API=$(aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --query "Stacks[0].Outputs[?OutputKey=='TargetGroupAPI'].OutputValue" --output text --region $REGION)
TG_WEB=$(aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --query "Stacks[0].Outputs[?OutputKey=='TargetGroupWeb'].OutputValue" --output text --region $REGION)

# Criar serviço API
if ! aws ecs describe-services --cluster ${APP_NAME}-cluster --services ${APP_NAME}-api --region $REGION > /dev/null 2>&1; then
    aws ecs create-service \
        --cluster ${APP_NAME}-cluster \
        --service-name ${APP_NAME}-api \
        --task-definition ${APP_NAME}-api \
        --desired-count 2 \
        --launch-type FARGATE \
        --network-configuration "awsvpcConfiguration={subnets=[$SUBNET_1,$SUBNET_2],securityGroups=[$SG_ID],assignPublicIp=ENABLED}" \
        --load-balancers targetGroupArn=$TG_API,containerName=${APP_NAME}-api,containerPort=3000 \
        --region $REGION > /dev/null
    log_success "Serviço API criado!"
else
    aws ecs update-service \
        --cluster ${APP_NAME}-cluster \
        --service ${APP_NAME}-api \
        --task-definition ${APP_NAME}-api \
        --desired-count 2 \
        --region $REGION > /dev/null
    log_success "Serviço API atualizado!"
fi

# Criar serviço WebApp
if ! aws ecs describe-services --cluster ${APP_NAME}-cluster --services ${APP_NAME}-webapp --region $REGION > /dev/null 2>&1; then
    aws ecs create-service \
        --cluster ${APP_NAME}-cluster \
        --service-name ${APP_NAME}-webapp \
        --task-definition ${APP_NAME}-webapp \
        --desired-count 2 \
        --launch-type FARGATE \
        --network-configuration "awsvpcConfiguration={subnets=[$SUBNET_1,$SUBNET_2],securityGroups=[$SG_ID],assignPublicIp=ENABLED}" \
        --load-balancers targetGroupArn=$TG_WEB,containerName=${APP_NAME}-webapp,containerPort=80 \
        --region $REGION > /dev/null
    log_success "Serviço WebApp criado!"
else
    aws ecs update-service \
        --cluster ${APP_NAME}-cluster \
        --service ${APP_NAME}-webapp \
        --task-definition ${APP_NAME}-webapp \
        --desired-count 2 \
        --region $REGION > /dev/null
    log_success "Serviço WebApp atualizado!"
fi

# 10. Obter URL do Load Balancer
log_info "Obtendo URL do Load Balancer..."
ALB_DNS=$(aws cloudformation describe-stacks --stack-name ${APP_NAME}-infra --query "Stacks[0].Outputs[?OutputKey=='LoadBalancerDNS'].OutputValue" --output text --region $REGION)

# 11. Configurar Auto Scaling (opcional)
log_info "Configurando Auto Scaling..."

# Auto Scaling para API
aws application-autoscaling register-scalable-target \
    --service-namespace ecs \
    --resource-id service/${APP_NAME}-cluster/${APP_NAME}-api \
    --scalable-dimension ecs:service:DesiredCount \
    --min-capacity 2 \
    --max-capacity 10 \
    --region $REGION > /dev/null 2>&1

aws application-autoscaling put-scaling-policy \
    --service-namespace ecs \
    --resource-id service/${APP_NAME}-cluster/${APP_NAME}-api \
    --scalable-dimension ecs:service:DesiredCount \
    --policy-name ${APP_NAME}-api-scaling-policy \
    --policy-type TargetTrackingScaling \
    --target-tracking-scaling-policy-configuration "{
        \"TargetValue\": 70.0,
        \"PredefinedMetricSpecification\": {
            \"PredefinedMetricType\": \"ECSServiceAverageCPUUtilization\"
        },
        \"ScaleOutCooldown\": 60,
        \"ScaleInCooldown\": 60
    }" \
    --region $REGION > /dev/null 2>&1

log_success "Auto Scaling configurado!"

# 12. Limpar arquivos temporários
rm -f task-def-*.json

# 13. Resumo final
echo -e "\n${GREEN}=========================================${NC}"
echo -e "${GREEN}🎉 DEPLOY CONCLUÍDO COM SUCESSO! 🎉${NC}"
echo -e "${GREEN}=========================================${NC}\n"

echo -e "${BLUE}📊 RESUMO DO DEPLOY:${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "🏢 Conta AWS: ${YELLOW}$AWS_ACCOUNT_ID${NC}"
echo -e "🌎 Região: ${YELLOW}$REGION${NC}"
echo -e "🐳 ECR URI: ${YELLOW}$ECR_URI${NC}"
echo -e "🚀 Cluster ECS: ${YELLOW}${APP_NAME}-cluster${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

echo -e "\n${BLUE}🌐 URLs DE ACESSO:${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "🔗 Load Balancer: ${YELLOW}http://$ALB_DNS${NC}"
echo -e "🍕 Frontend: ${YELLOW}http://$ALB_DNS${NC}"
echo -e "🔧 API: ${YELLOW}http://$ALB_DNS/api${NC}"
echo -e "📱 App Entregador: ${YELLOW}http://$ALB_DNS/entregador${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

echo -e "\n${BLUE}📝 PRÓXIMOS PASSOS:${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "1. Configure um domínio customizado no Route 53"
echo -e "2. Configure certificado SSL com ACM (AWS Certificate Manager)"
echo -e "3. Configure as variáveis de ambiente no ECS"
echo -e "4. Configure o webhook do Twilio para: ${YELLOW}http://$ALB_DNS/webhook/whatsapp${NC}"
echo -e "5. Configure backup automático do RDS"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

echo -e "\n${BLUE}📊 MONITORAMENTO:${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "CloudWatch Logs: ${YELLOW}https://console.aws.amazon.com/cloudwatch/home?region=$REGION#logsV2:log-groups${NC}"
echo -e "ECS Console: ${YELLOW}https://console.aws.amazon.com/ecs/home?region=$REGION#/clusters/${APP_NAME}-cluster${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

echo -e "\n${GREEN}✅ Pizzaria Passira está no ar!${NC}"
echo -e "${YELLOW}🍕 Bom apetite e boas vendas! 🍕${NC}\n"

# Verificar se os serviços estão rodando
log_info "Verificando status dos serviços..."
sleep 10

API_RUNNING=$(aws ecs describe-services --cluster ${APP_NAME}-cluster --services ${APP_NAME}-api --query "services[0].runningCount" --output text --region $REGION)
WEB_RUNNING=$(aws ecs describe-services --cluster ${APP_NAME}-cluster --services ${APP_NAME}-webapp --query "services[0].runningCount" --output text --region $REGION)

echo -e "\n${BLUE}📈 STATUS DOS SERVIÇOS:${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "API: ${GREEN}$API_RUNNING instâncias rodando${NC}"
echo -e "WebApp: ${GREEN}$WEB_RUNNING instâncias rodando${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Fim do script
exit 0