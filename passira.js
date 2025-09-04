// config/passira.js - Configurações específicas da Pizzaria Passira

const passiraConfig = {
  // Informações da empresa
  empresa: {
    nome: 'Pizzaria Passira',
    razaoSocial: 'Passira Pizzaria & Restaurante Ltda',
    cnpj: '12.345.678/0001-90',
    telefone: '(81) 98317-1714',
    whatsapp: '+5581983171714',
    email: 'contato@pizzariapassira.com.br',
    website: 'https://pizzaria-passira.com'
  },

  // Endereço principal
  endereco: {
    cep: '57000-000',
    endereco: 'Rua Principal, 123',
    bairro: 'Centro',
    cidade: 'Maceió',
    estado: 'AL',
    complemento: 'Próximo ao Shopping'
  },

  // Horário de funcionamento
  horario: {
    segunda: { abertura: '18:00', fechamento: '23:30' },
    terca: { abertura: '18:00', fechamento: '23:30', promocao: true },
    quarta: { abertura: '18:00', fechamento: '23:30', promocao: true },
    quinta: { abertura: '18:00', fechamento: '23:30', promocao: true },
    sexta: { abertura: '18:00', fechamento: '00:00' },
    sabado: { abertura: '18:00', fechamento: '00:30' },
    domingo: { abertura: '18:00', fechamento: '23:30' }
  },

  // Configurações de delivery
  delivery: {
    taxaEntrega: 2.00,
    tempoMedio: 45, // minutos
    raioEntrega: 15, // km
    pedidoMinimo: 25.00,
    formasPagamento: [
      'dinheiro',
      'cartao_debito', 
      'cartao_credito',
      'pix',
      'pix_maquininha'
    ]
  },

  // Promoções especiais
  promocoes: {
    superPromocao: {
      nome: 'Super Promoção',
      dias: ['terca', 'quarta', 'quinta'],
      descricao: 'Pizza grande por R$ 59,00',
      sabores: [
        'Calabresa', 'Mussarela', 'Frango', 'Napolitana', 
        'Margherita', 'Catupiry', 'Italiana', 'Cheddar'
      ],
      preco: 59.00,
      ativa: true
    }
  },

  // Cardápio completo da Passira
  cardapio: {
    pizzas_tradicionais: [
      { nome: 'Mussarela', ingredientes: ['mussarela', 'orégano', 'azeitona'], preco: 35.00 },
      { nome: 'Calabresa', ingredientes: ['mussarela', 'calabresa', 'cebola', 'orégano', 'azeitona'], preco: 36.00 },
      { nome: 'Frango', ingredientes: ['mussarela', 'frango', 'cebola', 'orégano', 'azeitona'], preco: 36.00 },
      { nome: 'Napolitana', ingredientes: ['mussarela', 'tomate', 'cebola', 'orégano', 'azeitona'], preco: 36.00 },
      { nome: 'Presunto', ingredientes: ['mussarela', 'presunto', 'cebola', 'orégano', 'azeitona'], preco: 36.00 }
    ],
    
    pizzas_especiais: [
      { nome: 'Frango c/ Catupiry', ingredientes: ['mussarela', 'frango', 'catupiry', 'orégano', 'azeitona'], preco: 41.00 },
      { nome: 'Frango c/ Cheddar', ingredientes: ['mussarela', 'frango', 'cheddar', 'orégano', 'azeitona'], preco: 41.00 },
      { nome: 'Frango c/ Creme Cheese', ingredientes: ['mussarela', 'frango', 'creme cheese', 'orégano', 'azeitona'], preco: 51.00 },
      { nome: 'Frango Bacon', ingredientes: ['mussarela', 'frango', 'bacon', 'cebola', 'orégano', 'azeitona'], preco: 50.00 },
      { nome: 'Portuguesa', ingredientes: ['mussarela', 'presunto', 'ovos', 'tomate', 'cebola', 'milho', 'ervilha', 'orégano', 'azeitona'], preco: 42.00 }
    ],

    pizzas_premium: [
      { nome: 'Atum', ingredientes: ['mussarela', 'atum', 'cebola', 'orégano', 'azeitona'], preco: 42.00 },
      { nome: 'Atum c/ Catupiry', ingredientes: ['mussarela', 'atum', 'catupiry', 'orégano', 'azeitona'], preco: 48.00 },
      { nome: 'Camarão', ingredientes: ['mussarela', 'camarão', 'orégano', 'azeitona'], preco: 55.00 },
      { nome: 'Camarão c/ Catupiry', ingredientes: ['mussarela', 'camarão', 'catupiry', 'orégano', 'azeitona'], preco: 60.00 },
      { nome: 'Camarão c/ Creme Cheese', ingredientes: ['mussarela', 'camarão', 'creme cheese', 'orégano', 'azeitona'], preco: 65.00 }
    ],

    pizzas_carne: [
      { nome: 'Charque', ingredientes: ['mussarela', 'charque', 'cebola', 'orégano', 'azeitona'], preco: 48.00 },
      { nome: 'Charque c/ Catupiry', ingredientes: ['mussarela', 'charque', 'catupiry', 'orégano', 'azeitona'], preco: 50.00 },
      { nome: 'Carne de Sol', ingredientes: ['mussarela', 'carne de sol', 'cebola', 'orégano', 'azeitona'], preco: 48.00 },
      { nome: 'Carne de Sol c/ Creme Cheese', ingredientes: ['mussarela', 'carne de sol', 'creme cheese', 'orégano', 'azeitona'], preco: 55.00 }
    ],

    pizzas_doces: [
      { nome: 'Chocolate e M&M', ingredientes: ['mussarela', 'chocolate', 'M&M'], preco: 47.00 },
      { nome: 'Cartola', ingredientes: ['mussarela', 'banana', 'canela'], preco: 36.00 },
      { nome: 'Romeu e Julieta', ingredientes: ['mussarela', 'doce de goiabada'], preco: 35.00 },
      { nome: 'Chocolate', ingredientes: ['mussarela', 'chocolate'], preco: 40.00 }
    ],

    bebidas: [
      { nome: 'Coca Cola 1L', preco: 10.00 },
      { nome: 'Coca Cola 2L', preco: 15.00 },
      { nome: 'Guaraná 1L', preco: 10.00 },
      { nome: 'Guaraná 2L', preco: 15.00 },
      { nome: 'Suco de Copo', preco: 6.00 },
      { nome: 'Suco de Jarra', sabores: ['acerola', 'goiaba', 'graviola', 'cajá'], preco: 12.00 }
    ],

    comida_chinesa: [
      { nome: 'Macarrão Chop Suey c/ Camarão', porcoes: { '1_pessoa': 25.00, '2_pessoas': 40.00, '3_pessoas': 50.00 }},
      { nome: 'Macarrão Chop Suey s/ Camarão', porcoes: { '1_pessoa': 20.00, '2_pessoas': 38.00, '3_pessoas': 47.00 }}
    ],

    parmegiana: [
      { nome: 'Frango à Parmegiana', porcoes: { '1_pessoa': 20.00, '2_pessoas': 38.00 }}
    ],

    petiscos: [
      { nome: 'Calabresa c/ Fritas', preco: 25.00 },
      { nome: 'Carne de Sol c/ Fritas', preco: 35.00 },
      { nome: 'Batata Frita', preco: 13.00 }
    ]
  },

  // Mensagens padrão do WhatsApp
  mensagens: {
    boasVindas: {
      clienteNovo: `Olá! Bem-vindo à *Pizzaria Passira*! 🍕

Somos especialistas em pizzas tradicionais e pratos especiais!

📱 Faça seu pedido pelo nosso site:
👉 https://pizzaria-passira.com

📞 Ou ligue: (81) 98317-1714

🎯 *SUPER PROMOÇÃO!*
Terça, Quarta e Quinta - Pizza grande R$ 59,00`,

      clienteCadastrado: (nome) => `Olá, ${nome}! Bem-vindo de volta à *Pizzaria Passira*! 🍕

O que vai ser hoje?

Digite:
*1* - Repetir o último pedido
*2* - Fazer um novo pedido

📞 Ou ligue: (81) 98317-1714`
    },

    pedidoConfirmado: (pedidoId, total) => `🎉 *Pedido Confirmado!*

📋 Pedido #${pedidoId}
💰 Total: R$ ${total}
⏰ Previsão: 30-45 minutos
🚚 Taxa de entrega: R$ 2,00

Você receberá atualizações sobre o preparo!

Obrigado por escolher a *Pizzaria Passira*! 🍕`,

    statusPedido: {
      preparando: (pedidoId) => `👨‍🍳 *Sua pizza está sendo preparada!*

📋 Pedido #${pedidoId}
⏰ Previsão: 25-35 minutos

A *Pizzaria Passira* prepara com muito carinho! 🍕`,

      pronto: (pedidoId) => `✅ *Sua pizza está pronta!*

📋 Pedido #${pedidoId}
🚚 Saindo para entrega em breve...`,

      emEntrega: (pedidoId) => `🚚 *Seu pedido saiu para entrega!*

📋 Pedido #${pedidoId}
📍 Acompanhe em tempo real:
👉 https://pizzaria-passira.com/rastreamento/${pedidoId}

Nosso entregador está a caminho! 🏍️`,

      entregue: (pedidoId) => `🎉 *Pedido entregue com sucesso!*

📋 Pedido #${pedidoId}

Obrigado por escolher a *Pizzaria Passira*!

⭐ Que tal avaliar seu pedido?
👉 https://pizzaria-passira.com/avaliar/${pedidoId}

Esperamos você novamente! 🍕❤️`
    }
  },

  // Configurações de sistema
  sistema: {
    versao: '1.0.0',
    ambiente: 'producao',
    debug: false,
    logLevel: 'info',
    
    // Limites do sistema
    limites: {
      maxPedidosPorCliente: 5, // por dia
      maxTentativasLogin: 3,
      timeoutSessao: 30 // minutos
    },

    // Integração com pagamento
    pagamento: {
      pixChave: 'pizzaria.passira@gmail.com',
      pixTipo: 'email',
      contaBanco: {
        banco: '001',
        agencia: '1234-5',
        conta: '67890-1',
        titular: 'Passira Pizzaria & Restaurante Ltda'
      }
    },

    // Configurações de rastreamento
    rastreamento: {
      intervaloAtualizacao: 30, // segundos
      precisaoGPS: 'high',
      distanciaMinima: 10, // metros para nova atualização
      
      // Áreas de entrega em Maceió
      areasEntrega: [
        { nome: 'Centro', lat: -9.6658, lng: -35.7353, taxa: 2.00 },
        { nome: 'Ponta Verde', lat: -9.6498, lng: -35.7089, taxa: 3.00 },
        { nome: 'Pajuçara', lat: -9.6420, lng: -35.7059, taxa: 3.00 },
        { nome: 'Farol', lat: -9.6772, lng: -35.7353, taxa: 2.50 },
        { nome: 'Jatiúca', lat: -9.5731, lng: -35.7353, taxa: 4.00 },
        { nome: 'Mangabeiras', lat: -9.5998, lng: -35.7417, taxa: 3.50 }
      ]
    },

    // Configurações de notificações
    notificacoes: {
      whatsapp: {
        ativo: true,
        templates: true,
        horarioEnvio: { inicio: '07:00', fim: '23:30' }
      },
      email: {
        ativo: false,
        smtp: {
          host: 'smtp.gmail.com',
          port: 587,
          secure: false
        }
      },
      push: {
        ativo: true,
        vapidKeys: {
          publicKey: 'sua-vapid-public-key',
          privateKey: 'sua-vapid-private-key'
        }
      }
    }
  },

  // Analytics e métricas
  analytics: {
    trackingId: 'G-XXXXXXXXXX',
    eventos: {
      pedidoCriado: true,
      pedidoEntregue: true,
      avaliacaoEnviada: true,
      clienteCadastrado: true
    }
  },

  // SEO e metadados
  seo: {
    titulo: 'Pizzaria Passira - Delivery de Pizzas em Maceió',
    descricao: 'A melhor pizzaria de Maceió! Mais de 40 sabores, entrega rápida e qualidade garantida. Faça seu pedido online!',
    palavrasChave: ['pizzaria maceió', 'delivery pizza', 'comida chinesa', 'frango parmegiana', 'pizza passira'],
    author: 'Pizzaria Passira',
    robots: 'index,follow',
    og: {
      type: 'website',
      title: 'Pizzaria Passira - As melhores pizzas de Maceió',
      description: 'Delivery de pizzas, comida chinesa e pratos especiais. Entrega rápida em Maceió!',
      image: 'https://pizzaria-passira.com/images/og-image.jpg',
      url: 'https://pizzaria-passira.com'
    }
  }
};

module.exports = passiraConfig;

// Função para obter configuração por ambiente
function getConfig(ambiente = 'producao') {
  const config = { ...passiraConfig };
  
  if (ambiente === 'desenvolvimento') {
    config.sistema.debug = true;
    config.sistema.logLevel = 'debug';
    config.empresa.website = 'http://localhost:3001';
  }
  
  if (ambiente === 'homologacao') {
    config.empresa.website = 'https://hml-pizzaria-passira.com';
  }
  
  return config;
}

// Função para verificar se é dia de promoção
function isDiaPromocao() {
  const hoje = new Date().getDay(); // 0 = domingo, 1 = segunda, etc.
  const diasPromocao = [2, 3, 4]; // terça, quarta, quinta
  return diasPromocao.includes(hoje);
}

// Função para calcular taxa de entrega por área
function calcularTaxaEntrega(lat, lng) {
  const areas = passiraConfig.sistema.rastreamento.areasEntrega;
  let menorDistancia = Infinity;
  let taxaEntrega = passiraConfig.delivery.taxaEntrega; // taxa padrão
  
  areas.forEach(area => {
    const distancia = Math.sqrt(
      Math.pow(lat - area.lat, 2) + Math.pow(lng - area.lng, 2)
    );
    
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      taxaEntrega = area.taxa;
    }
  });
  
  return taxaEntrega;
}

// Função para verificar horário de funcionamento
function isAberto() {
  const agora = new Date();
  const diaSemana = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'][agora.getDay()];
  const horarioHoje = passiraConfig.horario[diaSemana];
  
  if (!horarioHoje) return false;
  
  const horaAtual = agora.getHours() * 100 + agora.getMinutes();
  const [horaAbertura, minAbertura] = horarioHoje.abertura.split(':').map(Number);
  const [horaFechamento, minFechamento] = horarioHoje.fechamento.split(':').map(Number);
  
  const abertura = horaAbertura * 100 + minAbertura;
  const fechamento = horaFechamento * 100 + minFechamento;
  
  // Considerar horários que passam da meia-noite
  if (fechamento < abertura) {
    return horaAtual >= abertura || horaAtual <= fechamento;
  }
  
  return horaAtual >= abertura && horaAtual <= fechamento;
}

module.exports = {
  passiraConfig,
  getConfig,
  isDiaPromocao,
  calcularTaxaEntrega,
  isAberto
};