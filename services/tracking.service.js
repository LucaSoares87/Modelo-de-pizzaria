// src/backend/services/tracking.service.js - Serviço de rastreamento

const logger = require('../utils/logger');
const { PEDIDO_STATUS } = require('../../shared/constants/status.constants');

class TrackingService {
  constructor(databaseService) {
    this.db = databaseService;
    this.activeTracking = new Map(); // pedidoId -> tracking data
  }

  /**
   * Calcular estimativa de entrega
   */
  calcularEstimativaEntrega(pedido, entregador = null, enderecoEntrega = null) {
    try {
      const agora = new Date();
      let estimativaMinutos = 30; // Base: 30 minutos

      // Ajustar baseado no status
      switch (pedido.status) {
        case PEDIDO_STATUS.CONFIRMADO:
          estimativaMinutos = 45;
          break;
        case PEDIDO_STATUS.PREPARANDO:
          estimativaMinutos = 35;
          break;
        case PEDIDO_STATUS.PRONTO:
          estimativaMinutos = 20;
          break;
        case PEDIDO_STATUS.EM_ENTREGA:
          estimativaMinutos = this.calcularTempoEntrega(entregador, enderecoEntrega);
          break;
        case PEDIDO_STATUS.ENTREGUE:
          return null; // Já foi entregue
        default:
          estimativaMinutos = 30;
      }

      const estimativa = new Date(agora.getTime() + estimativaMinutos * 60000);
      
      return {
        estimativa_entrega: estimativa.toISOString(),
        estimativa_minutos: estimativaMinutos,
        status_atual: pedido.status
      };

    } catch (error) {
      logger.error('Erro ao calcular estimativa de entrega:', error);
      return {
        estimativa_entrega: null,
        estimativa_minutos: 30,
        status_atual: pedido.status
      };
    }
  }

  /**
   * Calcular tempo estimado de entrega baseado na localização
   */
  calcularTempoEntrega(entregador, enderecoEntrega) {
    if (!entregador || !entregador.latitude || !entregador.longitude) {
      return 15; // Default 15 minutos se não tiver localização
    }

    try {
      // Coordenadas aproximadas de Maceió
      const destLatitude = this.getCoordinatesFromAddress(enderecoEntrega) || -9.6658;
      const destLongitude = this.getCoordinatesFromAddress(enderecoEntrega) || -35.7353;

      // Calcular distância aproximada (fórmula de haversine simplificada)
      const distanciaKm = this.calculateDistance(
        entregador.latitude,
        entregador.longitude,
        destLatitude,
        destLongitude
      );

      // Velocidade média de 20 km/h na cidade
      const velocidadeMedia = 20;
      const tempoViagem = (distanciaKm / velocidadeMedia) * 60; // em minutos

      // Adicionar tempo de margem (5-10 minutos)
      const tempoTotal = Math.ceil(tempoViagem + 7);

      return Math.max(5, Math.min(tempoTotal, 30)); // Entre 5 e 30 minutos

    } catch (error) {
      logger.error('Erro ao calcular tempo de entrega:', error);
      return 15;
    }
  }

  /**
   * Calcular distância entre duas coordenadas
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Raio da Terra em km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return distance;
  }

  /**
   * Obter coordenadas aproximadas de um endereço (simplificado)
   */
  getCoordinatesFromAddress(endereco) {
    if (!endereco) return null;

    try {
      const enderecoStr = typeof endereco === 'string' ? endereco : JSON.stringify(endereco);
      const enderecoLower = enderecoStr.toLowerCase();

      // Coordenadas aproximadas de bairros de Maceió
      const coordenadasBairros = {
        'centro': { lat: -9.6658, lng: -35.7353 },
        'ponta verde': { lat: -9.6580, lng: -35.7008 },
        'pajuçara': { lat: -9.6717, lng: -35.7008 },
        'jatiúca': { lat: -9.6580, lng: -35.6897 },
        'pinheiro': { lat: -9.6497, lng: -35.7353 },
        'farol': { lat: -9.6358, lng: -35.7008 },
        'jaraguá': { lat: -9.6825, lng: -35.7353 },
        'poço': { lat: -9.6497, lng: -35.7578 }
      };

      for (const [bairro, coords] of Object.entries(coordenadasBairros)) {
        if (enderecoLower.includes(bairro)) {
          return coords.lat;
        }
      }

      // Default para centro de Maceió
      return -9.6658;

    } catch (error) {
      return null;
    }
  }

  /**
   * Gerar timeline do pedido
   */
  async gerarTimelinePedido(pedidoId) {
    try {
      const historico = await this.db.getPedidoStatusHistory(pedidoId);
      
      const timeline = historico.map(item => ({
        status: item.status,
        timestamp: item.timestamp,
        descricao: this.getStatusDescription(item.status),
        observacao: item.observacao
      }));

      return timeline;

    } catch (error) {
      logger.error('Erro ao gerar timeline do pedido:', error);
      return [];
    }
  }

  /**
   * Obter descrição do status
   */
  getStatusDescription(status) {
    const descriptions = {
      [PEDIDO_STATUS.CONFIRMADO]: 'Pedido confirmado e enviado para a cozinha',
      [PEDIDO_STATUS.PREPARANDO]: 'Pedido em preparação',
      [PEDIDO_STATUS.PRONTO]: 'Pedido pronto, aguardando entregador',
      [PEDIDO_STATUS.EM_ENTREGA]: 'Pedido saiu para entrega',
      [PEDIDO_STATUS.ENTREGUE]: 'Pedido entregue com sucesso',
      [PEDIDO_STATUS.CANCELADO]: 'Pedido cancelado'
    };

    return descriptions[status] || 'Status atualizado';
  }

  /**
   * Iniciar rastreamento de pedido
   */
  async iniciarRastreamento(pedidoId) {
    try {
      const pedido = await this.db.getPedidoById(pedidoId);
      if (!pedido) {
        throw new Error('Pedido não encontrado');
      }

      const trackingData = {
        pedido_id: pedidoId,
        status: pedido.status,
        initiated_at: new Date().toISOString(),
        last_update: new Date().toISOString()
      };

      this.activeTracking.set(pedidoId, trackingData);

      logger.logTracking('tracking_started', { pedido_id: pedidoId });

      return trackingData;

    } catch (error) {
      logger.error('Erro ao iniciar rastreamento:', error);
      throw error;
    }
  }

  /**
   * Parar rastreamento de pedido
   */
  pararRastreamento(pedidoId) {
    try {
      this.activeTracking.delete(pedidoId);
      logger.logTracking('tracking_stopped', { pedido_id: pedidoId });
    } catch (error) {
      logger.error('Erro ao parar rastreamento:', error);
    }
  }

  /**
   * Atualizar localização em tempo real
   */
  async atualizarLocalizacaoTempoReal(entregadorId, locationData, wsTracker) {
    try {
      // Salvar localização no banco
      await this.db.updateEntregadorLocation(entregadorId, locationData);

      // Buscar pedidos ativos do entregador
      const pedidosAtivos = await this.db.getPedidosEmEntregaPorEntregador(entregadorId);

      // Notificar via WebSocket para cada pedido
      if (wsTracker && pedidosAtivos.length > 0) {
        pedidosAtivos.forEach(pedido => {
          const updateData = {
            type: 'location_update',
            entregador: {
              id: entregadorId,
              latitude: locationData.latitude,
              longitude: locationData.longitude,
              timestamp: locationData.timestamp || new Date().toISOString()
            },
            estimativa_chegada: this.calcularTempoEntrega(locationData, pedido.endereco_entrega)
          };

          wsTracker.notificarAtualizacao(pedido.id, updateData);
        });
      }

      logger.logTracking('location_updated', {
        entregador_id: entregadorId,
        ...locationData
      });

      return true;

    } catch (error) {
      logger.error('Erro ao atualizar localização em tempo real:', error);
      throw error;
    }
  }

  /**
   * Obter dados completos de rastreamento
   */
  async obterDadosRastreamento(pedidoId) {
    try {
      const pedido = await this.db.getPedidoById(pedidoId);
      if (!pedido) {
        return null;
      }

      const cliente = await this.db.getClienteById(pedido.cliente_id);
      const timeline = await this.gerarTimelinePedido(pedidoId);
      
      let entregador = null;
      let entregadorLocation = null;

      // Se pedido está em entrega, buscar dados do entregador
      if (pedido.status === PEDIDO_STATUS.EM_ENTREGA && pedido.entregador_id) {
        entregadorLocation = await this.db.getEntregadorLocation(pedido.entregador_id);
        
        if (entregadorLocation) {
          entregador = {
            latitude: entregadorLocation.latitude,
            longitude: entregadorLocation.longitude,
            timestamp: entregadorLocation.timestamp,
            accuracy: entregadorLocation.accuracy
          };
        }
      }

      // Calcular estimativa
      const estimativa = this.calcularEstimativaEntrega(
        pedido, 
        entregadorLocation, 
        JSON.parse(pedido.endereco_entrega)
      );

      const dadosRastreamento = {
        pedido: {
          id: pedido.id,
          status: pedido.status,
          total: pedido.total,
          itens: JSON.parse(pedido.itens),
          created_at: pedido.created_at,
          updated_at: pedido.updated_at,
          cliente: {
            nome: cliente ? cliente.nome.split(' ')[0] : 'Cliente', // Apenas primeiro nome
          },
          endereco: JSON.parse(pedido.endereco_entrega)
        },
        entregador,
        estimativa_chegada: estimativa ? estimativa.estimativa_minutos : null,
        timeline,
        ultima_atualizacao: new Date().toISOString()
      };

      return dadosRastreamento;

    } catch (error) {
      logger.error('Erro ao obter dados de rastreamento:', error);
      throw error;
    }
  }

  /**
   * Notificar mudança de status
   */
  async notificarMudancaStatus(pedidoId, novoStatus, wsTracker) {
    try {
      const dadosAtualizados = await this.obterDadosRastreamento(pedidoId);
      
      if (wsTracker && dadosAtualizados) {
        wsTracker.notificarAtualizacao(pedidoId, {
          type: 'order_status_update',
          status: novoStatus,
          pedido: dadosAtualizados.pedido,
          estimativa_chegada: dadosAtualizados.estimativa_chegada,
          timeline: dadosAtualizados.timeline
        });
      }

      // Log específico para mudança de status
      logger.logTracking('status_changed', {
        pedido_id: pedidoId,
        novo_status: novoStatus
      });

      return true;

    } catch (error) {
      logger.error('Erro ao notificar mudança de status:', error);
      throw error;
    }
  }

  /**
   * Obter estatísticas de rastreamento
   */
  async obterEstatisticasRastreamento() {
    try {
      const stats = {
        pedidos_ativos: this.activeTracking.size,
        pedidos_rastreados: Array.from(this.activeTracking.keys()),
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
      };

      return stats;

    } catch (error) {
      logger.error('Erro ao obter estatísticas de rastreamento:', error);
      return null;
    }
  }

  /**
   * Limpar rastreamentos antigos
   */
  limparRastreamentosAntigos() {
    try {
      const agora = new Date();
      const limiteMinutos = 120; // 2 horas

      for (const [pedidoId, trackingData] of this.activeTracking.entries()) {
        const iniciado = new Date(trackingData.initiated_at);
        const diferencaMinutos = (agora - iniciado) / (1000 * 60);

        if (diferencaMinutos > limiteMinutos) {
          this.activeTracking.delete(pedidoId);
          logger.info('Rastreamento antigo removido', { pedido_id: pedidoId });
        }
      }

    } catch (error) {
      logger.error('Erro ao limpar rastreamentos antigos:', error);
    }
  }

  /**
   * Verificar se pedido está sendo rastreado
   */
  isBeingTracked(pedidoId) {
    return this.activeTracking.has(pedidoId);
  }

  /**
   * Obter todos os pedidos sendo rastreados
   */
  getActiveTrackings() {
    return Array.from(this.activeTracking.keys());
  }

  /**
   * Calcular métricas de tempo do pedido
   */
  async calcularMetricasTempo(pedidoId) {
    try {
      const pedido = await this.db.getPedidoById(pedidoId);
      const timeline = await this.gerarTimelinePedido(pedidoId);

      if (!pedido || timeline.length === 0) {
        return null;
      }

      const metricas = {
        pedido_id: pedidoId,
        tempo_total: null,
        tempo_preparo: null,
        tempo_entrega: null,
        tempo_por_status: {}
      };

      // Calcular tempo total se entregue
      if (pedido.status === PEDIDO_STATUS.ENTREGUE && pedido.delivered_at) {
        const inicio = new Date(pedido.created_at);
        const fim = new Date(pedido.delivered_at);
        metricas.tempo_total = Math.round((fim - inicio) / (1000 * 60)); // em minutos
      }

      // Calcular tempo por status
      for (let i = 0; i < timeline.length; i++) {
        const statusAtual = timeline[i];
        const proximoStatus = timeline[i + 1];

        if (proximoStatus) {
          const inicio = new Date(statusAtual.timestamp);
          const fim = new Date(proximoStatus.timestamp);
          const duracao = Math.round((fim - inicio) / (1000 * 60));
          
          metricas.tempo_por_status[statusAtual.status] = duracao;
        }
      }

      // Calcular tempo de preparo (confirmado até pronto)
      if (metricas.tempo_por_status[PEDIDO_STATUS.CONFIRMADO] && 
          metricas.tempo_por_status[PEDIDO_STATUS.PREPARANDO]) {
        metricas.tempo_preparo = 
          metricas.tempo_por_status[PEDIDO_STATUS.CONFIRMADO] + 
          metricas.tempo_por_status[PEDIDO_STATUS.PREPARANDO];
      }

      // Calcular tempo de entrega (em_entrega até entregue)
      if (metricas.tempo_por_status[PEDIDO_STATUS.EM_ENTREGA]) {
        metricas.tempo_entrega = metricas.tempo_por_status[PEDIDO_STATUS.EM_ENTREGA];
      }

      return metricas;

    } catch (error) {
      logger.error('Erro ao calcular métricas de tempo:', error);
      return null;
    }
  }

  /**
   * Obter URL de compartilhamento do rastreamento
   */
  gerarURLRastreamento(pedidoId, baseURL = 'http://localhost') {
    return `${baseURL}/rastreamento/${pedidoId}`;
  }

  /**
   * Validar dados de localização
   */
  validarDadosLocalizacao(locationData) {
    const { latitude, longitude, accuracy } = locationData;

    const erros = [];

    if (!latitude || !longitude) {
      erros.push('Latitude e longitude são obrigatórias');
    }

    if (Math.abs(latitude) > 90) {
      erros.push('Latitude deve estar entre -90 e 90');
    }

    if (Math.abs(longitude) > 180) {
      erros.push('Longitude deve estar entre -180 e 180');
    }

    if (accuracy && (accuracy < 0 || accuracy > 1000)) {
      erros.push('Accuracy deve estar entre 0 e 1000 metros');
    }

    return {
      isValid: erros.length === 0,
      errors: erros
    };
  }
}

// Iniciar limpeza automática de rastreamentos antigos
const trackingCleanupInterval = setInterval(() => {
  // Esta função será chamada nos instances da classe
}, 10 * 60 * 1000); // A cada 10 minutos

// Limpar interval quando processo terminar
process.on('SIGTERM', () => {
  clearInterval(trackingCleanupInterval);
});

module.exports = TrackingService;