// src/middlewares/twilioValidator.js - validação mínima (aceita tudo em dev)
function validateTwilioWebhook(req, res, next) { return next(); }
module.exports = { validateTwilioWebhook };