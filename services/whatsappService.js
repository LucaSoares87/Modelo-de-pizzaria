// =====================================================
// services/whatsappService.js - SERVIÇO COMPLETO WHATSAPP
// =====================================================

const twilio = require('twilio');
const { passiraConfig } = require('../config/passira');

class WhatsAppService {
  constructor() {
    this.client = null;
    this.initialize();
  }

  initialize() {
    try {
      if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
        this.client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        console.log('✅ WhatsApp Service inicializado');
      } else {
        console.log('⚠️ WhatsApp Service em modo simulação (credenciais não configuradas)');
      }
    } catch (error) {
      console.error('❌ Erro ao inicializar WhatsApp Service:', error);
    }
  }

  // ==================== MÉTODOS DE ENVIO ====================

  /**
   * Enviar mensagem WhatsApp
   */
  async sendMessage(to, body, mediaUrl = null) {
    try {
      // Garantir formato correto do número
      const formattedNumber = this.formatPhoneNumber(to);
      
      if (!this.client) {
        console.log(`📱 [SIMULAÇÃO] WhatsApp para ${formattedNumber}: ${body.substring(0, 100)}...`);
        return { sid: 'simulated_' + Date.now(), status: 'sent' };
      }

      const messageData = {
        from: process.env.TWILIO_WHATSAPP_NUMBER,
        to: formattedNumber,
        body: body
      };

      if (mediaUrl) {
        messageData.mediaUrl = [mediaUrl];
      }

      const message = await this.client.messages.create(messageData);
      
      console.log(`✅ WhatsApp enviado para ${formattedNumber}: ${message.sid}`);
      return message;

    } catch (error) {
      console.error('❌ Erro ao enviar WhatsApp:', error);
      throw error;
    }
  }

  /**
   * Processar webhook do Twilio (mensagem recebida)
   */
  async processWebhook(req, res) {
    try {
      const { From, Body, ProfileName } = req.body;
      
      const phoneNumber = From; // Ex: whatsapp:+5581999887766
      const message = (Body || '').trim();
      const clientName = ProfileName || 'Cliente';
      
      console.log(`📱 Mensagem recebida de ${phoneNumber}: "${message}"`);

      // Buscar ou criar estado da conversa
      const db = req.app.get('db');
      let conversationState = await db.getConversationState(phoneNumber);
      
      // Se não existe, criar novo estado
      if (!conversationState) {
        // Tentar encontrar cliente pelo telefone
        const cliente = await db.findClienteByPhone(phoneNumber.replace('whatsapp:', ''));
        
        conversationState = {
          phone_number: phoneNumber,
          state: 'initial',
          cliente_id: cliente?.id || null,
          data: { cliente_nome: clientName }
        };

        await db.saveConversationState(
          phoneNumber, 
          'initial', 
          cliente?.id || null, 
          conversationState.data
        );
      }

      // Processar mensagem baseado no estado atual
      const response = await this.processMessage(message, conversationState, db);
      
      // Enviar resposta
      if (response) {
        await this.sendMessage(phoneNumber, response.text, response.media);
        
        // Atualizar estado se necessário
        if (response.newState) {
          await db.saveConversationState(
            phoneNumber, 
            response.newState, 
            conversationState.cliente_id,
            response.newData
          );
        }
      }

      // Responder ao Twilio com TwiML vazio
      res.type('text/xml').send('<Response></Response>');

    } catch (error) {
      console.error('❌ Erro no webhook WhatsApp:', error);
      res.type('text/xml').send('<Response></Response>');
    }
  }

  // ==================== LÓGICA DE CONVERSA ====================

  /**
   * Processar mensagem baseado no estado da conversa
   */
  async processMessage(message, state, db) {
    const messageLower = message.toLowerCase().trim();
    const cliente = state.cliente_id ? await db.getClienteById(state.cliente_id) : null;

    // Comandos globais (funcionam em qualquer estado)
    if (['oi', 'olá', 'menu', 'help', 'ajuda', 'inicio'].includes(messageLower)) {
      return this.handleGreeting(cliente, state.data?.cliente_nome);
    }

    // Estados específicos
    switch (state.state) {
      case 'initial':
      case 'menu':
        return this.handleMenuOption(messageLower, cliente, db);
        
      case 'waiting_address_confirmation':
        return this.handleAddressConfirmation(messageLower, state, db);
        
      case 'waiting_new_order':
        return this.handleNewOrderRedirect();
        
      default:
        return this.handleUnknownMessage(cliente);
    }
  }

  /**
   * Saudação inicial - diferente para cliente novo vs cadastrado
   */
  handleGreeting(cliente, clienteNome) {
    if (cliente) {
      // Cliente cadastrado
      const nome = cliente.nome.split(' ')[0]; // Primeiro nome
      return {
        text: passiraConfig.mensagens.boasVindas.clienteCadastrado(nome),
        newState: 'menu'
      };
    } else {
      // Cliente novo
      return {
        text: passiraConfig.mensagens.boasVindas.clienteNovo,
        newState: 'menu'
      };
    }
  }

  /**
   * Processar opções do menu principal
   */
  async handleMenuOption(option, cliente, db) {
    switch (option) {
      case '1':
        // Repetir último pedido
        if (!cliente) {
          return {
            text: `Para repetir um pedido, você precisa estar cadastrado.\n\nFaça seu primeiro pedido pelo site:\n👉 ${passiraConfig.empresa.website}`,
            newState: 'initial'
          };
        }
        
        return await this.handleRepeatOrder(cliente, db);

      case '2':
        // Fazer novo pedido
        return this.handleNewOrderRedirect();

      case '3':
        // Ver promoção do dia
        return this.handleDailyPromo();

      default:
        // Opção inválida
        const nome = cliente?.nome?.split(' ')[0] || 'Cliente';
        return {
          text: `Olá ${nome}! 😊\n\nDigite uma opção válida:\n\n*1* - Repetir último pedido\n*2* - Fazer novo pedido\n*3* - Ver promoção do dia\n\n📞 Ou ligue: ${passiraConfig.empresa.telefone}`,
          newState: 'menu'
        };
    }
  }

  /**
   * Repetir último pedido
   */
  async handleRepeatOrder(cliente, db) {
    try {
      // Buscar último pedido entregue
      const ultimoPedido = await db.getUltimoPedidoEntregue(cliente.id);
      
      if (!ultimoPedido) {
        return {
          text: `Você ainda não tem pedidos anteriores.\n\nFaça seu primeiro pedido pelo site:\n👉 ${passiraConfig.empresa.website}`,
          newState: 'initial'
        };
      }

      // Buscar endereço do cliente
      const enderecoCliente = JSON.parse(cliente.endereco);
      
      // Se cliente tem múltiplos endereços, perguntar qual usar
      // Por enquanto, usar o endereço principal
      const enderecoConfirmacao = `${enderecoCliente.rua}, ${enderecoCliente.numero}\n${enderecoCliente.bairro} - ${enderecoCliente.cidade}`;

      return {
        text: `Seu endereço de entrega é:\n\n📍 ${enderecoConfirmacao}\n\nDigite *1* para confirmar o endereço de entrega.\nDigite *2* para outro endereço.`,
        newState: 'waiting_address_confirmation',
        newData: {
          ultimo_pedido: ultimoPedido.id,
          endereco_atual: cliente.endereco
        }
      };

    } catch (error) {
      console.error('Erro ao processar repetição de pedido:', error);
      return {
        text: `Ops! Ocorreu um erro ao buscar seu último pedido.\n\nTente novamente ou faça um novo pedido:\n👉 ${passiraConfig.empresa.website}`,
        newState: 'initial'
      };
    }
  }

  /**
   * Confirmação de endereço
   */
  async handleAddressConfirmation(option, state, db) {
    const stateData = state.data || {};
    
    if (option === '1') {
      // Confirmar endereço - criar pedido baseado no template
      try {
        const ultimoPedidoId = stateData.ultimo_pedido;
        const ultimoPedido = await db.getPedidoById(ultimoPedidoId);
        
        if (!ultimoPedido) {
          throw new Error('Pedido template não encontrado');
        }

        // Criar novo pedido baseado no anterior
        const novoPedido = await db.createPedidoFromTemplate(
          ultimoPedido,
          state.cliente_id,
          stateData.endereco_atual
        );

        // Buscar cliente para notificação
        const cliente = await db.getClienteById(state.cliente_id);
        
        // Enviar notificação de confirmação
        const mensagemConfirmacao = this.gerarMensagemPedidoConfirmado(novoPedido);
        
        // Enviar notificação após tempo estipulado (simulado - 30 segundos)
        setTimeout(async () => {
          await this.enviarNotificacaoSaiuEntrega(novoPedido.id);
        }, 30000);

        return {
          text: mensagemConfirmacao,
          newState: 'initial'
        };

      } catch (error) {
        console.error('Erro ao confirmar pedido:', error);
        return {
          text: `Ops! Ocorreu um erro ao processar seu pedido.\n\nTente novamente pelo site:\n👉 ${passiraConfig.empresa.website}`,
          newState: 'initial'
        };
      }

    } else if (option === '2') {
      // Outro endereço - redirecionar para site
      return {
        text: `Faça seu pedido de forma rápida e prática pelo nosso site👇🏼\nAcesse: ${passiraConfig.empresa.website}`,
        newState: 'initial'
      };

    } else {
      // Opção inválida
      return {
        text: `Por favor, digite:\n\n*1* - Para confirmar o endereço\n*2* - Para usar outro endereço`,
        newState: 'waiting_address_confirmation'
      };
    }
  }

  /**
   * Redirecionar para novo pedido
   */
  handleNewOrderRedirect() {
    return {
      text: `Perfeito! Para fazer um novo pedido, acesse:\n👉 ${passiraConfig.empresa.website}\n\nTemos mais de 40 sabores de pizza te esperando! 🍕`,
      newState: 'initial'
    };
  }

  /**
   * Mostrar promoção do dia
   */
  handleDailyPromo() {
    const hoje = new Date();
    const diaSemana = hoje.getDay(); // 0=domingo, 1=segunda, etc.
    const diasPromocao = [2, 3, 4]; // terça, quarta, quinta
    
    let mensagem;
    
    if (diasPromocao.includes(diaSemana)) {
      // Dia de promoção
      mensagem = `🔥 *SUPER PROMOÇÃO HOJE!* 🔥\n\n🍕 *Pizza Grande*\n💰 *Apenas R$ 59,00*\n\n✨ Mais de 40 sabores disponíveis!\n\n🕐 *Válido até às 23:30*\n👉 *Peça já:* ${passiraConfig.empresa.website}`;
    } else {
      // Dia normal
      const proximoDiaPromocao = this.getProximoDiaPromocao();
      mensagem = `📋 *Cardápio Completo*\n\n🍕 Pizzas tradicionais\n🥡 Comida chinesa\n🍗 Frango à parmegiana\n🍟 Petiscos\n🥤 Bebidas\n\n🔥 *Próxima promoção:* ${proximoDiaPromocao}\n\n👉 *Confira tudo:* ${passiraConfig.empresa.website}`;
    }

    return {
      text: mensagem,
      newState: 'initial'
    };
  }

  /**
   * Mensagem para comando não reconhecido
   */
  handleUnknownMessage(cliente) {
    const nome = cliente?.nome?.split(' ')[0] || 'Cliente';
    return {
      text: `Olá ${nome}! 😊\n\nNão entendi sua mensagem. Digite:\n\n*1* - Repetir último pedido\n*2* - Fazer novo pedido\n*3* - Ver promoção do dia\n\nOu digite *menu* para ver as opções.`,
      newState: 'menu'
    };
  }

  // ==================== NOTIFICAÇÕES AUTOMÁTICAS ====================

  /**
   * Gerar mensagem de pedido confirmado
   */
  gerarMensagemPedidoConfirmado(pedido) {
    return passiraConfig.mensagens.pedidoConfirmado(pedido.id, pedido.total.toFixed(2));
  }

  /**
   * Enviar notificação de saiu para entrega (após tempo estipulado)
   */
  async enviarNotificacaoSaiuEntrega(pedidoId) {
    try {
      // Buscar pedido e cliente
      const db = require('../services/database'); // Importar database
      const pedido = await db.getPedidoById(pedidoId);
      const cliente = await db.getClienteById(pedido.cliente_id);
      
      if (!pedido || !cliente) {
        console.error('Pedido ou cliente não encontrado para notificação');
        return;
      }

      // Atualizar status do pedido para "em_entrega"
      await db.updatePedidoStatus(pedidoId, 'em_entrega');

      // Enviar notificação
      const mensagem = passiraConfig.mensagens.statusPedido.emEntrega(pedidoId);
      await this.sendMessage(`whatsapp:${cliente.telefone}`, mensagem);

      console.log(`✅ Notificação de entrega enviada para pedido ${pedidoId}`);

    } catch (error) {
      console.error('❌ Erro ao enviar notificação de entrega:', error);
    }
  }

  /**
   * Notificar pedido entregue
   */
  async notificarPedidoEntregue(pedido, cliente) {
    try {
      const mensagem = passiraConfig.mensagens.statusPedido.entregue(pedido.id);
      await this.sendMessage(`whatsapp:${cliente.telefone}`, mensagem);
      
      console.log(`✅ Notificação de entrega concluída enviada para pedido ${pedido.id}`);
    } catch (error) {
      console.error('❌ Erro ao notificar entrega concluída:', error);
    }
  }

  /**
   * Notificar novo pedido criado
   */
  async notificarPedidoCriado(pedido, cliente) {
    try {
      const mensagem = this.gerarMensagemPedidoConfirmado(pedido);
      await this.sendMessage(`whatsapp:${cliente.telefone}`, mensagem);
      
      // Programar notificações futuras
      this.programarNotificacoesStatus(pedido.id);
      
      console.log(`✅ Notificação de pedido criado enviada: ${pedido.id}`);
    } catch (error) {
      console.error('❌ Erro ao notificar pedido criado:', error);
    }
  }

  /**
   * Programar notificações de status (simuladas)
   */
  programarNotificacoesStatus(pedidoId) {
    // Preparando (5 minutos)
    setTimeout(async () => {
      await this.enviarNotificacaoStatus(pedidoId, 'preparando');
    }, 5 * 60 * 1000);

    // Pronto (20 minutos)
    setTimeout(async () => {
      await this.enviarNotificacaoStatus(pedidoId, 'pronto');
    }, 20 * 60 * 1000);

    // Saiu para entrega (25 minutos)
    setTimeout(async () => {
      await this.enviarNotificacaoSaiuEntrega(pedidoId);
    }, 25 * 60 * 1000);
  }

  /**
   * Enviar notificação de status
   */
  async enviarNotificacaoStatus(pedidoId, status) {
    try {
      const db = require('../services/database');
      const pedido = await db.getPedidoById(pedidoId);
      const cliente = await db.getClienteById(pedido.cliente_id);
      
      if (!pedido || !cliente) return;

      // Atualizar status no banco
      await db.updatePedidoStatus(pedidoId, status);

      // Enviar mensagem
      const mensagem = passiraConfig.mensagens.statusPedido[status](pedidoId);
      await this.sendMessage(`whatsapp:${cliente.telefone}`, mensagem);

      console.log(`✅ Notificação de status "${status}" enviada para pedido ${pedidoId}`);

    } catch (error) {
      console.error(`❌ Erro ao enviar notificação de status "${status}":`, error);
    }
  }

  // ==================== UTILITÁRIOS ====================

  /**
   * Formatar número de telefone para WhatsApp
   */
  formatPhoneNumber(phone) {
    // Remove todos os caracteres não numéricos
    let cleaned = phone.replace(/\D/g, '');
    
    // Se já tem prefixo whatsapp:, manter
    if (phone.startsWith('whatsapp:')) {
      return phone;
    }
    
    // Se não tem código do país, adicionar 55 (Brasil)
    if (!cleaned.startsWith('55')) {
      cleaned = '55' + cleaned;
    }
    
    return `whatsapp:+${cleaned}`;
  }

  /**
   * Obter próximo dia de promoção
   */
  getProximoDiaPromocao() {
    const hoje = new Date();
    const diaSemana = hoje.getDay();
    const diasPromocao = [2, 3, 4]; // terça, quarta, quinta
    const nomesDias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    
    // Encontrar próximo dia de promoção
    for (let i = 1; i <= 7; i++) {
      const proximoDia = (diaSemana + i) % 7;
      if (diasPromocao.includes(proximoDia)) {
        return nomesDias[proximoDia];
      }
    }
    
    return 'Terça-feira';
  }

  /**
   * Validar se é horário de funcionamento
   */
  isHorarioFuncionamento() {
    const agora = new Date();
    const hora = agora.getHours();
    const minuto = agora.getMinutes();
    const horaAtual = hora * 100 + minuto;
    
    // Horário: 18:00 às 23:30
    return horaAtual >= 1800 && horaAtual <= 2330;
  }

  /**
   * Limpar estados antigos (executar periodicamente)
   */
  async cleanupOldStates() {
    try {
      const db = require('../services/database');
      await db.query(`
        DELETE FROM conversation_states 
        WHERE updated_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)
      `);
      console.log('✅ Limpeza de estados antigos realizada');
    } catch (error) {
      console.error('❌ Erro na limpeza de estados:', error);
    }
  }
}

// ==================== WEBHOOK ROUTE ====================

/**
 * Route para webhook do Twilio
 */
function createWebhookRoute() {
  const express = require('express');
  const router = express.Router();
  
  router.post('/whatsapp', async (req, res) => {
    const whatsappService = new WhatsAppService();
    await whatsappService.processWebhook(req, res);
  });
  
  return router;
}

module.exports = {
  WhatsAppService,
  createWebhookRoute
};