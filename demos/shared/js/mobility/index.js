// Vitrine de mobilidade elétrica (motos, scooters e bikes): recebe o store.js da loja e liga as seções da página.
import { h, icon, waLink } from '../dom.js';
import { createContext } from '../context.js';
import { initOverlays } from '../overlay.js';
import { initCatalog } from '../catalog.js';
import { initHub } from '../hub.js';
import { hydrateLinks, initFab, initVisit, scrollToSection } from '../page.js';
import { loadStoreConfig } from '../store-source.js';
import { matchesFilter } from './domain.js';
import { modelCard } from './catalog.js';
import { initSimulator } from './simulator.js';
import { initSheets } from './sheets.js';
import { initMobilityConsultant } from './consultant.js';

/** Chaves que o store.js de uma loja de mobilidade precisa ter (além de store e models). */
export const REQUIRED = ['finance', 'energy', 'simulator', 'filters', 'testRide', 'hub', 'workshop', 'faq', 'consultant'];

const lead = { distance: null, terrain: null };

const leadLines = (data, ctx) => [
    data.modelId && `Modelo: ${ctx.getModel(data.modelId).name}`,
    data.distance && `Trajeto por dia: ${data.distance}`,
    data.terrain && `Ladeira ou garupa: ${data.terrain}`
];

const initWorkshop = (root, ctx) => {
    const { workshop } = ctx.config;
    root.querySelector('[data-parts]').append(...workshop.parts.map((part) => h('li', {},
        h('a', { href: ctx.waUrl(`Olá! Vocês têm peça de reposição? Preciso de: ${part.label.toLowerCase()}.`), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Consultar ${part.label.toLowerCase()} no WhatsApp` },
            icon(part.icon), h('span', {}, part.label)))));
    root.querySelector('[data-cta]').append(waLink(ctx.waUrl(workshop.wa), 'Agendar revisão ou consultar peça no WhatsApp'));
};

export const initStorefront = (config) => {
    const ctx = createContext(config, { lead, leadLines });
    const $ = (selector) => document.querySelector(selector);

    initOverlays();
    hydrateLinks(ctx);

    const sheets = initSheets($('#sheet'), ctx);
    const catalog = initCatalog($('#modelos'), ctx, { card: (model) => modelCard(model, ctx, sheets.openModel), matches: matchesFilter });
    const simulator = initSimulator($('#simulador'), ctx);
    const consultant = initMobilityConsultant($('#consultor'), ctx, sheets);
    initHub($('#clientes'), ctx, sheets);
    initWorkshop($('#oficina'), ctx);
    initVisit($('#loja'), ctx);
    initFab($('.fab'), ctx);

    sheets.connect({
        simulate: (id) => { simulator.selectModel(id); scrollToSection('#simulador'); },
        filterCatalog: (id) => { catalog.filter(id); scrollToSection('#modelos'); },
        scrollTo: scrollToSection
    });

    document.querySelectorAll('[data-open="test-ride"]').forEach((btn) => btn.addEventListener('click', () => sheets.openTestRide()));
    document.querySelectorAll('[data-open="consultor"]').forEach((btn) => btn.addEventListener('click', () => consultant.open()));
};

/** @param {Parameters<typeof loadStoreConfig>[0]} source import() do store.js da loja ou URL de um JSON. */
export const start = async (source) => initStorefront(await loadStoreConfig(source, REQUIRED));
