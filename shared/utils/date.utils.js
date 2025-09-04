// src/shared/utils/date.utils.js
// Utilidades de data compartilhadas
// ============================================

const DateUtils = {
  /**
   * Formatar data para exibição
   */
  format(date, format = 'DD/MM/YYYY HH:mm') {
    const d = new Date(date);
    
    if (isNaN(d.getTime())) {
      return 'Data inválida';
    }

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');

    return format
      .replace('DD', day)
      .replace('MM', month)
      .replace('YYYY', year)
      .replace('YY', String(year).slice(-2))
      .replace('HH', hours)
      .replace('mm', minutes)
      .replace('ss', seconds);
  },

  /**
   * Obter diferença entre duas datas
   */
  diff(date1, date2, unit = 'days') {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffMs = Math.abs(d2 - d1);

    const units = {
      seconds: 1000,
      minutes: 60 * 1000,
      hours: 60 * 60 * 1000,
      days: 24 * 60 * 60 * 1000,
      weeks: 7 * 24 * 60 * 60 * 1000,
      months: 30 * 24 * 60 * 60 * 1000,
      years: 365 * 24 * 60 * 60 * 1000
    };

    return Math.floor(diffMs / units[unit]);
  },

  /**
   * Adicionar tempo a uma data
   */
  add(date, amount, unit = 'days') {
    const d = new Date(date);
    
    switch (unit) {
      case 'seconds':
        d.setSeconds(d.getSeconds() + amount);
        break;
      case 'minutes':
        d.setMinutes(d.getMinutes() + amount);
        break;
      case 'hours':
        d.setHours(d.getHours() + amount);
        break;
      case 'days':
        d.setDate(d.getDate() + amount);
        break;
      case 'weeks':
        d.setDate(d.getDate() + (amount * 7));
        break;
      case 'months':
        d.setMonth(d.getMonth() + amount);
        break;
      case 'years':
        d.setFullYear(d.getFullYear() + amount);
        break;
    }
    
    return d;
  },

  /**
   * Verificar se é hoje
   */
  isToday(date) {
    const d = new Date(date);
    const today = new Date();
    
    return d.getDate() === today.getDate() &&
           d.getMonth() === today.getMonth() &&
           d.getFullYear() === today.getFullYear();
  },

  /**
   * Verificar se é fim de semana
   */
  isWeekend(date) {
    const d = new Date(date);
    const day = d.getDay();
    return day === 0 || day === 6;
  },

  /**
   * Obter início do dia
   */
  startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  },

  /**
   * Obter fim do dia
   */
  endOfDay(date) {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  },

  /**
   * Obter início da semana
   */
  startOfWeek(date, firstDay = 0) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : firstDay);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  },

  /**
   * Obter fim da semana
   */
  endOfWeek(date, firstDay = 0) {
    const d = new Date(date);
    const startOfWeek = this.startOfWeek(d, firstDay);
    startOfWeek.setDate(startOfWeek.getDate() + 6);
    startOfWeek.setHours(23, 59, 59, 999);
    return startOfWeek;
  },

  /**
   * Formatar tempo relativo (ex: "há 2 horas")
   */
  timeAgo(date) {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    
    const intervals = [
      { label: 'ano', seconds: 31536000 },
      { label: 'mês', seconds: 2592000 },
      { label: 'semana', seconds: 604800 },
      { label: 'dia', seconds: 86400 },
      { label: 'hora', seconds: 3600 },
      { label: 'minuto', seconds: 60 },
      { label: 'segundo', seconds: 1 }
    ];

    for (const interval of intervals) {
      const count = Math.floor(seconds / interval.seconds);
      if (count >= 1) {
        const plural = count !== 1 ? 's' : '';
        
        if (interval.label === 'mês' && count !== 1) {
          return `há ${count} meses`;
        }
        
        return `há ${count} ${interval.label}${plural}`;
      }
    }

    return 'agora mesmo';
  },

  /**
   * Obter dias úteis entre duas datas
   */
  getBusinessDays(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    let count = 0;
    
    while (start <= end) {
      const day = start.getDay();
      if (day !== 0 && day !== 6) {
        count++;
      }
      start.setDate(start.getDate() + 1);
    }
    
    return count;
  },

  /**
   * Verificar se está no horário de funcionamento
   */
  isBusinessHour(date, openTime = '08:00', closeTime = '18:00') {
    const d = new Date(date);
    const currentTime = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    
    return currentTime >= openTime && currentTime <= closeTime;
  }
};

module.exports = DateUtils;