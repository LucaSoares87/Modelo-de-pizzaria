// src/shared/constants/status.constants.js - Constantes de status do sistema

/**
 * Status possíveis para pedidos
 */
const PEDIDO_STATUS = {
  CONFIRMADO: 'confirmado',
  PREPARANDO: 'preparando',
  PRONTO: 'pronto',
  EM_ENTREGA: 'em_entrega',
  ENTREGUE: 'entregue',
  CANCELADO: 'cancelado'
};

/**
 * Fluxo de status dos pedidos (transições válidas)
 */
const PEDIDO_STATUS_FLOW = {
  [PEDIDO_STATUS.CONFIRMADO]: [PEDIDO_STATUS.PREPARANDO, PEDIDO_STATUS.CANCELADO],
  [PEDIDO_STATUS.PREPARANDO]: [PEDIDO_STATUS.PRONTO, PEDIDO_STATUS.CANCELADO],
  [PEDIDO_STATUS.PRONTO]: [PEDIDO_STATUS.EM_ENTREGA, PEDIDO_STATUS.CANCELADO],
  [PEDIDO_STATUS.EM_ENTREGA]: [PEDIDO_STATUS.ENTREGUE],
  [PEDIDO_STATUS.ENTREGUE]: [], // Status final
  [PEDIDO_STATUS.CANCELADO]: [] // Status final
};

/**
 * Descrições amigáveis dos status
 */
const PEDIDO_STATUS_LABELS = {
  [PEDIDO_STATUS.CONFIRMADO]: 'Pedido Confirmado',
  [PEDIDO_STATUS.PREPARANDO]: 'Preparando',
  [PEDIDO_STATUS.PRONTO]: 'Pronto para Entrega',
  [PEDIDO_STATUS.EM_ENTREGA]: 'Saiu para Entrega',
  [PEDIDO_STATUS.ENTREGUE]: 'Entregue',
  [PEDIDO_STATUS.CANCELADO]: 'Cancelado'
};

/**
 * Cores para cada status (frontend)
 */
const PEDIDO_STATUS_COLORS = {
  [PEDIDO_STATUS.CONFIRMADO]: '#28a745', // Verde
  [PEDIDO_STATUS.PREPARANDO]: '#ff9800', // Laranja
  [PEDIDO_STATUS.PRONTO]: '#2196f3',     // Azul
  [PEDIDO_STATUS.EM_ENTREGA]: '#ff6b35', // Laranja escuro
  [PEDIDO_STATUS.ENTREGUE]: '#4caf50',   // Verde claro
  [PEDIDO_STATUS.CANCELADO]: '#f44336'   // Vermelho
};

/**
 * Ícones para cada status
 */
const PEDIDO_STATUS_ICONS = {
  [PEDIDO_STATUS.CONFIRMADO]: '✅',
  [PEDIDO_STATUS.PREPARANDO]: '👨‍🍳',
  [PEDIDO_STATUS.PRONTO]: '🍕',
  [PEDIDO_STATUS.EM_ENTREGA]: '🚚',
  [PEDIDO_STATUS.ENTREGUE]: '🎉',
  [PEDIDO_STATUS.CANCELADO]: '❌'
};

/**
 * Status do entregador
 */
const ENTREGADOR_STATUS = {
  OFFLINE: 'offline',
  DISPONIVEL: 'disponivel',
  OCUPADO: 'ocupado',
  EM_ENTREGA: 'em_entrega'
};

/**
 * Formas de pagamento aceitas
 */
const FORMAS_PAGAMENTO = {
  DINHEIRO: 'dinheiro',
  PIX: 'pix',
  CARTAO_DEBITO: 'cartao_debito',
  CARTAO_CREDITO: 'cartao_credito'
};

/**
 * Labels das formas de pagamento
 */
const FORMAS_PAGAMENTO_LABELS = {
  [FORMAS_PAGAMENTO.DINHEIRO]: 'Dinheiro',
  [FORMAS_PAGAMENTO.PIX]: 'PIX',
  [FORMAS_PAGAMENTO.CARTAO_DEBITO]: 'Cartão de Débito',
  [FORMAS_PAGAMENTO.CARTAO_CREDITO]: 'Cartão de Crédito'
};

/**
 * Categorias de produtos
 */
const CATEGORIAS_PRODUTO = {
  PIZZA: 'pizza',
  BEBIDA: 'bebida',
  SOBREMESA: 'sobremesa',
  ESPECIAL: 'especial',
  PROMOCAO: 'promocao'
};

/**
 * Status de conexão WebSocket
 */
const WEBSOCKET_STATUS = {
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error'
};

/**
 * Tipos de eventos WebSocket
 */
const WEBSOCKET_EVENTS = {
  // Eventos de rastreamento
  TRACK_ORDER: 'track_order',
  LOCATION_UPDATE: 'location_update',
  ORDER_STATUS_UPDATE: 'order_status_update',
  TRACKING_STARTED: 'tracking_started',
  TRACKING_STOPPED: 'tracking_stopped',
  
  // Eventos de pedido
  ORDER_CREATED: 'order_created',
  ORDER_ACCEPTED: 'order_accepted',
  ORDER_DELIVERED: 'order_delivered',
  
  // Eventos de sistema
  HEARTBEAT: 'heartbeat',
  ERROR: 'error'
};

/**
 * Tipos de usuário
 */
const USER_TYPES = {
  CLIENTE: 'cliente',
  ENTREGADOR: 'entregador',
  ADMIN: 'admin'
};

/**
 * Prioridades de log
 */
const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug',
  VERBOSE: 'verbose'
};

/**
 * Códigos de erro da API
 */
const API_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR: 'AUTHORIZATION_ERROR',
  NOT_FOUND_ERROR: 'NOT_FOUND_ERROR',
  CONFLICT_ERROR: 'CONFLICT_ERROR',
  RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR'
};

/**
 * Validar se transição de status é válida
 */
const isValidStatusTransition = (currentStatus, newStatus) => {
  if (!currentStatus || !newStatus) return false;
  
  const allowedTransitions = PEDIDO_STATUS_FLOW[currentStatus] || [];
  return allowedTransitions.includes(newStatus);
};

/**
 * Obter próximos status possíveis
 */
const getNextValidStatuses = (currentStatus) => {
  return PEDIDO_STATUS_FLOW[currentStatus] || [];
};

/**
 * Verificar se status é final
 */
const isFinalStatus = (status) => {
  return [PEDIDO_STATUS.ENTREGUE, PEDIDO_STATUS.CANCELADO].includes(status);
};

/**
 * Obter informações completas do status
 */
const getStatusInfo = (status) => {
  return {
    status,
    label: PEDIDO_STATUS_LABELS[status],
    color: PEDIDO_STATUS_COLORS[status],
    icon: PEDIDO_STATUS_ICONS[status],
    isFinal: isFinalStatus(status),
    nextStatuses: getNextValidStatuses(status)
  };
};

module.exports = {
  // Constantes
  PEDIDO_STATUS,
  PEDIDO_STATUS_FLOW,
  PEDIDO_STATUS_LABELS,
  PEDIDO_STATUS_COLORS,
  PEDIDO_STATUS_ICONS,
  ENTREGADOR_STATUS,
  FORMAS_PAGAMENTO,
  FORMAS_PAGAMENTO_LABELS,
  CATEGORIAS_PRODUTO,
  WEBSOCKET_STATUS,
  WEBSOCKET_EVENTS,
  USER_TYPES,
  LOG_LEVELS,
  API_ERROR_CODES,
  
  // Funções utilitárias
  isValidStatusTransition,
  getNextValidStatuses,
  isFinalStatus,
  getStatusInfo
};