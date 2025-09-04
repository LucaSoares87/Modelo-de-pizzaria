// src/backend/models/Pedido.model.js - Model do Pedido

const { PEDIDO_STATUS, FORMAS_PAGAMENTO, isValidStatusTransition } = require('../../shared/constants/status.constants');

class Pedido {
  constructor(data = {}) {
    this.id = data.id || null;
    this.cliente_id = data.cliente_id || null;
    this.itens = this.parseItens(data.itens);
    this.total = parseFloat(data.total) || 0;
    this.status = data.status || PEDIDO_STATUS.CONFIRMADO;
    this.endereco_entrega = this.parseEndereco(data.endereco_entrega);
    this.forma_pagamento = data.forma_pagamento || FORMAS_PAGAMENTO.DINHEIRO;
    this.observacoes = data.observacoes || null;
    this.entregador_id = data.entregador_id || null;
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
    this.delivered_at = data.delivered_at || null;
    
    // Dados calculados
    this.subtotal = this.calculateSubtotal();
    this.taxa_entrega = this.calculateTaxaEntrega();
    this.quantidade_itens = this.itens ? this.itens.length : 0;
    this.tempo_preparo = this.calculateTempoPreparo();
  }

  /**
   * Parsear itens do pedido (JSON ou array)
   */
  parseItens(itens) {
    if (!itens) return [];
    
    if (typeof itens === 'string') {
      try {
        return JSON.parse(itens);
      } catch {
        return [];
      }
    }
    
    return Array.isArray(itens) ? itens : [];
  }

  /**
   * Parsear endereço de entrega (JSON ou objeto)
   */
  parseEndereco(endereco) {
    if (!endereco) return null;
    
    if (typeof endereco === 'string') {
      try {
        return JSON.parse(endereco);
      } catch {
        return null;
      }
    }
    
    return endereco;
  }

  /**
   * Calcular subtotal dos itens
   */
  calculateSubtotal() {
    if (!this.itens || this.itens.length === 0) return 0;
    
    return this.itens.reduce((subtotal, item) => {
      const preco = parseFloat(item.preco || item.subtotal || 0);
      const quantidade = parseInt(item.quantidade || 1);
      return subtotal + (preco * quantidade);
    }, 0);
  }

  /**
   * Calcular taxa de entrega
   */
  calculateTaxaEntrega() {
    // Taxa padrão de R$ 2,00
    const taxaPadrao = 2.00;
    
    // Se total já inclui taxa, calcular diferença
    if (this.total > this.subtotal) {
      return this.total - this.subtotal;
    }
    
    return taxaPadrao;
  }

  /**
   * Calcular tempo de preparo estimado
   */
  calculateTempoPreparo() {
    if (!this.itens || this.itens.length === 0) return 30; // 30 min padrão
    
    // Base de 20 minutos + 5 minutos por item
    const tempoBase = 20;
    const tempoPorItem = 5;
    
    return Math.min(tempoBase + (this.itens.length * tempoPorItem), 60); // Máximo 60 min
  }

  /**
   * Validar dados do pedido
   */
  validate() {
    const errors = [];

    // Cliente obrigatório
    if (!this.cliente_id) {
      errors.push('Cliente é obrigatório');
    }

    // Itens obrigatórios
    if (!this.itens || this.itens.length === 0) {
      errors.push('Pedido deve ter pelo menos um item');
    }

    // Validar itens individualmente
    if (this.itens) {
      this.itens.forEach((item, index) => {
        if (!item.produto_id && !item.nome) {
          errors.push(`Item ${index + 1}: produto é obrigatório`);
        }
        
        if (!item.quantidade || item.quantidade <= 0) {
          errors.push(`Item ${index + 1}: quantidade deve ser maior que zero`);
        }
        
        if (!item.preco && !item.subtotal) {
          errors.push(`Item ${index + 1}: preço é obrigatório`);
        }
      });
    }

    // Total deve ser maior que zero
    if (this.total <= 0) {
      errors.push('Total deve ser maior que zero');
    }

    // Status válido
    if (!Object.values(PEDIDO_STATUS).includes(this.status)) {
      errors.push('Status do pedido inválido');
    }

    // Forma de pagamento válida
    if (!Object.values(FORMAS_PAGAMENTO).includes(this.forma_pagamento)) {
      errors.push('Forma de pagamento inválida');
    }

    // Endereço de entrega obrigatório
    if (!this.endereco_entrega) {
      errors.push('Endereço de entrega é obrigatório');
    } else {
      const enderecoErrors = this.validateEnderecoEntrega(this.endereco_entrega);
      errors.push(...enderecoErrors);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validar endereço de entrega
   */
  validateEnderecoEntrega(endereco) {
    const errors = [];

    if (typeof endereco !== 'object') {
      errors.push('Endereço de entrega deve ser um objeto');
      return errors;
    }

    if (!endereco.endereco || endereco.endereco.trim().length === 0) {
      errors.push('Logradouro é obrigatório no endereço de entrega');
    }

    if (!endereco.bairro || endereco.bairro.trim().length === 0) {
      errors.push('Bairro é obrigatório no endereço de entrega');
    }

    if (!endereco.cidade || endereco.cidade.trim().length === 0) {
      errors.push('Cidade é obrigatória no endereço de entrega');
    }

    return errors;
  }

  /**
   * Verificar se pode mudar de status
   */
  canChangeStatus(newStatus) {
    return isValidStatusTransition(this.status, newStatus);
  }

  /**
   * Atualizar status do pedido
   */
  updateStatus(newStatus, observacao = null) {
    if (!this.canChangeStatus(newStatus)) {
      throw new Error(`Não é possível alterar status de '${this.status}' para '${newStatus}'`);
    }

    this.status = newStatus;
    this.updated_at = new Date();

    // Marcar hora de entrega
    if (newStatus === PEDIDO_STATUS.ENTREGUE) {
      this.delivered_at = new Date();
    }

    return {
      status: this.status,
      timestamp: this.updated_at,
      observacao
    };
  }

  /**
   * Atribuir entregador
   */
  assignEntregador(entregadorId) {
    if (this.status !== PEDIDO_STATUS.PRONTO && this.status !== PEDIDO_STATUS.EM_ENTREGA) {
      throw new Error('Pedido deve estar pronto ou em entrega para atribuir entregador');
    }

    this.entregador_id = entregadorId;
    this.updated_at = new Date();

    // Se ainda não está em entrega, atualizar status
    if (this.status === PEDIDO_STATUS.PRONTO) {
      this.status = PEDIDO_STATUS.EM_ENTREGA;
    }
  }

  /**
   * Preparar dados para salvamento no banco
   */
  toDatabase() {
    return {
      cliente_id: this.cliente_id,
      itens: JSON.stringify(this.itens),
      total: this.total,
      status: this.status,
      endereco_entrega: JSON.stringify(this.endereco_entrega),
      forma_pagamento: this.forma_pagamento,
      observacoes: this.observacoes,
      entregador_id: this.entregador_id
    };
  }

  /**
   * Preparar dados para API
   */
  toAPI() {
    return {
      id: this.id,
      cliente_id: this.cliente_id,
      itens: this.itens,
      subtotal: this.subtotal,
      taxa_entrega: this.taxa_entrega,
      total: this.total,
      status: this.status,
      endereco_entrega: this.endereco_entrega,
      forma_pagamento: this.forma_pagamento,
      observacoes: this.observacoes,
      entregador_id: this.entregador_id,
      created_at: this.created_at,
      updated_at: this.updated_at,
      delivered_at: this.delivered_at,
      // Dados calculados
      quantidade_itens: this.quantidade_itens,
      tempo_preparo_estimado: this.tempo_preparo,
      link_rastreamento: this.getLinkRastreamento()
    };
  }

  /**
   * Obter link de rastreamento
   */
  getLinkRastreamento(baseURL = 'http://localhost') {
    if (!this.id) return null;
    return `${baseURL}/rastreamento/${this.id}`;
  }

  /**
   * Obter resumo do pedido para notificações
   */
  getResumo() {
    const itensResumo = this.itens.map(item => 
      `${item.quantidade}x ${item.nome || 'Item'}`
    ).join(', ');

    return {
      id: this.id,
      itens_resumo: itensResumo,
      total: this.total,
      status: this.status,
      endereco_resumo: this.getEnderecoResumo()
    };
  }

  /**
   * Obter resumo do endereço
   */
  getEnderecoResumo() {
    if (!this.endereco_entrega) return '';
    
    const endereco = this.endereco_entrega;
    return `${endereco.endereco}, ${endereco.bairro} - ${endereco.cidade}`;
  }

  /**
   * Calcular tempo total do pedido (se entregue)
   */
  getTempoTotal() {
    if (!this.created_at || !this.delivered_at) return null;
    
    const inicio = new Date(this.created_at);
    const fim = new Date(this.delivered_at);
    
    return Math.round((fim - inicio) / (1000 * 60)); // em minutos
  }

  /**
   * Verificar se pedido está atrasado
   */
  isAtrasado(tempoLimiteMinutos = 45) {
    if (!this.created_at || this.status === PEDIDO_STATUS.ENTREGUE || this.status === PEDIDO_STATUS.CANCELADO) {
      return false;
    }
    
    const agora = new Date();
    const criacao = new Date(this.created_at);
    const tempoDecorrido = (agora - criacao) / (1000 * 60); // em minutos
    
    return tempoDecorrido > tempoLimiteMinutos;
  }

  /**
   * Adicionar item ao pedido
   */
  addItem(item) {
    if (!item.produto_id && !item.nome) {
      throw new Error('Item deve ter produto_id ou nome');
    }
    
    if (!item.quantidade || item.quantidade <= 0) {
      throw new Error('Quantidade deve ser maior que zero');
    }
    
    if (!item.preco) {
      throw new Error('Preço é obrigatório');
    }
    
    const novoItem = {
      produto_id: item.produto_id || null,
      nome: item.nome,
      preco: parseFloat(item.preco),
      quantidade: parseInt(item.quantidade),
      subtotal: parseFloat(item.preco) * parseInt(item.quantidade)
    };
    
    this.itens.push(novoItem);
    this.recalcular();
  }

  /**
   * Remover item do pedido
   */
  removeItem(index) {
    if (index < 0 || index >= this.itens.length) {
      throw new Error('Índice do item inválido');
    }
    
    this.itens.splice(index, 1);
    this.recalcular();
  }

  /**
   * Recalcular totais do pedido
   */
  recalcular() {
    this.subtotal = this.calculateSubtotal();
    this.taxa_entrega = this.calculateTaxaEntrega();
    this.total = this.subtotal + this.taxa_entrega;
    this.quantidade_itens = this.itens.length;
    this.tempo_preparo = this.calculateTempoPreparo();
  }

  /**
   * Criar instância a partir de dados do banco
   */
  static fromDatabase(data) {
    return new Pedido(data);
  }

  /**
   * Validar dados para criação de pedido
   */
  static validateForCreation(data) {
    const pedido = new Pedido(data);
    const validation = pedido.validate();
    
    // Validações específicas para criação
    if (!data.cliente_id) {
      validation.errors.push('Cliente é obrigatório para criar pedido');
    }
    
    if (!data.itens || data.itens.length === 0) {
      validation.errors.push('Pedido deve ter pelo menos um item');
    }
    
    return validation;
  }

  /**
   * Buscar pedido por ID (método estático)
   */
  static async findById(id, db) {
    const result = await db.getPedidoById(id);
    return result ? Pedido.fromDatabase(result) : null;
  }

  /**
   * Buscar pedidos por cliente (método estático)
   */
  static async findByCliente(clienteId, db) {
    const results = await db.getPedidosByCliente(clienteId);
    return results.map(data => Pedido.fromDatabase(data));
  }

  /**
   * Salvar pedido no banco
   */
  async save(db) {
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`Dados inválidos: ${validation.errors.join(', ')}`);
    }

    const data = this.toDatabase();
    
    if (this.id) {
      // Atualizar pedido existente
      await db.updatePedido(this.id, data);
      return this;
    } else {
      // Criar novo pedido
      const result = await db.createPedido(data);
      return Pedido.fromDatabase(result);
    }
  }

  /**
   * Converter para string (para debug)
   */
  toString() {
    return `Pedido(${this.id}) - Cliente: ${this.cliente_id} - Status: ${this.status} - Total: R$ ${this.total}`;
  }
}

module.exports = Pedido;