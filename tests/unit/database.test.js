// tests/unit/database.test.js - Testes unitários da classe Database

const { Database } = require('../../Backend/database');

// Mock do mssql
jest.mock('mssql', () => ({
  connect: jest.fn(),
  ConnectionPool: jest.fn().mockImplementation(() => ({
    connect: jest.fn(),
    request: jest.fn(() => ({
      input: jest.fn().mockReturnThis(),
      query: jest.fn(),
      execute: jest.fn()
    })),
    close: jest.fn()
  })),
  TYPES: {
    Int: 'int',
    NVarChar: 'nvarchar',
    DateTime: 'datetime',
    Decimal: 'decimal',
    Bit: 'bit'
  }
}));

describe('Database Class', () => {
  let database;
  let mockPool;

  beforeEach(() => {
    jest.clearAllMocks();
    database = new Database();
    mockPool = {
      connect: jest.fn().mockResolvedValue(true),
      request: jest.fn(() => ({
        input: jest.fn().mockReturnThis(),
        query: jest.fn(),
        execute: jest.fn()
      })),
      close: jest.fn().mockResolvedValue(true)
    };
    database.pool = mockPool;
  });

  describe('Inicialização', () => {
    test('deve inicializar com configurações padrão', () => {
      expect(database.config).toBeDefined();
      expect(database.config.server).toBe(process.env.DB_HOST || 'localhost');
      expect(database.config.database).toContain('pizzaria');
    });

    test('deve conectar ao banco de dados', async () => {
      mockPool.connect.mockResolvedValue(true);
      
      await database.initialize();
      
      expect(mockPool.connect).toHaveBeenCalled();
      expect(database.connected).toBe(true);
    });

    test('deve tratar erros de conexão', async () => {
      const connectionError = new Error('Connection failed');
      mockPool.connect.mockRejectedValue(connectionError);
      
      await expect(database.initialize()).rejects.toThrow('Connection failed');
    });
  });

  describe('CRUD de Clientes', () => {
    test('deve criar cliente com dados válidos', async () => {
      const clienteData = testUtils.createTestCliente();
      const mockResult = { recordset: [{ id: 1, ...clienteData }] };
      
      mockPool.request().execute.mockResolvedValue(mockResult);
      
      const cliente = await database.createCliente(clienteData);
      
      expect(cliente).toBeValidCliente();
      expect(cliente.id).toBe(1);
      expect(cliente.nome).toBe(clienteData.nome);
      expect(mockPool.request).toHaveBeenCalled();
    });

    test('deve buscar cliente por telefone', async () => {
      const telefone = '+5582999887766';
      const mockResult = {
        recordset: [{ 
          id: 1, 
          nome: 'João Silva', 
          telefone: telefone,
          created_at: new Date()
        }]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const cliente = await database.findClienteByTelefone(telefone);
      
      expect(cliente).toBeValidCliente();
      expect(cliente.telefone).toBe(telefone);
    });

    test('deve retornar null para cliente inexistente', async () => {
      mockPool.request().query.mockResolvedValue({ recordset: [] });
      
      const cliente = await database.findClienteByTelefone('+5582999999999');
      
      expect(cliente).toBeNull();
    });

    test('deve atualizar dados do cliente', async () => {
      const clienteId = 1;
      const updateData = { nome: 'João Silva Updated' };
      const mockResult = { 
        recordset: [{ id: clienteId, ...updateData, telefone: '+5582999887766' }] 
      };
      
      mockPool.request().execute.mockResolvedValue(mockResult);
      
      const updatedCliente = await database.updateCliente(clienteId, updateData);
      
      expect(updatedCliente.nome).toBe(updateData.nome);
      expect(updatedCliente.id).toBe(clienteId);
    });
  });

  describe('CRUD de Pedidos', () => {
    test('deve criar pedido com dados válidos', async () => {
      const pedidoData = testUtils.createTestPedido();
      const mockResult = { 
        recordset: [{ 
          id: 1, 
          ...pedidoData, 
          created_at: new Date(),
          updated_at: new Date()
        }] 
      };
      
      mockPool.request().execute.mockResolvedValue(mockResult);
      
      const pedido = await database.createPedido(pedidoData);
      
      expect(pedido).toBeValidPedido();
      expect(pedido.cliente_id).toBe(pedidoData.cliente_id);
      expect(pedido.total).toBe(pedidoData.total);
    });

    test('deve buscar pedido por ID', async () => {
      const pedidoId = 1;
      const mockResult = {
        recordset: [{
          id: pedidoId,
          cliente_id: 1,
          total: 50.00,
          status: 'confirmado',
          itens: JSON.stringify([{ produto_id: 1, quantidade: 2 }]),
          created_at: new Date()
        }]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const pedido = await database.getPedidoById(pedidoId);
      
      expect(pedido).toBeValidPedido();
      expect(pedido.id).toBe(pedidoId);
    });

    test('deve atualizar status do pedido', async () => {
      const pedidoId = 1;
      const novoStatus = 'preparando';
      
      mockPool.request().execute.mockResolvedValue({ rowsAffected: [1] });
      
      const result = await database.updatePedidoStatus(pedidoId, novoStatus);
      
      expect(result).toBe(true);
      expect(mockPool.request().input).toHaveBeenCalledWith('pedidoId', expect.anything(), pedidoId);
      expect(mockPool.request().input).toHaveBeenCalledWith('status', expect.anything(), novoStatus);
    });

    test('deve buscar pedidos por cliente', async () => {
      const clienteId = 1;
      const mockResult = {
        recordset: [
          { id: 1, cliente_id: clienteId, status: 'entregue', total: 50.00, created_at: new Date() },
          { id: 2, cliente_id: clienteId, status: 'confirmado', total: 75.00, created_at: new Date() }
        ]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const pedidos = await database.getPedidosByCliente(clienteId);
      
      expect(pedidos).toHaveLength(2);
      expect(pedidos[0]).toBeValidPedido();
      expect(pedidos.every(p => p.cliente_id === clienteId)).toBe(true);
    });
  });

  describe('CRUD de Produtos', () => {
    test('deve buscar todos os produtos', async () => {
      const mockResult = {
        recordset: [
          { id: 1, nome: 'Pizza Margherita', categoria: 'pizza', preco: 25.00, disponivel: true },
          { id: 2, nome: 'Coca Cola', categoria: 'bebida', preco: 5.00, disponivel: true }
        ]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const produtos = await database.getAllProdutos();
      
      expect(produtos).toHaveLength(2);
      expect(produtos[0]).toBeValidProduct();
      expect(produtos[1]).toBeValidProduct();
    });

    test('deve buscar produto por ID', async () => {
      const produtoId = 1;
      const mockResult = {
        recordset: [{
          id: produtoId,
          nome: 'Pizza Margherita',
          categoria: 'pizza',
          preco: 25.00,
          disponivel: true
        }]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const produto = await database.getProdutoById(produtoId);
      
      expect(produto).toBeValidProduct();
      expect(produto.id).toBe(produtoId);
    });

    test('deve buscar produtos por categoria', async () => {
      const categoria = 'pizza';
      const mockResult = {
        recordset: [
          { id: 1, nome: 'Pizza Margherita', categoria: 'pizza', preco: 25.00, disponivel: true },
          { id: 2, nome: 'Pizza Calabresa', categoria: 'pizza', preco: 28.00, disponivel: true }
        ]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const produtos = await database.getProdutosByCategoria(categoria);
      
      expect(produtos).toHaveLength(2);
      expect(produtos.every(p => p.categoria === categoria)).toBe(true);
    });
  });

  describe('Rastreamento e Entregadores', () => {
    test('deve atualizar localização do entregador', async () => {
      const entregadorId = 1;
      const location = {
        latitude: -9.6498,
        longitude: -35.7089,
        accuracy: 10,
        timestamp: new Date().toISOString()
      };
      
      mockPool.request().execute.mockResolvedValue({ rowsAffected: [1] });
      
      const result = await database.updateEntregadorLocation(entregadorId, location);
      
      expect(result).toBe(true);
      expect(mockPool.request().input).toHaveBeenCalledWith('entregadorId', expect.anything(), entregadorId);
      expect(mockPool.request().input).toHaveBeenCalledWith('latitude', expect.anything(), location.latitude);
    });

    test('deve buscar localização atual do entregador', async () => {
      const entregadorId = 1;
      const mockResult = {
        recordset: [{
          entregador_id: entregadorId,
          latitude: -9.6498,
          longitude: -35.7089,
          accuracy: 10,
          timestamp: new Date()
        }]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const location = await database.getEntregadorLocation(entregadorId);
      
      expect(location).toBeDefined();
      expect(location.entregador_id).toBe(entregadorId);
      expect(typeof location.latitude).toBe('number');
      expect(typeof location.longitude).toBe('number');
    });

    test('deve buscar pedidos em entrega por entregador', async () => {
      const entregadorId = 1;
      const mockResult = {
        recordset: [
          { 
            id: 1, 
            entregador_id: entregadorId, 
            status: 'em_entrega', 
            cliente_id: 1,
            total: 50.00,
            created_at: new Date()
          }
        ]
      };
      
      mockPool.request().query.mockResolvedValue(mockResult);
      
      const pedidos = await database.getPedidosEmEntregaPorEntregador(entregadorId);
      
      expect(pedidos).toHaveLength(1);
      expect(pedidos[0].status).toBe('em_entrega');
      expect(pedidos[0].entregador_id).toBe(entregadorId);
    });
  });

  describe('Validações e Tratamento de Erros', () => {
    test('deve validar dados obrigatórios do cliente', async () => {
      const clienteInvalido = { nome: '', telefone: '' };
      
      await expect(database.createCliente(clienteInvalido))
        .rejects.toThrow();
    });

    test('deve validar formato do telefone', async () => {
      const clienteInvalido = testUtils.createTestCliente({
        telefone: '123456' // Telefone inválido
      });
      
      await expect(database.createCliente(clienteInvalido))
        .rejects.toThrow('Telefone inválido');
    });

    test('deve validar total do pedido', async () => {
      const pedidoInvalido = testUtils.createTestPedido({
        total: -10 // Total negativo
      });
      
      await expect(database.createPedido(pedidoInvalido))
        .rejects.toThrow('Total deve ser maior que zero');
    });

    test('deve tratar erro de conexão perdida', async () => {
      const connectionError = new Error('Connection lost');
      mockPool.request().query.mockRejectedValue(connectionError);
      
      await expect(database.findClienteByTelefone('+5582999887766'))
        .rejects.toThrow('Connection lost');
    });
  });

  describe('Transações', () => {
    test('deve executar transação com sucesso', async () => {
      const mockTransaction = {
        begin: jest.fn().mockResolvedValue(true),
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true),
        request: jest.fn(() => mockPool.request())
      };
      
      mockPool.transaction = jest.fn().mockReturnValue(mockTransaction);
      
      const result = await database.executeTransaction(async (transaction) => {
        return { success: true, id: 1 };
      });
      
      expect(result.success).toBe(true);
      expect(mockTransaction.begin).toHaveBeenCalled();
      expect(mockTransaction.commit).toHaveBeenCalled();
    });

    test('deve fazer rollback em caso de erro', async () => {
      const mockTransaction = {
        begin: jest.fn().mockResolvedValue(true),
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true),
        request: jest.fn(() => mockPool.request())
      };
      
      mockPool.transaction = jest.fn().mockReturnValue(mockTransaction);
      
      await expect(database.executeTransaction(async () => {
        throw new Error('Transaction error');
      })).rejects.toThrow('Transaction error');
      
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });
  });
});