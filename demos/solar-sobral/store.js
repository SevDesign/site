// Sol Norte Energia: TODO dado do fornecedor vive aqui (contato, kits, premissas da calculadora, hub, FAQ, IA).
// Lido só por shared/js/store-source.js: sem DOM, sem estilo e sem caminho relativo à página.
// Para outro fornecedor de energia solar, copie a pasta demos/solar-sobral/ e troque os valores deste arquivo,
// o nome no <title> e no logo do index.html, e as cores em style.scss. O motor (demos/shared/js/solar/)
// não conhece nenhum fornecedor.
//
// Os itens marcados com [CONFIRMAR] são ilustrativos e precisam ser validados com o fornecedor.

/**
 * @typedef {Object} Kit
 * @property {string} id
 * @property {string} name          Nome exato: a IA e o chat reconhecem o kit por ele.
 * @property {'residencial'|'comercio'|'rural'} profile
 * @property {string} image         Ilustração hoje, foto de obra depois (740x490). Use asset('arquivo').
 * @property {number} panels        Placas de solar.panelW. kWp, geração, área e faixa de conta são calculados.
 * @property {string} inverter
 * @property {string|null} battery  Só nos híbridos. Kit com bateria nunca é indicado automaticamente.
 * @property {number} [extra]       Custo além das placas (bateria), em R$. O preço sai de `pricing`.
 * @property {string} [roof]        Telhado do kit, se não for cerâmica (ex.: 'solo').
 * @property {string} idealFor      Uma frase curta.
 */

// Resolvido a partir deste módulo: funciona em qualquer pasta que importe o config.
const asset = (file) => new URL(`./img/${file}`, import.meta.url).href;

/**
 * Premissas da calculadora (pesquisa de dez/2026) [CONFIRMAR com o fornecedor e com uma conta de luz recente].
 * Fontes: tarifa B1 da Enel Ceará e reajustes da ANEEL; Fio B da Lei 14.300/2022; geração típica do
 * Ceará (120 a 150 kWh por kWp/mês); perda das placas e vida útil de fabricantes Tier 1.
 */
const solar = {
    tariff: 0.88,           // R$/kWh com impostos: B1 da Enel Ceará (~R$ 0,66 sem impostos) + ICMS e PIS/COFINS
    sunHours: 5.8,          // horas de sol pleno por dia, média anual em Sobral
    performanceRatio: 0.8,  // rendimento do sistema: calor, cabos, inversor e sujeira
    panelW: 610,            // potência de cada placa (W)
    panelAreaM2: 2.7,       // área de telhado por placa, com folga de montagem
    publicLighting: 25,     // R$/mês de iluminação pública: continua na conta, não é compensada
    gridFee: 0.26,          // R$/kWh do Fio B com impostos (~R$ 0,20 sem impostos)
    // Parte do Fio B que não se compensa, por ano (Lei 14.300). De 2029 em diante a regra é da ANEEL:
    // a simulação usa 100%, o caso mais conservador.
    gridFeeSchedule: { 2026: 0.6, 2027: 0.75, 2028: 0.9, 2029: 1 },
    startYear: 2027,        // ano em que um sistema vendido hoje começa a gerar [atualizar todo ano]
    minPanels: 4,           // menor sistema vendido
    degradation: 0.005,     // perda de geração das placas por ano
    lifetimeYears: 25,
    inverterReplacement: { year: 13, share: 0.12 }, // uma troca de inversor, em % do investimento
    // Geração relativa de cada mês (jan a dez): menor na quadra chuvosa, maior na seca [CONFIRMAR com SunData]
    monthlyProfile: [0.91, 0.88, 0.88, 0.89, 1.05, 0.97, 1, 1.06, 1.12, 1.14, 1.1, 0.97]
};

// [CONFIRMAR] prazos de garantia por escrito e cidades atendidas
const WARRANTY = 'Placas: 12 anos de produto e 25 de geração. Inversor: 10 anos. Instalação: 2 anos.';
const REGION = ['Sobral', 'Forquilha', 'Massapê', 'Santana do Acaraú', 'Meruoca', 'Groaíras', 'Cariré', 'Coreaú', 'Alcântaras'];
const list = (items) => `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
const num = (value) => value.toLocaleString('pt-BR');

/**
 * Preço instalado = custo fixo + valor por Wp, ajustado pelo telhado [CONFIRMAR com o fornecedor].
 * Referência de mercado em 2025/2026: ~R$ 2,5 a 2,9 por Wp em sistemas de 4 kWp; sistemas menores custam
 * mais por Wp, por isso o custo fixo. Cards, fichas e simulador usam a mesma régua.
 */
const pricing = { fixed: 3000, perWp: 2.6 };

/** @type {Kit[]} [CONFIRMAR] */
const kits = [
    {
        id: 'casa-essencial', name: 'Casa Essencial', profile: 'residencial', image: asset('casa-4.svg'), panels: 4,
        inverter: 'Microinversor com app', battery: null,
        idealFor: 'Casa pequena, com geladeira, chuveiro elétrico e TV.'
    },
    {
        id: 'casa-familia', name: 'Casa Família', profile: 'residencial', image: asset('casa-6.svg'), panels: 6,
        inverter: 'Microinversor com app', battery: null,
        idealFor: 'Família de 3 a 4 pessoas, com um ar-condicionado à noite.'
    },
    {
        id: 'casa-conforto', name: 'Casa Conforto', profile: 'residencial', image: asset('casa-8.svg'), panels: 8,
        inverter: 'Inversor de 5 kW com app', battery: null,
        idealFor: 'Casa com dois ar-condicionados e home office.'
    },
    {
        id: 'casa-climatizada', name: 'Casa Climatizada', profile: 'residencial', image: asset('casa-12.svg'), panels: 12,
        inverter: 'Inversor de 7,5 kW com app', battery: null,
        idealFor: 'Casa grande, ar-condicionado em todos os quartos ou piscina.'
    },
    {
        id: 'loja-consultorio', name: 'Loja e Consultório', profile: 'comercio', image: asset('loja-10.svg'), panels: 10,
        inverter: 'Inversor de 6 kW com app', battery: null,
        idealFor: 'Loja, clínica ou escritório com ar-condicionado no horário comercial.'
    },
    {
        id: 'mercadinho', name: 'Mercadinho e Restaurante', profile: 'comercio', image: asset('mercado-18.svg'), panels: 18,
        inverter: 'Inversor trifásico de 10 kW com app', battery: null,
        idealFor: 'Freezer, câmara fria e cozinha ligados o dia inteiro.'
    },
    {
        id: 'galpao', name: 'Galpão e Indústria', profile: 'comercio', image: asset('galpao-40.svg'), panels: 40,
        inverter: 'Inversor trifásico de 25 kW com app', battery: null,
        idealFor: 'Galpão, oficina ou pequena indústria com motores e compressores.'
    },
    {
        id: 'sitio-on-grid', name: 'Sítio On-grid', profile: 'rural', image: asset('sitio-8.svg'), panels: 8,
        inverter: 'Inversor de 5 kW com app', battery: null,
        idealFor: 'Casa de sítio, cerca elétrica e iluminação da propriedade.'
    },
    {
        id: 'sitio-bateria', name: 'Sítio com Bateria', profile: 'rural', image: asset('sitio-bateria.svg'), panels: 8,
        inverter: 'Inversor híbrido de 5 kW com app', battery: '5 kWh, mantém geladeira, luzes e internet na falta de energia', extra: 11000,
        idealFor: 'Onde a energia cai com frequência e o essencial não pode desligar.'
    },
    {
        id: 'irrigacao', name: 'Irrigação e Bomba', profile: 'rural', image: asset('irrigacao-16.svg'), panels: 16, roof: 'solo',
        inverter: 'Inversor trifásico de 10 kW com app', battery: null,
        idealFor: 'Bomba d’água, irrigação e ordenha, com estrutura no solo.'
    }
];

export default {
    store: {
        name: 'Sol Norte Energia',
        // [CONFIRMAR] só dígitos, com DDI e DDD (ex.: 5588999999999). Vazio: o wa.me abre e o visitante escolhe o contato.
        whatsapp: '',
        instagram: '',
        // [CONFIRMAR] endereço completo do escritório
        address: 'Centro, Sobral - CE',
        utility: 'Enel',
        region: REGION,
        // [CONFIRMAR]
        hours: [
            { days: 'Segunda a sexta', time: '8h às 18h' },
            { days: 'Sábado', time: '8h às 12h' }
        ],
        warranty: WARRANTY
    },

    solar,
    pricing,

    // Padrão de entrada: define a taxa mínima (custo de disponibilidade) que continua na conta.
    connections: [
        { id: 'monofasico', label: 'Monofásico', minimumKwh: 30 },
        { id: 'bifasico', label: 'Bifásico', minimumKwh: 50 },
        { id: 'trifasico', label: 'Trifásico', minimumKwh: 100 }
    ],

    // connection: padrão mais comum no perfil. simultaneity: parte da geração usada na hora, que não
    // passa pela rede (comércio funciona de dia e aproveita mais) [CONFIRMAR].
    profiles: [
        { id: 'residencial', label: 'Residencial', place: 'Casa', short: 'Casa', connection: 'bifasico', simultaneity: 0.3 },
        { id: 'comercio', label: 'Comércio', place: 'Comércio ou empresa', short: 'Comércio', connection: 'trifasico', simultaneity: 0.6 },
        { id: 'rural', label: 'Rural', place: 'Sítio ou fazenda', short: 'Sítio', connection: 'bifasico', simultaneity: 0.45 }
    ],

    // Telhado muda a estrutura de fixação e o preço [CONFIRMAR fatores]
    roofs: [
        { id: 'ceramica', label: 'Cerâmica', priceFactor: 1 },
        { id: 'fibrocimento', label: 'Fibrocimento', priceFactor: 1 },
        { id: 'metalico', label: 'Metálico', priceFactor: 0.97 },
        { id: 'laje', label: 'Laje', priceFactor: 1.05 },
        { id: 'solo', label: 'Solo', priceFactor: 1.08 }
    ],

    filters: [
        { id: 'todos', label: 'Todos' },
        { id: 'residencial', label: 'Residencial' },
        { id: 'comercio', label: 'Comércio' },
        { id: 'rural', label: 'Rural' }
    ],

    // Itens do catálogo (o motor chama de `models`).
    models: kits,

    // [CONFIRMAR] taxa e prazos com a financeira parceira
    finance: {
        monthlyRate: 0.0179,
        installments: [24, 36, 48, 60, 72],
        defaultInstallments: 60,
        maxDownRatio: 0.6,
        disclaimer: 'Juros estimados de 1,79% ao mês. A condição final depende de análise de crédito.'
    },

    // Estado inicial do simulador. O modo fácil pede só imóvel e conta; o completo abre o resto.
    simulator: {
        profileId: 'residencial',
        bill: { min: 150, max: 3000, step: 10, initial: 600 },
        consumption: { min: 100, max: 3500, step: 10 },
        down: { step: 500 },
        roofId: 'ceramica',
        tariff: { label: 'Tarifa com impostos (R$/kWh)', min: 0.4, max: 2, decimals: 2 },
        growth: { label: 'Reajuste acima da inflação (% ao ano)', min: 0, max: 10, decimals: 1, initial: 0 }
    },

    visit: {
        // [CONFIRMAR] se a visita é gratuita e a área atendida
        note: 'Gratuita em Sobral e região, sem compromisso.',
        periods: ['Manhã', 'Tarde', 'Sábado']
    },

    // type: 'obra' | 'video' | 'dica'. As dicas não repetem o FAQ: o FAQ tira objeções, as dicas ensinam.
    // obra: photo (4:5) substitui a ilustração do kit. [CONFIRMAR] trocar por obras reais com autorização do cliente.
    // video: youtubeId ou src. Nada é carregado antes do clique.
    hub: {
        filters: [
            { id: 'todos', label: 'Todos' },
            { id: 'obra', label: 'Obras' },
            { id: 'video', label: 'Vídeos' },
            { id: 'dica', label: 'Dicas' }
        ],
        items: [
            { type: 'obra', modelId: 'casa-conforto', caption: 'Residência no Derby', photo: null },
            {
                type: 'dica', title: 'Para onde vai a energia que sobra?',
                body: [
                    'Vai para a rede e vira crédito em kWh na sua conta.',
                    'O crédito abate o consumo dos meses seguintes e vale por 60 meses.',
                    'Por isso o sistema é dimensionado pela média do ano, e não por um mês de sol.'
                ],
                cta: { label: 'Simular minha economia', anchor: '#simulador' }
            },
            { type: 'video', title: 'A conta antes e depois', modelId: 'casa-familia', youtubeId: null, src: null },
            { type: 'obra', modelId: 'loja-consultorio', caption: 'Clínica no Centro', photo: null },
            {
                type: 'dica', title: 'Quanto espaço precisa no telhado?',
                body: [
                    `Cada placa ocupa cerca de ${num(solar.panelAreaM2)} m².`,
                    'Uma casa média usa de 6 a 8 placas, algo entre 16 e 22 m².',
                    'Sombra de árvore, caixa d’água ou prédio vizinho muda a conta: a visita técnica mede isso.'
                ],
                cta: { label: 'Ver os sistemas', anchor: '#sistemas' }
            },
            { type: 'obra', modelId: 'irrigacao', caption: 'Irrigação em Forquilha', photo: null },
            {
                type: 'dica', title: 'A placa perde força com o tempo?',
                body: [
                    `Perde pouco: cerca de ${num(solar.degradation * 100)}% por ano.`,
                    `Depois de 25 anos, ainda gera perto de ${Math.round((1 - solar.degradation) ** 25 * 100)}% do que gerava no começo.`,
                    'O simulador desta página já desconta essa perda.'
                ],
                cta: { label: 'Perguntar sobre garantia', wa: 'Olá! Quero saber das garantias das placas e do inversor.' }
            },
            { type: 'video', title: 'Instalação em um dia', modelId: 'casa-conforto', youtubeId: null, src: null },
            { type: 'obra', modelId: 'galpao', caption: 'Galpão no Distrito Industrial', photo: null },
            {
                type: 'dica', title: 'Precisa limpar as placas?',
                body: [
                    'A chuva faz quase todo o trabalho.',
                    'Na seca, limpe a cada 3 a 6 meses, cedo ou no fim da tarde, só com água e pano macio.',
                    'Nada de jato de pressão nem produto abrasivo.'
                ],
                cta: { label: 'Agendar limpeza', wa: 'Olá! Quero agendar uma limpeza e revisão do meu sistema solar.' }
            }
        ]
    },

    // Como funciona: da visita ao acompanhamento. Cada garantia abre o WhatsApp com a pergunta pronta.
    engineering: {
        wa: 'Olá! Quero falar com a engenharia sobre um projeto de energia solar.',
        steps: [
            { title: 'Visita técnica', text: 'Um engenheiro mede telhado, sombra e padrão de entrada.' },
            { title: 'Projeto e Enel', text: 'Fazemos o projeto com ART e cuidamos da aprovação até a troca do medidor.' },
            { title: 'Instalação', text: 'Em casa, de 1 a 2 dias, com vedação em cada ponto de fixação.' },
            { title: 'Acompanhamento', text: 'Você acompanha a geração pelo app, com assistência aqui na região.' }
        ],
        // [CONFIRMAR]
        trust: [
            { icon: 'panel', label: 'Placas Tier 1', wa: 'Olá! Quais marcas de placa e inversor vocês usam?' },
            { icon: 'inverter', label: 'Geração no app', wa: 'Olá! Como funciona o acompanhamento da geração pelo aplicativo?' },
            { icon: 'doc', label: 'ART assinada', wa: 'Olá! Quem é o engenheiro responsável pelos projetos?' },
            { icon: 'box', label: 'Estoque local', wa: 'Olá! Vocês têm equipamento em estoque para instalar logo?' },
            { icon: 'shield', label: 'Garantia escrita', wa: 'Olá! Quais são as garantias do sistema e da instalação?' }
        ]
    },

    // O FAQ tira as objeções de quem ainda não comprou [CONFIRMAR prazos].
    faq: [
        { q: 'Funciona à noite ou em dia nublado?', a: 'À noite, a casa usa a energia da rede, como sempre. O que sobra durante o dia vira crédito e abate o consumo da noite e dos dias nublados.' },
        { q: 'E quando falta energia na rua?', a: 'O sistema comum desliga por segurança e volta sozinho com a energia. Para manter geladeira, luzes e internet ligadas, existe a versão com bateria.' },
        { q: 'A instalação pode causar goteira?', a: 'Não, quando a fixação é própria para o tipo de telha e cada ponto é vedado. A equipe confere telhas e madeiramento antes de começar.' },
        { q: 'Quanto tempo até o sistema começar a gerar?', a: 'De 30 a 60 dias, somando projeto, aprovação da Enel e instalação. A equipe acompanha cada etapa e avisa a data da obra.' },
        { q: 'Para que serve a visita técnica?', a: 'Para medir o telhado, a sombra e o padrão de entrada antes da proposta. Assim o número da proposta é o número da obra.' }
    ],

    consultant: {
        name: 'Atendente virtual',
        // Sai do botão flutuante na primeira rolagem, uma vez por sessão. Sem `teaser`, o botão só aparece.
        teaser: 'Funciona à noite? Em quanto tempo se paga? Pergunte aqui.',
        greeting: 'Oi! Tiro dúvidas sobre energia solar e ajudo a escolher o sistema certo para a sua conta. Por onde começamos?',
        // Texto livre vai para o sev-ai-api (prompt e kits no servidor: tenants/solar-sobral.json).
        // Sem `api`, ou com a API fora do ar, o chat responde pela base local `knowledge`.
        api: { tenant: 'solar-sobral' },
        quickReplies: [
            { label: 'Como funciona à noite?', topic: 'noite' },
            { label: 'Qual sistema pra minha conta?', flow: 'match' },
            { label: 'Em quanto tempo se paga?', topic: 'retorno' },
            { label: 'Pedir visita técnica', flow: 'visit' }
        ],
        // Qualificação: duas perguntas e a indicação sai dos kits acima. `bill` é o valor usado no cálculo.
        match: {
            bill: {
                question: 'Quanto vem, em média, na sua conta de luz?',
                options: [
                    { label: 'Até R$ 300', bill: 300 },
                    { label: 'R$ 300 a R$ 600', bill: 600 },
                    { label: 'R$ 600 a R$ 900', bill: 900 },
                    { label: 'Acima de R$ 900', bill: 1500 }
                ]
            },
            place: {
                question: 'Onde vai instalar?',
                options: [
                    { label: 'Casa', profile: 'residencial' },
                    { label: 'Comércio ou empresa', profile: 'comercio' },
                    { label: 'Sítio ou fazenda', profile: 'rural' }
                ]
            }
        },
        // Base de conhecimento (palavras sem acento). `label` entra no resumo enviado ao especialista.
        knowledge: [
            { topic: 'noite', label: 'geração à noite', keywords: ['noite', 'nublado', 'chuva', 'escuro', 'inverno'], answer: 'À noite as placas não geram, e a casa usa a rede normalmente. O que sobra durante o dia vira crédito e abate o consumo da noite e dos dias nublados.' },
            { topic: 'retorno', label: 'tempo de retorno', keywords: ['retorno', 'pagar', 'payback', 'compensa', 'vale a pena', 'quanto tempo', 'investimento', 'lucro'], answer: 'Depende da conta: quanto maior, mais rápido. No simulador da página você vê em quanto tempo o sistema se paga e o lucro em 25 anos, já descontando a taxa mínima e a troca do inversor.' },
            { topic: 'enel', label: 'aprovação na Enel', keywords: ['enel', 'homolog', 'medidor', 'credito', 'aprovacao', 'concessionaria', 'vistoria'], answer: 'Cuidamos do pedido na Enel. Depois da vistoria, ela troca o medidor, e o que você injeta vira crédito, válido por 60 meses. Leva de 30 a 60 dias, contando o projeto.' },
            { topic: 'falta', label: 'falta de energia', keywords: ['falta', 'queda', 'apagao', 'bateria', 'hibrido', 'off-grid', 'offgrid'], answer: 'O sistema comum desliga na falta de energia, por segurança. Para manter o essencial ligado, a versão com bateria resolve: custa mais e não aumenta a economia.' },
            { topic: 'telhado', label: 'telhado e goteira', keywords: ['telhado', 'telha', 'goteira', 'infiltra', 'vazamento', 'laje', 'estrutura', 'peso', 'espaco', 'area'], answer: `Cada tipo de telhado tem fixação própria, e cada ponto é vedado. Cada placa ocupa cerca de ${num(solar.panelAreaM2)} m²; a visita técnica confere o espaço e a sombra.` },
            { topic: 'manutencao', label: 'limpeza e manutenção', keywords: ['limpe', 'limpar', 'limpeza', 'poeira', 'manutencao', 'sujeira'], answer: 'A chuva faz quase todo o trabalho. Na seca, limpe a cada 3 a 6 meses só com água e pano macio, sem jato de pressão.' },
            { topic: 'garantia', label: 'garantia', keywords: ['garantia', 'dura', 'vida util', 'quebr', 'defeito', 'assistencia'], answer: `${WARRANTY} Tudo por escrito, com assistência aqui na região.` },
            { topic: 'pagamento', label: 'financiamento', keywords: ['parcela', 'financ', 'entrada', 'cartao', 'boleto', 'pix', 'preco', 'valor', 'quanto custa', 'desconto'], answer: 'Dá para simular entrada e parcelas no modo completo do simulador. Em muitos casos, a economia paga a parcela. A condição final quem fecha é o especialista, com análise de crédito.' },
            { topic: 'visita', label: 'visita técnica', keywords: ['visita', 'orcamento', 'proposta', 'agendar', 'engenheiro', 'avaliacao'], answer: 'A visita técnica é gratuita em Sobral e região. Toque em "Pedir visita técnica" para escolher o melhor período.' },
            { topic: 'regiao', label: 'região atendida', keywords: ['cidade', 'atende', 'regiao', 'onde', 'endereco', 'forquilha', 'massape', 'meruoca', 'santana', 'groairas', 'carire', 'coreau'], answer: `Atendemos ${list(REGION)}.` }
        ],
        fallback: 'Essa eu prefiro que um especialista responda. Toque no botão abaixo que ele recebe sua pergunta junto com o resumo da conversa.'
    }
};
