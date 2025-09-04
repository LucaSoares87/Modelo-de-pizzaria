// src/middlewares/validators.js - validações mínimas
function validateCliente(req, res, next) { return next(); }
function validatePedido(req, res, next) { return next(); }
module.exports = { validateCliente, validatePedido };