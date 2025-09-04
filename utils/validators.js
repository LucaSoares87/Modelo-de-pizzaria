/ ============================================
// src/backend/utils/validators.js (melhorado)
// ============================================

/**
 * Validadores customizados para o sistema
 */
const validators = {
  /**
   * Validar CPF brasileiro
   */
  isValidCPF: (cpf) => {
    cpf = cpf.replace(/\D/g, '');
    
    if (cpf.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(cpf)) return false;
    
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cpf.charAt(i)) * (10 - i);
    }
    
    let remainder = (sum * 10) % 11;
    if (remainder === 10) remainder = 0;
    if (remainder !== parseInt(cpf.charAt(9))) return false;
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cpf.charAt(i)) * (11 - i);
    }
    
    remainder = (sum * 10) % 11;
    if (remainder === 10) remainder = 0;
    if (remainder !== parseInt(cpf.charAt(10))) return false;
    
    return true;
  },

  /**
   * Validar CNPJ brasileiro
   */
  isValidCNPJ: (cnpj) => {
    cnpj = cnpj.replace(/\D/g, '');
    
    if (cnpj.length !== 14) return false;
    if (/^(\d)\1{13}$/.test(cnpj)) return false;
    
    let size = cnpj.length - 2;
    let numbers = cnpj.substring(0, size);
    const digits = cnpj.substring(size);
    let sum = 0;
    let pos = size - 7;
    
    for (let i = size; i >= 1; i--) {
      sum += numbers.charAt(size - i) * pos--;
      if (pos < 2) pos = 9;
    }
    
    let result = sum % 11 < 2 ? 0 : 11 - sum % 11;
    if (result !== parseInt(digits.charAt(0))) return false;
    
    size = size + 1;
    numbers = cnpj.substring(0, size);
    sum = 0;
    pos = size - 7;
    
    for (let i = size; i >= 1; i--) {
      sum += numbers.charAt(size - i) * pos--;
      if (pos < 2) pos = 9;
    }
    
    result = sum % 11 < 2 ? 0 : 11 - sum % 11;
    if (result !== parseInt(digits.charAt(1))) return false;
    
    return true;
  },

  /**
   * Validar telefone brasileiro
   */
  isValidPhone: (phone) => {
    const cleaned = phone.replace(/\D/g, '');
    // Aceita números com 10 ou 11 dígitos
    return cleaned.length === 10 || cleaned.length === 11;
  },

  /**
   * Validar CEP brasileiro
   */
  isValidCEP: (cep) => {
    const cleaned = cep.replace(/\D/g, '');
    return cleaned.length === 8;
  },

  /**
   * Validar email
   */
  isValidEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Validar senha forte
   */
  isStrongPassword: (password) => {
    // Mínimo 8 caracteres, pelo menos 1 letra, 1 número
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/;
    return passwordRegex.test(password);
  },

  /**
   * Validar cartão de crédito (algoritmo de Luhn)
   */
  isValidCreditCard: (cardNumber) => {
    const cleaned = cardNumber.replace(/\D/g, '');
    
    if (cleaned.length < 13 || cleaned.length > 19) return false;
    
    let sum = 0;
    let isEven = false;
    
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned.charAt(i));
      
      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }
      
      sum += digit;
      isEven = !isEven;
    }
    
    return sum % 10 === 0;
  },

  /**
   * Validar valor monetário
   */
  isValidMoney: (value) => {
    if (typeof value === 'number') return value >= 0;
    const moneyRegex = /^\d+(\.\d{1,2})?$/;
    return moneyRegex.test(value) && parseFloat(value) >= 0;
  },

  /**
   * Validar coordenadas GPS
   */
  isValidCoordinates: (lat, lon) => {
    return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
  },

  /**
   * Validar horário (HH:MM)
   */
  isValidTime: (time) => {
    const timeRegex = /^([01]?[0-9]|2[0-3]):([0-5][0-9])$/;
    return timeRegex.test(time);
  },

  /**
   * Validar data futura
   */
  isFutureDate: (date) => {
    const inputDate = new Date(date);
    const now = new Date();
    return inputDate > now;
  },

  /**
   * Validar idade mínima
   */
  isMinimumAge: (birthDate, minAge = 18) => {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age >= minAge;
  }
};

module.exports = validators;