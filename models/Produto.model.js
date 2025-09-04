// src/backend/models/Produto.model.js - Model do Produto

const { CATEGORIAS_PRODUTO } = require('../../shared/constants/status.constants');

class Produto {
  constructor(data = {}) {
    this.id = data.id || null;
    this.nome = data.nome || '';
    this.categoria = data.categoria || CATEGORIAS_PRODUTO.PIZZA;
    this.preco = parseFloat(data.preco) || 0;
    this.descricao = data.descricao || null;
    this.imagem_url = data.imagem_url || null;
    this.disponivel = data.disponivel !== undefined ? data.disponivel : true;
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
    
    // Dados calculados
    this.preco_formatado = this.formatPrice(this.preco);
    this.slug = this.generateSlug(this.nome);
    this.tem_imagem = !!this.imagem_url;
  }

  /**
   * Gerar slug do produto
   */
  generateSlug(nome) {
    if (!nome) return '';
    
    return nome
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove acentos
      .replace(/[^a-z0-9\s]/g, '') // Remove caracteres especiais
      .trim()
      .replace(/\s+/g, '-'); // Substitui espaços por hífen
  }

  /**
   * Formatar preço para exibição
   */
  formatPrice(preco) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(preco);
  }

  /**
   * Validar dados do produto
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

    // Categoria válida
    if (!Object.values(CATEGORIAS_PRODUTO).includes(this.categoria)) {
      errors.push('Categoria inválida');
    }

    // Preço deve ser maior que zero
    if (this.preco <= 0) {
      errors.push('Preço deve ser maior que zero');
    }

    if (this.preco > 999.99) {
      errors.push('Preço não pode ser maior que R$ 999,99');
    }

    // Validar URL da imagem se fornecida
    if (this.imagem_url) {
      const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
      if (!urlRegex.test(this.imagem_url)) {
        errors.push('URL da imagem deve ser válida (jpg, jpeg, png, gif, webp)');
      }
    }

    // Validar descrição se fornecida
    if (this.descricao && this.descricao.length > 500) {
      errors.push('Descrição não pode ter mais que 500 caracteres');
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
      categoria: this.categoria,
      preco: this.preco,
      descricao: this.descricao?.trim() || null,
      imagem_url: this.imagem_url,
      disponivel: this.disponivel
    };
  }

  /**
   * Preparar dados para API
   */
  toAPI() {
    return {
      id: this.id,
      nome: this.nome,
      categoria: this.categoria,
      preco: this.preco,
      preco_formatado: this.preco_formatado,
      descricao: this.descricao,
      imagem_url: this.imagem_url,
      disponivel: this.disponivel,
      created_at: this.created_at,
      updated_at: this.updated_at,
      // Dados auxiliares
      slug: this.slug,
      tem_imagem: this.tem_imagem
    };
  }

  /**
   * Preparar dados para cardápio (versão simplificada)
   */
  toCardapio() {
    return {
      id: this.id,
      nome: this.nome,
      preco: this.preco,
      preco_formatado: this.preco_formatado,
      descricao: this.descricao,
      imagem_url: this.imagem_url,
      categoria: this.categoria
    };
  }

  /**
   * Preparar dados para WhatsApp (versão texto)
   */
  toWhatsApp() {
    const descricaoSimples = this.descricao 
      ? this.descricao.substring(0, 80) + (this.descricao.length > 80 ? '...' : '')
      : '';
    
    return `*${this.nome}* - ${this.preco_formatado}${descricaoSimples ? `\n${descricaoSimples}` : ''}`;
  }

  /**
   * Atualizar dados do produto
   */
  update(newData) {
    const allowedFields = ['nome', 'categoria', 'preco', 'descricao', 'imagem_url', 'disponivel'];
    
    allowedFields.forEach(field => {
      if (newData.hasOwnProperty(field)) {
        if (field === 'preco') {
          this[field] = parseFloat(newData[field]) || 0;
        } else {
          this[field] = newData[field];
        }
      }
    });

    this.updated_at = new Date();
    
    // Recalcular dados auxiliares
    this.preco_formatado = this.formatPrice(this.preco);
    this.slug = this.generateSlug(this.nome);
    this.tem_imagem = !!this.imagem_url;
  }

  /**
   * Marcar produto como disponível
   */
  setDisponivel() {
    this.disponivel = true;
    this.updated_at = new Date();
  }

  /**
   * Marcar produto como indisponível
   */
  setIndisponivel() {
    this.disponivel = false;
    this.updated_at = new Date();
  }

  /**
   * Verificar se produto está disponível
   */
  isDisponivel() {
    return this.disponivel === true;
  }

  /**
   * Aplicar desconto no produto
   */
  applyDiscount(percentual) {
    if (percentual <= 0 || percentual >= 100) {
      throw new Error('Percentual de desconto deve estar entre 0 e 100');
    }
    
    const desconto = (this.preco * percentual) / 100;
    const novoPreco = this.preco - desconto;
    
    return {
      preco_original: this.preco,
      preco_com_desconto: novoPreco,
      desconto_valor: desconto,
      desconto_percentual: percentual,
      economia: desconto
    };
  }

  /**
   * Obter produtos similares (mesma categoria, exceto o próprio)
   */
  static async getSimilares(produtoId, categoria, db, limit = 4) {
    const produtos = await db.getProdutosByCategoria(categoria);
    
    return produtos
      .filter(p => p.id !== produtoId && p.disponivel)
      .slice(0, limit)
      .map(data => new Produto(data));
  }

  /**
   * Buscar produtos em promoção
   */
  static async getPromocoes(db) {
    const produtos = await db.getProdutosByCategoria(CATEGORIAS_PRODUTO.PROMOCAO);
    
    return produtos
      .filter(p => p.disponivel)
      .map(data => new Produto(data));
  }

  /**
   * Buscar produtos por faixa de preço
   */
  static async getByPriceRange(precoMin, precoMax, db) {
    const produtos = await db.getAllProdutos();
    
    return produtos
      .filter(p => p.disponivel && p.preco >= precoMin && p.preco <= precoMax)
      .map(data => new Produto(data));
  }

  /**
   * Buscar produtos mais vendidos
   */
  static async getMaisVendidos(db, limit = 10) {
    // TODO: Implementar lógica baseada em estatísticas de pedidos
    const produtos = await db.getAllProdutos();
    
    return produtos
      .filter(p => p.disponivel)
      .slice(0, limit)
      .map(data => new Produto(data));
  }

  /**
   * Criar instância a partir de dados do banco
   */
  static fromDatabase(data) {
    return new Produto(data);
  }

  /**
   * Validar dados para criação de produto
   */
  static validateForCreation(data) {
    const produto = new Produto(data);
    const validation = produto.validate();
    
    // Validações específicas para criação
    if (!data.nome) {
      validation.errors.push('Nome é obrigatório para criar produto');
    }
    
    if (!data.categoria) {
      validation.errors.push('Categoria é obrigatória para criar produto');
    }
    
    if (!data.preco || data.preco <= 0) {
      validation.errors.push('Preço deve ser maior que zero');
    }
    
    return validation;
  }

  /**
   * Buscar produto por ID (método estático)
   */
  static async findById(id, db) {
    const result = await db.getProdutoById(id);
    return result ? Produto.fromDatabase(result) : null;
  }

  /**
   * Buscar produtos por categoria (método estático)
   */
  static async findByCategoria(categoria, db) {
    const results = await db.getProdutosByCategoria(categoria);
    return results.map(data => Produto.fromDatabase(data));
  }

  /**
   * Buscar produtos por nome (método estático)
   */
  static async search(termo, db) {
    const results = await db.buscarProdutos(termo);
    return results.map(data => Produto.fromDatabase(data));
  }

  /**
   * Obter todos os produtos (método estático)
   */
  static async findAll(db, apenasDisponiveis = false) {
    const results = await db.getAllProdutos();
    let produtos = results.map(data => Produto.fromDatabase(data));
    
    if (apenasDisponiveis) {
      produtos = produtos.filter(p => p.isDisponivel());
    }
    
    return produtos;
  }

  /**
   * Salvar produto no banco
   */
  async save(db) {
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`Dados inválidos: ${validation.errors.join(', ')}`);
    }

    const data = this.toDatabase();
    
    if (this.id) {
      // Atualizar produto existente
      await db.updateProduto(this.id, data);
      return this;
    } else {
      // Criar novo produto
      const result = await db.createProduto(data);
      return Produto.fromDatabase(result);
    }
  }

  /**
   * Deletar produto (soft delete)
   */
  async delete(db) {
    if (!this.id) {
      throw new Error('Produto deve ter ID para ser deletado');
    }
    
    // Soft delete - apenas marcar como indisponível
    this.setIndisponivel();
    await this.save(db);
  }

  /**
   * Obter estatísticas do produto (vendas, etc.)
   */
  async getStats(db) {
    if (!this.id) return null;
    
    // TODO: Implementar estatísticas baseadas em pedidos
    return {
      produto_id: this.id,
      nome: this.nome,
      categoria: this.categoria,
      preco_atual: this.preco,
      disponivel: this.disponivel,
      created_at: this.created_at,
      // Estatísticas calculadas
      total_vendas: 0,
      quantidade_vendida: 0,
      receita_total: 0,
      ultima_venda: null,
      rating_medio: 0,
      total_avaliacoes: 0
    };
  }

  /**
   * Clonar produto (para criar variação)
   */
  clone(newData = {}) {
    const produtoClone = new Produto({
      nome: this.nome + ' (Cópia)',
      categoria: this.categoria,
      preco: this.preco,
      descricao: this.descricao,
      imagem_url: this.imagem_url,
      disponivel: false, // Clone inicia indisponível
      ...newData
    });
    
    return produtoClone;
  }

  /**
   * Exportar produto para JSON
   */
  export() {
    return {
      nome: this.nome,
      categoria: this.categoria,
      preco: this.preco,
      descricao: this.descricao,
      imagem_url: this.imagem_url,
      disponivel: this.disponivel
    };
  }

  /**
   * Converter para string (para debug)
   */
  toString() {
    return `Produto(${this.id}) - ${this.nome} - ${this.categoria} - ${this.preco_formatado}`;
  }
}

module.exports = Produto;