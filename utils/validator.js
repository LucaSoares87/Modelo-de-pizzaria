// src/backend/utils/validator.js - Utilitários de validação

/**
 * Validar CPF brasileiro
 */
function validateCPF(cpf) {
  if (!cpf) return false;
  
  // Remove caracteres não numéricos
  const cpfNumbers = cpf.replace(/\D/g, '');
  
  // CPF deve ter 11 dígitos
  if (cpfNumbers.length !== 11) return false;
  
  // CPFs inválidos conhecidos
  const invalidCPFs = [
    '00000000000', '11111111111', '22222222222', '33333333333',
    '44444444444', '55555555555', '66666666666', '77777777777',
    '88888888888', '99999999999'
  ];
  
  if (invalidCPFs.includes(cpfNumbers)) return false;
  
  // Validação dos dígitos verificadores
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpfNumbers.charAt(i)) * (10 - i);
  }
  
  let digit1 = 11 - (sum % 11);
  if (digit1 === 10 || digit1 === 11) digit1 = 0;
  
  if (digit1 !== parseInt(cpfNumbers.charAt(9))) return false;
  
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpfNumbers.charAt(i)) * (11 - i);
  }
  
  let digit2 = 11 - (sum % 11);
  if (digit2 === 10 || digit2 === 11) digit2 = 0;
  
  return digit2 === parseInt(cpfNumbers.charAt(10));
}

/**
 * Validar telefone brasileiro
 */
function validateTelefone(telefone) {
  if (!telefone) return false;
  
  // Remove caracteres não numéricos
  const phoneNumbers = telefone.replace(/\D/g, '');
  
  // Telefone brasileiro pode ter:
  // - 10 dígitos: (XX) XXXX-XXXX (fixo)
  // - 11 dígitos: (XX) 9XXXX-XXXX (celular)
  // - 13 dígitos: 55 (XX) 9XXXX-XXXX (com código do país)
  if (![10, 11, 13].includes(phoneNumbers.length)) return false;
  
  // Se tem 13 dígitos, deve começar com 55
  if (phoneNumbers.length === 13 && !phoneNumbers.startsWith('55')) {
    return false;
  }
  
  // Se tem 11 dígitos, o terceiro deve ser 9 (celular)
  if (phoneNumbers.length === 11 && phoneNumbers.charAt(2) !== '9') {
    return false;
  }
  
  // Se tem 13 dígitos, o quinto deve ser 9 (celular com código do país)
  if (phoneNumbers.length === 13 && phoneNumbers.charAt(4) !== '9') {
    return false;
  }
  
  // Validar DDD (códigos válidos do Brasil)
  const validDDDs = [
    '11', '12', '13', '14', '15', '16', '17', '18', '19', // SP
    '21', '22', '24', // RJ/ES
    '27', '28', // ES
    '31', '32', '33', '34', '35', '37', '38', // MG
    '41', '42', '43', '44', '45', '46', // PR
    '47', '48', '49', // SC
    '51', '53', '54', '55', // RS
    '61', // DF/GO
    '62', '64', // GO
    '63', // TO
    '65', '66', // MT
    '67', // MS
    '68', // AC
    '69', // RO
    '71', '73', '74', '75', '77', // BA
    '79', // SE
    '81', '87', // PE
    '82', // AL
    '83', // PB
    '84', // RN
    '85', '88', // CE
    '86', '89', // PI
    '91', '93', '94', // PA
    '92', '97', // AM
    '95', // RR
    '96', // AP
    '98', '99' // MA
  ];
  
  let ddd;
  if (phoneNumbers.length === 13) {
    ddd = phoneNumbers.substring(2, 4);
  } else {
    ddd = phoneNumbers.substring(0, 2);
  }
  
  return validDDDs.includes(ddd);
}

/**
 * Validar email
 */
function validateEmail(email) {
  if (!email) return false;
  
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email);
}

/**
 * Validar CEP brasileiro
 */
function validateCEP(cep) {
  if (!cep) return false;
  
  // Remove caracteres não numéricos
  const cepNumbers = cep.replace(/\D/g, '');
  
  // CEP deve ter 8 dígitos
  if (cepNumbers.length !== 8) return false;
  
  // CEP não pode ser 00000000
  if (cepNumbers === '00000000') return false;
  
  return true;
}

/**
 * Validar CNPJ brasileiro
 */
function validateCNPJ(cnpj) {
  if (!cnpj) return false;
  
  // Remove caracteres não numéricos
  const cnpjNumbers = cnpj.replace(/\D/g, '');
  
  // CNPJ deve ter 14 dígitos
  if (cnpjNumbers.length !== 14) return false;
  
  // CNPJs inválidos conhecidos
  const invalidCNPJs = [
    '00000000000000', '11111111111111', '22222222222222', '33333333333333',
    '44444444444444', '55555555555555', '66666666666666', '77777777777777',
    '88888888888888', '99999999999999'
  ];
  
  if (invalidCNPJs.includes(cnpjNumbers)) return false;
  
  // Validação dos dígitos verificadores
  let sum = 0;
  let weight = 5;
  
  for (let i = 0; i < 12; i++) {
    sum += parseInt(cnpjNumbers.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  let digit1 = sum % 11;
  digit1 = digit1 < 2 ? 0 : 11 - digit1;
  
  if (digit1 !== parseInt(cnpjNumbers.charAt(12))) return false;
  
  sum = 0;
  weight = 6;
  
  for (let i = 0; i < 13; i++) {
    sum += parseInt(cnpjNumbers.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  let digit2 = sum % 11;
  digit2 = digit2 < 2 ? 0 : 11 - digit2;
  
  return digit2 === parseInt(cnpjNumbers.charAt(13));
}

/**
 * Validar senha forte
 */
function validatePassword(password, minLength = 6) {
  if (!password) return { isValid: false, errors: ['Senha é obrigatória'] };
  
  const errors = [];
  
  if (password.length < minLength) {
    errors.push(`Senha deve ter pelo menos ${minLength} caracteres`);
  }
  
  if (password.length > 128) {
    errors.push('Senha não pode ter mais que 128 caracteres');
  }
  
  // Verificações opcionais para senha forte
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  
  if (!hasLetter) {
    errors.push('Senha deve conter pelo menos uma letra');
  }
  
  const strength = {
    score: 0,
    feedback: []
  };
  
  if (password.length >= 8) strength.score += 1;
  if (hasNumber) strength.score += 1;
  if (hasSpecialChar) strength.score += 1;
  if (hasUpperCase && hasLowerCase) strength.score += 1;
  
  return {
    isValid: errors.length === 0,
    errors,
    strength: {
      score: strength.score,
      level: strength.score <= 1 ? 'fraca' : strength.score <= 2 ? 'média' : 'forte',
      hasNumber,
      hasSpecialChar,
      hasUpperCase,
      hasLowerCase
    }
  };
}

/**
 * Validar dados de cliente
 */
function validateClienteData(data) {
  const errors = [];
  
  if (!data.nome || data.nome.trim().length === 0) {
    errors.push('Nome é obrigatório');
  }
  
  if (data.nome && data.nome.length < 2) {
    errors.push('Nome deve ter pelo menos 2 caracteres');
  }
  
  if (!validateTelefone(data.telefone)) {
    errors.push('Telefone inválido');
  }
  
  if (data.cpf && !validateCPF(data.cpf)) {
    errors.push('CPF inválido');
  }
  
  if (data.email && !validateEmail(data.email)) {
    errors.push('Email inválido');
  }
  
  if (data.endereco) {
    const enderecoErrors = validateEndereco(data.endereco);
    errors.push(...enderecoErrors);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validar dados de entregador
 */
function validateEntregadorData(data) {
  const errors = [];
  
  if (!data.nome || data.nome.trim().length === 0) {
    errors.push('Nome é obrigatório');
  }
  
  if (!validateTelefone(data.telefone)) {
    errors.push('Telefone inválido');
  }
  
  if (data.email && !validateEmail(data.email)) {
    errors.push('Email inválido');
  }
  
  if (data.cnh) {
    const cnhNumbers = data.cnh.replace(/\D/g, '');
    if (cnhNumbers.length !== 11) {
      errors.push('CNH deve ter 11 dígitos');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validar endereço
 */
function validateEndereco(endereco) {
  const errors = [];
  
  if (!endereco || typeof endereco !== 'object') {
    errors.push('Endereço deve ser um objeto válido');
    return errors;
  }
  
  if (!endereco.endereco || endereco.endereco.trim().length === 0) {
    errors.push('Logradouro é obrigatório');
  }
  
  if (!endereco.bairro || endereco.bairro.trim().length === 0) {
    errors.push('Bairro é obrigatório');
  }
  
  if (!endereco.cidade || endereco.cidade.trim().length === 0) {
    errors.push('Cidade é obrigatória');
  }
  
  if (endereco.cep && !validateCEP(endereco.cep)) {
    errors.push('CEP inválido');
  }
  
  if (endereco.numero && endereco.numero.toString().length > 10) {
    errors.push('Número do endereço muito longo');
  }
  
  return errors;
}

/**
 * Validar coordenadas GPS
 */
function validateCoordinates(latitude, longitude) {
  const errors = [];
  
  if (latitude === undefined || latitude === null) {
    errors.push('Latitude é obrigatória');
  } else {
    const lat = parseFloat(latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      errors.push('Latitude deve estar entre -90 e 90');
    }
  }
  
  if (longitude === undefined || longitude === null) {
    errors.push('Longitude é obrigatória');
  } else {
    const lng = parseFloat(longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) {
      errors.push('Longitude deve estar entre -180 e 180');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validar dados de produto
 */
function validateProdutoData(data) {
  const errors = [];
  
  if (!data.nome || data.nome.trim().length === 0) {
    errors.push('Nome é obrigatório');
  }
  
  if (!data.categoria || data.categoria.trim().length === 0) {
    errors.push('Categoria é obrigatória');
  }
  
  if (!data.preco || data.preco <= 0) {
    errors.push('Preço deve ser maior que zero');
  }
  
  if (data.preco && data.preco > 999.99) {
    errors.push('Preço não pode ser maior que R$ 999,99');
  }
  
  if (data.imagem_url) {
    const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
    if (!urlRegex.test(data.imagem_url)) {
      errors.push('URL da imagem deve ser válida');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Sanitizar string removendo caracteres perigosos
 */
function sanitizeString(str) {
  if (!str || typeof str !== 'string') return '';
  
  return str
    .trim()
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove scripts
    .replace(/[<>]/g, '') // Remove < e >
    .substring(0, 1000); // Limita tamanho
}

/**
 * Validar JSON
 */
function validateJSON(jsonString) {
  try {
    JSON.parse(jsonString);
    return { isValid: true };
  } catch (error) {
    return { isValid: false, error: error.message };
  }
}

/**
 * Validar formato de data
 */
function validateDate(dateString) {
  if (!dateString) return false;
  
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
}

/**
 * Validar faixa de valores numéricos
 */
function validateNumberRange(value, min, max) {
  const num = parseFloat(value);
  
  if (isNaN(num)) {
    return { isValid: false, error: 'Valor deve ser um número' };
  }
  
  if (num < min) {
    return { isValid: false, error: `Valor deve ser maior ou igual a ${min}` };
  }
  
  if (num > max) {
    return { isValid: false, error: `Valor deve ser menor ou igual a ${max}` };
  }
  
  return { isValid: true, value: num };
}

/**
 * Validar formato de moeda brasileira
 */
function validateCurrency(value) {
  if (!value) return false;
  
  // Aceita formatos: 10.50, R$ 10,50, 10,50
  const currencyRegex = /^R?\$?\s?\d{1,3}(?:\.\d{3})*(?:,\d{2})?$/;
  return currencyRegex.test(value.toString().trim());
}

/**
 * Normalizar telefone brasileiro
 */
function normalizeTelefone(telefone) {
  if (!telefone) return null;
  
  const numbers = telefone.replace(/\D/g, '');
  
  // Se não tem código do país, adicionar
  if (numbers.length === 11 && numbers.startsWith('9')) {
    return `+55${numbers}`;
  }
  
  if (numbers.length === 10) {
    return `+55${numbers}`;
  }
  
  if (numbers.length === 13 && numbers.startsWith('55')) {
    return `+${numbers}`;
  }
  
  return telefone;
}

/**
 * Normalizar CPF
 */
function normalizeCPF(cpf) {
  if (!cpf) return null;
  
  const numbers = cpf.replace(/\D/g, '');
  
  if (numbers.length === 11) {
    return `${numbers.substring(0,3)}.${numbers.substring(3,6)}.${numbers.substring(6,9)}-${numbers.substring(9,11)}`;
  }
  
  return cpf;
}

/**
 * Validar múltiplos campos de uma vez
 */
function validateFields(data, rules) {
  const errors = {};
  
  Object.keys(rules).forEach(field => {
    const rule = rules[field];
    const value = data[field];
    
    if (rule.required && (!value || (typeof value === 'string' && value.trim().length === 0))) {
      errors[field] = `${field} é obrigatório`;
      return;
    }
    
    if (value && rule.type) {
      switch (rule.type) {
        case 'email':
          if (!validateEmail(value)) {
            errors[field] = `${field} deve ser um email válido`;
          }
          break;
        case 'telefone':
          if (!validateTelefone(value)) {
            errors[field] = `${field} deve ser um telefone válido`;
          }
          break;
        case 'cpf':
          if (!validateCPF(value)) {
            errors[field] = `${field} deve ser um CPF válido`;
          }
          break;
        case 'number':
          if (isNaN(parseFloat(value))) {
            errors[field] = `${field} deve ser um número`;
          }
          break;
      }
    }
    
    if (value && rule.minLength && value.length < rule.minLength) {
      errors[field] = `${field} deve ter pelo menos ${rule.minLength} caracteres`;
    }
    
    if (value && rule.maxLength && value.length > rule.maxLength) {
      errors[field] = `${field} não pode ter mais que ${rule.maxLength} caracteres`;
    }
  });
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

module.exports = {
  validateCPF,
  validateTelefone,
  validateEmail,
  validateCEP,
  validateCNPJ,
  validatePassword,
  validateClienteData,
  validateEntregadorData,
  validateEndereco,
  validateCoordinates,
  validateProdutoData,
  sanitizeString,
  validateJSON,
  validateDate,
  validateNumberRange,
  validateCurrency,
  normalizeTelefone,
  normalizeCPF,
  validateFields
};