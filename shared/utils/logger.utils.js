/ ============================================
// src/shared/utils/logger.utils.js
// Utilidades de logging compartilhadas
// ============================================

const LogLevels = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  FATAL: 4
};

class Logger {
  constructor(name, level = LogLevels.INFO) {
    this.name = name;
    this.level = level;
  }

  format(level, message, data) {
    const timestamp = new Date().toISOString();
    const levelName = Object.keys(LogLevels).find(key => LogLevels[key] === level);
    
    return {
      timestamp,
      level: levelName,
      logger: this.name,
      message,
      data
    };
  }

  log(level, message, data) {
    if (level >= this.level) {
      const logEntry = this.format(level, message, data);
      
      // Console output
      const color = this.getColor(level);
      console.log(
        `${color}[${logEntry.timestamp}] [${logEntry.level}] [${logEntry.logger}]${this.resetColor()} ${message}`,
        data || ''
      );
      
      // Enviar para servidor em produção
      if (typeof window === 'undefined' && process.env.NODE_ENV === 'production') {
        this.sendToServer(logEntry);
      }
    }
  }

  getColor(level) {
    if (typeof window !== 'undefined') return ''; // Browser não suporta cores no console
    
    const colors = {
      [LogLevels.DEBUG]: '\x1b[36m', // Cyan
      [LogLevels.INFO]: '\x1b[32m',  // Green
      [LogLevels.WARN]: '\x1b[33m',  // Yellow
      [LogLevels.ERROR]: '\x1b[31m', // Red
      [LogLevels.FATAL]: '\x1b[35m'  // Magenta
    };
    
    return colors[level] || '';
  }

  resetColor() {
    return typeof window !== 'undefined' ? '' : '\x1b[0m';
  }

  debug(message, data) {
    this.log(LogLevels.DEBUG, message, data);
  }

  info(message, data) {
    this.log(LogLevels.INFO, message, data);
  }

  warn(message, data) {
    this.log(LogLevels.WARN, message, data);
  }

  error(message, data) {
    this.log(LogLevels.ERROR, message, data);
  }

  fatal(message, data) {
    this.log(LogLevels.FATAL, message, data);
  }

  async sendToServer(logEntry) {
    // Implementar envio para servidor de logs
    // Ex: Elasticsearch, Logstash, CloudWatch, etc.
  }
}

module.exports = { Logger, LogLevels };
