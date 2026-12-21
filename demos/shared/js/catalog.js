// Vitrine com filtros em pílulas e carrossel. O card e a regra de filtro vêm do segmento.
import { pills } from './dom.js';
import { initCarousel } from './carousel.js';

/**
 * @param {HTMLElement} root Seção com [data-track], [data-filters] e [data-status].
 * @param {{ card: (model) => HTMLElement, matches: (model, filterId) => boolean, label?: string, count?: (n: number) => string }} options
 */
export const initCatalog = (root, ctx, { card, matches, label = 'Filtrar modelos', count = (n) => `${n} modelos` }) => {
    const { models, filters } = ctx.config;
    const track = root.querySelector('[data-track]');
    const status = root.querySelector('[data-status]');
    const cards = models.map((model) => ({ model, el: card(model) }));
    track.append(...cards.map(({ el }) => el));
    const carousel = initCarousel(root);

    const apply = (filterId) => {
        let visible = 0;
        cards.forEach(({ model, el }) => {
            const show = matches(model, filterId);
            el.hidden = !show;
            visible += show;
        });
        status.textContent = count(visible);
        carousel.reset();
    };

    const group = pills(
        filters.map((filter) => ({ ...filter, count: models.filter((model) => matches(model, filter.id)).length })),
        { selected: 'todos', label, onChange: apply }
    );
    root.querySelector('[data-filters]').append(group);

    return { filter: (id) => { group.select(id); apply(id); } };
};
