// ============================================
// src/shared/utils/crypto.utils.js
// Utilidades de criptografia compartilhadas
// ============================================

const crypto = typeof window !== 'undefined' 
  ? window.crypto 
  : require('crypto');

const CryptoUtils = {
  /**
   * Gerar hash SHA-256
   */
  async hash(text) {
    if (typeof window !== 'undefined') {
      // Browser
      const msgBuffer = new TextEncoder().encode(text);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } else {
      // Node.js
      return crypto.createHash('sha256').update(text).digest('hex');
    }
  },

  /**
   * Gerar UUID v4
   */
  generateUUID() {
    if (typeof window !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    
    // Fallback
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  /**
   * Gerar token aleatório
   */
  generateToken(length = 32) {
    if (typeof window !== 'undefined') {
      // Browser
      const array = new Uint8Array(length);
      crypto.getRandomValues(array);
      return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    } else {
      // Node.js
      return crypto.randomBytes(length).toString('hex');
    }
  },

  /**
   * Criptografar dados (simétrico)
   */
  async encrypt(text, password) {
    if (typeof window !== 'undefined') {
      // Browser - usando Web Crypto API
      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        enc.encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveBits', 'deriveKey']
      );

      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt,
          iterations: 100000,
          hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );

      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        enc.encode(text)
      );

      // Combinar salt + iv + encrypted
      const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
      combined.set(salt, 0);
      combined.set(iv, salt.length);
      combined.set(new Uint8Array(encrypted), salt.length + iv.length);

      return btoa(String.fromCharCode(...combined));
    } else {
      // Node.js
      const algorithm = 'aes-256-gcm';
      const salt = crypto.randomBytes(16);
      const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv(algorithm, key, iv);

      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      const authTag = cipher.getAuthTag();

      return Buffer.concat([salt, iv, authTag, Buffer.from(encrypted, 'hex')]).toString('base64');
    }
  },

  /**
   * Descriptografar dados
   */
  async decrypt(encryptedData, password) {
    if (typeof window !== 'undefined') {
      // Browser
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      
      const combined = new Uint8Array(atob(encryptedData).split('').map(char => char.charCodeAt(0)));
      const salt = combined.slice(0, 16);
      const iv = combined.slice(16, 28);
      const data = combined.slice(28);

      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        enc.encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveBits', 'deriveKey']
      );

      const key = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt,
          iterations: 100000,
          hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        true,
        ['decrypt']
      );

      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        data
      );

      return dec.decode(decrypted);
    } else {
      // Node.js
      const algorithm = 'aes-256-gcm';
      const buffer = Buffer.from(encryptedData, 'base64');
      
      const salt = buffer.slice(0, 16);
      const iv = buffer.slice(16, 28);
      const authTag = buffer.slice(28, 44);
      const encrypted = buffer.slice(44);

      const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
      const decipher = crypto.createDecipheriv(algorithm, key, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted, null, 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    }
  },

  /**
   * Comparar hashes de forma segura (timing-safe)
   */
  compareHashes(hash1, hash2) {
    if (typeof window !== 'undefined') {
      // Browser - comparação simples (não é timing-safe)
      return hash1 === hash2;
    } else {
      // Node.js - timing-safe
      const buf1 = Buffer.from(hash1);
      const buf2 = Buffer.from(hash2);
      return crypto.timingSafeEqual(buf1, buf2);
    }
  }
};

module.exports = CryptoUtils;
