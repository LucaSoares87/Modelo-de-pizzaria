# Makefile - Pizzaria Passira - Comandos Úteis
# Use: make <comando>

.PHONY: help install dev build test docker-build docker-up docker-down deploy-aws clean setup-aws destroy-aws

# Cores para output
RED=\033[0;31m
GREEN=\033[0;32m
YELLOW=\033[1;33m
BLUE=\033[0;34m
NC=\033[0m # No Color

# Variáveis
APP_NAME=pizzaria-passira
NODE_VERSION=18
PORT=3001

help: ## 📋 Mostrar esta mensagem de ajuda
	@echo -e "${BLUE}🍕 PIZZARIA PASSIRA - COMANDOS DISPONÍVEIS${NC}"
	@echo -e "${BLUE}===============================================${NC}"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "${GREEN}%-20s${NC} %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo ""

# ==================== SETUP E INSTALAÇÃO ====================

install: ## 📦 Instalar dependências do projeto
	@echo -e "${BLUE}📦 Instalando dependências...${NC}"
	npm install
	@echo -e "${GREEN}✅ Dependências instaladas!${NC}"

install-global: ## 🌍 Instalar dependências globais
	@echo -e "${BLUE}🌍 Instalando dependências globais...${NC}"
	npm install -g nodemon pm2 eslint aws-cli
	@echo -e "${GREEN}✅ Dependências globais instaladas!${NC}"

setup-env: ## ⚙️ Configurar arquivo .env
	@if [ ! -f .env ]; then \
		echo -e "${YELLOW}⚙️ Criando arquivo .env...${NC}"; \
		cp .env.example .env; \
		echo -e "${GREEN}✅ Arquivo .env criado! Configure com seus dados.${NC}"; \
	else \
		echo -e "${YELLOW}⚠️ Arquivo .env já existe.${NC}"; \
	fi

# ==================== DESENVOLVIMENTO ====================

dev: setup-env ## 🚀 Executar em modo desenvolvimento
	@echo -e "${BLUE}🚀 Iniciando servidor de desenvolvimento...${NC}"
	npm run dev

start: ## ▶️ Executar em modo produção
	@echo -e "${BLUE}▶️ Iniciando servidor em modo produção...${NC}"
	npm start

test: ## 🧪 Executar testes
	@echo -e "${BLUE}🧪 Executando testes...${NC}"
	npm test

test-watch: ## 👀 Executar testes em modo watch
	@echo -e "${BLUE}👀 Executando testes em modo watch...${NC}"
	npm run test:watch

test-coverage: ## 📊 Executar testes com coverage
	@echo -e "${BLUE}📊 Executando testes com coverage...${NC}"
	npm run test:coverage

lint: ## 🔍 Verificar qualidade do código
	@echo -e "${BLUE}🔍 Verificando qualidade do código...${NC}"
	npm run lint

lint-fix: ## 🔧 Corrigir problemas de código automaticamente
	@echo -e "${BLUE}🔧 Corrigindo problemas de código...${NC}"
	npm run lint:fix

# ==================== DOCKER ====================

docker-build: ## 🐳 Build das imagens Docker
	@echo -e "${BLUE}🐳 Fazendo build das imagens Docker...${NC}"
	docker-compose build
	@echo -e "${GREEN}✅ Build das imagens concluído!${NC}"

docker-up: ## ⬆️ Subir containers Docker
	@echo -e "${BLUE}⬆️ Subindo containers Docker...${NC}"
	docker-compose up -d
	@echo -e "${GREEN}✅ Containers iniciados!${NC}"
	@echo -e "${BLUE}📱 Aplicação disponível em:${NC}"
	@echo -e "   🌐 Frontend: http://localhost"
	@echo -e "   🔧 API: http://localhost:3001"
	@echo -e "   🏍️  App Entregador: http://localhost:8080"

docker-down: ## ⬇️ Parar containers Docker
	@echo -e "${BLUE}⬇️ Parando containers Docker...${NC}"
	docker-compose down
	@echo -e "${GREEN}✅ Containers parados!${NC}"

docker-logs: ## 📄 Ver logs dos containers
	@echo -e "${BLUE}📄 Logs dos containers:${NC}"
	docker-compose logs -f

docker-clean: ## 🧹 Limpar containers e volumes
	@echo -e "${BLUE}🧹 Limpando containers e volumes...${NC}"
	docker-compose down -v
	docker system prune -f
	@echo -e "${GREEN}✅ Limpeza concluída!${NC}"

docker-restart: docker-down docker-up ## 🔄 Reiniciar containers

# ==================== BANCO DE DADOS ====================

db-connect: ## 🗄️ Conectar ao banco de dados
	@echo -e "${BLUE}🗄️ Conectando ao banco de dados...${NC}"
	docker-compose exec sqlserver /opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P PassiraDB2024!

db-backup: ## 💾 Fazer backup do banco
	@echo -e "${BLUE}💾 Fazendo backup do banco...${NC}"
	@BACKUP_FILE="backup_$(shell date +%Y%m%d_%H%M%S).bak"; \
	docker-compose exec sqlserver /opt/mssql-tools/bin/sqlcmd \
		-S localhost -U sa -P PassiraDB2024! \
		-Q "BACKUP DATABASE pizzaria_passira_db TO DISK = '/var/opt/mssql/backup/$$BACKUP_FILE'"; \
	echo -e "${GREEN}✅ Backup criado: $$BACKUP_FILE${NC}"

db-restore: ## 🔄 Restaurar backup do banco
	@echo -e "${YELLOW}⚠️ Digite o nome do arquivo de backup:${NC}"
	@read backup_file; \
	docker-compose exec sqlserver /opt/mssql-tools/bin/sqlcmd \
		-S localhost -U sa -P PassiraDB2024! \
		-Q "RESTORE DATABASE pizzaria_passira_db FROM DISK = '/var/opt/mssql/backup/$$backup_file'"

db-reset: ## 🔄 Resetar banco de dados
	@echo -e "${RED}⚠️ Isso irá APAGAR todos os dados! Confirma? (y/N)${NC}"
	@read confirm; \
	if [ "$$confirm" = "y" ] || [ "$$confirm" = "Y" ]; then \
		docker-compose down -v; \
		docker-compose up -d sqlserver; \
		sleep 30; \
		docker-compose up -d api; \
		echo -e "${GREEN}✅ Banco resetado!${NC}"; \
	else \
		echo -e "${YELLOW}❌ Operação cancelada.${NC}"; \
	fi

# ==================== AWS DEPLOY ====================

setup-aws: ## ☁️ Configurar infraestrutura AWS
	@echo -e "${BLUE}☁️ Configurando infraestrutura AWS...${NC}"
	aws cloudformation create-stack \
		--stack-name $(APP_NAME)-infra \
		--template-body file://cloudformation.yaml \
		--parameters ParameterKey=AppName,ParameterValue=$(APP_NAME) \
		--capabilities CAPABILITY_IAM
	@echo -e "${GREEN}✅ Infraestrutura AWS criada!${NC}"

deploy-aws: ## 🚀 Deploy completo na AWS
	@echo -e "${BLUE}🚀 Iniciando deploy na AWS...${NC}"
	chmod +x deploy-aws.sh
	./deploy-aws.sh
	@echo -e "${GREEN}✅ Deploy na AWS concluído!${NC}"

destroy-aws: ## 💥 Destruir infraestrutura AWS
	@echo -e "${RED}⚠️ Isso irá DESTRUIR toda a infraestrutura AWS! Confirma? (y/N)${NC}"
	@read confirm; \
	if [ "$$confirm" = "y" ] || [ "$$confirm" = "Y" ]; then \
		aws cloudformation delete-stack --stack-name $(APP_NAME)-infra; \
		echo -e "${GREEN}✅ Infraestrutura AWS destruída!${NC}"; \
	else \
		echo -e "${YELLOW}❌ Operação cancelada.${NC}"; \
	fi

aws-logs: ## 📄 Ver logs da AWS
	@echo -e "${BLUE}📄 Logs da aplicação na AWS:${NC}"
	aws logs tail /aws/ecs/$(APP_NAME) --follow

# ==================== MONITORAMENTO ====================

health: ## ❤️ Verificar saúde da aplicação
	@echo -e "${BLUE}❤️ Verificando saúde da aplicação...${NC}"
	@if curl -f http://localhost:$(PORT)/api/health > /dev/null 2>&1; then \
		echo -e "${GREEN}✅ API está saudável!${NC}"; \
	else \
		echo -e "${RED}❌ API não está respondendo!${NC}"; \
		exit 1; \
	fi

logs: ## 📄 Ver logs da aplicação
	@echo -e "${BLUE}📄 Logs da aplicação:${NC}"
	@if [ -f logs/app.log ]; then \
		tail -f logs/app.log; \
	else \
		echo -e "${YELLOW}⚠️ Arquivo de log não encontrado. Usando Docker logs:${NC}"; \
		make docker-logs; \
	fi

monitor: ## 📊 Monitor da aplicação
	@echo -e "${BLUE}📊 Monitorando aplicação...${NC}"
	@while true; do \
		clear; \
		echo -e "${BLUE}🍕 PIZZARIA PASSIRA - STATUS${NC}"; \
		echo "==============================="; \
		echo -n "API: "; \
		if curl -f http://localhost:$(PORT)/api/health > /dev/null 2>&1; then \
			echo -e "${GREEN}✅ Online${NC}"; \
		else \
			echo -e "${RED}❌ Offline${NC}"; \
		fi; \
		echo -n "Frontend: "; \
		if curl -f http://localhost > /dev/null 2>&1; then \
			echo -e "${GREEN}✅ Online${NC}"; \
		else \
			echo -e "${RED}❌ Offline${NC}"; \
		fi; \
		echo -n "App Entregador: "; \
		if curl -f http://localhost:8080 > /dev/null 2>&1; then \
			echo -e "${GREEN}✅ Online${NC}"; \
		else \
			echo -e "${RED}❌ Offline${NC}"; \
		fi; \
		echo ""; \
		echo "Containers Docker:"; \
		docker-compose ps; \
		echo ""; \
		echo -e "${YELLOW}Pressione Ctrl+C para sair${NC}"; \
		sleep 5; \
	done

# ==================== TESTES DE INTEGRAÇÃO ====================

test-whatsapp: ## 📱 Testar webhook do WhatsApp
	@echo -e "${BLUE}📱 Testando webhook do WhatsApp...${NC}"
	curl -X POST http://localhost:$(PORT)/webhook/whatsapp \
		-H "Content-Type: application/x-www-form-urlencoded" \
		-d "From=whatsapp:+5581999887766&Body=oi&ProfileName=Teste"
	@echo -e "${GREEN}✅ Teste de WhatsApp enviado!${NC}"

test-api: ## 🔧 Testar endpoints da API
	@echo -e "${BLUE}🔧 Testando endpoints da API...${NC}"
	@echo "Health Check:"
	@curl -s http://localhost:$(PORT)/api/health | jq .
	@echo -e "\n${BLUE}Cardápio:${NC}"
	@curl -s http://localhost:$(PORT)/api/cardapio | jq '.pizzas[0:2]'
	@echo -e "${GREEN}✅ Testes da API concluídos!${NC}"

# ==================== PRODUÇÃO ====================

pm2-start: ## 🏭 Iniciar com PM2 (produção)
	@echo -e "${BLUE}🏭 Iniciando com PM2...${NC}"
	pm2 start ecosystem.config.js
	@echo -e "${GREEN}✅ Aplicação iniciada com PM2!${NC}"

pm2-stop: ## ⏹️ Parar PM2
	@echo -e "${BLUE}⏹️ Parando PM2...${NC}"
	pm2 stop $(APP_NAME)
	@echo -e "${GREEN}✅ Aplicação parada!${NC}"

pm2-restart: ## 🔄 Reiniciar PM2
	@echo -e "${BLUE}🔄 Reiniciando com PM2...${NC}"
	pm2 restart $(APP_NAME)
	@echo -e "${GREEN}✅ Aplicação reiniciada!${NC}"

pm2-logs: ## 📄 Ver logs do PM2
	@echo -e "${BLUE}📄 Logs do PM2:${NC}"
	pm2 logs $(APP_NAME)

# ==================== UTILITÁRIOS ====================

clean: ## 🧹 Limpeza geral
	@echo -e "${BLUE}🧹 Fazendo limpeza geral...${NC}"
	rm -rf node_modules/.cache
	rm -rf coverage/
	rm -rf dist/
	rm -rf *.log
	npm cache clean --force
	@echo -e "${GREEN}✅ Limpeza concluída!${NC}"

build: ## 🔨 Build da aplicação
	@echo -e "${BLUE}🔨 Fazendo build da aplicação...${NC}"
	npm run build
	@echo -e "${GREEN}✅ Build concluído!${NC}"

update: ## ⬆️ Atualizar dependências
	@echo -e "${BLUE}⬆️ Atualizando dependências...${NC}"
	npm update
	npm audit fix
	@echo -e "${GREEN}✅ Dependências atualizadas!${NC}"

security: ## 🔒 Verificar segurança
	@echo -e "${BLUE}🔒 Verificando segurança...${NC}"
	npm audit
	@echo -e "${GREEN}✅ Verificação de segurança concluída!${NC}"

# ==================== DESENVOLVIMENTO RÁPIDO ====================

quick-start: setup-env install docker-up ## ⚡ Setup rápido completo
	@echo -e "${GREEN}⚡ Setup rápido concluído!${NC}"
	@echo -e "${BLUE}📱 Acesse:${NC}"
	@echo "   🌐 http://localhost - Frontend"
	@echo "   🔧 http://localhost:3001 - API"  
	@echo "   🏍️  http://localhost:8080 - App Entregador"

full-reset: docker-clean clean install docker-up ## 🔄 Reset completo
	@echo -e "${GREEN}🔄 Reset completo concluído!${NC}"

# ==================== INFORMAÇÕES ====================

info: ## ℹ️ Informações do projeto
	@echo -e "${BLUE}🍕 PIZZARIA PASSIRA - INFORMAÇÕES${NC}"
	@echo "=================================="
	@echo "📋 Nome: $(APP_NAME)"
	@echo "🏷️  Versão: $(shell cat package.json | grep version | cut -d '"' -f 4)"
	@echo "🟢 Node.js: $(NODE_VERSION)"
	@echo "🚪 Porta: $(PORT)"
	@echo "📁 Diretório: $(PWD)"
	@echo "🐳 Docker: $(shell docker --version | cut -d ' ' -f 3 | cut -d ',' -f 1)"
	@echo "☁️  AWS CLI: $(shell aws --version | cut -d ' ' -f 1 | cut -d '/' -f 2)"
	@echo ""
	@echo -e "${BLUE}📱 URLs Locais:${NC}"
	@echo "   🌐 Frontend: http://localhost"
	@echo "   🔧 API: http://localhost:$(PORT)"
	@echo "   🏍️  App Entregador: http://localhost:8080"
	@echo ""
	@echo -e "${BLUE}📞 Contatos:${NC}"
	@echo "   📧 Email: contato@pizzariapassira.com.br"
	@echo "   📱 WhatsApp: (81) 98317-1714"

status: ## 📊 Status dos serviços
	@echo -e "${BLUE}📊 STATUS DOS SERVIÇOS${NC}"
	@echo "======================="
	@echo -n "🔧 API: "
	@if curl -f http://localhost:$(PORT)/api/health > /dev/null 2>&1; then \
		echo -e "${GREEN}✅ Online${NC}"; \
	else \
		echo -e "${RED}❌ Offline${NC}"; \
	fi
	@echo -n "🌐 Frontend: "
	@if curl -f http://localhost > /dev/null 2>&1; then \
		echo -e "${GREEN}✅ Online${NC}"; \
	else \
		echo -e "${RED}❌ Offline${NC}"; \
	fi
	@echo -n "🏍️  App Entregador: "
	@if curl -f http://localhost:8080 > /dev/null 2>&1; then \
		echo -e "${GREEN}✅ Online${NC}"; \
	else \
		echo -e "${RED}❌ Offline${NC}"; \
	fi
	@echo ""
	@echo -e "${BLUE}🐳 Containers Docker:${NC}"
	@docker-compose ps 2>/dev/null || echo "Docker Compose não está rodando"

# Default target
.DEFAULT_GOAL := help