// workers/notifications.js - Worker de Notificações da Pizzaria Passira

const Redis = require('redis');
const twilio = require('twilio');

// Configurações
const config = {
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    whatsappNumber: process.env.TWILIO_WHATSAPP_NUMBER
  }
};

// Inicializar Redis
const redisClient = Redis.createClient({
  url: config.redis.url
});

// Inicializar Twilio
const twilioClient = twilio(config.twilio.accountSid, config.twilio.authToken);

// Conectar ao Redis
async function connectRedis() {
  try {
    await redisClient.connect();
    console.log('✅ Worker Notificações: Redis conectado');
  } catch (error) {
    console.error('❌ Erro ao conectar Redis:', error);
    process.exit(1);
  }
}

// Processar fila de notificações
async function processNotificationQueue() {
  try {
    // Buscar notificação da fila
    const notification = await redisClient.brPop('notifications:queue', 0);
    
    if (!notification) {
      return;
    }
    
    const data = JSON.parse(notification.element);
    console.log('📨 Processando notificação:', data.type);
    
    switch (data.type) {
      case 'whatsapp':
        await sendWhatsAppMessage(data);
        break;
        
      case 'sms':
        await sendSMS(data);
        break;
        
      case 'email':
        await sendEmail(data);
        break;
        
      case 'push':
        await sendPushNotification(data);
        break;
        
      default:
        console.log('❓ Tipo de notificação desconhecido:', data.type);
    }
    
    // Salvar no histórico
    await saveNotificationHistory(data);
    
  } catch (error) {
    console.error('❌ Erro ao processar notificação:', error);
    
    // Recolocar na fila para retry
    if (notification) {
      await redisClient.lPush('notifications:queue:retry', JSON.stringify(notification));
    }
  }
}

// Enviar mensagem WhatsApp
async function sendWhatsAppMessage(data) {
  try {
    const message = await twilioClient.messages.create({
      from: config.twilio.whatsappNumber,
      to: `whatsapp:${data.to}`,
      body: data.message
    });
    
    console.log(`✅ WhatsApp enviado para ${data.to}: ${message.sid}`);
    return message.sid;
    
  } catch (error) {
    console.error('❌ Erro ao enviar WhatsApp:', error);
    throw error;
  }
}

// Enviar SMS
async function sendSMS(data) {
  try {
    const message = await twilioClient.messages.create({
      from: config.twilio.whatsappNumber.replace('whatsapp:', ''),
      to: data.to,
      body: data.message
    });
    
    console.log(`✅ SMS enviado para ${data.to}: ${message.sid}`);
    return message.sid;
    
  } catch (error) {
    console.error('❌ Erro ao enviar SMS:', error);
    throw error;
  }
}

// Enviar Email (implementar com nodemailer)
async function sendEmail(data) {
  // TODO: Implementar envio de email
  console.log('📧 Email seria enviado para:', data.to);
}

// Enviar Push Notification
async function sendPushNotification(data) {
  // TODO: Implementar push notifications
  console.log('📱 Push notification seria enviada para:', data.deviceToken);
}

// Salvar histórico de notificações
async function saveNotificationHistory(data) {
  const historyKey = `notifications:history:${Date.now()}`;
  await redisClient.setEx(historyKey, 86400 * 30, JSON.stringify({
    ...data,
    sentAt: new Date().toISOString()
  }));
}

// Templates de mensagens
const messageTemplates = {
  orderConfirmed: (name, orderId) => 
    `🍕 Olá ${name}! Seu pedido #${orderId} foi confirmado e está sendo preparado! Tempo estimado: 30-45 minutos.`,
  
  orderReady: (name, orderId) => 
    `🎉 ${name}, seu pedido #${orderId} está pronto! O entregador já está a caminho. 🏍️`,
  
  orderDelivered: (name, orderId) => 
    `✅ ${name}, seu pedido #${orderId} foi entregue! Obrigado pela preferência. Avalie sua experiência: https://pizzaria-passira.com/avaliar/${orderId}`,
  
  promotion: (name, promo) => 
    `🎯 ${name}, promoção especial para você! ${promo.description}. Válido até ${promo.validUntil}. Peça agora: https://pizzaria-passira.com`,
  
  birthday: (name) => 
    `🎂 Feliz aniversário, ${name}! 🎉 A Pizzaria Passira tem um presente especial para você: 20% de desconto no seu pedido hoje! Use o código: PARABENS`,
  
  abandoned: (name) => 
    `🛒 ${name}, você esqueceu alguns itens deliciosos no seu carrinho! Que tal finalizar seu pedido? https://pizzaria-passira.com/carrinho`
};

// Processar notificações agendadas
async function processScheduledNotifications() {
  try {
    const now = Date.now();
    const scheduled = await redisClient.zRangeByScore('notifications:scheduled', 0, now);
    
    for (const item of scheduled) {
      const notification = JSON.parse(item);
      await redisClient.lPush('notifications:queue', JSON.stringify(notification));
      await redisClient.zRem('notifications:scheduled', item);
      console.log('⏰ Notificação agendada adicionada à fila');
    }
  } catch (error) {
    console.error('❌ Erro ao processar notificações agendadas:', error);
  }
}

// Loop principal do worker
async function startWorker() {
  console.log('🚀 Worker de Notificações iniciado');
  console.log('📱 WhatsApp configurado:', config.twilio.whatsappNumber);
  
  await connectRedis();
  
  // Processar fila continuamente
  while (true) {
    await processNotificationQueue();
    
    // Verificar notificações agendadas a cada minuto
    if (Date.now() % 60000 < 1000) {
      await processScheduledNotifications();
    }
    
    // Pequena pausa para não sobrecarregar
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('⚠️ SIGINT recebido, encerrando worker...');
  await redisClient.quit();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('⚠️ SIGTERM recebido, encerrando worker...');
  await redisClient.quit();
  process.exit(0);
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  console.error('❌ Erro não capturado:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promise rejeitada:', reason);
  process.exit(1);
});

// Iniciar worker
startWorker().catch(error => {
  console.error('❌ Erro fatal no worker:', error);
  process.exit(1);
});

// Exportar para testes
module.exports = {
  sendWhatsAppMessage,
  sendSMS,
  sendEmail,
  sendPushNotification,
  messageTemplates
};