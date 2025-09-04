// ============================================
// src/backend/utils/helpers.js
// ============================================

const crypto = require('crypto');

/**
 * Funções auxiliares do sistema
 */
const helpers = {
  /**
   * Formatar valor monetário para Real brasileiro
   */
  formatCurrency: (value) => {
    if (typeof value !== 'number') {
      value = parseFloat(value) || 0;
    }
    return `R$ ${value.toFixed(2).replace('.', ',')}`;
  },

  /**
   * Gerar ID único para pedido
   */
  generateOrderId: () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `#${timestamp}${random}`;
  },

  /**
   * Calcular tempo estimado de entrega
   */
  calculateDeliveryTime: (distance, isPeakHour = false) => {
    const baseTime = 20; // minutos base
    const timePerKm = 8; // minutos por km
    const peakMultiplier = isPeakHour ? 1.5 : 1;
    
    return Math.round((baseTime + (distance * timePerKm)) * peakMultiplier);
  },

  /**
   * Gerar código de rastreamento
   */
  generateTrackingCode: () => {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  },

  /**
   * Formatar número de telefone brasileiro
   */
  formatPhoneNumber: (phone) => {
    const cleaned = phone.replace(/\D/g, '');
    
    if (cleaned.length === 11) {
      return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
    } else if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 6)}-${cleaned.slice(6)}`;
    }
    
    return phone;
  },

  /**
   * Calcular distância entre dois pontos (Haversine)
   */
  calculateDistance: (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Raio da Terra em km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distância em km
  },

  /**
   * Gerar slug a partir de string
   */
  generateSlug: (text) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  },

  /**
   * Validar horário de funcionamento
   */
  isBusinessOpen: () => {
    const now = new Date();
    const day = now.getDay();
    const hour = now.getHours();
    const minutes = now.getMinutes();
    const currentTime = hour + minutes / 60;

    // Fechado às segundas (dia 1)
    if (day === 1) return false;

    // Horário de funcionamento: 18h às 23h30
    const openTime = 18;
    const closeTime = 23.5;

    return currentTime >= openTime && currentTime <= closeTime;
  },

  /**
   * Calcular taxa de entrega baseada na distância
   */
  calculateDeliveryFee: (distance) => {
    const baseFee = 5.00;
    const feePerKm = 2.00;
    const maxFee = 15.00;

    const fee = baseFee + (distance * feePerKm);
    return Math.min(fee, maxFee);
  },

  /**
   * Sanitizar entrada do usuário
   */
  sanitizeInput: (input) => {
    if (typeof input !== 'string') return input;
    
    return input
      .trim()
      .replace(/[<>]/g, '')
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '\\"');
  },

  /**
   * Gerar código de cupom
   */
  generateCouponCode: (prefix = 'PASSIRA') => {
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}${random}`;
  },

  /**
   * Converter minutos em formato legível
   */
  minutesToReadable: (minutes) => {
    if (minutes < 60) {
      return `${minutes} minutos`;
    }
    
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (mins === 0) {
      return `${hours} hora${hours > 1 ? 's' : ''}`;
    }
    
    return `${hours}h ${mins}min`;
  },

  /**
   * Validar se é horário de pico
   */
  isPeakHour: () => {
    const hour = new Date().getHours();
    // Horário de pico: 19h-21h e 22h-23h (sexta e sábado)
    const day = new Date().getDay();
    const isWeekend = day === 5 || day === 6;
    
    if (isWeekend) {
      return (hour >= 19 && hour <= 21) || (hour >= 22 && hour <= 23);
    }
    
    return hour >= 19 && hour <= 21;
  },

  /**
   * Formatar data para exibição
   */
  formatDate: (date, format = 'DD/MM/YYYY HH:mm') => {
    const d = new Date(date);
    
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    
    return format
      .replace('DD', day)
      .replace('MM', month)
      .replace('YYYY', year)
      .replace('HH', hours)
      .replace('mm', minutes);
  }
};

module.exports = helpers;