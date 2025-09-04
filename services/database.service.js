// src/backend/services/database.service.js - Serviço de banco de dados

const sql = require('mssql');
const config = require('../config/database.config');
const logger = require('../utils/logger');
const { validateTelefone, validateCPF } = require('../utils/validator');

class DatabaseService {
  constructor() {
    this.pool = null;
    this.connected = false;
    this.config = config.database;
  }

  /**
   * Inicializar conexão com banco de dados
   */
  async initialize() {
    try {
      logger.info('Conectando ao banco de dados...', {
        server: this.config.server,
        database: this.config.database,
        port: this.config.port
      });

      this.pool = new sql.ConnectionPool(this.config);
      await this.pool.connect();

      this.connected = true;
      logger.info('Conexão com banco de dados estabelecida com sucesso');

      // Verificar e criar tabelas se necessário
      await this.createTablesIfNotExists();
      
      return true;
    } catch (error) {
      logger.error('Erro ao conectar com banco de dados:', error);
      throw error;
    }
  }

  /**
   * Fechar conexão com banco
   */
  async close() {
    if (this.pool) {
      await this.pool.close();
      this.connected = false;
      logger.info('Conexão com banco de dados fechada');
    }
  }

  /**
   * Criar tabelas se não existirem
   */
  async createTablesIfNotExists() {
    const tables = [
      {
        name: 'clientes',
        sql: `
          CREATE TABLE clientes (
            id INT IDENTITY(1,1) PRIMARY KEY,
            nome NVARCHAR(100) NOT NULL,
            cpf NVARCHAR(14) UNIQUE,
            telefone NVARCHAR(20) NOT NULL UNIQUE,
            endereco NTEXT,
            password NVARCHAR(255),
            ativo BIT DEFAULT 1,
            created_at DATETIME2 DEFAULT GETDATE(),
            updated_at DATETIME2 DEFAULT GETDATE(),
            last_login DATETIME2
          )
        `
      },
      {
        name: 'produtos',
        sql: `
          CREATE TABLE produtos (
            id INT IDENTITY(1,1) PRIMARY KEY,
            nome NVARCHAR(100) NOT NULL,
            categoria NVARCHAR(50) NOT NULL,
            preco DECIMAL(10,2) NOT NULL,
            descricao NTEXT,
            imagem_url NVARCHAR(255),
            disponivel BIT DEFAULT 1,
            created_at DATETIME2 DEFAULT GETDATE(),
            updated_at DATETIME2 DEFAULT GETDATE()
          )
        `
      },
      {
        name: 'entregadores',
        sql: `
          CREATE TABLE entregadores (
            id INT IDENTITY(1,1) PRIMARY KEY,
            nome NVARCHAR(100) NOT NULL,
            telefone NVARCHAR(20) NOT NULL UNIQUE,
            email NVARCHAR(100),
            veiculo NVARCHAR(100),
            cnh NVARCHAR(20),
            password NVARCHAR(255) NOT NULL,
            status NVARCHAR(20) DEFAULT 'offline',
            ativo BIT DEFAULT 1,
            created_at DATETIME2 DEFAULT GETDATE(),
            updated_at DATETIME2 DEFAULT GETDATE()
          )
        `
      },
      {
        name: 'pedidos',
        sql: `
          CREATE TABLE pedidos (
            id INT IDENTITY(1,1) PRIMARY KEY,
            cliente_id INT NOT NULL,
            itens NTEXT NOT NULL,
            total DECIMAL(10,2) NOT NULL,
            status NVARCHAR(20) DEFAULT 'confirmado',
            endereco_entrega NTEXT NOT NULL,
            forma_pagamento NVARCHAR(20) NOT NULL,
            observacoes NTEXT,
            entregador_id INT,
            created_at DATETIME2 DEFAULT GETDATE(),
            updated_at DATETIME2 DEFAULT GETDATE(),
            delivered_at DATETIME2,
            
            FOREIGN KEY (cliente_id) REFERENCES clientes(id),
            FOREIGN KEY (entregador_id) REFERENCES entregadores(id)
          )
        `
      },
      {
        name: 'entregador_locations',
        sql: `
          CREATE TABLE entregador_locations (
            id INT IDENTITY(1,1) PRIMARY KEY,
            entregador_id INT NOT NULL,
            latitude DECIMAL(10,8) NOT NULL,
            longitude DECIMAL(11,8) NOT NULL,
            accuracy INT,
            timestamp DATETIME2 DEFAULT GETDATE(),
            
            FOREIGN KEY (entregador_id) REFERENCES entregadores(id)
          )
        `
      },
      {
        name: 'pedido_status_history',
        sql: `
          CREATE TABLE pedido_status_history (
            id INT IDENTITY(1,1) PRIMARY KEY,
            pedido_id INT NOT NULL,
            status NVARCHAR(20) NOT NULL,
            timestamp DATETIME2 DEFAULT GETDATE(),
            observacao NTEXT,
            
            FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
          )
        `
      }
    ];

    for (const table of tables) {
      try {
        // Verificar se tabela existe
        const checkQuery = `
          SELECT COUNT(*) as count 
          FROM INFORMATION_SCHEMA.TABLES 
          WHERE TABLE_NAME = '${table.name}'
        `;
        
        const result = await this.pool.request().query(checkQuery);
        
        if (result.recordset[0].count === 0) {
          await this.pool.request().query(table.sql);
          logger.info(`Tabela '${table.name}' criada`);
        }
      } catch (error) {
        logger.error(`Erro ao criar tabela '${table.name}':`, error);
      }
    }

    // Semear dados iniciais
    await this.seedInitialData();
  }

  /**
   * Popular dados iniciais
   */
  async seedInitialData() {
    try {
      // Verificar se já existem produtos
      const produtosCount = await this.pool.request()
        .query('SELECT COUNT(*) as count FROM produtos');

      if (produtosCount.recordset[0].count === 0) {
        await this.seedProdutos();
        logger.info('Dados iniciais de produtos inseridos');
      }

    } catch (error) {
      logger.error('Erro ao popular dados iniciais:', error);
    }
  }

  /**
   * Popular produtos iniciais
   */
  async seedProdutos() {
    const produtos = [
      // Pizzas
      { nome: 'Pizza Margherita', categoria: 'pizza', preco: 25.00, descricao: 'Molho de tomate, mussarela, manjericão' },
      { nome: 'Pizza Calabresa', categoria: 'pizza', preco: 28.00, descricao: 'Molho de tomate, mussarela, calabresa, cebola' },
      { nome: 'Pizza Portuguesa', categoria: 'pizza', preco: 32.00, descricao: 'Molho de tomate, mussarela, presunto, ovos, cebola, azeitona' },
      { nome: 'Pizza Frango com Catupiry', categoria: 'pizza', preco: 30.00, descricao: 'Molho de tomate, mussarela, frango desfiado, catupiry' },
      
      // Bebidas
      { nome: 'Coca Cola 350ml', categoria: 'bebida', preco: 5.00, descricao: 'Refrigerante Coca Cola lata 350ml' },
      { nome: 'Guaraná Antarctica 350ml', categoria: 'bebida', preco: 5.00, descricao: 'Refrigerante Guaraná lata 350ml' },
      { nome: 'Água 500ml', categoria: 'bebida', preco: 3.00, descricao: 'Água mineral sem gás 500ml' },
      { nome: 'Suco de Laranja 300ml', categoria: 'bebida', preco: 6.00, descricao: 'Suco natural de laranja 300ml' },
      
      // Promoções
      { nome: 'Combo Família', categoria: 'promocao', preco: 45.00, descricao: 'Pizza Grande + 2 Refrigerantes + 1 Sobremesa' },
      { nome: 'Pizza do Dia', categoria: 'promocao', preco: 20.00, descricao: 'Pizza especial com desconto do dia' }
    ];

    for (const produto of produtos) {
      await this.pool.request()
        .input('nome', sql.NVarChar, produto.nome)
        .input('categoria', sql.NVarChar, produto.categoria)
        .input('preco', sql.Decimal(10,2), produto.preco)
        .input('descricao', sql.NText, produto.descricao)
        .query(`
          INSERT INTO produtos (nome, categoria, preco, descricao, disponivel)
          VALUES (@nome, @categoria, @preco, @descricao, 1)
        `);
    }
  }

  // ==================== CLIENTES ====================

  /**
   * Criar cliente
   */
  async createCliente(clienteData) {
    const { nome, cpf, telefone, endereco, password } = clienteData;

    // Validações
    if (!nome || !telefone) {
      throw new Error('Nome e telefone são obrigatórios');
    }

    if (!validateTelefone(telefone)) {
      throw new Error('Telefone inválido');
    }

    if (cpf && !validateCPF(cpf)) {
      throw new Error('CPF inválido');
    }

    try {
      const result = await this.pool.request()
        .input('nome', sql.NVarChar, nome)
        .input('cpf', sql.NVarChar, cpf)
        .input('telefone', sql.NVarChar, telefone)
        .input('endereco', sql.NText, endereco)
        .input('password', sql.NVarChar, password)
        .query(`
          INSERT INTO clientes (nome, cpf, telefone, endereco, password)
          OUTPUT inserted.*
          VALUES (@nome, @cpf, @telefone, @endereco, @password)
        `);

      return result.recordset[0];
    } catch (error) {
      logger.error('Erro ao criar cliente:', error);
      throw error;
    }
  }

  /**
   * Buscar cliente por telefone
   */
  async findClienteByTelefone(telefone) {
    try {
      const result = await this.pool.request()
        .input('telefone', sql.NVarChar, telefone)
        .query('SELECT * FROM clientes WHERE telefone = @telefone');

      return result.recordset[0] || null;
    } catch (error) {
      logger.error('Erro ao buscar cliente por telefone:', error);
      throw error;
    }
  }

  /**
   * Buscar cliente por CPF
   */
  async findClienteByCPF(cpf) {
    try {
      const result = await this.pool.request()
        .input('cpf', sql.NVarChar, cpf)
        .query('SELECT * FROM clientes WHERE cpf = @cpf');

      return result.recordset[0] || null;
    } catch (error) {
      logger.error('Erro ao buscar cliente por CPF:', error);
      throw error;
    }
  }

  /**
   * Buscar cliente por ID
   */
  async getClienteById(id) {
    try {
      const result = await this.pool.request()
        .input('id', sql.Int, id)
        .query('SELECT * FROM clientes WHERE id = @id');

      return result.recordset[0] || null;
    } catch (error) {
      logger.error('Erro ao buscar cliente por ID:', error);
      throw error;
    }
  }

  /**
   * Atualizar último login do cliente
   */
  async updateClienteLastLogin(clienteId) {
    try {
      await this.pool.request()
        .input('id', sql.Int, clienteId)
        .query('UPDATE clientes SET last_login = GETDATE() WHERE id = @id');
    } catch (error) {
      logger.error('Erro ao atualizar último login:', error);
      throw error;
    }
  }

  // ==================== PRODUTOS ====================

  /**
   * Buscar todos os produtos
   */
  async getAllProdutos() {
    try {
      const result = await this.pool.request()
        .query('SELECT * FROM produtos ORDER BY categoria, nome');

      return result.recordset;
    } catch (error) {
      logger.error('Erro ao buscar produtos:', error);
      throw error;
    }
  }

  /**
   * Buscar produtos por categoria
   */
  async getProdutosByCategoria(categoria) {
    try {
      const result = await this.pool.request()
        .input('categoria', sql.NVarChar, categoria)
        .query('SELECT * FROM produtos WHERE categoria = @categoria ORDER BY nome');

      return result.recordset;
    } catch (error) {
      logger.error('Erro ao buscar produtos por categoria:', error);
      throw error;
    }
  }

  /**
   * Buscar produto por ID
   */
  async getProdutoById(id) {
    try {
      const result = await this.pool.request()
        .input('id', sql.Int, id)
        .query('SELECT * FROM produtos WHERE id = @id');

      return result.recordset[0] || null;
    } catch (error) {
      logger.error('Erro ao buscar produto por ID:', error);
      throw error;
    }
  }

  /**
   * Buscar produtos por nome
   */
  async buscarProdutos(termo) {
    try {
      const result = await this.pool.request()
        .input('termo', sql.NVarChar, `%${termo}%`)
        .query(`
          SELECT * FROM produtos 
          WHERE nome LIKE @termo OR descricao LIKE @termo
          ORDER BY nome
        `);

      return result.recordset;
    } catch (error) {
      logger.error('Erro ao buscar produtos:', error);
      throw error;
    }
  }

  // ==================== PEDIDOS ====================

  /**
   * Criar pedido
   */
  async createPedido(pedidoData) {
    const { cliente_id, itens, total, endereco_entrega, forma_pagamento, observacoes } = pedidoData;

    if (!cliente_id || !itens || !total || total <= 0) {
      throw new Error('Dados do pedido inválidos');
    }

    try {
      const result = await this.pool.request()
        .input('cliente_id', sql.Int, cliente_id)
        .input('itens', sql.NText, itens)
        .input('total', sql.Decimal(10,2), total)
        .input('endereco_entrega', sql.NText, endereco_entrega)
        .input('forma_pagamento', sql.NVarChar, forma_pagamento)
        .input('observacoes', sql.NText, observacoes)
        .query(`
          INSERT INTO pedidos (cliente_id, itens, total, endereco_entrega, forma_pagamento, observacoes)
          OUTPUT inserted.*
          VALUES (@cliente_id, @itens, @total, @endereco_entrega, @forma_pagamento, @observacoes)
        `);

      const pedido = result.recordset[0];

      // Adicionar ao histórico de status
      await this.addPedidoStatusHistory(pedido.id, 'confirmado', 'Pedido criado');

      return pedido;
    } catch (error) {
      logger.error('Erro ao criar pedido:', error);
      throw error;
    }
  }

  /**
   * Buscar pedido por ID
   */
  async getPedidoById(id) {
    try {
      const result = await this.pool.request()
        .input('id', sql.Int, id)
        .query('SELECT * FROM pedidos WHERE id = @id');

      return result.recordset[0] || null;
    } catch (error) {
      logger.error('Erro ao buscar pedido por ID:', error);
      throw error;
    }
  }

  /**
   * Buscar pedidos por cliente
   */
  async getPedidosByCliente(clienteId) {
    try {
      const result = await this.pool.request()
        .input('cliente_id', sql.Int, clienteId)
        .query(`
          SELECT * FROM pedidos 
          WHERE cliente_id = @cliente_id 
          ORDER BY created_at DESC
        `);

      return result.recordset;
    } catch (error) {
      logger.error('Erro ao buscar pedidos por cliente:', error);
      throw error;
    }
  }

  /**
   * Atualizar status do pedido
   */
  async updatePedidoStatus(pedidoId, novoStatus) {
    try {
      await this.pool.request()
        .input('id', sql.Int, pedidoId)
        .input('status', sql.NVarChar, novoStatus)
        .query(`
          UPDATE pedidos 
          SET status = @status, updated_at = GETDATE()
          ${novoStatus === 'entregue' ? ', delivered_at = GETDATE()' : ''}
          WHERE id = @id
        `);

      // Adicionar ao histórico
      await this.addPedidoStatusHistory(pedidoId, novoStatus);

      return true;
    } catch (error) {
      logger.error('Erro ao atualizar status do pedido:', error);
      throw error;
    }
  }

  /**
   * Adicionar histórico de status do pedido
   */
  async addPedidoStatusHistory(pedidoId, status, observacao = null) {
    try {
      await this.pool.request()
        .input('pedido_id', sql.Int, pedidoId)
        .input('status', sql.NVarChar, status)
        .input('observacao', sql.NText, observacao)
        .query(`
          INSERT INTO pedido_status_history (pedido_id, status, observacao)
          VALUES (@pedido_id, @status, @observacao)
        `);
    } catch (error) {
      logger.error('Erro ao adicionar histórico de status:', error);
      // Não fazer throw aqui para não quebrar o fluxo principal
    }
  }

  /**
   * Buscar histórico de status do pedido
   */
  async getPedidoStatusHistory(pedidoId) {
    try {
      const result = await this.pool.request()
        .input('pedido_id', sql.Int, pedidoId)
        .query(`
          SELECT * FROM pedido_status_history 
          WHERE pedido_id = @pedido_id 
          ORDER BY timestamp ASC
        `);

      return result.recordset;
    } catch (error) {
      logger.error('Erro ao buscar histórico de status:', error);
      return [];
    }
  }

  // ==================== ENTREGADORES ====================

  /**
   * Criar entregador
   */
  async createEntregador(entregadorData) {
    const { nome, telefone, email, veiculo, cnh, password } = entregadorData;

    try {
      const result = await this.pool.request()
        .input('nome', sql.NVarChar, nome)
        .input('telefone', sql.NVarChar, telefone)
        .input('email', sql.NVarChar, email)
        .input('veiculo', sql.NVarChar, veiculo)
        .input('cnh', sql.NVarChar, cnh)
        .input('password', sql.NVarChar, password)
        .query(`
          INSERT INTO entregadores (nome, telefone, email, veiculo, cnh, password)
          OUTPUT inserted.*
          VALUES (@nome, @telefone, @email, @veiculo, @cnh, @password)
        `);

      return result.recordset[0];
    } catch (error) {
      logger.error('Erro ao criar entregador:', error);
      throw error;
    }
  }

  /**
   * Buscar entregador por telefone
   */
  async findEntregadorByTelefone(telefone) {
    try {
      const result = await this.pool.request()
        .input('telefone', sql.NVarChar, telefone)
        .query('SELECT * FROM entregadores WHERE telefone = @telefone');

      return result.recordset[0] || null;
    } catch (error) {
      logger.error('Erro ao buscar entregador por telefone:', error);
      throw error;
    }
  }

  /**
   * Atualizar status do entregador
   */
  async updateEntregadorStatus(entregadorId, status) {
    try {
      await this.pool.request()
        .input('id', sql.Int, entregadorId)
        .input('status', sql.NVarChar, status)
        .query('UPDATE entregadores SET status = @status WHERE id = @id');

      return true;
    } catch (error) {
      logger.error('Erro ao atualizar status do entregador:', error);
      throw error;
    }
  }

  /**
   * Atualizar localização do entregador
   */
  async updateEntregadorLocation(entregadorId, locationData) {
    const { latitude, longitude, accuracy, timestamp } = locationData;

    try {
      await this.pool.request()
        .input('entregador_id', sql.Int, entregadorId)
        .input('latitude', sql.Decimal(10,8), latitude)
        .input('longitude', sql.Decimal(11,8), longitude)
        .input('accuracy', sql.Int, accuracy)
        .input('timestamp', sql.DateTime2, timestamp ? new Date(timestamp) : new Date())
        .query(`
          INSERT INTO entregador_locations (entregador_id, latitude, longitude, accuracy, timestamp)
          VALUES (@entregador_id, @latitude, @longitude, @accuracy, @timestamp)
        `);

      return true;
    } catch (error) {
      logger.error('Erro ao atualizar localização do entregador:', error);
      throw error;
    }
  }

  /**
   * Buscar localização atual do entregador
   */
  async getEntregadorLocation(entregadorId) {
    try {
      const result = await this.pool.request()
        .input('entregador_id', sql.Int, entregadorId)
        .query(`
          SELECT TOP 1 * FROM entregador_locations 
          WHERE entregador_id = @entregador_id 
          ORDER BY timestamp DESC
        `);

      return result.recordset[0] || null;
    } catch (error) {
      logger.error('Erro ao buscar localização do entregador:', error);
      throw error;
    }
  }

  /**
   * Buscar pedidos em entrega por entregador
   */
  async getPedidosEmEntregaPorEntregador(entregadorId) {
    try {
      const result = await this.pool.request()
        .input('entregador_id', sql.Int, entregadorId)
        .query(`
          SELECT * FROM pedidos 
          WHERE entregador_id = @entregador_id AND status = 'em_entrega'
          ORDER BY created_at
        `);

      return result.recordset;
    } catch (error) {
      logger.error('Erro ao buscar pedidos em entrega:', error);
      throw error;
    }
  }

  // ==================== UTILITÁRIOS ====================

  /**
   * Executar transação
   */
  async executeTransaction(callback) {
    const transaction = new sql.Transaction(this.pool);
    
    try {
      await transaction.begin();
      const result = await callback(transaction);
      await transaction.commit();
      return result;
    } catch (error) {
      await transaction.rollback();
      logger.error('Erro na transação:', error);
      throw error;
    }
  }

  /**
   * Limpar dados de teste (apenas em ambiente de teste)
   */
  async clearTestData() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('clearTestData só pode ser executado em ambiente de teste');
    }

    try {
      await this.pool.request().query(`
        DELETE FROM entregador_locations;
        DELETE FROM pedido_status_history;
        DELETE FROM pedidos;
        DELETE FROM entregadores;
        DELETE FROM clientes;
      `);
    } catch (error) {
      logger.error('Erro ao limpar dados de teste:', error);
      throw error;
    }
  }

  /**
   * Obter estatísticas do banco
   */
  async getStats() {
    try {
      const [clientes, pedidos, produtos, entregadores] = await Promise.all([
        this.pool.request().query('SELECT COUNT(*) as total FROM clientes'),
        this.pool.request().query('SELECT COUNT(*) as total FROM pedidos'),
        this.pool.request().query('SELECT COUNT(*) as total FROM produtos'),
        this.pool.request().query('SELECT COUNT(*) as total FROM entregadores')
      ]);

      return {
        clientes: clientes.recordset[0].total,
        pedidos: pedidos.recordset[0].total,
        produtos: produtos.recordset[0].total,
        entregadores: entregadores.recordset[0].total,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Erro ao obter estatísticas:', error);
      throw error;
    }
  }
}

module.exports = DatabaseService;