// =====================================================
// server.js - SERVIDOR PRINCIPAL PIZZARIA PASSIRA
// =====================================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const WebSocket = require('ws');
const http = require('http');

// Importações dos serviços
const { Database } = require('./services/database');
const { WhatsAppService } = require('./services/whatsappService');
const { passiraConfig } = require('./config/passira');

const app = express();
const server = http.createServer(app);

console.log('🍕 Inicializando Pizzaria Passira System...');

// =====================================================
// CONFIGURAÇÃO E MIDDLEWARE
// =====================================================

// Configuração básica de segurança
app.use(helmet({
  contentSecurityPolicy: false, // Permitir inline scripts para PWA
  crossOriginEmbedderPolicy: false
}));

// CORS
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'https://pizzaria-passira.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests por IP
  message: 'Muitas tentativas, tente novamente em 15 minutos',
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

// Rate limiting mais restritivo para webhook
const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 30, // máximo 30 webhooks por minuto
  message: 'Webhook rate limit exceeded'
});

// =====================================================
// SERVIR ARQUIVOS ESTÁTICOS
// =====================================================

// Servir arquivos estáticos da pasta public
app.use(express.static(path.join(__dirname, 'public')));

// Servir especificamente o app do entregador
app.use('/entregador', express.static(path.join(__dirname, 'public', 'entregador')));

console.log('📁 Arquivos estáticos configurados');

// =====================================================
// INICIALIZAÇÃO DOS SERVIÇOS
// =====================================================

let db;
let whatsappService;
let wsTracker;

async function initializeServices() {
  try {
    console.log('🚀 Inicializando serviços...');

    // Inicializar banco de dados
    console.log('💾 Conectando ao banco de dados...');
    db = new Database();
    await db.initialize();
    app.set('db', db);
    console.log('✅ Banco de dados conectado');

    // Inicializar WhatsApp Service
    console.log('📱 Inicializando WhatsApp Service...');
    whatsappService = new WhatsAppService();
    app.set('whatsappService', whatsappService);
    console.log('✅ WhatsApp Service inicializado');

    // Setup WebSocket para rastreamento
    console.log('📡 Configurando WebSocket...');
    wsTracker = setupWebSocketTracker(server);
    app.locals.wsTracker = wsTracker;
    console.log('✅ WebSocket configurado');

    console.log('🎉 Todos os serviços inicializados com sucesso!');
  } catch (error) {
    console.error('❌ Erro ao inicializar serviços:', error);
    process.exit(1);
  }
}

// =====================================================
// WEBSOCKET PARA RASTREAMENTO TEMPO REAL
// =====================================================

function setupWebSocketTracker(server) {
  const wss = new WebSocket.Server({ 
    server, 
    path: '/ws/tracking',
    verifyClient: (info) => {
      // Verificações básicas de segurança
      const origin = info.origin;
      const allowedOrigins = ['http://localhost:3001', 'https://pizzaria-passira.com'];
      return allowedOrigins.includes(origin) || !origin; // Permitir sem origin para testes
    }
  });

  const clients = new Map(); // pedidoId -> Set de websockets

  wss.on('connection', (ws, req) => {
    console.log('📡 Nova conexão WebSocket para rastreamento');

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'track_order' && data.pedido_id) {
          // Cliente quer rastrear pedido específico
          const pedidoId = data.pedido_id.toString();
          
          if (!clients.has(pedidoId)) {
            clients.set(pedidoId, new Set());
          }
          clients.get(pedidoId).add(ws);
          
          ws.pedidoId = pedidoId;
          console.log(`📱 Cliente conectado para rastrear pedido ${pedidoId}`);
          
          // Enviar status atual imediatamente
          ws.send(JSON.stringify({
            type: 'connection_confirmed',
            pedido_id: pedidoId,
            message: 'Conectado ao rastreamento',
            timestamp: new Date().toISOString()
          }));
        }
      } catch (error) {
        console.error('❌ Erro ao processar mensagem WebSocket:', error);
      }
    });

    ws.on('close', () => {
      if (ws.pedidoId && clients.has(ws.pedidoId)) {
        clients.get(ws.pedidoId).delete(ws);
        if (clients.get(ws.pedidoId).size === 0) {
          clients.delete(ws.pedidoId);
        }
        console.log(`📱 Cliente desconectado do pedido ${ws.pedidoId}`);
      }
    });

    ws.on('error', (error) => {
      console.error('❌ Erro WebSocket:', error);
    });
  });

  // Função para notificar clientes sobre atualizações
  function notificarAtualizacao(pedidoId, dados) {
    const pedidoClients = clients.get(pedidoId.toString());
    
    if (pedidoClients && pedidoClients.size > 0) {
      const message = JSON.stringify({
        type: 'order_update',
        pedido_id: pedidoId,
        data: dados,
        timestamp: new Date().toISOString()
      });

      pedidoClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });

      console.log(`📡 Atualização enviada via WebSocket para pedido ${pedidoId} (${pedidoClients.size} clientes)`);
    }
  }

  return { notificarAtualizacao };
}

// =====================================================
// ROUTES API - HEALTH CHECK
// =====================================================

app.get('/api/health', async (req, res) => {
  const start = Date.now();
  let dbStatus = 'disconnected';
  
  try {
    if (db && typeof db.testConnection === 'function') {
      await db.testConnection();
      dbStatus = 'connected';
    } else if (db) {
      dbStatus = 'connected';
    }
  } catch (error) {
    dbStatus = 'error';
  }

  res.json({
    status: 'ok',
    version: '1.0.0',
    services: {
      database: dbStatus,
      whatsapp: whatsappService ? 'active' : 'inactive',
      websocket: wsTracker ? 'active' : 'inactive'
    },
    system: {
      uptime: process.uptime(),
      memory: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB',
      latency: Date.now() - start + 'ms',
      node_version: process.version,
      env: process.env.NODE_ENV || 'development'
    },
    timestamp: new Date().toISOString()
  });
});

// =====================================================
// ROUTES API - CARDÁPIO/PRODUTOS
// =====================================================

app.get('/api/cardapio', async (req, res) => {
  try {
    const produtos = await db.getCardapio();
    
    res.json({
      success: true,
      data: {
        promocoes: produtos.filter(p => p.categoria === 'promocao'),
        pizzas: produtos.filter(p => p.categoria === 'pizza'),
        especiais: produtos.filter(p => p.categoria === 'especial'),
        bebidas: produtos.filter(p => p.categoria === 'bebida'),
        petiscos: produtos.filter(p => p.categoria === 'petisco'),
        chinesa: produtos.filter(p => p.categoria === 'chinesa')
      },
      total: produtos.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Erro ao buscar cardápio:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Erro ao carregar cardápio',
      timestamp: new Date().toISOString()
    });
  }
});

app.get('/api/produtos', async (req, res) => {
  try {
    const produtos = await db.getCardapio();
    res.json({
      success: true,
      produtos,
      total: produtos.length
    });
  } catch (error) {
    console.error('❌ Erro ao buscar produtos:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Erro ao carregar produtos' 
    });
  }
});

// =====================================================
// ROUTES API - CLIENTES
// =====================================================

app.post('/api/clientes/cadastro', async (req, res) => {
  try {
    const { nome, cpf, telefone, endereco } = req.body;

    // Validações básicas
    if (!nome || !cpf || !telefone || !endereco) {
      return res.status(400).json({
        success: false,
        error: 'Dados obrigatórios: nome, cpf, telefone, endereco'
      });
    }

    // Verificar se CPF já existe
    const existingCPF = await db.findClienteByCPF(cpf);
    if (existingCPF) {
      return res.status(409).json({
        success: false,
        error: 'CPF já cadastrado'
      });
    }

    // Verificar se telefone já existe
    const existingPhone = await db.findClienteByPhone(telefone);
    if (existingPhone) {
      return res.status(409).json({
        success: false,
        error: 'Telefone já cadastrado'
      });
    }

    // Criar cliente
    const cliente = await db.createCliente({
      nome,
      cpf,
      telefone,
      endereco: JSON.stringify(endereco)
    });

    res.status(201).json({
      success: true,
      message: 'Cliente cadastrado com sucesso',
      cliente: {
        id: cliente.id,
        nome: cliente.nome,
        cpf: cliente.cpf,
        telefone: cliente.telefone
      }
    });

  } catch (error) {
    console.error('❌ Erro no cadastro de cliente:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// =====================================================
// ROUTES API - PEDIDOS
// =====================================================

app.post('/api/pedidos', async (req, res) => {
  try {
    const { cliente_id, itens, endereco_entrega, forma_pagamento, observacoes } = req.body;

    // Validações
    if (!cliente_id || !itens || !endereco_entrega || !forma_pagamento) {
      return res.status(400).json({
        success: false,
        error: 'Dados obrigatórios: cliente_id, itens, endereco_entrega, forma_pagamento'
      });
    }

    // Verificar se cliente existe
    const cliente = await db.getClienteById(cliente_id);
    if (!cliente) {
      return res.status(404).json({
        success: false,
        error: 'Cliente não encontrado'
      });
    }

    // Calcular total do pedido
    let total = 0;
    const itensDetalhados = [];

    for (const item of itens) {
      const produto = await db.getProdutoById(item.produto_id);
      if (!produto) {
        return res.status(400).json({
          success: false,
          error: `Produto ${item.produto_id} não encontrado`
        });
      }

      const subtotal = produto.preco * item.quantidade;
      total += subtotal;

      itensDetalhados.push({
        produto_id: produto.id,
        nome: produto.nome,
        preco: produto.preco,
        quantidade: item.quantidade,
        subtotal: subtotal
      });
    }

    // Adicionar taxa de entrega (baseada na área)
    const taxaEntrega = 2.00; // Por enquanto fixa
    total += taxaEntrega;

    // Criar pedido
    const pedido = await db.createPedido({
      cliente_id,
      itens: JSON.stringify(itensDetalhados),
      total,
      endereco_entrega: JSON.stringify(endereco_entrega),
      forma_pagamento,
      observacoes,
      status: 'confirmado'
    });

    // Enviar notificação WhatsApp
    try {
      await whatsappService.notificarPedidoCriado(pedido, cliente);
    } catch (whatsappError) {
      console.error('⚠️ Erro ao enviar WhatsApp (pedido criado normalmente):', whatsappError);
    }

    res.status(201).json({
      success: true,
      message: 'Pedido criado com sucesso',
      pedido: {
        id: pedido.id,
        total: pedido.total,
        status: pedido.status,
        previsao_entrega: '30-45 minutos',
        taxa_entrega: taxaEntrega,
        link_rastreamento: `${req.protocol}://${req.get('host')}/rastreamento/${pedido.id}`
      }
    });

  } catch (error) {
    console.error('❌ Erro ao criar pedido:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// =====================================================
// WEBHOOK WHATSAPP
// =====================================================

app.post('/webhook/whatsapp', webhookLimiter, async (req, res) => {
  try {
    console.log('📱 Webhook WhatsApp recebido:', req.body);
    await whatsappService.processWebhook(req, res);
  } catch (error) {
    console.error('❌ Erro no webhook WhatsApp:', error);
    res.status(200).type('text/xml').send('<Response></Response>');
  }
});

// =====================================================
// ROUTES DE RASTREAMENTO
// =====================================================

// Importar e usar routes de rastreamento
const rastreamentoRoutes = require('./routes/api/rastreamento');
app.use('/api/rastreamento', rastreamentoRoutes);

// =====================================================
// ROUTES DE PÁGINAS HTML
// =====================================================

// Página principal
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Página de rastreamento do cliente
app.get('/rastreamento/:pedidoId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'rastreamento.html'));
});

// App do entregador (PWA)
app.get('/entregador', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'entregador', 'index.html'));
});

// Página de avaliação
app.get('/avaliar/:pedidoId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'avaliar.html'));
});

// Manifest PWA do entregador
app.get('/entregador/manifest.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'entregador', 'manifest.json'));
});

// =====================================================
// MIDDLEWARE DE ERRO
// =====================================================

app.use((err, req, res, next) => {
  console.error('❌ Erro não tratado:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Erro interno do servidor' 
      : err.message,
    ...(process.env.NODE_ENV !== 'production' && { 
      stack: err.stack,
      timestamp: new Date().toISOString()
    })
  });
});

// 404 Handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint não encontrado',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// =====================================================
// TAREFAS AGENDADAS
// =====================================================

// Cleanup periódico (executar a cada hora)
setInterval(async () => {
  try {
    console.log('🧹 Executando cleanup periódico...');
    
    if (db && typeof db.cleanupOldData === 'function') {
      await db.cleanupOldData();
    }
    
    if (whatsappService && typeof whatsappService.cleanupOldStates === 'function') {
      await whatsappService.cleanupOldStates();
    }
    
    console.log('✅ Cleanup concluído');
  } catch (error) {
    console.error('❌ Erro no cleanup:', error);
  }
}, 60 * 60 * 1000); // 1 hora

// =====================================================
// INICIALIZAÇÃO DO SERVIDOR
// =====================================================

async function startServer() {
  try {
    // Inicializar serviços primeiro
    await initializeServices();
    
    const PORT = process.env.PORT || 3001;
    const HOST = process.env.HOST || 'localhost';
    
    server.listen(PORT, HOST, () => {
      console.log('🍕 ================================');
      console.log('🍕 PIZZARIA PASSIRA - DELIVERY API');
      console.log('🍕 ================================');
      console.log(`🚀 Servidor rodando em: http://${HOST}:${PORT}`);
      console.log(`📱 Webhook WhatsApp: http://${HOST}:${PORT}/webhook/whatsapp`);
      console.log(`📍 Rastreamento: http://${HOST}:${PORT}/rastreamento/{id}`);
      console.log(`🏍️ App Entregador: http://${HOST}:${PORT}/entregador`);
      console.log(`📄 Health Check: http://${HOST}:${PORT}/api/health`);
      console.log('🍕 ================================');
      
      // Informações do sistema
      console.log(`📊 Ambiente: ${process.env.NODE_ENV || 'development'}`);
      console.log(`💾 Banco: ${process.env.DB_TYPE || 'sqlserver'}`);
      console.log(`📡 WebSocket: Ativo na porta ${PORT}`);
      console.log(`📁 Arquivos estáticos: ./public/`);
      console.log('🍕 ================================');
    });

  } catch (error) {
    console.error('❌ Erro ao inicializar servidor:', error);
    process.exit(1);
  }
}

// =====================================================
// GRACEFUL SHUTDOWN
// =====================================================

process.on('SIGTERM', async () => {
  console.log('🔄 Recebido SIGTERM, finalizando servidor...');
  
  server.close(() => {
    console.log('✅ Servidor HTTP finalizado');
    
    // Fechar conexões do banco
    if (db && typeof db.close === 'function') {
      db.close();
      console.log('✅ Conexão do banco fechada');
    }
    
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('🔄 Recebido SIGINT, finalizando servidor...');
  
  server.close(() => {
    console.log('✅ Servidor finalizado gracefully');
    process.exit(0);
  });
});

// Tratar erros não capturados
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

// =====================================================
// FUNÇÕES UTILITÁRIAS EXPOSTAS
// =====================================================

// Função para enviar notificação manual (para testes)
app.locals.sendNotification = async (pedidoId, tipo) => {
  try {
    const pedido = await db.getPedidoById(pedidoId);
    if (!pedido) {
      throw new Error(`Pedido ${pedidoId} não encontrado`);
    }
    
    const cliente = await db.getClienteById(pedido.cliente_id);
    if (!cliente) {
      throw new Error(`Cliente do pedido ${pedidoId} não encontrado`);
    }
    
    switch (tipo) {
      case 'preparando':
        await whatsappService.enviarNotificacaoStatus(pedidoId, 'preparando');
        break;
      case 'pronto':
        await whatsappService.enviarNotificacaoStatus(pedidoId, 'pronto');
        break;
      case 'em_entrega':
        await whatsappService.enviarNotificacaoSaiuEntrega(pedidoId);
        break;
      case 'entregue':
        await whatsappService.notificarPedidoEntregue(pedido, cliente);
        break;
      default:
        throw new Error(`Tipo de notificação inválido: ${tipo}`);
    }
    
    console.log(`✅ Notificação "${tipo}" enviada para pedido ${pedidoId}`);
    return { success: true, message: `Notificação ${tipo} enviada` };
  } catch (error) {
    console.error(`❌ Erro ao enviar notificação ${tipo}:`, error);
    return { success: false, error: error.message };
  }
};

// =====================================================
// EXPORT E INICIALIZAÇÃO
// =====================================================

// Para testes
module.exports = app;

// Inicializar se não estiver sendo importado
if (require.main === module) {
  startServer();
}

// =====================================================
// FIM DO ARQUIVO server.js
// =====================================================

console.log('📄 Server.js carregado - Pizzaria Passira Sistema de Delivery v1.0');