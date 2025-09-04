// src/frontend/public/sw.js - Service Worker para PWA da Pizzaria Passira

const CACHE_NAME = 'pizzaria-passira-v1.1.0';
const API_CACHE_NAME = 'pizzaria-passira-api-v1.1.0';

// Recursos para cache offline
const STATIC_RESOURCES = [
  '/',
  '/index.html',
  '/rastreamento.html',
  '/manifest.json',
  '/assets/css/main.css',
  '/assets/css/components.css',
  '/assets/js/app.js',
  '/assets/js/api.js',
  '/assets/js/websocket.js',
  '/assets/images/logo.png',
  '/assets/images/icons/icon-192.png',
  '/assets/images/icons/icon-512.png'
];

// URLs da API que devem ser cacheadas
const API_CACHE_URLS = [
  '/api/cardapio',
  '/api/health'
];

// URLs que devem sempre buscar da rede
const NETWORK_FIRST_URLS = [
  '/api/rastreamento/',
  '/api/pedidos',
  '/api/auth/',
  '/webhook/'
];

self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker: Instalando...');
  
  event.waitUntil(
    Promise.all([
      // Cache de recursos estáticos
      caches.open(CACHE_NAME).then((cache) => {
        console.log('📦 Service Worker: Cacheando recursos estáticos');
        return cache.addAll(STATIC_RESOURCES);
      }),
      // Cache da API
      caches.open(API_CACHE_NAME).then((cache) => {
        console.log('🔗 Service Worker: Cacheando dados da API');
        return cache.addAll(API_CACHE_URLS.map(url => new Request(url, {
          method: 'GET',
          headers: new Headers({
            'Accept': 'application/json'
          })
        })));
      })
    ]).then(() => {
      console.log('✅ Service Worker: Instalação concluída');
      self.skipWaiting();
    }).catch((error) => {
      console.error('❌ Service Worker: Erro na instalação:', error);
    })
  );
});

self.addEventListener('activate', (event) => {
  console.log('🚀 Service Worker: Ativando...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== API_CACHE_NAME) {
            console.log('🗑️ Service Worker: Removendo cache antigo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('✅ Service Worker: Ativação concluída');
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Ignorar requisições que não são do nosso domínio
  if (url.origin !== location.origin) {
    return;
  }
  
  // Estratégia baseada no tipo de recurso
  if (isStaticResource(request)) {
    event.respondWith(cacheFirst(request));
  } else if (isApiRequest(request)) {
    if (isNetworkFirstUrl(request.url)) {
      event.respondWith(networkFirst(request));
    } else {
      event.respondWith(staleWhileRevalidate(request));
    }
  } else {
    event.respondWith(networkFirst(request));
  }
});

// Estratégia Cache First (para recursos estáticos)
async function cacheFirst(request) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, networkResponse.clone());
    
    return networkResponse;
  } catch (error) {
    console.error('Erro na estratégia cache-first:', error);
    return getOfflinePage(request);
  }
}

// Estratégia Network First (para dados críticos)
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    
    // Cachear apenas respostas bem-sucedidas da API
    if (networkResponse.ok && isApiRequest(request)) {
      const cache = await caches.open(API_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Network falhou, tentando cache:', error);
    const cachedResponse = await caches.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    return getOfflineResponse(request);
  }
}

// Estratégia Stale While Revalidate (para dados que podem estar desatualizados)
async function staleWhileRevalidate(request) {
  const cache = await caches.open(API_CACHE_NAME);
  const cachedResponse = await cache.match(request);
  
  const fetchPromise = fetch(request).then((networkResponse) => {
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  }).catch(() => cachedResponse);
  
  return cachedResponse || fetchPromise;
}

// Verificar se é um recurso estático
function isStaticResource(request) {
  const url = request.url;
  return url.includes('/assets/') || 
         url.includes('/images/') || 
         url.endsWith('.css') || 
         url.endsWith('.js') || 
         url.endsWith('.png') || 
         url.endsWith('.jpg') || 
         url.endsWith('.ico') ||
         url.endsWith('manifest.json');
}

// Verificar se é uma requisição da API
function isApiRequest(request) {
  return request.url.includes('/api/');
}

// Verificar se deve usar network-first
function isNetworkFirstUrl(url) {
  return NETWORK_FIRST_URLS.some(pattern => url.includes(pattern));
}

// Resposta offline para páginas HTML
async function getOfflinePage(request) {
  if (request.headers.get('Accept').includes('text/html')) {
    const cachedPage = await caches.match('/') || await caches.match('/index.html');
    return cachedPage || new Response(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Offline - Pizzaria Passira</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
          .offline-message { max-width: 400px; margin: 0 auto; }
          .pizza-icon { font-size: 64px; margin-bottom: 20px; }
          button { background: #ff6b35; color: white; padding: 12px 24px; border: none; border-radius: 6px; cursor: pointer; font-size: 16px; }
        </style>
      </head>
      <body>
        <div class="offline-message">
          <div class="pizza-icon">🍕</div>
          <h1>Você está offline</h1>
          <p>Não foi possível carregar a página. Verifique sua conexão com a internet.</p>
          <button onclick="window.location.reload()">Tentar novamente</button>
        </div>
      </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });
  }
  
  return new Response('Offline', { status: 503 });
}

// Resposta offline para API
function getOfflineResponse(request) {
  if (request.url.includes('/api/cardapio')) {
    return new Response(JSON.stringify({
      success: false,
      error: 'Sem conexão - usando dados em cache',
      cardapio: {
        pizzas: [],
        bebidas: [],
        promocoes: []
      }
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  if (request.url.includes('/api/rastreamento/')) {
    return new Response(JSON.stringify({
      success: false,
      error: 'Sem conexão - não é possível atualizar rastreamento',
      offline: true
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  return new Response(JSON.stringify({
    success: false,
    error: 'Sem conexão com o servidor',
    offline: true
  }), {
    headers: { 'Content-Type': 'application/json' },
    status: 503
  });
}

// Sincronização em segundo plano
self.addEventListener('sync', (event) => {
  console.log('🔄 Service Worker: Sync event recebido:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(syncPendingData());
  }
});

// Sincronizar dados pendentes
async function syncPendingData() {
  try {
    // Verificar se existem dados pendentes para sincronizar
    const pendingData = await getPendingData();
    
    if (pendingData.length > 0) {
      console.log('📤 Sincronizando dados pendentes:', pendingData.length);
      
      for (const data of pendingData) {
        await syncDataItem(data);
      }
      
      await clearPendingData();
      console.log('✅ Sincronização concluída');
    }
  } catch (error) {
    console.error('❌ Erro na sincronização:', error);
  }
}

// Obter dados pendentes (implementação simplificada)
async function getPendingData() {
  // Em uma implementação real, isso buscaria dados do IndexedDB
  return [];
}

// Sincronizar item específico
async function syncDataItem(data) {
  try {
    const response = await fetch(data.url, {
      method: data.method,
      headers: data.headers,
      body: data.body
    });
    
    return response.ok;
  } catch (error) {
    console.error('Erro ao sincronizar item:', error);
    return false;
  }
}

// Limpar dados pendentes
async function clearPendingData() {
  // Implementação para limpar dados do IndexedDB
}

// Notificações Push
self.addEventListener('push', (event) => {
  console.log('📱 Service Worker: Push notification recebida');
  
  const options = {
    body: 'Você tem uma nova atualização do seu pedido!',
    icon: '/assets/images/icons/icon-192.png',
    badge: '/assets/images/icons/icon-192.png',
    vibrate: [200, 100, 200],
    data: {
      url: '/'
    },
    actions: [
      {
        action: 'open',
        title: 'Ver pedido',
        icon: '/assets/images/icons/icon-192.png'
      },
      {
        action: 'close',
        title: 'Fechar'
      }
    ]
  };
  
  if (event.data) {
    try {
      const payload = event.data.json();
      options.body = payload.message || options.body;
      options.data = payload.data || options.data;
    } catch (error) {
      console.error('Erro ao processar dados do push:', error);
    }
  }
  
  event.waitUntil(
    self.registration.showNotification('Pizzaria Passira', options)
  );
});

// Clique em notificação
self.addEventListener('notificationclick', (event) => {
  console.log('👆 Service Worker: Clique na notificação');
  
  event.notification.close();
  
  if (event.action === 'close') {
    return;
  }
  
  const urlToOpen = event.notification.data?.url || '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Mensagens do cliente (página)
self.addEventListener('message', (event) => {
  console.log('💬 Service Worker: Mensagem recebida:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

// Atualização do Service Worker
self.addEventListener('updatefound', () => {
  console.log('🔄 Service Worker: Atualização encontrada');
});

console.log('🍕 Service Worker da Pizzaria Passira carregado - Versão:', CACHE_NAME);