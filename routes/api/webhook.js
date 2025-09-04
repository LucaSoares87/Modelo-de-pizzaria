// ==========================================

const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');
const { validateTwilioWebhook } = require('../middlewares/twilioValidator');

// Webhook do WhatsApp
router.post('/whatsapp', validateTwilioWebhook, webhookController.handleWhatsApp);

module.exports = router;

// ==========================================