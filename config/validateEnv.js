// config/validateEnv.js
const Joi = require('joi');

const schema = Joi.object({
  NODE_ENV: Joi.string().valid('development','production','test').default('development'),
  PORT: Joi.number().integer().min(1).max(65535).default(3000),
  JWT_SECRET: Joi.string().min(8).required(),
  SIMULATE_WHATSAPP: Joi.boolean().truthy('true','1').falsy('false','0').default(true),

  DB_TYPE: Joi.string().valid('sqlserver','mysql','postgresql').default('sqlserver'),
  DB_HOST: Joi.string().default('sqlserver'),
  DB_PORT: Joi.number().integer().default(1433),
  DB_NAME: Joi.string().default('pizzaria_passira_db'),
  DB_USER: Joi.string().default('sa'),
  DB_PASSWORD: Joi.string().allow('').default('PassiraDB2024!'),

  TWILIO_ACCOUNT_SID: Joi.string().allow(''),
  TWILIO_AUTH_TOKEN: Joi.string().allow(''),
  TWILIO_WHATSAPP_NUMBER: Joi.string().default('whatsapp:+14155238886'),
  TWILIO_CONTENT_SID: Joi.string().allow(''),
  TWILIO_CONTENT_VARS: Joi.string().allow(''),

  RATE_GENERAL_WINDOW_MS: Joi.number().integer().default(60000),
  RATE_GENERAL_MAX: Joi.number().integer().default(120),
  RATE_WEBHOOK_WINDOW_MS: Joi.number().integer().default(60000),
  RATE_WEBHOOK_MAX: Joi.number().integer().default(30),
}).unknown(true);

function validateEnv(env){
  const { value, error } = schema.validate(env, { abortEarly:false, convert:true });
  if (error){
    const msg = error.details.map(d => d.message).join('; ');
    throw new Error('ENV inválido: ' + msg);
  }
  return value;
}

module.exports = { validateEnv };