// =====================================================
// services/database.js - ARQUIVO COMPLETO E FUNCIONAL
// =====================================================

const sql = require('mssql');
const mysql = require('mysql2/promise');

class Database {
  constructor() {
    this.pool = null;
    this.dbType = process.env.DB_TYPE || 'sqlserver';
    this.config = this.getConfig();
  }

  // ==================== CONFIGURAÇÃO ====================

  getConfig() {
    const baseConfig = {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      server: process.env.DB_HOST,
      database: process.env.DB_NAME,
      port: parseInt(process.env.DB_PORT) || 1433
    };

    if (this.dbType === 'sqlserver') {
      return {
        ...baseConfig,
        options: {
          encrypt: false,
          trustServerCertificate: true,
          enableArithAbort: true,
          requestTimeout: 60000,
          connectionTimeout: 60000
        },
        pool: {
          max: 20,
          min: 0,
          idleTimeoutMillis: 30000
        }
      };
    } else if (this.dbType === 'mysql') {
      return {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        charset: 'utf8mb4',
        timezone: 'local',
        acquireTimeout: 60000,
        timeout: 60000,
        reconnect: true,
        pool: {
          min: 0,
          max: 20
        }
      };
    }

    throw new Error(`Tipo de banco não suportado: ${this.dbType}`);
  }

  // ==================== CONEXÃO ====================

  async initialize() {
    try {
      console.log(`🔌 Conectando ao banco ${this.dbType}...`);

      if (this.dbType === 'sqlserver') {
        this.pool = await sql.connect(this.config);
        console.log('✅ Conectado ao SQL Server');
      } else if (this.dbType === 'mysql') {
        this.pool = mysql.createPool(this.config);
        console.log('✅ Conectado ao MySQL');
      }

      // Criar tabelas se não existirem
      await this.createTables();
      
      // Inserir dados iniciais
      await this.seedInitialData();

      console.log('✅ Database inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao conectar no banco:', error);
      throw error;
    }
  }

  async testConnection() {
    try {
      if (this.dbType === 'sqlserver') {
        await this.pool.request().query('SELECT 1');
      } else if (this.dbType === 'mysql') {
        const [rows] = await this.pool.execute('SELECT 1');
      }
      return true;
    } catch (error) {
      console.error('❌ Erro no teste de conexão:', error);
      return false;
    }
  }

  async close() {
    try {
      if (this.pool) {
        if (this.dbType === 'sqlserver') {
          await this.pool.close();
        } else if (this.dbType === 'mysql') {
          await this.pool.end();
        }
        console.log('✅ Conexão do banco fechada');
      }
    } catch (error) {
      console.error('❌ Erro ao fechar conexão:', error);
    }
  }

  // ==================== CRIAÇÃO DE TABELAS ====================

  async createTables() {
    if (this.dbType === 'sqlserver') {
      await this.createTablesSQLServer();
    } else if (this.dbType === 'mysql') {
      await this.createTablesMySQL();
    }
  }

  async createTablesSQLServer() {
    const queries = [
      // Tabela de clientes
      `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='clientes' AND xtype='U')
       CREATE TABLE clientes (
         id INT IDENTITY(1,1) PRIMARY KEY,
         nome NVARCHAR(255) NOT NULL,
         cpf NVARCHAR(14) UNIQUE NOT NULL,
         telefone NVARCHAR(20) NOT NULL,
         endereco NTEXT NOT NULL,
         created_at DATETIME2 DEFAULT GETDATE(),
         updated_at DATETIME2 DEFAULT GETDATE()
       )`,

      // Tabela de produtos
      `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='produtos' AND xtype='U')
       CREATE TABLE produtos (
         id INT IDENTITY(1,1) PRIMARY KEY,
         nome NVARCHAR(255) NOT NULL,
         categoria NVARCHAR(50) NOT NULL,
         preco DECIMAL(10,2) NOT NULL,
         ingredientes NTEXT,
         disponivel BIT DEFAULT 1,
         created_at DATETIME2 DEFAULT GETDATE()
       )`,

      // Tabela de pedidos
      `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='pedidos' AND xtype='U')
       CREATE TABLE pedidos (
         id INT IDENTITY(1,1) PRIMARY KEY,
         cliente_id INT NOT NULL,
         itens NTEXT NOT NULL,
         total DECIMAL(10,2) NOT NULL,
         endereco_entrega NTEXT NOT NULL,
         forma_pagamento NVARCHAR(50) NOT NULL,
         observacoes NTEXT,
         status NVARCHAR(50) DEFAULT 'confirmado',
         entregador_id INT,
         created_at DATETIME2 DEFAULT GETDATE(),
         updated_at DATETIME2 DEFAULT GETDATE(),
         FOREIGN KEY (cliente_id) REFERENCES clientes(id)
       )`,

      // Tabela de entregadores
      `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='entregadores' AND xtype='U')
       CREATE TABLE entregadores (
         id INT IDENTITY(1,1) PRIMARY KEY,
         nome NVARCHAR(255) NOT NULL,
         email NVARCHAR(255) UNIQUE NOT NULL,
         senha NVARCHAR(255) NOT NULL,
         telefone NVARCHAR(20) NOT NULL,
         ativo BIT DEFAULT 1,
         created_at DATETIME2 DEFAULT GETDATE()
       )`,

      // Tabela de localização dos entregadores
      `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='entregador_localizacao' AND xtype='U')
       CREATE TABLE entregador_localizacao (
         id INT IDENTITY(1,1) PRIMARY KEY,
         entregador_id INT NOT NULL,
         latitude DECIMAL(10,8) NOT NULL,
         longitude DECIMAL(11,8) NOT NULL,
         updated_at DATETIME2 DEFAULT GETDATE(),
         FOREIGN KEY (entregador_id) REFERENCES entregadores(id)
       )`,

      // Tabela de avaliações
      `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='avaliacoes' AND xtype='U')
       CREATE TABLE avaliacoes (
         id INT IDENTITY(1,1) PRIMARY KEY,
         pedido_id INT NOT NULL,
         cliente_id INT NOT NULL,
         nota INT NOT NULL CHECK (nota >= 1 AND nota <= 5),
         comentario NTEXT,
         created_at DATETIME2 DEFAULT GETDATE(),
         FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
         FOREIGN KEY (cliente_id) REFERENCES clientes(id)
       )`,

      // Tabela de estados de conversa WhatsApp
      `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='conversation_states' AND xtype='U')
       CREATE TABLE conversation_states (
         id INT IDENTITY(1,1) PRIMARY KEY,
         phone_number NVARCHAR(20) UNIQUE NOT NULL,
         state NVARCHAR(100) NOT NULL,
         cliente_id INT,
         data NTEXT,
         created_at DATETIME2 DEFAULT GETDATE(),
         updated_at DATETIME2 DEFAULT GETDATE()
       )`
    ];

    for (const query of queries) {
      await this.pool.request().query(query);
    }

    console.log('✅ Tabelas SQL Server criadas/verificadas');
  }

  async createTablesMySQL() {
    const queries = [
      `CREATE TABLE IF NOT EXISTS clientes (
         id INT AUTO_INCREMENT PRIMARY KEY,
         nome VARCHAR(255) NOT NULL,
         cpf VARCHAR(14) UNIQUE NOT NULL,
         telefone VARCHAR(20) NOT NULL,
         endereco TEXT NOT NULL,
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
       )`,

      `CREATE TABLE IF NOT EXISTS produtos (
         id INT AUTO_INCREMENT PRIMARY KEY,
         nome VARCHAR(255) NOT NULL,
         categoria VARCHAR(50) NOT NULL,
         preco DECIMAL(10,2) NOT NULL,
         ingredientes TEXT,
         disponivel BOOLEAN DEFAULT TRUE,
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
       )`,

      `CREATE TABLE IF NOT EXISTS pedidos (
         id INT AUTO_INCREMENT PRIMARY KEY,
         cliente_id INT NOT NULL,
         itens TEXT NOT NULL,
         total DECIMAL(10,2) NOT NULL,
         endereco_entrega TEXT NOT NULL,
         forma_pagamento VARCHAR(50) NOT NULL,
         observacoes TEXT,
         status VARCHAR(50) DEFAULT 'confirmado',
         entregador_id INT,
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
         FOREIGN KEY (cliente_id) REFERENCES clientes(id)
       )`,

      `CREATE TABLE IF NOT EXISTS entregadores (
         id INT AUTO_INCREMENT PRIMARY KEY,
         nome VARCHAR(255) NOT NULL,
         email VARCHAR(255) UNIQUE NOT NULL,
         senha VARCHAR(255) NOT NULL,
         telefone VARCHAR(20) NOT NULL,
         ativo BOOLEAN DEFAULT TRUE,
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
       )`,

      `CREATE TABLE IF NOT EXISTS entregador_localizacao (
         id INT AUTO_INCREMENT PRIMARY KEY,
         entregador_id INT NOT NULL,
         latitude DECIMAL(10,8) NOT NULL,
         longitude DECIMAL(11,8) NOT NULL,
         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
         FOREIGN KEY (entregador_id) REFERENCES entregadores(id)
       )`,

      `CREATE TABLE IF NOT EXISTS avaliacoes (
         id INT AUTO_INCREMENT PRIMARY KEY,
         pedido_id INT NOT NULL,
         cliente_id INT NOT NULL,
         nota INT NOT NULL CHECK (nota >= 1 AND nota <= 5),
         comentario TEXT,
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
         FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
         FOREIGN KEY (cliente_id) REFERENCES clientes(id)
       )`,

      `CREATE TABLE IF NOT EXISTS conversation_states (
         id INT AUTO_INCREMENT PRIMARY KEY,
         phone_number VARCHAR(20) UNIQUE NOT NULL,
         state VARCHAR(100) NOT NULL,
         cliente_id INT,
         data TEXT,
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
       )`
    ];

    for (const query of queries) {
      await this.pool.execute(query);
    }

    console.log('✅ Tabelas MySQL criadas/verificadas');
  }

  // ==================== DADOS INICIAIS ====================

  async seedInitialData() {
    try {
      // Verificar se já existem produtos
      let produtosCount;
      
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request().query('SELECT COUNT(*) as count FROM produtos');
        produtosCount = result.recordset[0].count;
      } else {
        const [rows] = await this.pool.execute('SELECT COUNT(*) as count FROM produtos');
        produtosCount = rows[0].count;
      }

      if (produtosCount === 0) {
        await this.insertInitialProducts();
      }

      // Criar entregador de teste se não existir
      let entregadorCount;
      
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request().query('SELECT COUNT(*) as count FROM entregadores');
        entregadorCount = result.recordset[0].count;
      } else {
        const [rows] = await this.pool.execute('SELECT COUNT(*) as count FROM entregadores');
        entregadorCount = rows[0].count;
      }

      if (entregadorCount === 0) {
        const bcrypt = require('bcrypt');
        const senhaHash = bcrypt.hashSync('123456', 10);

        if (this.dbType === 'sqlserver') {
          await this.pool.request()
            .input('nome', sql.NVarChar, 'João Silva')
            .input('email', sql.NVarChar, 'joao@pizzaria.com')
            .input('senha', sql.NVarChar, senhaHash)
            .input('telefone', sql.NVarChar, '+5581999887766')
            .query(`INSERT INTO entregadores (nome, email, senha, telefone) 
                    VALUES (@nome, @email, @senha, @telefone)`);
        } else {
          await this.pool.execute(
            'INSERT INTO entregadores (nome, email, senha, telefone) VALUES (?, ?, ?, ?)',
            ['João Silva', 'joao@pizzaria.com', senhaHash, '+5581999887766']
          );
        }

        console.log('✅ Entregador de teste criado: joao@pizzaria.com / 123456');
      }

    } catch (error) {
      console.error('❌ Erro ao inserir dados iniciais:', error);
    }
  }

  async insertInitialProducts() {
    const produtos = [
      // Pizzas Tradicionais
      { nome: 'Mussarela', categoria: 'pizza', preco: 35.00, ingredientes: '["mussarela", "orégano", "azeitona"]' },
      { nome: 'Calabresa', categoria: 'pizza', preco: 38.00, ingredientes: '["mussarela", "calabresa", "cebola", "orégano", "azeitona"]' },
      { nome: 'Portuguesa', categoria: 'pizza', preco: 42.00, ingredientes: '["mussarela", "presunto", "ovos", "cebola", "azeitona", "orégano"]' },
      { nome: 'Margherita', categoria: 'pizza', preco: 40.00, ingredientes: '["mussarela", "tomate", "manjericão", "orégano"]' },
      { nome: 'Quatro Queijos', categoria: 'pizza', preco: 45.00, ingredientes: '["mussarela", "provolone", "parmesão", "catupiry"]' },

      // Pizzas Especiais
      { nome: 'Charque', categoria: 'pizza', preco: 48.00, ingredientes: '["mussarela", "charque", "cebola", "orégano", "azeitona"]' },
      { nome: 'Carne de Sol', categoria: 'pizza', preco: 48.00, ingredientes: '["mussarela", "carne de sol", "cebola", "orégano", "azeitona"]' },
      { nome: 'Frango com Catupiry', categoria: 'pizza', preco: 42.00, ingredientes: '["mussarela", "frango desfiado", "catupiry", "orégano", "azeitona"]' },

      // Bebidas
      { nome: 'Coca Cola 1L', categoria: 'bebida', preco: 10.00, ingredientes: '[]' },
      { nome: 'Coca Cola 2L', categoria: 'bebida', preco: 15.00, ingredientes: '[]' },
      { nome: 'Guaraná 1L', categoria: 'bebida', preco: 10.00, ingredientes: '[]' },
      { nome: 'Guaraná 2L', categoria: 'bebida', preco: 15.00, ingredientes: '[]' },

      // Comida Chinesa
      { nome: 'Macarrão Chop Suey c/ Camarão', categoria: 'chinesa', preco: 25.00, ingredientes: '["macarrão", "camarão", "legumes"]' },
      { nome: 'Macarrão Chop Suey s/ Camarão', categoria: 'chinesa', preco: 20.00, ingredientes: '["macarrão", "legumes"]' },

      // Especiais
      { nome: 'Frango à Parmegiana', categoria: 'especial', preco: 20.00, ingredientes: '["frango", "molho de tomate", "queijo"]' },
      { nome: 'Batata Frita', categoria: 'petisco', preco: 13.00, ingredientes: '["batata"]' }
    ];

    for (const produto of produtos) {
      if (this.dbType === 'sqlserver') {
        await this.pool.request()
          .input('nome', sql.NVarChar, produto.nome)
          .input('categoria', sql.NVarChar, produto.categoria)
          .input('preco', sql.Decimal(10,2), produto.preco)
          .input('ingredientes', sql.NText, produto.ingredientes)
          .query('INSERT INTO produtos (nome, categoria, preco, ingredientes) VALUES (@nome, @categoria, @preco, @ingredientes)');
      } else {
        await this.pool.execute(
          'INSERT INTO produtos (nome, categoria, preco, ingredientes) VALUES (?, ?, ?, ?)',
          [produto.nome, produto.categoria, produto.preco, produto.ingredientes]
        );
      }
    }

    console.log('✅ Produtos iniciais inseridos');
  }

  // ==================== MÉTODOS DE PRODUTOS ====================

  async getCardapio() {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .query('SELECT * FROM produtos WHERE disponivel = 1 ORDER BY categoria, nome');
        
        return result.recordset;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM produtos WHERE disponivel = 1 ORDER BY categoria, nome'
        );
        return rows;
      }
    } catch (error) {
      console.error('Erro ao buscar cardápio:', error);
      return [];
    }
  }

  async getProdutoById(id) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('id', sql.Int, id)
          .query('SELECT * FROM produtos WHERE id = @id AND disponivel = 1');
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM produtos WHERE id = ? AND disponivel = 1',
          [id]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar produto por ID:', error);
      return null;
    }
  }

  // ==================== MÉTODOS DE CLIENTE ====================

  async findClienteByPhone(telefone) {
    try {
      // Limpar telefone (remover espaços, hífen, parênteses)
      const cleanPhone = telefone.replace(/[\s\-\(\)\+whatsapp:]/g, '');
      
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('telefone', sql.NVarChar, `%${cleanPhone.slice(-8)}%`) // últimos 8 dígitos
          .query(`SELECT * FROM clientes 
                  WHERE REPLACE(REPLACE(REPLACE(REPLACE(telefone, ' ', ''), '-', ''), '(', ''), ')', '') LIKE @telefone`);
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          `SELECT * FROM clientes 
           WHERE REPLACE(REPLACE(REPLACE(REPLACE(telefone, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?`,
          [`%${cleanPhone.slice(-8)}%`]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar cliente por telefone:', error);
      return null;
    }
  }

  async findClienteByCPF(cpf) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('cpf', sql.NVarChar, cpf)
          .query('SELECT * FROM clientes WHERE cpf = @cpf');
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM clientes WHERE cpf = ?',
          [cpf]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar cliente por CPF:', error);
      return null;
    }
  }

  async getClienteById(id) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('id', sql.Int, id)
          .query('SELECT * FROM clientes WHERE id = @id');
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM clientes WHERE id = ?',
          [id]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar cliente por ID:', error);
      return null;
    }
  }

  async createCliente(data) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('nome', sql.NVarChar, data.nome)
          .input('cpf', sql.NVarChar, data.cpf)
          .input('telefone', sql.NVarChar, data.telefone)
          .input('endereco', sql.NText, data.endereco)
          .query(`INSERT INTO clientes (nome, cpf, telefone, endereco) 
                  OUTPUT INSERTED.* 
                  VALUES (@nome, @cpf, @telefone, @endereco)`);
        
        return result.recordset[0];
      } else {
        const [result] = await this.pool.execute(
          'INSERT INTO clientes (nome, cpf, telefone, endereco) VALUES (?, ?, ?, ?)',
          [data.nome, data.cpf, data.telefone, data.endereco]
        );

        const [cliente] = await this.pool.execute(
          'SELECT * FROM clientes WHERE id = ?',
          [result.insertId]
        );

        return cliente[0];
      }
    } catch (error) {
      console.error('Erro ao criar cliente:', error);
      throw error;
    }
  }

  // ==================== MÉTODOS DE PEDIDOS ====================

  async createPedido(data) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('cliente_id', sql.Int, data.cliente_id)
          .input('itens', sql.NText, data.itens)
          .input('total', sql.Decimal(10,2), data.total)
          .input('endereco_entrega', sql.NText, data.endereco_entrega)
          .input('forma_pagamento', sql.NVarChar, data.forma_pagamento)
          .input('observacoes', sql.NText, data.observacoes || null)
          .input('status', sql.NVarChar, data.status || 'confirmado')
          .query(`INSERT INTO pedidos (cliente_id, itens, total, endereco_entrega, forma_pagamento, observacoes, status, created_at, updated_at) 
                  OUTPUT INSERTED.* 
                  VALUES (@cliente_id, @itens, @total, @endereco_entrega, @forma_pagamento, @observacoes, @status, GETDATE(), GETDATE())`);
        
        console.log(`✅ Pedido criado com ID: ${result.recordset[0].id}`);
        return result.recordset[0];
      } else {
        const [result] = await this.pool.execute(
          `INSERT INTO pedidos (cliente_id, itens, total, endereco_entrega, forma_pagamento, observacoes, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            data.cliente_id,
            data.itens,
            data.total,
            data.endereco_entrega,
            data.forma_pagamento,
            data.observacoes || null,
            data.status || 'confirmado'
          ]
        );

        // Buscar o pedido criado
        const [pedido] = await this.pool.execute(
          'SELECT * FROM pedidos WHERE id = ?',
          [result.insertId]
        );

        console.log(`✅ Pedido criado com ID: ${result.insertId}`);
        return pedido[0];
      }
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      throw error;
    }
  }

  async getPedidoById(id) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('id', sql.Int, id)
          .query('SELECT * FROM pedidos WHERE id = @id');
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM pedidos WHERE id = ?',
          [id]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar pedido por ID:', error);
      return null;
    }
  }

  async getPedidosByCliente(clienteId) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('cliente_id', sql.Int, clienteId)
          .query('SELECT * FROM pedidos WHERE cliente_id = @cliente_id ORDER BY created_at DESC');
        
        return result.recordset;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM pedidos WHERE cliente_id = ? ORDER BY created_at DESC',
          [clienteId]
        );
        return rows;
      }
    } catch (error) {
      console.error('Erro ao buscar pedidos do cliente:', error);
      return [];
    }
  }

  async getUltimoPedidoEntregue(clienteId) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('cliente_id', sql.Int, clienteId)
          .query(`SELECT TOP 1 * FROM pedidos 
                  WHERE cliente_id = @cliente_id 
                  AND status = 'entregue' 
                  ORDER BY created_at DESC`);
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          `SELECT * FROM pedidos 
           WHERE cliente_id = ? 
           AND status = 'entregue' 
           ORDER BY created_at DESC 
           LIMIT 1`,
          [clienteId]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar último pedido entregue:', error);
      return null;
    }
  }

  async createPedidoFromTemplate(templatePedido, clienteId, novoEndereco = null) {
    try {
      const endereco = novoEndereco || templatePedido.endereco_entrega;
      
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('cliente_id', sql.Int, clienteId)
          .input('itens', sql.NText, templatePedido.itens)
          .input('total', sql.Decimal(10,2), templatePedido.total)
          .input('endereco_entrega', sql.NText, endereco)
          .input('forma_pagamento', sql.NVarChar, templatePedido.forma_pagamento)
          .input('observacoes', sql.NText, 'Repetição do último pedido')
          .query(`INSERT INTO pedidos (cliente_id, itens, total, endereco_entrega, forma_pagamento, observacoes, status, created_at, updated_at) 
                  OUTPUT INSERTED.* 
                  VALUES (@cliente_id, @itens, @total, @endereco_entrega, @forma_pagamento, @observacoes, 'confirmado', GETDATE(), GETDATE())`);
        
        console.log(`✅ Pedido repetido criado com ID: ${result.recordset[0].id}`);
        return result.recordset[0];
      } else {
        const [result] = await this.pool.execute(
          `INSERT INTO pedidos (cliente_id, itens, total, endereco_entrega, forma_pagamento, observacoes, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [clienteId, templatePedido.itens, templatePedido.total, endereco, templatePedido.forma_pagamento, 'Repetição do último pedido', 'confirmado']
        );

        const [pedido] = await this.pool.execute(
          'SELECT * FROM pedidos WHERE id = ?',
          [result.insertId]
        );

        console.log(`✅ Pedido repetido criado com ID: ${result.insertId}`);
        return pedido[0];
      }
    } catch (error) {
      console.error('Erro ao criar pedido template:', error);
      throw error;
    }
  }

  async updatePedidoStatus(pedidoId, status, entregadorId = null) {
    try {
      if (this.dbType === 'sqlserver') {
        let query = 'UPDATE pedidos SET status = @status, updated_at = GETDATE()';
        let params = [
          { name: 'id', type: sql.Int, value: pedidoId },
          { name: 'status', type: sql.NVarChar, value: status }
        ];

        if (entregadorId) {
          query += ', entregador_id = @entregador_id';
          params.push({ name: 'entregador_id', type: sql.Int, value: entregadorId });
        }

        query += ' WHERE id = @id';

        const request = this.pool.request();
        params.forEach(param => {
          request.input(param.name, param.type, param.value);
        });

        await request.query(query);
      } else {
        let query = 'UPDATE pedidos SET status = ?, updated_at = CURRENT_TIMESTAMP';
        let params = [status];

        if (entregadorId) {
          query += ', entregador_id = ?';
          params.push(entregadorId);
        }

        query += ' WHERE id = ?';
        params.push(pedidoId);

        await this.pool.execute(query, params);
      }

      console.log(`✅ Status do pedido ${pedidoId} atualizado para: ${status}`);
      return true;
    } catch (error) {
      console.error('Erro ao atualizar status do pedido:', error);
      throw error;
    }
  }

  // ==================== MÉTODOS DE RASTREAMENTO ====================

  async getEntregadorLocation(entregadorId) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('entregador_id', sql.Int, entregadorId)
          .query(`SELECT TOP 1 * FROM entregador_localizacao 
                  WHERE entregador_id = @entregador_id 
                  ORDER BY updated_at DESC`);
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM entregador_localizacao WHERE entregador_id = ? ORDER BY updated_at DESC LIMIT 1',
          [entregadorId]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar localização do entregador:', error);
      return null;
    }
  }

  async updateEntregadorLocation(entregadorId, location) {
    try {
      if (this.dbType === 'sqlserver') {
        // Inserir nova localização no histórico
        await this.pool.request()
          .input('entregador_id', sql.Int, entregadorId)
          .input('latitude', sql.Decimal(10,8), location.latitude)
          .input('longitude', sql.Decimal(11,8), location.longitude)
          .query(`INSERT INTO entregador_localizacao (entregador_id, latitude, longitude, updated_at) 
                  VALUES (@entregador_id, @latitude, @longitude, GETDATE())`);

        // Limpar localizações antigas (manter apenas últimas 100)
        await this.pool.request()
          .input('entregador_id', sql.Int, entregadorId)
          .query(`DELETE FROM entregador_localizacao 
                  WHERE entregador_id = @entregador_id 
                  AND id NOT IN (
                    SELECT TOP 100 id FROM entregador_localizacao 
                    WHERE entregador_id = @entregador_id 
                    ORDER BY updated_at DESC
                  )`);
      } else {
        // MySQL
        await this.pool.execute(
          'INSERT INTO entregador_localizacao (entregador_id, latitude, longitude) VALUES (?, ?, ?)',
          [entregadorId, location.latitude, location.longitude]
        );

        // Cleanup - manter apenas últimas 100
        await this.pool.execute(
          `DELETE FROM entregador_localizacao 
           WHERE entregador_id = ? 
           AND id NOT IN (
             SELECT id FROM (
               SELECT id FROM entregador_localizacao 
               WHERE entregador_id = ? 
               ORDER BY updated_at DESC 
               LIMIT 100
             ) as keep_records
           )`,
          [entregadorId, entregadorId]
        );
      }

      console.log(`📍 Localização atualizada para entregador ${entregadorId}`);
      return true;

    } catch (error) {
      console.error('Erro ao atualizar localização:', error);
      throw error;
    }
  }

  async getPedidosEmEntregaPorEntregador(entregadorId) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('entregador_id', sql.Int, entregadorId)
          .query(`SELECT p.*, c.nome as cliente_nome, c.telefone as cliente_telefone
                  FROM pedidos p
                  JOIN clientes c ON p.cliente_id = c.id
                  WHERE p.entregador_id = @entregador_id 
                  AND p.status IN ('pronto', 'em_entrega')
                  ORDER BY p.updated_at DESC`);
        
        return result.recordset;
      } else {
        const [rows] = await this.pool.execute(
          `SELECT p.*, c.nome as cliente_nome, c.telefone as cliente_telefone
           FROM pedidos p
           JOIN clientes c ON p.cliente_id = c.id
           WHERE p.entregador_id = ? 
           AND p.status IN ('pronto', 'em_entrega')
           ORDER BY p.updated_at DESC`,
          [entregadorId]
        );
        return rows;
      }
    } catch (error) {
      console.error('Erro ao buscar pedidos em entrega:', error);
      return [];
    }
  }

  async findEntregadorById(id) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('id', sql.Int, id)
          .query('SELECT id, nome, email, telefone, ativo FROM entregadores WHERE id = @id');
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT id, nome, email, telefone, ativo FROM entregadores WHERE id = ?',
          [id]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar entregador por ID:', error);
      return null;
    }
  }

  async findEntregadorByEmail(email) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('email', sql.NVarChar, email)
          .query('SELECT * FROM entregadores WHERE email = @email AND ativo = 1');
        
        return result.recordset[0] || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM entregadores WHERE email = ? AND ativo = 1',
          [email]
        );
        return rows[0] || null;
      }
    } catch (error) {
      console.error('Erro ao buscar entregador por email:', error);
      return null;
    }
  }

  async getHistoricoLocalizacao(entregadorId, dataInicio = null) {
    try {
      if (this.dbType === 'sqlserver') {
        let query = `SELECT latitude, longitude, updated_at 
                     FROM entregador_localizacao 
                     WHERE entregador_id = @entregador_id`;
        
        if (dataInicio) {
          query += ` AND updated_at >= @data_inicio`;
        }
        
        query += ` ORDER BY updated_at DESC`;
        
        const request = this.pool.request()
          .input('entregador_id', sql.Int, entregadorId);
        
        if (dataInicio) {
          request.input('data_inicio', sql.DateTime2, dataInicio);
        }
        
        const result = await request.query(query);
        return result.recordset;
      } else {
        let query = `SELECT latitude, longitude, updated_at 
                     FROM entregador_localizacao 
                     WHERE entregador_id = ?`;
        let params = [entregadorId];
        
        if (dataInicio) {
          query += ` AND updated_at >= ?`;
          params.push(dataInicio);
        }
        
        query += ` ORDER BY updated_at DESC`;
        
        const [rows] = await this.pool.execute(query, params);
        return rows;
      }
      
    } catch (error) {
      console.error('Erro ao buscar histórico de localização:', error);
      return [];
    }
  }

  // ==================== MÉTODOS DE WHATSAPP ====================

  async saveConversationState(phoneNumber, state, clienteId = null, data = null) {
    try {
      if (this.dbType === 'sqlserver') {
        // Verificar se já existe
        const existing = await this.pool.request()
          .input('phone_number', sql.NVarChar, phoneNumber)
          .query('SELECT id FROM conversation_states WHERE phone_number = @phone_number');

        if (existing.recordset.length > 0) {
          // Atualizar existente
          await this.pool.request()
            .input('phone_number', sql.NVarChar, phoneNumber)
            .input('state', sql.NVarChar, state)
            .input('cliente_id', sql.Int, clienteId)
            .input('data', sql.NText, data ? JSON.stringify(data) : null)
            .query(`UPDATE conversation_states 
                    SET state = @state, cliente_id = @cliente_id, data = @data, updated_at = GETDATE()
                    WHERE phone_number = @phone_number`);
        } else {
          // Criar novo
          await this.pool.request()
            .input('phone_number', sql.NVarChar, phoneNumber)
            .input('state', sql.NVarChar, state)
            .input('cliente_id', sql.Int, clienteId)
            .input('data', sql.NText, data ? JSON.stringify(data) : null)
            .query(`INSERT INTO conversation_states (phone_number, state, cliente_id, data, created_at, updated_at)
                    VALUES (@phone_number, @state, @cliente_id, @data, GETDATE(), GETDATE())`);
        }
      } else {
        // MySQL - usando ON DUPLICATE KEY UPDATE
        await this.pool.execute(
          `INSERT INTO conversation_states (phone_number, state, cliente_id, data) 
           VALUES (?, ?, ?, ?) 
           ON DUPLICATE KEY UPDATE 
           state = VALUES(state), 
           cliente_id = VALUES(cliente_id), 
           data = VALUES(data), 
           updated_at = CURRENT_TIMESTAMP`,
          [phoneNumber, state, clienteId, data ? JSON.stringify(data) : null]
        );
      }

      return true;
    } catch (error) {
      console.error('Erro ao salvar estado da conversa:', error);
      throw error;
    }
  }

  async getConversationState(phoneNumber) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('phone_number', sql.NVarChar, phoneNumber)
          .query('SELECT * FROM conversation_states WHERE phone_number = @phone_number');
        
        const state = result.recordset[0];
        if (state && state.data) {
          state.data = JSON.parse(state.data);
        }
        
        return state || null;
      } else {
        const [rows] = await this.pool.execute(
          'SELECT * FROM conversation_states WHERE phone_number = ?',
          [phoneNumber]
        );
        
        const state = rows[0];
        if (state && state.data) {
          state.data = JSON.parse(state.data);
        }
        
        return state || null;
      }
    } catch (error) {
      console.error('Erro ao buscar estado da conversa:', error);
      return null;
    }
  }

  // ==================== MÉTODOS DE ESTATÍSTICAS ====================

  async getEstatisticasEntregador(entregadorId) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('entregador_id', sql.Int, entregadorId)
          .query(`SELECT 
                    COUNT(*) as total_entregas,
                    COUNT(CASE WHEN status = 'entregue' THEN 1 END) as entregas_concluidas,
                    AVG(DATEDIFF(minute, created_at, updated_at)) as tempo_medio_entrega
                  FROM pedidos 
                  WHERE entregador_id = @entregador_id
                  AND created_at >= DATEADD(day, -30, GETDATE())`);
        
        return result.recordset[0] || { total_entregas: 0, entregas_concluidas: 0, tempo_medio_entrega: 0 };
      } else {
        const [rows] = await this.pool.execute(
          `SELECT 
             COUNT(*) as total_entregas,
             COUNT(CASE WHEN status = 'entregue' THEN 1 END) as entregas_concluidas,
             AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) as tempo_medio_entrega
           FROM pedidos 
           WHERE entregador_id = ?
           AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`,
          [entregadorId]
        );
        
        return rows[0] || { total_entregas: 0, entregas_concluidas: 0, tempo_medio_entrega: 0 };
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas do entregador:', error);
      return { total_entregas: 0, entregas_concluidas: 0, tempo_medio_entrega: 0 };
    }
  }

  async getPedidosPorStatus() {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .query(`SELECT 
                    status,
                    COUNT(*) as quantidade,
                    AVG(total) as ticket_medio
                  FROM pedidos 
                  WHERE created_at >= CAST(GETDATE() AS DATE)
                  GROUP BY status`);
        
        return result.recordset;
      } else {
        const [rows] = await this.pool.execute(
          `SELECT 
             status,
             COUNT(*) as quantidade,
             AVG(total) as ticket_medio
           FROM pedidos 
           WHERE DATE(created_at) = CURDATE()
           GROUP BY status`
        );
        
        return rows;
      }
    } catch (error) {
      console.error('Erro ao buscar pedidos por status:', error);
      return [];
    }
  }

  // ==================== MÉTODOS DE LIMPEZA ====================

  async cleanupOldData() {
    try {
      if (this.dbType === 'sqlserver') {
        // Remover estados de conversa antigos (30 dias)
        await this.pool.request()
          .query(`DELETE FROM conversation_states 
                  WHERE updated_at < DATEADD(day, -30, GETDATE())`);

        // Remover localizações antigas (7 dias) mantendo apenas as mais recentes
        await this.pool.request()
          .query(`DELETE FROM entregador_localizacao 
                  WHERE updated_at < DATEADD(day, -7, GETDATE())
                  AND id NOT IN (
                    SELECT TOP 10 id FROM entregador_localizacao 
                    ORDER BY updated_at DESC
                  )`);
      } else {
        // MySQL
        await this.pool.execute(
          `DELETE FROM conversation_states 
           WHERE updated_at < DATE_SUB(NOW(), INTERVAL 30 DAY)`
        );

        await this.pool.execute(
          `DELETE FROM entregador_localizacao 
           WHERE updated_at < DATE_SUB(NOW(), INTERVAL 7 DAY)
           AND id NOT IN (
             SELECT id FROM (
               SELECT id FROM entregador_localizacao 
               ORDER BY updated_at DESC 
               LIMIT 10
             ) as keep_records
           )`
        );
      }

      console.log('✅ Cleanup de dados antigos realizado');
    } catch (error) {
      console.error('Erro no cleanup:', error);
    }
  }

  // ==================== MÉTODOS UTILITÁRIOS ====================

  async getClienteEnderecos(clienteId) {
    try {
      if (this.dbType === 'sqlserver') {
        const result = await this.pool.request()
          .input('cliente_id', sql.Int, clienteId)
          .query('SELECT endereco FROM clientes WHERE id = @cliente_id');
        
        if (result.recordset[0]) {
          return [JSON.parse(result.recordset[0].endereco)];
        }
        
        return [];
      } else {
        const [rows] = await this.pool.execute(
          'SELECT endereco FROM clientes WHERE id = ?',
          [clienteId]
        );
        
        if (rows[0]) {
          return [JSON.parse(rows[0].endereco)];
        }
        
        return [];
      }
    } catch (error) {
      console.error('Erro ao buscar endereços do cliente:', error);
      return [];
    }
  }
}

// ==================== CLASSE MYSQL ESPECIALIZADA ====================

class DatabaseMySQL extends Database {
  constructor() {
    super();
    this.dbType = 'mysql';
  }

  // Esta classe herda todos os métodos da classe Database
  // Os métodos já são compatíveis com MySQL através das condicionais
}

// ==================== EXPORT ====================

module.exports = { 
  Database, 
  DatabaseMySQL 
};

// ==================== FIM DO ARQUIVO ====================
console.log('📄 database.js carregado com sucesso - Versão completa funcional');