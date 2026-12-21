// Vitrine de energia solar (fornecedores e integradores): recebe o store.js do cliente e liga as seções da página.
import { h, icon, waLink } from '../dom.js';
import { createContext } from '../context.js';
import { initOverlays } from '../overlay.js';
import { initCatalog } from '../catalog.js';
import { initHub } from '../hub.js';
import { hydrateLinks, hydrateStore, initFab, initVisit, scrollToSection } from '../page.js';
import { money } from '../format.js';
import { loadStoreConfig } from '../store-source.js';
import { consumptionFromBill, customSystem, kitPrice, matchesFilter, profileDefaults, simulate } from './domain.js';
import { kitCard, paybackText } from './catalog.js';
import { initCalculator } from './calculator.js';
import { initSheets } from './sheets.js';
import { initSolarConsultant } from './consultant.js';

/** Chaves que o store.js de um fornecedor de energia solar precisa ter (além de store e models). */
export const REQUIRED = ['solar', 'pricing', 'connections', 'profiles', 'roofs', 'finance', 'simulator', 'filters', 'visit', 'hub', 'engineering', 'faq', 'consultant'];

// Resumo que segue para o WhatsApp: sistema, faixa de conta, imóvel, telhado e economia estimada.
const lead = { system: null, bill: null, property: null, roof: null, savings: null };

const leadLines = (data, ctx) => [
    data.system ? `Sistema simulado: ${data.system}` : data.modelId && `Sistema de interesse: ${ctx.getModel(data.modelId).name}`,
    data.bill && `Conta de luz: ${data.bill}`,
    data.property && `Imóvel: ${data.property}`,
    data.roof && `Telhado: ${data.roof}`,
    data.savings && `Economia estimada: ${data.savings}`
];

/** Exemplo do hero: a mesma conta inicial do simulador, calculada pelo mesmo modelo. */
const initHeroExample = (ctx) => {
    const { config } = ctx;
    const { solar, simulator } = config;
    const { tariff, connection, simultaneity } = profileDefaults(config, simulator.profileId);
    const consumption = consumptionFromBill(simulator.bill.initial, { tariff, solar });
    const kit = customSystem(consumption, simulator.profileId, solar);
    const result = simulate({ kit, consumption, tariff, minimumKwh: connection.minimumKwh, simultaneity, price: kitPrice(kit, config), solar });
    const set = (key, text) => { document.querySelector(`[data-hero="${key}"]`).textContent = text; };
    set('bill', `conta de ${money(simulator.bill.initial)}`);
    set('saving', money(result.month.savings));
    set('meta', `${kit.panels} placas · se paga em ${paybackText(result.payback)}`);
};

// Como funciona: etapas e garantias, cada garantia com uma pergunta pronta no WhatsApp.
const initHowItWorks = (root, ctx) => {
    const { engineering } = ctx.config;
    root.querySelector('[data-steps]').append(...engineering.steps.map((step) => h('li', {}, h('strong', {}, step.title), h('span', {}, step.text))));
    root.querySelector('[data-trust]').append(...engineering.trust.map((item) => h('li', {},
        h('a', { href: ctx.waUrl(item.wa), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${item.label}: perguntar no WhatsApp` },
            icon(item.icon), h('span', {}, item.label)))));
    root.querySelector('[data-cta]').append(waLink(ctx.waUrl(engineering.wa), 'Falar com a engenharia'));
};

const initRegion = (root, ctx) => {
    root.querySelector('[data-region]').append(...ctx.config.store.region.map((city) => h('li', {}, city)));
};

export const initSolarStorefront = (config) => {
    const ctx = createContext(config, { lead, leadLines, contact: 'um especialista' });
    const $ = (selector) => document.querySelector(selector);

    initOverlays();
    hydrateStore(ctx);
    hydrateLinks(ctx);
    initHeroExample(ctx);

    const sheets = initSheets($('#sheet'), ctx);
    const catalog = initCatalog($('#sistemas'), ctx, {
        card: (kit) => kitCard(kit, ctx, sheets.openModel),
        matches: matchesFilter,
        label: 'Filtrar sistemas',
        count: (n) => `${n} sistemas`
    });
    const calculator = initCalculator($('#simulador'), ctx, sheets);
    const consultant = initSolarConsultant($('#consultor'), ctx, sheets);
    initHub($('#obras'), ctx, sheets);
    initHowItWorks($('#como-funciona'), ctx);
    initVisit($('#atendimento'), ctx);
    initRegion($('#atendimento'), ctx);
    initFab($('.fab'), ctx);

    sheets.connect({
        simulate: (id) => { calculator.selectKit(id); scrollToSection('#simulador'); },
        filterCatalog: (id) => { catalog.filter(id); scrollToSection('#sistemas'); },
        scrollTo: scrollToSection
    });

    document.querySelectorAll('[data-open="visit"]').forEach((btn) => btn.addEventListener('click', () => sheets.openVisit()));
    document.querySelectorAll('[data-open="consultor"]').forEach((btn) => btn.addEventListener('click', () => consultant.open()));
};

/** @param {Parameters<typeof loadStoreConfig>[0]} source import() do store.js do cliente ou URL de um JSON. */
export const start = async (source) => initSolarStorefront(await loadStoreConfig(source, REQUIRED));
