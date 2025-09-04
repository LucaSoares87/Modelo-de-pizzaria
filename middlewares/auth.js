// src/middlewares/auth.js - middlewares mínimos (refatoração gradual)
const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) { req.user = { id: 'demo' }; return next(); } // fallback para dev
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'dev');
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido' });
  }
}

function authenticateEntregador(req, res, next) {
  return authenticate(req, res, next);
}

module.exports = { authenticate, authenticateEntregador };