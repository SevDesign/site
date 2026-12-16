// Motor da vitrine white-label: recebe um storeConfig e liga as seções da página.
import { h, icon, waLink } from './dom.js';
import { createContext } from './context.js';
import { initOverlays } from './overlay.js';
import { initCatalog } from './catalog.js';
import { initSimulator } from './simulator.js';
import { initHub } from './hub.js';
import { initSheets } from './sheets.js';
import { initConsultant } from './consultant/index.js';

const scrollToSection = (selector) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector(selector).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
};

const initWorkshop = (root, ctx) => {
    const { workshop } = ctx.config;
    root.querySelector('[data-parts]').append(...workshop.parts.map((part) => h('li', {},
        h('a', { href: ctx.waUrl(`Olá! Vocês têm peça de reposição? Preciso de: ${part.label.toLowerCase()}.`), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Consultar ${part.label.toLowerCase()} no WhatsApp` },
            icon(part.icon), h('span', {}, part.label)))));
    root.querySelector('[data-cta]').append(waLink(ctx.waUrl(workshop.wa), 'Agendar revisão ou consultar peça no WhatsApp'));
};

const initVisit = (root, ctx) => {
    const { faq, store } = ctx.config;
    root.querySelector('[data-faq]').append(...faq.map(({ q, a }) =>
        h('details', { name: 'faq' }, h('summary', {}, h('span', {}, q), icon('chevron')), h('p', {}, a))));
    root.querySelector('[data-hours]').append(...store.hours.map(({ days, time }) => h('div', {}, h('dt', {}, days), h('dd', {}, time))));
};

// Links do HTML estático: data-wa="mensagem" e data-maps.
const hydrateLinks = (ctx) => {
    document.querySelectorAll('a[data-wa]').forEach((link) => { link.href = ctx.waUrl(link.dataset.wa); });
    document.querySelectorAll('a[data-maps]').forEach((link) => { link.href = ctx.mapsUrl; });
};

// O botão flutuante só aparece quando os CTAs do hero (mesma ação) saem da tela.
const initFab = (fab, heroActions) => {
    new IntersectionObserver(([entry]) => fab.classList.toggle('is-visible', !entry.isIntersecting)).observe(heroActions);
};

export const initStorefront = (config) => {
    const ctx = createContext(config);
    const $ = (selector) => document.querySelector(selector);

    initOverlays();
    hydrateLinks(ctx);

    const sheets = initSheets($('#sheet'), ctx);
    const catalog = initCatalog($('#modelos'), ctx, sheets);
    const simulator = initSimulator($('#simulador'), ctx);
    const consultant = initConsultant($('#consultor'), ctx, sheets);
    initHub($('#clientes'), ctx, sheets);
    initWorkshop($('#oficina'), ctx);
    initVisit($('#loja'), ctx);
    initFab($('.fab'), $('.hero__actions'));

    sheets.connect({
        simulate: (id) => { simulator.selectModel(id); scrollToSection('#simulador'); },
        filterCatalog: (id) => { catalog.filter(id); scrollToSection('#modelos'); },
        scrollTo: scrollToSection
    });

    document.querySelectorAll('[data-open="test-ride"]').forEach((btn) => btn.addEventListener('click', () => sheets.openTestRide()));
    document.querySelectorAll('[data-open="consultor"]').forEach((btn) => btn.addEventListener('click', () => consultant.open()));
};
