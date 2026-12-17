// NEW | Mobilidade Elétrica: TODO dado da loja vive aqui (contato, catálogo, simulador, hub, FAQ, IA).
// Lido só por storefront/store-source.js: sem DOM, sem estilo e sem caminho relativo à página.
// Para outro cliente, copie este arquivo e troque os valores: o motor em assets/js/storefront/
// não conhece nenhuma loja.
//
// Os itens marcados com [CONFIRMAR] são ilustrativos e precisam ser validados com o lojista.

/**
 * @typedef {Object} Model
 * @property {string} id
 * @property {string} name
 * @property {string} image        Ilustração hoje, foto depois (4:3). Use asset('arquivo').
 * @property {string[]} uses       Ids de filtro: 'urbano' | 'potencia'. 'sem-cnh' é calculado.
 * @property {string} idealFor     Uma frase curta.
 * @property {number} powerW
 * @property {number} rangeKm
 * @property {number} speedKmh
 * @property {number} wheelbaseCm  Entra na regra de CNH (Contran 996/2023).
 * @property {number} widthCm      Entra na regra de CNH (Contran 996/2023).
 * @property {{ volts: number, ah: number }} battery
 * @property {string} chargeTime
 * @property {number} maxLoadKg
 * @property {string} brakes
 * @property {boolean} hills       Indicada para ladeira.
 * @property {boolean} passenger   Tem banco para garupa.
 * @property {number} price        Preço à vista em R$.
 */

// Resolvido a partir deste módulo: funciona em qualquer pasta que importe o config.
const asset = (file) => new URL(`../../img/new-sobral/${file}`, import.meta.url).href;

// Premissas de energia [CONFIRMAR tarifa vigente na conta de luz]
const TARIFF = 0.95;            // R$/kWh
const CHARGER_EFFICIENCY = 0.85;

/** @type {Model[]} Fichas e preços [CONFIRMAR] */
const models = [
    {
        id: 'mt2-pro', name: 'MT2 Pro', image: asset('mt2-pro.svg'), uses: ['urbano'],
        idealFor: 'Casa, trabalho e faculdade todo dia, com fôlego para ladeira.',
        powerW: 1000, rangeKm: 50, speedKmh: 32, wheelbaseCm: 128, widthCm: 68,
        battery: { volts: 60, ah: 20 }, chargeTime: '6 a 8 h', maxLoadKg: 150, brakes: 'Disco na dianteira',
        hills: true, passenger: true, price: 8990
    },
    {
        id: 'city-500', name: 'City 500', image: asset('city-500.svg'), uses: ['urbano'],
        idealFor: 'Trajeto curto no plano, mercado e escola. Cesta de série.',
        powerW: 500, rangeKm: 35, speedKmh: 25, wheelbaseCm: 112, widthCm: 62,
        battery: { volts: 48, ah: 15 }, chargeTime: '5 a 7 h', maxLoadKg: 120, brakes: 'Tambor',
        hills: false, passenger: false, price: 5490
    },
    {
        id: 'urbana-1000', name: 'Urbana 1000', image: asset('urbana-1000.svg'), uses: ['urbano'],
        idealFor: 'Quem roda o dia inteiro na cidade e quer conforto.',
        powerW: 1000, rangeKm: 55, speedKmh: 32, wheelbaseCm: 129, widthCm: 69,
        battery: { volts: 60, ah: 23 }, chargeTime: '6 a 8 h', maxLoadKg: 150, brakes: 'Disco na dianteira',
        hills: true, passenger: true, price: 9490
    },
    {
        id: 'fat-750', name: 'Fat 750', image: asset('fat-750.svg'), uses: ['urbano', 'potencia'],
        idealFor: 'Calçamento e rua ruim. Pneu largo absorve o impacto.',
        powerW: 750, rangeKm: 40, speedKmh: 32, wheelbaseCm: 124, widthCm: 69,
        battery: { volts: 48, ah: 20 }, chargeTime: '5 a 7 h', maxLoadKg: 130, brakes: 'Disco nas duas rodas',
        hills: false, passenger: false, price: 7990
    },
    {
        id: 'cargo-1000', name: 'Cargo 1000', image: asset('cargo-1000.svg'), uses: ['urbano'],
        idealFor: 'Entrega e trabalho. Baú traseiro e bateria maior.',
        powerW: 1000, rangeKm: 65, speedKmh: 32, wheelbaseCm: 130, widthCm: 70,
        battery: { volts: 60, ah: 30 }, chargeTime: '8 a 10 h', maxLoadKg: 180, brakes: 'Disco na dianteira',
        hills: true, passenger: false, price: 10990
    },
    {
        id: 'mini-350', name: 'Mini 350', image: asset('mini-350.svg'), uses: ['urbano'],
        idealFor: 'A primeira elétrica: leve e fácil de guardar.',
        powerW: 350, rangeKm: 28, speedKmh: 25, wheelbaseCm: 108, widthCm: 60,
        battery: { volts: 48, ah: 12 }, chargeTime: '4 a 6 h', maxLoadKg: 110, brakes: 'Tambor',
        hills: false, passenger: false, price: 4490
    },
    {
        id: 'trail-3000', name: 'Trail 3000', image: asset('trail-3000.svg'), uses: ['potencia'],
        idealFor: 'Estrada de terra, sítio e trilha, com suspensão longa.',
        powerW: 3000, rangeKm: 70, speedKmh: 50, wheelbaseCm: 136, widthCm: 78,
        battery: { volts: 72, ah: 35 }, chargeTime: '6 a 8 h', maxLoadKg: 150, brakes: 'Disco hidráulico nas duas rodas',
        hills: true, passenger: false, price: 18990
    },
    {
        id: 'retro-800', name: 'Retrô 800', image: asset('retro-800.svg'), uses: ['urbano'],
        idealFor: 'Passeio e dia a dia com visual clássico.',
        powerW: 800, rangeKm: 45, speedKmh: 32, wheelbaseCm: 126, widthCm: 67,
        battery: { volts: 60, ah: 20 }, chargeTime: '6 a 8 h', maxLoadKg: 150, brakes: 'Disco na dianteira',
        hills: true, passenger: true, price: 8490
    },
    {
        id: 'fat-1000', name: 'Fat 1000', image: asset('fat-1000.svg'), uses: ['potencia'],
        idealFor: 'Ladeira e terra batida sem precisar de habilitação.',
        powerW: 1000, rangeKm: 45, speedKmh: 32, wheelbaseCm: 126, widthCm: 70,
        battery: { volts: 60, ah: 20 }, chargeTime: '6 a 8 h', maxLoadKg: 150, brakes: 'Disco nas duas rodas',
        hills: true, passenger: false, price: 9990
    },
    {
        id: 'street-2000', name: 'Street 2000', image: asset('street-2000.svg'), uses: ['urbano', 'potencia'],
        idealFor: 'Avenida e distância maior, no ritmo do trânsito.',
        powerW: 2000, rangeKm: 70, speedKmh: 50, wheelbaseCm: 134, widthCm: 71,
        battery: { volts: 72, ah: 32 }, chargeTime: '7 a 9 h', maxLoadKg: 160, brakes: 'Disco nas duas rodas',
        hills: true, passenger: true, price: 13990
    }
];

const chargeCosts = models.map(({ battery }) => (battery.volts * battery.ah / 1000 / CHARGER_EFFICIENCY) * TARIFF);
const brl = (value) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const CHARGE_RANGE = `${brl(Math.min(...chargeCosts))} a ${brl(Math.max(...chargeCosts))}`;

const LICENSE_ANSWER = 'Depende do modelo. Os autopropelidos (até 1.000 W, até 32 km/h e dentro das medidas do Contran) dispensam CNH, placa e registro. Acima disso, até 4.000 W e 50 km/h, é ciclomotor: exige ACC ou CNH A, placa e registro.';

export default {
    store: {
        name: 'NEW Mobilidade Elétrica',
        // [CONFIRMAR] DDI + DDD + número, só dígitos. Vazio: o WhatsApp abre com a mensagem pronta
        // e pede para escolher o contato, então a página nunca escreve para o número errado.
        whatsapp: '',
        instagram: 'new.sobral',
        address: 'Av. Dr. Guarani, 1010 - Sobral, CE',
        // [CONFIRMAR]
        hours: [
            { days: 'Segunda a sexta', time: '8h às 18h' },
            { days: 'Sábado', time: '8h às 13h' }
        ]
    },

    filters: [
        { id: 'todos', label: 'Todos' },
        { id: 'sem-cnh', label: 'Sem CNH (Autopropelido)' },
        { id: 'urbano', label: 'Urbano / Trabalho' },
        { id: 'potencia', label: 'Potência / Off-Road' }
    ],

    models,

    // [CONFIRMAR] taxa e prazos com a financeira da loja
    finance: {
        monthlyRate: 0.0199,
        installments: [6, 12, 18, 24],
        defaultInstallments: 18,
        maxDownRatio: 0.6,
        disclaimer: 'Juros estimados de 1,99% ao mês. Condição final sujeita a análise de crédito.'
    },

    energy: {
        tariff: TARIFF,
        chargerEfficiency: CHARGER_EFFICIENCY,
        kwhPerKm: 0.028
    },

    // Estado inicial do simulador. O que está em `advanced` só aparece no modo avançado. [CONFIRMAR]
    simulator: {
        modelId: 'mt2-pro',
        // R$ 50 numa moto a 35 km/l: ~40 km por dia, dentro de 1 carga da MT2 Pro (50 km).
        weekly: { min: 20, max: 200, step: 5, initial: 50 },
        down: { step: 100, initial: 1500 },
        // Transporte que a elétrica substitui. Sem costPerKm, o custo sai do consumo e do preço da gasolina.
        transports: [
            { id: 'gasolina', label: 'Gasolina' },
            { id: 'app', label: 'App/Moto-táxi', costPerKm: 1.8 }
        ],
        advanced: {
            kmPerLiter: { label: 'Moto (km/l)', initial: 35, min: 5, max: 80, decimals: 0, fuelOnly: true },
            fuelPrice: { label: 'Gasolina (R$/l)', initial: 6.3, min: 3, max: 15, decimals: 2, fuelOnly: true },
            tariff: { label: 'Energia (R$/kWh)', initial: TARIFF, min: 0.3, max: 3, decimals: 2 }
        }
    },

    testRide: {
        periods: ['Manhã', 'Tarde', 'Sábado']
    },

    // type: 'entrega' | 'video' | 'dica'.
    // entrega: photo (4:5) substitui a composição com a ilustração do modelo.
    // video: youtubeId ou src. Nada é carregado antes do clique.
    hub: {
        filters: [
            { id: 'todos', label: 'Todos' },
            { id: 'entrega', label: 'Entregas' },
            { id: 'video', label: 'Vídeos' },
            { id: 'dica', label: 'Dicas rápidas' }
        ],
        items: [
            { type: 'entrega', modelId: 'urbana-1000', caption: 'Cliente do Junco', photo: null },
            {
                type: 'dica', title: 'Precisa de CNH em 2026?',
                body: [
                    'Autopropelido não precisa: até 1.000 W, até 32 km/h, entre-eixos de até 130 cm e largura de até 70 cm.',
                    'Passou de qualquer um desses limites, vira ciclomotor. Aí precisa de ACC ou CNH A, placa e registro. O prazo de adaptação acabou em 31 de dezembro de 2025.',
                    'Aqui na vitrine, cada modelo já mostra em qual regra ele entra.'
                ],
                cta: { label: 'Ver modelos sem CNH', filter: 'sem-cnh' }
            },
            { type: 'video', title: 'Depoimento: de casa ao trabalho', modelId: 'mt2-pro', youtubeId: null, src: null },
            { type: 'entrega', modelId: 'retro-800', caption: 'Cliente do Centro', photo: null },
            {
                type: 'dica', title: 'Quanto vem na conta de luz?',
                body: [
                    `Uma carga completa custa de ${CHARGE_RANGE}, conforme a bateria do modelo.`,
                    'Carregando três vezes por semana, dá menos que um tanque de moto no mês.',
                    'A recarga é em tomada comum, sem instalação especial.'
                ],
                cta: { label: 'Calcular minha economia', anchor: '#simulador' }
            },
            { type: 'video', title: 'Depoimento: entregas na Cargo', modelId: 'cargo-1000', youtubeId: null, src: null },
            { type: 'entrega', modelId: 'fat-750', caption: 'Cliente do Dom Expedito', photo: null },
            {
                type: 'dica', title: 'Pode pegar chuva?',
                body: [
                    'Chuva comum, sim. Reduza a velocidade e freie antes.',
                    'Evite rua alagada: água acima do eixo alcança o motor da roda e a parte elétrica.',
                    'Não lave com jato de pressão e seque o conector antes de carregar.'
                ],
                cta: { label: 'Falar com a oficina', wa: 'Olá! Minha elétrica pegou chuva e quero uma orientação da oficina.' }
            },
            { type: 'entrega', modelId: 'city-500', caption: 'Cliente da Cohab', photo: null },
            { type: 'video', title: 'Bastidores: revisão na oficina', modelId: 'fat-1000', youtubeId: null, src: null },
            {
                type: 'dica', title: 'Como a bateria dura mais?',
                body: [
                    'Não espere zerar: recarregue quando chegar perto de 20%.',
                    'Deixe esfriar uns 20 minutos depois de rodar antes de ligar na tomada.',
                    'Vai ficar parada? Guarde com meia carga e recarregue uma vez por mês.'
                ],
                cta: { label: 'Agendar revisão', wa: 'Olá! Quero agendar uma revisão da bateria da minha elétrica.' }
            }
        ]
    },

    workshop: {
        wa: 'Olá! Quero agendar uma revisão ou consultar uma peça na oficina da NEW.',
        parts: [
            { icon: 'battery', label: 'Baterias' },
            { icon: 'tire', label: 'Pneus' },
            { icon: 'brake', label: 'Pastilhas' },
            { icon: 'controller', label: 'Controladoras' },
            { icon: 'charger', label: 'Carregadores' }
        ]
    },

    // Respostas sobre garantia e test ride [CONFIRMAR]
    faq: [
        { q: 'Precisa de CNH ou emplacamento?', a: `${LICENSE_ANSWER} A ficha de cada modelo já diz em qual regra ele entra.` },
        { q: 'Quanto tempo leva para carregar e quanto gasta?', a: `De 4 a 10 horas em tomada comum, conforme a bateria. Uma carga completa custa de ${CHARGE_RANGE}.` },
        { q: 'Sobe ladeira e aguenta garupa?', a: 'A partir de 800 W, sobe bem as ladeiras da cidade. Garupa, só nos modelos com banco para dois e dentro da carga máxima. As duas informações estão na ficha.' },
        { q: 'Como funcionam garantia e manutenção em Sobral?', a: 'A revisão e o conserto são feitos na oficina da própria loja, com peças de reposição em estoque. O prazo de garantia varia por modelo e vai por escrito na compra.' },
        { q: 'Como agendo o test ride e o que preciso levar?', a: 'Escolha o modelo e o período aqui na página e confirme pelo WhatsApp. Leve um documento com foto. Para testar ciclomotor, leve também a habilitação.' }
    ],

    consultant: {
        name: 'Consultor NEW',
        greeting: 'Oi! Tiro dúvidas sobre as elétricas da NEW e ajudo a escolher o modelo. Por onde começamos?',
        // Texto livre vai para o sev-ai-api (prompt e catálogo no servidor: tenants/new-sobral.json).
        // Sem `api`, ou com a API fora do ar, o chat responde pela base local `knowledge`.
        api: { tenant: 'new-sobral' },
        quickReplies: [
            { label: 'Precisa de CNH ou placa?', topic: 'cnh' },
            { label: 'Qual bike ideal pro meu trajeto?', flow: 'match' },
            { label: 'Quanto custa carregar?', topic: 'recarga' },
            { label: 'Quero agendar um Test Ride', flow: 'test-ride' }
        ],
        // Qualificação: duas perguntas e a recomendação sai do catálogo acima.
        match: {
            distance: {
                question: 'Quantos km você roda por dia, somando ida e volta?',
                options: [
                    { label: 'Até 10 km', km: 10 },
                    { label: '10 a 30 km', km: 30 },
                    { label: 'Mais de 30 km', km: 45 }
                ]
            },
            terrain: {
                question: 'Pega ladeira ou leva garupa?',
                options: [
                    { label: 'Nenhum dos dois', hills: false, passenger: false },
                    { label: 'Ladeira', hills: true, passenger: false },
                    { label: 'Garupa', hills: false, passenger: true },
                    { label: 'Ladeira e garupa', hills: true, passenger: true }
                ]
            }
        },
        // Base de conhecimento. `label` entra no resumo enviado ao vendedor.
        knowledge: [
            { topic: 'cnh', label: 'CNH e placa', keywords: ['cnh', 'habilitacao', 'carteira', 'placa', 'emplac', 'detran', 'multa', 'documento'], answer: LICENSE_ANSWER },
            { topic: 'recarga', label: 'custo de recarga', keywords: ['carregar', 'carga', 'recarga', 'energia', 'luz', 'tomada', 'bateria'], answer: `Uma carga completa custa de ${CHARGE_RANGE}, em tomada comum. Leva de 4 a 10 horas, conforme o modelo.` },
            { topic: 'ladeira', label: 'ladeira e garupa', keywords: ['ladeira', 'subida', 'sobe', 'garupa', 'passageiro', 'peso'], answer: 'A partir de 800 W, sobe bem as ladeiras da cidade. Garupa, só nos modelos com banco para dois. Posso indicar um para o seu trajeto.' },
            { topic: 'pagamento', label: 'parcelamento', keywords: ['parcela', 'boleto', 'cartao', 'financ', 'entrada', 'pix', 'preco', 'valor', 'quanto custa'], answer: 'Dá para simular entrada e parcelas aqui na página, na seção da conta. A condição final quem fecha é o vendedor, com análise de crédito.' },
            { topic: 'oficina', label: 'oficina e peças', keywords: ['oficina', 'manutencao', 'conserto', 'peca', 'garantia', 'revisao', 'quebr', 'defeito'], answer: 'A oficina fica na própria loja, com baterias, pneus, pastilhas, controladoras e carregadores em estoque. Nada precisa ir para outro estado.' },
            { topic: 'chuva', label: 'uso na chuva', keywords: ['chuva', 'molhar', 'agua', 'alag', 'lavar'], answer: 'Chuva comum, sim. Evite rua alagada e jato de pressão, e seque o conector antes de carregar.' },
            { topic: 'loja', label: 'endereço e horário', keywords: ['endereco', 'onde', 'fica', 'horario', 'abre', 'fecha', 'aberto', 'localizacao'], answer: 'Estamos na Av. Dr. Guarani, 1010, em Sobral. De segunda a sexta, das 8h às 18h, e sábado, das 8h às 13h.' }
        ],
        fallback: 'Essa eu prefiro que o vendedor responda. Toque no botão abaixo que ele recebe sua pergunta junto com o resumo da conversa.'
    }
};
