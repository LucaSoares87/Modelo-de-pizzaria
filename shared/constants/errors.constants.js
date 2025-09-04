// ============================================
// src/shared/constants/errors.constants.js
// ============================================

/**
 * Constantes de erros do sistema
 */
module.exports = {
  // Erros de Autenticação
  AUTH_ERRORS: {
    INVALID_TOKEN: {
      code: 'AUTH001',
      message: 'Token de autenticação inválido',
      httpStatus: 401
    },
    EXPIRED_TOKEN: {
      code: 'AUTH002',
      message: 'Token de autenticação expirado',
      httpStatus: 401
    },
    NO_TOKEN: {
      code: 'AUTH003',
      message: 'Token de autenticação não fornecido',
      httpStatus: 401
    },
    INVALID_CREDENTIALS: {
      code: 'AUTH004',
      message: 'Credenciais inválidas',
      httpStatus: 401
    },
    UNAUTHORIZED: {
      code: 'AUTH005',
      message: 'Não autorizado para acessar este recurso',
      httpStatus: 403
    },
    USER_BLOCKED: {
      code: 'AUTH006',
      message: 'Usuário bloqueado. Entre em contato com o suporte',
      httpStatus: 403
    }
  },

  // Erros de Validação
  VALIDATION_ERRORS: {
    REQUIRED_FIELD: {
      code: 'VAL001',
      message: 'Campo obrigatório não fornecido',
      httpStatus: 400
    },
    INVALID_EMAIL: {
      code: 'VAL002',
      message: 'Email inválido',
      httpStatus: 400
    },
    INVALID_PHONE: {
      code: 'VAL003',
      message: 'Telefone inválido. Use o formato (XX) XXXXX-XXXX',
      httpStatus: 400
    },
    INVALID_CPF: {
      code: 'VAL004',
      message: 'CPF inválido',
      httpStatus: 400
    },
    INVALID_DATE: {
      code: 'VAL005',
      message: 'Data inválida',
      httpStatus: 400
    },
    INVALID_PASSWORD: {
      code: 'VAL006',
      message: 'Senha deve ter pelo menos 8 caracteres, incluindo letras e números',
      httpStatus: 400
    },
    INVALID_CEP: {
      code: 'VAL007',
      message: 'CEP inválido. Use o formato XXXXX-XXX',
      httpStatus: 400
    },
    INVALID_PAYMENT_METHOD: {
      code: 'VAL008',
      message: 'Método de pagamento inválido',
      httpStatus: 400
    },
    INVALID_ORDER_STATUS: {
      code: 'VAL009',
      message: 'Status de pedido inválido',
      httpStatus: 400
    },
    INVALID_COORDINATES: {
      code: 'VAL010',
      message: 'Coordenadas GPS inválidas',
      httpStatus: 400
    }
  },

  // Erros de Negócio
  BUSINESS_ERRORS: {
    STORE_CLOSED: {
      code: 'BUS001',
      message: 'Pizzaria fechada no momento. Horário: Ter-Dom 18h às 23h30',
      httpStatus: 400
    },
    MINIMUM_ORDER_VALUE: {
      code: 'BUS002',
      message: 'Valor mínimo do pedido não atingido',
      httpStatus: 400
    },
    DELIVERY_AREA: {
      code: 'BUS003',
      message: 'Endereço fora da área de entrega',
      httpStatus: 400
    },
    PRODUCT_UNAVAILABLE: {
      code: 'BUS004',
      message: 'Produto indisponível no momento',
      httpStatus: 400
    },
    INVALID_COUPON: {
      code: 'BUS005',
      message: 'Cupom inválido ou expirado',
      httpStatus: 400
    },
    ORDER_ALREADY_CANCELLED: {
      code: 'BUS006',
      message: 'Pedido já foi cancelado',
      httpStatus: 400
    },
    CANNOT_CANCEL_ORDER: {
      code: 'BUS007',
      message: 'Não é possível cancelar pedido após preparação',
      httpStatus: 400
    },
    DUPLICATE_ORDER: {
      code: 'BUS008',
      message: 'Pedido duplicado detectado',
      httpStatus: 400
    },
    INSUFFICIENT_STOCK: {
      code: 'BUS009',
      message: 'Estoque insuficiente para o produto',
      httpStatus: 400
    },
    MAX_ORDERS_REACHED: {
      code: 'BUS010',
      message: 'Limite máximo de pedidos atingido para hoje',
      httpStatus: 400
    }
  },

  // Erros de Banco de Dados
  DATABASE_ERRORS: {
    CONNECTION_ERROR: {
      code: 'DB001',
      message: 'Erro de conexão com banco de dados',
      httpStatus: 500
    },
    QUERY_ERROR: {
      code: 'DB002',
      message: 'Erro ao executar consulta',
      httpStatus: 500
    },
    DUPLICATE_ENTRY: {
      code: 'DB003',
      message: 'Registro duplicado',
      httpStatus: 409
    },
    RECORD_NOT_FOUND: {
      code: 'DB004',
      message: 'Registro não encontrado',
      httpStatus: 404
    },
    TRANSACTION_ERROR: {
      code: 'DB005',
      message: 'Erro na transação',
      httpStatus: 500
    },
    CONSTRAINT_VIOLATION: {
      code: 'DB006',
      message: 'Violação de restrição de integridade',
      httpStatus: 400
    }
  },

  // Erros de Integração
  INTEGRATION_ERRORS: {
    WHATSAPP_ERROR: {
      code: 'INT001',
      message: 'Erro ao enviar mensagem WhatsApp',
      httpStatus: 500
    },
    PAYMENT_ERROR: {
      code: 'INT002',
      message: 'Erro ao processar pagamento',
      httpStatus: 500
    },
    SMS_ERROR: {
      code: 'INT003',
      message: 'Erro ao enviar SMS',
      httpStatus: 500
    },
    EMAIL_ERROR: {
      code: 'INT004',
      message: 'Erro ao enviar email',
      httpStatus: 500
    },
    MAPS_ERROR: {
      code: 'INT005',
      message: 'Erro ao calcular rota',
      httpStatus: 500
    },
    WEBHOOK_ERROR: {
      code: 'INT006',
      message: 'Erro ao processar webhook',
      httpStatus: 500
    }
  },

  // Erros de Sistema
  SYSTEM_ERRORS: {
    INTERNAL_ERROR: {
      code: 'SYS001',
      message: 'Erro interno do servidor',
      httpStatus: 500
    },
    SERVICE_UNAVAILABLE: {
      code: 'SYS002',
      message: 'Serviço temporariamente indisponível',
      httpStatus: 503
    },
    RATE_LIMIT: {
      code: 'SYS003',
      message: 'Limite de requisições excedido',
      httpStatus: 429
    },
    FILE_UPLOAD_ERROR: {
      code: 'SYS004',
      message: 'Erro ao fazer upload do arquivo',
      httpStatus: 500
    },
    INVALID_FILE_TYPE: {
      code: 'SYS005',
      message: 'Tipo de arquivo não permitido',
      httpStatus: 400
    },
    FILE_SIZE_EXCEEDED: {
      code: 'SYS006',
      message: 'Tamanho máximo do arquivo excedido',
      httpStatus: 400
    },
    MAINTENANCE_MODE: {
      code: 'SYS007',
      message: 'Sistema em manutenção',
      httpStatus: 503
    }
  }
};

// ============================================
// src/shared/constants/status.constants.js (melhorado)
// ============================================

/**
 * Constantes de status e tipos do sistema
 */
module.exports = {
  // Status do Pedido
  ORDER_STATUS: {
    PENDENTE: 'pendente',
    CONFIRMADO: 'confirmado',
    PREPARANDO: 'preparando',
    PRONTO: 'pronto',
    SAIU_ENTREGA: 'saiu_entrega',
    ENTREGUE: 'entregue',
    CANCELADO: 'cancelado'
  },

  // Status do Pagamento
  PAYMENT_STATUS: {
    PENDENTE: 'pendente',
    PROCESSANDO: 'processando',
    APROVADO: 'aprovado',
    RECUSADO: 'recusado',
    CANCELADO: 'cancelado',
    REEMBOLSADO: 'reembolsado'
  },

  // Métodos de Pagamento
  PAYMENT_METHODS: {
    DINHEIRO: 'dinheiro',
    CARTAO_CREDITO: 'cartao_credito',
    CARTAO_DEBITO: 'cartao_debito',
    PIX: 'pix',
    VALE_REFEICAO: 'vale_refeicao'
  },

  // Status do Entregador
  DELIVERY_STATUS: {
    DISPONIVEL: 'disponivel',
    OCUPADO: 'ocupado',
    OFFLINE: 'offline',
    PAUSA: 'pausa'
  },

  // Tipos de Usuário
  USER_TYPES: {
    CLIENTE: 'cliente',
    ENTREGADOR: 'entregador',
    ADMIN: 'admin',
    COZINHA: 'cozinha',
    ATENDENTE: 'atendente'
  },

  // Categorias de Produto
  PRODUCT_CATEGORIES: {
    PIZZA: 'pizza',
    BEBIDA: 'bebida',
    SOBREMESA: 'sobremesa',
    PROMOCAO: 'promocao',
    COMBO: 'combo',
    ADICIONAL: 'adicional'
  },

  // Tamanhos de Pizza
  PIZZA_SIZES: {
    PEQUENA: {
      value: 'pequena',
      label: 'Pequena',
      slices: 4,
      serves: '1-2 pessoas'
    },
    MEDIA: {
      value: 'media',
      label: 'Média',
      slices: 6,
      serves: '2-3 pessoas'
    },
    GRANDE: {
      value: 'grande',
      label: 'Grande',
      slices: 8,
      serves: '3-4 pessoas'
    },
    FAMILIA: {
      value: 'familia',
      label: 'Família',
      slices: 12,
      serves: '4-6 pessoas'
    }
  },

  // Tipos de Borda
  CRUST_TYPES: {
    TRADICIONAL: 'tradicional',
    CATUPIRY: 'catupiry',
    CHEDDAR: 'cheddar',
    CHOCOLATE: 'chocolate'
  },

  // Status de Avaliação
  RATING_STATUS: {
    PENDENTE: 'pendente',
    APROVADA: 'aprovada',
    REJEITADA: 'rejeitada'
  },

  // Tipos de Notificação
  NOTIFICATION_TYPES: {
    NOVO_PEDIDO: 'novo_pedido',
    STATUS_PEDIDO: 'status_pedido',
    PROMOCAO: 'promocao',
    AVALIACAO: 'avaliacao',
    SISTEMA: 'sistema'
  },

  // Prioridades
  PRIORITY_LEVELS: {
    BAIXA: 1,
    MEDIA: 2,
    ALTA: 3,
    URGENTE: 4
  },

  // Status de Cupom
  COUPON_STATUS: {
    ATIVO: 'ativo',
    EXPIRADO: 'expirado',
    USADO: 'usado',
    CANCELADO: 'cancelado'
  },

  // Tipos de Desconto
  DISCOUNT_TYPES: {
    PERCENTUAL: 'percentual',
    VALOR_FIXO: 'valor_fixo',
    FRETE_GRATIS: 'frete_gratis'
  },

  // Dias da Semana
  WEEKDAYS: {
    0: 'Domingo',
    1: 'Segunda-feira',
    2: 'Terça-feira',
    3: 'Quarta-feira',
    4: 'Quinta-feira',
    5: 'Sexta-feira',
    6: 'Sábado'
  },

  // Horário de Funcionamento
  BUSINESS_HOURS: {
    ABERTURA: '18:00',
    FECHAMENTO: '23:30',
    DIAS_FUNCIONAMENTO: [0, 2, 3, 4, 5, 6], // Fecha segunda
  },

  // Configurações de Entrega
  DELIVERY_CONFIG: {
    RAIO_MAXIMO_KM: 10,
    TAXA_MINIMA: 5.00,
    TAXA_POR_KM: 2.00,
    TAXA_MAXIMA: 15.00,
    TEMPO_MINIMO_MIN: 30,
    TEMPO_MAXIMO_MIN: 90
  },

  // Configurações de Pedido
  ORDER_CONFIG: {
    VALOR_MINIMO: 25.00,
    MAX_ITENS: 50,
    TEMPO_CANCELAMENTO_MIN: 10,
    DIAS_HISTORICO: 90
  }
};