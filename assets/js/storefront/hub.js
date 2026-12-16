import { h, icon, pills } from './dom.js';
import { initCarousel } from './carousel.js';

const modelImage = (model, alt = '') =>
    h('img', { class: 'hub-card__model', src: model.image, alt, width: 740, height: 490, loading: 'lazy', decoding: 'async' });

const builders = {
    entrega: (item, ctx, sheets) => {
        const model = ctx.getModel(item.modelId);
        return h('button', { type: 'button', class: 'hub-card hub-card--delivery', 'aria-label': `Entrega: ${model.name}, ${item.caption}. Ver ficha`, onClick: () => sheets.openModel(model.id) },
            item.photo
                ? h('img', { class: 'hub-card__photo', src: item.photo, alt: '', width: 480, height: 600, loading: 'lazy', decoding: 'async' })
                : modelImage(model),
            h('span', { class: 'hub-card__caption' }, h('strong', {}, model.name), h('span', {}, item.caption)));
    },
    video: (item, ctx, sheets) => h('button', { type: 'button', class: 'hub-card hub-card--video', 'aria-label': `Assistir: ${item.title}`, onClick: () => sheets.openVideo(item) },
        modelImage(ctx.getModel(item.modelId)),
        h('span', { class: 'hub-card__play' }, icon('play')),
        h('span', { class: 'hub-card__caption' }, h('strong', {}, item.title))),
    dica: (item, ctx, sheets) => h('button', { type: 'button', class: 'hub-card hub-card--tip', onClick: () => sheets.openTip(item) },
        h('strong', { class: 'hub-card__question' }, item.title),
        h('span', { class: 'hub-card__more' }, 'Ler em 30 segundos', icon('arrow')))
};

export const initHub = (root, ctx, sheets) => {
    const { hub } = ctx.config;
    const cards = hub.items.map((item) => ({ item, el: h('div', { role: 'listitem', class: 'hub__item' }, builders[item.type](item, ctx, sheets)) }));
    root.querySelector('[data-track]').append(...cards.map(({ el }) => el));
    const carousel = initCarousel(root);

    root.querySelector('[data-filters]').append(pills(hub.filters, {
        selected: 'todos', label: 'Filtrar conteúdo',
        onChange: (id) => {
            cards.forEach(({ item, el }) => { el.hidden = id !== 'todos' && item.type !== id; });
            carousel.reset();
        }
    }));
};
