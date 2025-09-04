// tests/e2e/pedido-completo.test.js - Teste E2E do fluxo completo de pedido

const request = require('supertest');
const WebSocket = require('ws');
const { Database } = require('../../Backend/database');

describe('E2E: Fluxo Completo de Pedido', () => {
  let app;
  let server;
  let database;
  let wsClient;
  
  beforeAll(async () => {
    // Configurar ambiente de teste E2E
    process.env.NODE_ENV = 'test';
    
    // Importar app após configurar ambiente
    app = require('../../Backend/server');
    
    // Configurar banco de teste
    database = new Database(global.dbConfig.test);
    await database.initialize();
    await database.clearTestData();
    await database.seedTestProducts();
    
    // Iniciar servidor
    server = app.listen(0);
    const port = server.address().port;
    
    // Configurar cliente WebSocket
    wsClient = new WebSocket(`ws://localhost:${port}/ws/tracking`);
    await new Promise((resolve) => {
      wsClient.on('open', resolve);
    });
  });

  afterAll(async () => {
    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      wsClient.close();
    }
    if (server) {
      server.close();
    }
    if (database) {
      await database.clearTestData();
      await database.close();
    }
  });

  describe('Cenário: Cliente faz pedido via WhatsApp e acompanha entrega', () => {
    let cliente;
    let pedido;
    let entregador;
    let wsMessages = [];

    beforeAll(async () => {
      // Configurar listener para mensagens WebSocket
      wsClient.on('message', (data) => {
        wsMessages.push(JSON.parse(data.toString()));
      });
    });

    test('1. Cliente envia primeira mensagem no WhatsApp', async () => {
      const webhookData = {
        From: 'whatsapp:+5582987654321',
        Body: 'oi',
        ProfileName: 'Maria Silva'
      };

      const response = await request(app)
        .post('/webhook/whatsapp')
        .send(webhookData)
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Verificar se cliente foi criado automaticamente
      cliente = await database.findClienteByTelefone('+5582987654321');
      expect(cliente).toBeDefined();
      expect(cliente.nome).toBe('Maria Silva');
    });

    test('2. Cliente solicita cardápio', async () => {
      const webhookData = {
        From: `whatsapp:${cliente.telefone}`,
        Body: 'cardapio',
        ProfileName: cliente.nome
      };

      const response = await request(app)
        .post('/webhook/whatsapp')
        .send(webhookData)
        .expect(200);

      expect(response.body.success).toBe(true);
      // Em produção, aqui seria enviado o cardápio via Twilio
    });

    test('3. Cliente faz cadastro completo via web', async () => {
      const dadosCompletos = {
        nome: 'Maria Silva Santos',
        cpf: testUtils.generateCPF(),
        telefone: cliente.telefone,
        endereco: {
          cep: '57000-000',
          endereco: 'Rua das Flores, 123',
          bairro: 'Ponta Verde',
          cidade: 'Maceió',
          uf: 'AL',
          complemento: 'Apt 101'
        }
      };

      const response = await request(app)
        .put(`/api/clientes/${cliente.id}`)
        .send(dadosCompletos)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.cliente.nome).toBe(dadosCompletos.nome);
    });

    test('4. Cliente faz login e cria pedido', async () => {
      // Login
      const loginResponse = await request(app)
        .post('/api/clientes/login')
        .send({ telefone: cliente.telefone })
        .expect(200);

      const authToken = loginResponse.body.token;
      expect(authToken).toBeDefined();

      // Criar pedido
      const pedidoData = {
        itens: [
          { produto_id: 1, quantidade: 2 }, // 2 Pizza Margherita
          { produto_id: 3, quantidade: 1 }  // 1 Coca Cola
        ],
        endereco_entrega: {
          rua: 'Rua das Flores, 123',
          bairro: 'Ponta Verde',
          cidade: 'Maceió',
          cep: '57000-000',
          complemento: 'Apt 101'
        },
        forma_pagamento: 'dinheiro',
        troco_para: 100.00,
        observacoes: 'Pizza sem cebola, por favor'
      };

      const pedidoResponse = await request(app)
        .post('/api/pedidos')
        .set('Authorization', `Bearer ${authToken}`)
        .send(pedidoData)
        .expect(201);

      pedido = pedidoResponse.body.pedido;
      expect(pedido).toBeValidPedido();
      expect(pedido.link_rastreamento).toBeDefined();
      expect(pedido.total).toBeGreaterThan(0);
    });

    test('5. Cliente acessa link de rastreamento', async () => {
      const response = await request(app)
        .get(`/api/rastreamento/${pedido.id}`)
        .expect(200);

      expect(response.body.pedido.id).toBe(pedido.id);
      expect(response.body.pedido.status).toBe('confirmado');
      expect(response.body.timeline).toBeInstanceOf(Array);
      expect(response.body.timeline).toHaveLength(1); // Apenas "confirmado"
    });

    test('6. Estabelecimento atualiza status para "preparando"', async () => {
      await database.updatePedidoStatus(pedido.id, 'preparando');

      const response = await request(app)
        .get(`/api/rastreamento/${pedido.id}`)
        .expect(200);

      expect(response.body.pedido.status).toBe('preparando');
      expect(response.body.timeline).toHaveLength(2); // confirmado + preparando
    });

    test('7. Estabelecimento atualiza status para "pronto"', async () => {
      await database.updatePedidoStatus(pedido.id, 'pronto');

      const response = await request(app)
        .get(`/api/rastreamento/${pedido.id}`)
        .expect(200);

      expect(response.body.pedido.status).toBe('pronto');
      expect(response.body.timeline).toHaveLength(3);
    });

    test('8. Entregador faz login e aceita o pedido', async () => {
      // Criar entregador de teste
      entregador = await database.createEntregador({
        nome: 'João Entregador',
        telefone: '+5582999123456',
        veiculo: 'Moto Honda CG 160'
      });

      // Simular login do entregador
      const loginResponse = await request(app)
        .post('/api/entregadores/login')
        .send({ telefone: entregador.telefone })
        .expect(200);

      const entregadorToken = loginResponse.body.token;

      // Aceitar pedido
      await request(app)
        .post(`/api/pedidos/${pedido.id}/aceitar`)
        .set('Authorization', `Bearer ${entregadorToken}`)
        .expect(200);

      // Verificar se status foi atualizado
      const statusResponse = await request(app)
        .get(`/api/rastreamento/${pedido.id}`)
        .expect(200);

      expect(statusResponse.body.pedido.status).toBe('em_entrega');
      expect(statusResponse.body.entregador).toBeDefined();
    });

    test('9. Cliente se conecta ao WebSocket para rastreamento em tempo real', async () => {
      // Enviar mensagem para começar rastreamento
      wsClient.send(JSON.stringify({
        type: 'track_order',
        pedido_id: pedido.id
      }));

      await testUtils.delay(100); // Aguardar processamento
      
      // Verificar se recebeu confirmação
      const trackingMessage = wsMessages.find(msg => 
        msg.type === 'tracking_started' && msg.pedido_id === pedido.id
      );
      expect(trackingMessage).toBeDefined();
    });

    test('10. Entregador compartilha localização em tempo real', async () => {
      const entregadorToken = await generateEntregadorToken(entregador.id);
      
      // Simular atualizações de localização do entregador
      const locations = [
        { latitude: -9.6498, longitude: -35.7089 }, // Pizzaria Passira
        { latitude: -9.6510, longitude: -35.7100 }, // Saindo da pizzaria
        { latitude: -9.6530, longitude: -35.7120 }, // No caminho
        { latitude: -9.6550, longitude: -35.7140 }, // Chegando ao destino
      ];

      for (const [index, location] of locations.entries()) {
        await request(app)
          .post('/api/rastreamento/entregador/location')
          .set('Authorization', `Bearer ${entregadorToken}`)
          .send({
            ...location,
            accuracy: 10,
            timestamp: new Date().toISOString()
          })
          .expect(200);

        await testUtils.delay(500); // Simular movimento real

        // Verificar se cliente recebeu atualização via WebSocket
        const locationUpdate = wsMessages.find(msg => 
          msg.type === 'location_update' && 
          msg.entregador.latitude === location.latitude
        );
        expect(locationUpdate).toBeDefined();
      }
    });

    test('11. Entregador marca pedido como entregue', async () => {
      const entregadorToken = await generateEntregadorToken(entregador.id);
      
      await request(app)
        .post(`/api/rastreamento/entregador/status/${pedido.id}`)
        .set('Authorization', `Bearer ${entregadorToken}`)
        .send({ status: 'entregue' })
        .expect(200);

      // Verificar status final
      const response = await request(app)
        .get(`/api/rastreamento/${pedido.id}`)
        .expect(200);

      expect(response.body.pedido.status).toBe('entregue');
      expect(response.body.timeline).toHaveLength(5); // Todos os status
    });

    test('12. Cliente recebe notificação de entrega concluída', async () => {
      await testUtils.delay(200);
      
      // Verificar se recebeu notificação via WebSocket
      const deliveredMessage = wsMessages.find(msg => 
        msg.type === 'order_delivered' && msg.pedido_id === pedido.id
      );
      expect(deliveredMessage).toBeDefined();
    });

    test('13. Verificar histórico completo do pedido', async () => {
      const response = await request(app)
        .get(`/api/rastreamento/${pedido.id}/historico`)
        .expect(200);

      expect(response.body.historico).toBeInstanceOf(Array);
      expect(response.body.historico.length).toBeGreaterThan(0);
      
      // Verificar se todos os status estão no histórico
      const statusList = response.body.historico.map(h => h.status);
      expect(statusList).toContain('confirmado');
      expect(statusList).toContain('preparando');
      expect(statusList).toContain('pronto');
      expect(statusList).toContain('em_entrega');
      expect(statusList).toContain('entregue');
    });

    test('14. Verificar métricas do pedido', async () => {
      const response = await request(app)
        .get(`/api/pedidos/${pedido.id}/metricas`)
        .expect(200);

      expect(response.body.metricas).toBeDefined();
      expect(response.body.metricas.tempo_total).toBeGreaterThan(0);
      expect(response.body.metricas.tempo_preparo).toBeGreaterThan(0);
      expect(response.body.metricas.tempo_entrega).toBeGreaterThan(0);
    });
  });

  describe('Cenário: Tratamento de Erros e Edge Cases', () => {
    test('Cliente tenta rastrear pedido inexistente', async () => {
      await request(app)
        .get('/api/rastreamento/999999')
        .expect(404);
    });

    test('Entregador tenta atualizar localização sem autenticação', async () => {
      await request(app)
        .post('/api/rastreamento/entregador/location')
        .send({ latitude: -9.6498, longitude: -35.7089 })
        .expect(401);
    });

    test('WebSocket recebe dados inválidos', async () => {
      wsClient.send('dados inválidos');
      
      await testUtils.delay(100);
      
      // Não deve crashar o servidor
      const healthResponse = await request(app)
        .get('/api/health')
        .expect(200);
    });

    test('Rate limiting do webhook WhatsApp', async () => {
      const requests = Array(35).fill().map((_, i) =>
        request(app)
          .post('/webhook/whatsapp')
          .send({
            From: `whatsapp:+55829999${i.toString().padStart(4, '0')}`,
            Body: 'teste',
            ProfileName: `Teste ${i}`
          })
      );

      const responses = await Promise.allSettled(requests);
      const rateLimited = responses.filter(r => 
        r.status === 'fulfilled' && r.value.status === 429
      );
      
      expect(rateLimited.length).toBeGreaterThan(0);
    });
  });

  describe('Cenário: Performance e Carga', () => {
    test('Múltiplos clientes rastreando simultaneamente', async () => {
      const numClients = 10;
      const wsClients = [];
      
      // Criar múltiplos clientes WebSocket
      for (let i = 0; i < numClients; i++) {
        const ws = new WebSocket(`ws://localhost:${server.address().port}/ws/tracking`);
        wsClients.push(ws);
        
        await new Promise(resolve => {
          ws.on('open', resolve);
        });
        
        // Cada cliente rastreia um pedido diferente
        ws.send(JSON.stringify({
          type: 'track_order',
          pedido_id: i + 1
        }));
      }

      await testUtils.delay(1000);
      
      // Verificar se servidor continua responsivo
      const healthResponse = await request(app)
        .get('/api/health')
        .expect(200);

      // Fechar conexões
      wsClients.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      });
    });

    test('Criação de muitos pedidos simultâneos', async () => {
      const numPedidos = 20;
      const cliente = await database.createCliente(testUtils.createTestCliente());
      const token = generateTestToken({ id: cliente.id, type: 'cliente' });
      
      const requests = Array(numPedidos).fill().map(() =>
        request(app)
          .post('/api/pedidos')
          .set('Authorization', `Bearer ${token}`)
          .send({
            itens: [{ produto_id: 1, quantidade: 1 }],
            endereco_entrega: { rua: 'Rua Teste' },
            forma_pagamento: 'pix'
          })
      );

      const startTime = Date.now();
      const responses = await Promise.all(requests);
      const endTime = Date.now();
      
      const successfulRequests = responses.filter(r => r.status === 201);
      expect(successfulRequests.length).toBe(numPedidos);
      
      // Verificar tempo de resposta (deve ser menor que 5 segundos para 20 pedidos)
      expect(endTime - startTime).toBeLessThan(5000);
    });
  });
});

// Helper para gerar token de entregador
async function generateEntregadorToken(entregadorId) {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { id: entregadorId, type: 'entregador' },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
}

function generateTestToken(payload) {
  const jwt = require('jsonwebtoken');
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
}