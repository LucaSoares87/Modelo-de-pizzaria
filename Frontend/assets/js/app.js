// ============================================
// src/frontend/assets/js/app.js
// JavaScript principal da aplicação
// ============================================

(function() {
  'use strict';

  // Configuração da aplicação
  const APP_CONFIG = {
    API_URL: window.location.hostname === 'localhost' 
      ? 'http://localhost:3001/api' 
      : '/api',
    WS_URL: window.location.hostname === 'localhost'
      ? 'ws://localhost:3001'
      : `wss://${window.location.hostname}`,
    STORAGE_PREFIX: 'pizzaria_passira_',
    TOKEN_KEY: 'auth_token',
    USER_KEY: 'user_data',
    CART_KEY: 'cart_items'
  };

  // Estado global da aplicação
  const AppState = {
    user: null,
    cart: [],
    orders: [],
    currentOrder: null,
    isLoading: false,
    notifications: []
  };

  // Inicialização da aplicação
  document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadUserData();
    loadCart();
    checkBusinessHours();
    setupServiceWorker();
  });

  // Função principal de inicialização
  function initializeApp() {
    console.log('🍕 Pizzaria Passira - App Iniciado');
    
    // Verificar se está online
    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    // Iniciar WebSocket
    if (AppState.user) {
      initWebSocket();
    }

    // Carregar cardápio
    loadMenu();

    // Configurar interceptadores de requisição
    setupRequestInterceptors();
  }

  // Setup de listeners de eventos
  function setupEventListeners() {
    // Botões de navegação
    document.querySelectorAll('[data-navigate]').forEach(btn => {
      btn.addEventListener('click', handleNavigation);
    });

    // Formulários
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLogin);
    }

    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', handleCheckout);
    }

    // Carrinho
    document.querySelectorAll('.add-to-cart').forEach(btn => {
      btn.addEventListener('click', handleAddToCart);
    });

    // Filtros do cardápio
    document.querySelectorAll('.category-filter').forEach(filter => {
      filter.addEventListener('click', handleCategoryFilter);
    });

    // Busca
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', debounce(handleSearch, 300));
    }

    // Modal
    document.querySelectorAll('[data-modal]').forEach(trigger => {
      trigger.addEventListener('click', handleModal);
    });

    // CEP
    const cepInput = document.getElementById('cep');
    if (cepInput) {
      cepInput.addEventListener('blur', handleCEPSearch);
    }
  }

  // Navegação SPA
  function handleNavigation(e) {
    e.preventDefault();
    const target = e.currentTarget.dataset.navigate;
    navigateTo(target);
  }

  function navigateTo(page) {
    // Esconder todas as páginas
    document.querySelectorAll('.page').forEach(p => {
      p.classList.add('d-none');
    });

    // Mostrar página alvo
    const targetPage = document.getElementById(`${page}Page`);
    if (targetPage) {
      targetPage.classList.remove('d-none');
      
      // Atualizar URL sem recarregar
      history.pushState({ page }, '', `#${page}`);
      
      // Atualizar título
      document.title = `Pizzaria Passira - ${capitalizeFirst(page)}`;
      
      // Trigger page load event
      loadPageContent(page);
    }
  }

  // Carregar conteúdo da página
  function loadPageContent(page) {
    switch(page) {
      case 'home':
        loadHomePage();
        break;
      case 'menu':
        loadMenu();
        break;
      case 'cart':
        renderCart();
        break;
      case 'orders':
        loadOrders();
        break;
      case 'profile':
        loadProfile();
        break;
      case 'tracking':
        loadTracking();
        break;
    }
  }

  // Login
  async function handleLogin(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const credentials = {
      phone: formData.get('phone'),
      password: formData.get('password')
    };

    try {
      showLoading();
      const response = await API.post('/auth/login', credentials);
      
      if (response.success) {
        // Salvar token e dados do usuário
        localStorage.setItem(APP_CONFIG.STORAGE_PREFIX + APP_CONFIG.TOKEN_KEY, response.token);
        localStorage.setItem(APP_CONFIG.STORAGE_PREFIX + APP_CONFIG.USER_KEY, JSON.stringify(response.user));
        
        AppState.user = response.user;
        
        // Iniciar WebSocket
        initWebSocket();
        
        // Redirecionar
        navigateTo('home');
        showToast('Login realizado com sucesso!', 'success');
      }
    } catch (error) {
      showToast(error.message || 'Erro ao fazer login', 'error');
    } finally {
      hideLoading();
    }
  }

  // Carrinho
  function handleAddToCart(e) {
    e.preventDefault();
    
    const productId = e.currentTarget.dataset.productId;
    const product = getProductById(productId);
    
    if (!product) return;

    // Verificar se já está no carrinho
    const existingItem = AppState.cart.find(item => item.id === productId);
    
    if (existingItem) {
      existingItem.quantity++;
    } else {
      AppState.cart.push({
        ...product,
        quantity: 1
      });