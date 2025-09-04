// tests/integration/api.test.js - Testes de integração da API

const request = require('supertest');
const { Database } = require('../../Backend/database');

// Importar app sem inicializar servidor
const app = require('../../Backend/server');

describe('API Integration Tests', () => {
  let server;
  let database;
  let testCliente;
  let authToken;

  beforeAll(async () => {
    // Configurar banco de teste
    database = new Database(global.dbConfig.test);
    await database.initialize();
    
    // Limpar dados de teste
    await database.clearTestData();
    
    // Iniciar servidor de teste
    server = app.listen(0); // Porta aleatória
  });

  afterAll(async () => {
    if (server) {
      server.close();
    }
    if (database) {
      await database.clearTestData();
      await database.close();
    }
  });

  beforeEach(async () => {
    // Criar cliente de teste
    testCliente = await database.createCliente(testUtils.createTestCliente());
    
    // Gerar token de autenticação
    authToken = generateTestToken({ id: testCliente.id, type: 'cliente' });
  });

  afterEach(async () => {
    // Limpar dados após cada teste
    await database.clearTestData();
  });

  describe('Endpoints de Clientes', () => {
    describe('POST /api/clientes/cadastro', () => {
      test('deve cadastrar cliente com dados válidos', async () => {
        const novoCliente = testUtils.createTestCliente({
          telefone: testUtils.generateBrazilianPhone()
        });

        const response = await request(app)
          .post('/api/clientes/cadastro')
          .send(novoCliente)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.cliente).toBeValidCliente();
        expect(response.body.cliente.nome).toBe(novoCliente.nome);
        expect(response.body.token).toBeDefined();
      });

      test('deve rejeitar cliente com telefone duplicado', async () => {
        const clienteDuplicado = testUtils.createTestCliente({
          telefone: testCliente.telefone
        });

        await request(app)
          .post('/api/clientes/cadastro')
          .send(clienteDuplicado)
          .expect(409);
      });

      test('deve rejeitar dados inválidos', async () => {
        const clienteInvalido = {
          nome: '', // Nome vazio
          telefone: '123' // Telefone inválido
        };

        const response = await request(app)
          .post('/api/clientes/cadastro')
          .send(clienteInvalido)
          .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.errors).toBeDefined();
      });
    });

    describe('POST /api/clientes/login', () => {
      test('deve fazer login com telefone válido', async () => {
        const response = await request(app)
          .post('/api/clientes/login')
          .send({ telefone: testCliente.telefone })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.cliente).toBeValidCliente();
        expect(response.body.token).toBeDefined();
      });

      test('deve rejeitar telefone inexistente', async () => {
        await request(app)
          .post('/api/clientes/login')
          .send({ telefone: '+5582999999999' })
          .expect(404);
      });
    });
  });

  describe('Endpoints de Cardápio', () => {
    beforeEach(async () => {
      // Semear produtos de teste
      await database.seedTestProducts();
    });

    describe('GET /api/cardapio', () => {
      test('deve retornar cardápio completo', async () => {
        const response = await request(app)
          .get('/api/cardapio')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.cardapio).toBeDefined();
        expect(response.body.cardapio.pizzas).toBeInstanceOf(Array);
        expect(response.body.cardapio.bebidas).toBeInstanceOf(Array);
        expect(response.body.cardapio.promocoes).toBeInstanceOf(Array);
      });

      test('deve retornar apenas produtos disponíveis', async () => {
        const response = await request(app)
          .get('/api/cardapio')
          .expect(200);

        const todosProdutos = [
          ...response.body.cardapio.pizzas,
          ...response.body.cardapio.bebidas,
          ...response.body.cardapio.especiais
        ];

        expect(todosProdutos.every(p => p.disponivel === true)).toBe(true);
      });
    });

    describe('GET /api/cardapio/categoria/:categoria', () => {
      test('deve retornar produtos da categoria especificada', async () => {
        const response = await request(app)
          .get('/api/cardapio/categoria/pizza')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.produtos).toBeInstanceOf(Array);
        expect(response.body.produtos.every(p => p.categoria === 'pizza')).toBe(true);
      });

      test('deve retornar array vazio para categoria inexistente', async () => {
        const response = await request(app)
          .get('/api/cardapio/categoria/inexistente')
          .expect(200);

        expect(response.body.produtos).toHaveLength(0);
      });
    });
  });

  describe('Endpoints de Pedidos', () => {
    beforeEach(async () => {
      await database.seedTestProducts();
    });

    describe('POST /api/pedidos', () => {
      test('deve criar pedido com dados válidos', async () => {
        const pedidoData = {
          itens: [
            { produto_id: 1, quantidade: 2 }
          ],
          endereco_entrega: {
            rua: 'Rua Teste, 123',
            bairro: 'Centro',
            cidade: 'Maceió',
            cep: '57000-000'
          },
          forma_pagamento: 'dinheiro',
          observacoes: 'Sem cebola'
        };

        const response = await request(app)
          .post('/api/pedidos')
          .set('Authorization', `Bearer ${authToken}`)
          .send(pedidoData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.pedido).toBeValidPedido();
        expect(response.body.pedido.link_rastreamento).toBeDefined();
        expect(response.body.pedido.total).toBeGreaterThan(0);
      });

      test('deve calcular total corretamente', async () => {
        // Buscar preço real do produto
        const produto = await database.getProdutoById(1);
        const quantidade = 2;
        const taxaEntrega = 2.00;
        const totalEsperado = (produto.preco * quantidade) + taxaEntrega;

        const pedidoData = {
          itens: [{ produto_id: 1, quantidade: quantidade }],
          endereco_entrega: {
            rua: 'Rua Teste, 123',
            bairro: 'Centro',
            cidade: 'Maceió'
          },
          forma_pagamento: 'pix'
        };

        const response = await request(app)
          .post('/api/pedidos')
          .set('Authorization', `Bearer ${authToken}`)
          .send(pedidoData)
          .expect(201);

        expect(response.body.pedido.total).toBe(totalEsperado);
      });

      test('deve rejeitar pedido sem autorização', async () => {
        const pedidoData = testUtils.createTestPedido();

        await request(app)
          .post('/api/pedidos')
          .send(pedidoData)
          .expect(401);
      });

      test('deve rejeitar produto inexistente', async () => {
        const pedidoData = {
          itens: [{ produto_id: 999, quantidade: 1 }],
          endereco_entrega: { rua: 'Teste' },
          forma_pagamento: 'dinheiro'
        };

        await request(app)
          .post('/api/pedidos')
          .set('Authorization', `Bearer ${authToken}`)
          .send(pedidoData)
          .expect(400);
      });
    });

    describe('GET /api/pedidos', () => {
      test('deve retornar pedidos do cliente autenticado', async () => {
        // Criar alguns pedidos
        const pedido1 = await database.createPedido({
          ...testUtils.createTestPedido(),
          cliente_id: testCliente.id
        });
        const pedido2 = await database.createPedido({
          ...testUtils.createTestPedido(),
          cliente_id: testCliente.id
        });

        const response = await request(app)
          .get('/api/pedidos')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.pedidos).toHaveLength(2);
        expect(response.body.pedidos.every(p => p.cliente_id === testCliente.id)).toBe(true);
      });

      test('deve retornar array vazio para cliente sem pedidos', async () => {
        const response = await request(app)
          .get('/api/pedidos')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.pedidos).toHaveLength(0);
      });
    });
  });

  describe('Endpoints de Rastreamento', () => {
    let testPedido;

    beforeEach(async () => {
      await database.seedTestProducts();
      testPedido = await database.createPedido({
        ...testUtils.createTestPedido(),
        cliente_id: testCliente.id
      });
    });

    describe('GET /api/rastreamento/:pedidoId', () => {
      test('deve retornar dados de rastreamento do pedido', async () => {
        const response = await request(app)
          .get(`/api/rastreamento/${testPedido.id}`)
          .expect(200);

        expect(response.body.pedido).toBeDefined();
        expect(response.body.pedido.id).toBe(testPedido.id);
        expect(response.body.pedido.status).toBeDefined();
        expect(response.body.timeline).toBeInstanceOf(Array);
      });

      test('deve retornar 404 para pedido inexistente', async () => {
        await request(app)
          .get('/api/rastreamento/999999')
          .expect(404);
      });

      test('deve incluir dados do entregador quando em entrega', async () => {
        // Atualizar pedido para status "em_entrega"
        await database.updatePedidoStatus(testPedido.id, 'em_entrega');
        
        const response = await request(app)
          .get(`/api/rastreamento/${testPedido.id}`)
          .expect(200);

        if (response.body.entregador) {
          expect(response.body.entregador.latitude).toBeDefined();
          expect(response.body.entregador.longitude).toBeDefined();
          expect(response.body.estimativa_chegada).toBeDefined();
        }
      });
    });
  });

  describe('Webhook WhatsApp', () => {
    describe('POST /webhook/whatsapp', () => {
      test('deve processar mensagem de cliente novo', async () => {
        const webhookData = {
          From: 'whatsapp:+5582999887733',
          Body: 'oi',
          ProfileName: 'João Teste'
        };

        const response = await request(app)
          .post('/webhook/whatsapp')
          .send(webhookData)
          .expect(200);

        // Verificar se cliente foi criado
        const cliente = await database.findClienteByTelefone('+5582999887733');
        expect(cliente).toBeDefined();
        expect(cliente.nome).toBe('João Teste');
      });

      test('deve processar mensagem de cliente existente', async () => {
        const webhookData = {
          From: `whatsapp:${testCliente.telefone}`,
          Body: 'cardapio',
          ProfileName: testCliente.nome
        };

        const response = await request(app)
          .post('/webhook/whatsapp')
          .send(webhookData)
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('deve rejeitar webhook sem dados obrigatórios', async () => {
        await request(app)
          .post('/webhook/whatsapp')
          .send({})
          .expect(400);
      });
    });
  });

  describe('Rate Limiting', () => {
    test('deve aplicar rate limiting em endpoints sensíveis', async () => {
      const requests = Array(10).fill().map((_, i) =>
        request(app).post('/api/clientes/cadastro').send(testUtils.createTestCliente({
          telefone: testUtils.generateBrazilianPhone()
        }))
      );

      const responses = await Promise.all(requests);
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });

  describe('Validação de Dados', () => {
    test('deve validar formato de telefone brasileiro', async () => {
      const clienteInvalido = testUtils.createTestCliente({
        telefone: '123456789' // Formato inválido
      });

      const response = await request(app)
        .post('/api/clientes/cadastro')
        .send(clienteInvalido)
        .expect(400);

      expect(response.body.errors).toContain('Telefone deve estar no formato brasileiro');
    });

    test('deve validar formato de CEP', async () => {
      const pedidoData = {
        itens: [{ produto_id: 1, quantidade: 1 }],
        endereco_entrega: {
          rua: 'Rua Teste',
          cep: '123' // CEP inválido
        },
        forma_pagamento: 'dinheiro'
      };

      await request(app)
        .post('/api/pedidos')
        .set('Authorization', `Bearer ${authToken}`)
        .send(pedidoData)
        .expect(400);
    });
  });

  describe('Headers de Segurança', () => {
    test('deve incluir headers de segurança', async () => {
      const response = await request(app)
        .get('/api/cardapio')
        .expect(200);

      expect(response.headers['x-frame-options']).toBeDefined();
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-xss-protection']).toBeDefined();
    });
  });
});

// Helper para gerar token de teste
function generateTestToken(payload) {
  const jwt = require('jsonwebtoken');
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
}