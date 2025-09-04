// src/services/notificationService.js - stub
module.exports = {
  async notificarPedidoConfirmado(pedido, cliente) { console.log('[Notif] Pedido confirmado', pedido.id); },
  async notificarMudancaStatus(pedido, cliente, status) { console.log('[Notif] Status', status); },
  async notificarEmEntrega(pedido, cliente) { console.log('[Notif] Em entrega', pedido.id); },
  async notificarEntregaConcluida(pedido, cliente) { console.log('[Notif] Entregue', pedido.id); }
};