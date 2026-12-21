import { h, pills, waLink } from './dom.js';
import { installment, matchesFilter, needsLicense } from './domain.js';
import { money, number } from './format.js';
import { initCarousel } from './carousel.js';

export const licenseTag = (model) => (needsLicense(model)
    ? h('span', { class: 'tag tag--license' }, 'Exige ACC ou CNH A')
    : h('span', { class: 'tag' }, 'Dispensa CNH'));

export const modelWaText = (model) => `Olá! Vi a ${model.name} na página e quero saber as condições.`;

const spec = (label, value, unit) => h('div', {}, h('dt', {}, label), h('dd', {}, value, h('small', {}, unit)));

const card = (model, ctx, openModel) => {
    const { finance } = ctx.config;
    const months = finance.defaultInstallments;
    return h('article', { class: 'model-card', role: 'listitem', dataset: { model: model.id } },
        h('div', { class: 'model-card__media' },
            h('img', { src: model.image, alt: model.name, width: 740, height: 490, loading: 'lazy', decoding: 'async' }),
            licenseTag(model)),
        h('div', { class: 'model-card__body' },
            h('h3', {}, model.name),
            h('dl', { class: 'specs' },
                spec('Potência', number(model.powerW), 'W'),
                spec('Autonomia', String(model.rangeKm), 'km'),
                spec('Velocidade', String(model.speedKmh), 'km/h')),
            h('p', { class: 'price' },
                h('strong', {}, `${months}x de ${money(installment(model.price, finance.monthlyRate, months))}`),
                h('span', {}, `ou ${money(model.price)} à vista`)),
            h('div', { class: 'model-card__actions' },
                h('button', { type: 'button', class: 'btn btn--outline', 'aria-label': `Ver ficha da ${model.name}`, onClick: () => openModel(model.id) }, 'Ver ficha'),
                waLink(ctx.waUrl(modelWaText(model)), 'WhatsApp'))));
};

export const initCatalog = (root, ctx, { openModel }) => {
    const { models, filters } = ctx.config;
    const track = root.querySelector('[data-track]');
    const status = root.querySelector('[data-status]');
    const cards = models.map((model) => ({ model, el: card(model, ctx, openModel) }));
    track.append(...cards.map(({ el }) => el));
    const carousel = initCarousel(root);

    const apply = (filterId) => {
        let visible = 0;
        cards.forEach(({ model, el }) => {
            const show = matchesFilter(model, filterId);
            el.hidden = !show;
            visible += show;
        });
        status.textContent = `${visible} modelos`;
        carousel.reset();
    };

    const group = pills(
        filters.map((filter) => ({ ...filter, count: models.filter((model) => matchesFilter(model, filter.id)).length })),
        { selected: 'todos', label: 'Filtrar modelos', onChange: apply }
    );
    root.querySelector('[data-filters]').append(group);

    return { filter: (id) => { group.select(id); apply(id); } };
};
