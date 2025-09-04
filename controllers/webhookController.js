// ==========================================

const whatsappService = require('../services/whatsappService');

class WebhookController {
  async handleWhatsApp(req, res, next) {
    try {
      const { From, Body, ProfileName } = req.body;
      const phoneNumber = From.replace('whatsapp:', '');
      const message = Body.trim().toLowerCase();

      // Processar mensagem
      const response = await whatsappService.processMessage(phoneNumber, message, ProfileName);

      // Enviar resposta
      await whatsappService.sendMessage(From, response);

      res.sendStatus(200);

    } catch (error) {
      console.error('Erro no webhook WhatsApp:', error);
      res.sendStatus(200); // Sempre retornar 200 para o Twilio
    }
  }
}

module.exports = new WebhookController();

// ==========================================