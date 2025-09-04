// src/backend/models/Entregador.model.js - Model do Entregador

const { ENTREGADOR_STATUS } = require('../../shared/constants/status.constants');
const { validateTelefone } = require('../utils/validator');
const bcrypt = require('bcrypt');

class Entregador {
  constructor(data = {}) {
    this.id = data.id || null;
    this.nome = data.nome || '';
    this.telefone = data.telefone || '';
    this.email = data.email || null;
    this.veiculo = data.veiculo || null;
    this.cnh = data.cnh || null;
    this.password = data.password || null;
    this.status = data.status || ENTREGADOR_STATUS.OFFLINE;
    this.ativo = data.ativo !== undefined ? data.ativo : true;
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
    
    // Dados calculados
    this.primeiroNome = this.nome ? this.nome.split(' ')[0] : '';
    this.temVeiculo = !!this.veiculo;
    this.temCNH = !!this.cnh;
    this.online = this.isOnline();
  }

  /**
   * Verificar se entregador está online
   */
  isOnline() {
    return [ENTREGADOR_STATUS.DISPONIVEL, ENTREGADOR_STATUS.OCUPADO, ENTREGADOR_STATUS.EM_ENTREGA].includes(this.status);
  }

  /**
   * Validar dados do entregador
   */
  validate() {
    const errors = [];

    // Nome obrigatório
    if (!this.nome || this.nome.trim().length === 0) {
      errors.push('Nome é obrigatório');
    }

    if (this.nome && this.nome.length < 2) {
      errors.push('Nome deve ter pelo menos 2 caracteres');
    }

    if (this.nome && this.nome.length > 100) {
      errors.push('Nome não pode ter mais que 100 caracteres');
    }

    // Validar telefone
    if (!this.telefone) {
      errors.push('Telefone é obrigatório');
    } else if (!validateTelefone(this.telefone)) {
      errors.push('Formato de telefone inválido');
    }

    // Validar email se fornecido
    if (this.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(this.email)) {
        errors.push('Formato de email inválido');
      }
    }

    // Status válido
    if (!Object.values(ENTREGADOR_STATUS).includes(this.status)) {
      errors.push('Status do entregador inválido');
    }

    // Validar CNH se fornecida
    if (this.cnh) {
      // CNH deve ter 11 dígitos
      const cnhNumeros = this.cnh.replace(/\D/g, '');
      if (cnhNumeros.length !== 11) {
        errors.push('CNH deve ter 11 dígitos');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Preparar dados para salvamento no banco
   */
  toDatabase() {
    return {
      nome: this.nome?.trim(),
      telefone: this.telefone,
      email: this.email,
      veiculo: this.veiculo,
      cnh: this.cnh,
      password: this.password,
      status: this.status,
      ativo: this.ativo
    };
  }

  /**
   * Preparar dados para API (sem informações sensíveis)
   */
  toAPI() {
    return {
      id: this.id,
      nome: this.nome,
      telefone: this.maskTelefone(this.telefone),
      email: this.email,
      veiculo: this.veiculo,
      status: this.status,
      ativo: this.ativo,
      created_at: this.created_at,
      // Dados auxiliares
      primeiro_nome: this.primeiroNome,
      tem_veiculo: this.temVeiculo,
      tem_cnh: this.temCNH,
      online: this.online
    };
  }

  /**
   * Preparar dados públicos (para clientes)
   */
  toPublic() {
    return {
      id: this.id,
      nome: this.primeiroNome, // Apenas primeiro nome
      veiculo: this.veiculo,
      status: this.status,
      online: this.online
    };
  }

  /**
   * Mascarar telefone para exibição
   */
  maskTelefone(telefone) {
    if (!telefone) return null;
    
    const digits = telefone.replace(/\D/g, '');
    
    if (digits.length === 13) { // +5582999887766
      return `+55 (${digits.substring(2, 4)}) *****-${digits.substring(9, 13)}`;
    }
    
    return telefone;
  }

  /**
   * Hash da senha
   */
  async hashPassword(password) {
    if (!password) return null;
    
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  /**
   * Verificar senha
   */
  async verifyPassword(password) {
    if (!this.password || !password) return false;
    
    return await bcrypt.compare(password, this.password);
  }

  /**
   * Atualizar status do entregador
   */
  updateStatus(newStatus) {
    if (!Object.values(ENTREGADOR_STATUS).includes(newStatus)) {
      throw new Error('Status inválido');
    }

    const oldStatus = this.status;
    this.status = newStatus;
    this.updated_at = new Date();
    this.online = this.isOnline();

    return {
      old_status: oldStatus,
      new_status: newStatus,
      timestamp: this.updated_at
    };
  }

  /**
   * Marcar como disponível
   */
  setDisponivel() {
    return this.updateStatus(ENTREGADOR_STATUS.DISPONIVEL);
  }

  /**
   * Marcar como ocupado
   */
  setOcupado() {
    return this.updateStatus(ENTREGADOR_STATUS.OCUPADO);
  }

  /**
   * Marcar como em entrega
   */
  setEmEntrega() {
    return this.updateStatus(ENTREGADOR_STATUS.EM_ENTREGA);
  }

  /**
   * Marcar como offline
   */
  setOffline() {
    return this.updateStatus(ENTREGADOR_STATUS.OFFLINE);
  }

  /**
   * Verificar se pode aceitar pedidos
   */
  canAcceptOrders() {
    return this.ativo && this.status === ENTREGADOR_STATUS.DISPONIVEL;
  }

  /**
   * Atualizar dados do entregador
   */
  update(newData) {
    const allowedFields = ['nome', 'email', 'veiculo', 'cnh', 'password'];
    
    allowedFields.forEach(field => {
      if (newData.hasOwnProperty(field)) {
        this[field] = newData[field];
      }
    });

    this.updated_at = new Date();
    
    // Recalcular dados auxiliares
    this.primeiroNome = this.nome ? this.nome.split(' ')[0] : '';
    this.temVeiculo = !!this.veiculo;
    this.temCNH = !!this.cnh;
    this.online = this.isOnline();
  }

  /**
   * Ativar entregador
   */
  activate() {
    this.ativo = true;
    this.updated_at = new Date();
  }

  /**
   * Desativar entregador
   */
  deactivate() {
    this.ativo = false;
    this.status = ENTREGADOR_STATUS.OFFLINE;
    this.updated_at = new Date();
    this.online = false;
  }

  /**
   * Verificar se está ativo
   */
  isActive() {
    return this.ativo === true;
  }

  /**
   * Obter descrição do veículo formatada
   */
  getVeiculoFormatado() {
    if (!this.veiculo) return 'Não informado';
    
    // Tentar extrair marca/modelo/placa se estiver em formato estruturado
    if (typeof this.veiculo === 'object') {
      const { marca, modelo, cor, placa } = this.veiculo;
      const parts = [];
      
      if (marca) parts.push(marca);
      if (modelo) parts.push(modelo);
      if (cor) parts.push(cor);
      if (placa) parts.push(`(${placa})`);
      
      return parts.join(' ') || 'Veículo';
    }
    
    return this.veiculo;
  }

  /**
   * Calcular distância aproximada até um endereço
   */
  calculateDistanceTo(latitude, longitude, currentLocation) {
    if (!currentLocation || !currentLocation.latitude || !currentLocation.longitude) {
      return null;
    }
    
    const R = 6371; // Raio da Terra em km
    const dLat = (latitude - currentLocation.latitude) * Math.PI / 180;
    const dLon = (longitude - currentLocation.longitude) * Math.PI / 180;
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(currentLocation.latitude * Math.PI / 180) *
      Math.cos(latitude * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return Math.round(distance * 100) / 100; // Arredondar para 2 casas decimais
  }

  /**
   * Criar instância a partir de dados do banco
   */
  static fromDatabase(data) {
    return new Entregador(data);
  }

  /**
   * Validar dados para cadastro
   */
  static validateForRegistration(data) {
    const entregador = new Entregador(data);
    const validation = entregador.validate();
    
    // Validações específicas para cadastro
    if (!data.telefone) {
      validation.errors.push('Telefone é obrigatório para cadastro');
    }
    
    if (!data.nome || data.nome.trim().length === 0) {
      validation.errors.push('Nome é obrigatório para cadastro');
    }
    
    if (!data.password || data.password.length < 6) {
      validation.errors.push('Senha deve ter pelo menos 6 caracteres');
    }
    
    return validation;
  }

  /**
   * Buscar entregador por telefone (método estático)
   */
  static async findByTelefone(telefone, db) {
    const result = await db.findEntregadorByTelefone(telefone);
    return result ? Entregador.fromDatabase(result) : null;
  }

  /**
   * Buscar entregador por ID (método estático)
   */
  static async findById(id, db) {
    const result = await db.getEntregadorById(id);
    return result ? Entregador.fromDatabase(result) : null;
  }

  /**
   * Buscar entregadores disponíveis (método estático)
   */
  static async findAvailable(db) {
    const results = await db.getEntregadoresDisponiveis();
    return results.map(data => Entregador.fromDatabase(data));
  }

  /**
   * Buscar todos entregadores (método estático)
   */
  static async findAll(db, apenasAtivos = false) {
    const results = await db.getAllEntregadores();
    let entregadores = results.map(data => Entregador.fromDatabase(data));
    
    if (apenasAtivos) {
      entregadores = entregadores.filter(e => e.isActive());
    }
    
    return entregadores;
  }

  /**
   * Salvar entregador no banco
   */
  async save(db) {
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`Dados inválidos: ${validation.errors.join(', ')}`);
    }

    const data = this.toDatabase();
    
    if (this.id) {
      // Atualizar entregador existente
      const result = await db.updateEntregador(this.id, data);
      return Entregador.fromDatabase(result);
    } else {
      // Criar novo entregador
      const result = await db.createEntregador(data);
      return Entregador.fromDatabase(result);
    }
  }

  /**
   * Obter estatísticas do entregador (entregas, etc.)
   */
  async getStats(db) {
    if (!this.id) return null;
    
    // TODO: Implementar estatísticas baseadas em entregas
    return {
      entregador_id: this.id,
      nome: this.nome,
      status: this.status,
      ativo: this.ativo,
      // Estatísticas calculadas
      total_entregas: 0,
      entregas_hoje: 0,
      media_tempo_entrega: 0,
      rating_medio: 0,
      total_avaliacoes: 0,
      receita_total: 0,
      ultima_entrega: null,
      entregador_desde: this.created_at
    };
  }

  /**
   * Obter histórico de entregas
   */
  async getHistoricoEntregas(db, limit = 10) {
    if (!this.id) return [];
    
    return await db.getHistoricoEntregasPorEntregador(this.id, limit);
  }

  /**
   * Converter para string (para debug)
   */
  toString() {
    return `Entregador(${this.id}) - ${this.nome} - ${this.telefone} - ${this.status}`;
  }
}

module.exports = Entregador;