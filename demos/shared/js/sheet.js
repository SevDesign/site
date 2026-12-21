// Painel #sheet: abre um conteúdo por vez. Dica e vídeo são comuns; ficha e formulários vêm do segmento.
import { h, icon, waLink } from './dom.js';
import { closeOverlay, openOverlay } from './overlay.js';

export const createSheet = (dialog, ctx) => {
    const body = dialog.querySelector('[data-body]');
    const actions = {}; // preenchido por connect(): ações de outras seções

    const show = (variant, ...content) => {
        dialog.dataset.variant = variant;
        body.replaceChildren(...content);
        openOverlay(dialog);
        body.scrollTop = 0;
    };
    const title = (text) => h('h2', { id: 'sheet-title', tabindex: '-1' }, text);
    const row = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));

    const openTip = (item) => {
        const { cta } = item;
        let action = null;
        if (cta?.wa) action = waLink(ctx.waUrl(cta.wa), cta.label, 'btn btn--wa btn--block');
        else if (cta) {
            action = h('button', {
                type: 'button', class: 'btn btn--primary btn--block',
                onClick: () => closeOverlay(() => (cta.filter ? actions.filterCatalog(cta.filter) : actions.scrollTo(cta.anchor)))
            }, cta.label);
        }
        show('tip', title(item.title), ...item.body.map((text) => h('p', {}, text)), action || '');
    };

    // Facade: o player só existe depois do clique.
    const openVideo = (item) => {
        let player;
        if (item.youtubeId) {
            player = h('iframe', {
                src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.youtubeId)}?autoplay=1&playsinline=1&rel=0`,
                title: item.title, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true
            });
        } else if (item.src) {
            player = h('video', { src: item.src, controls: true, autoplay: true, playsinline: true });
        } else {
            player = h('div', { class: 'video__empty' }, icon('play'), h('p', {}, 'Vídeo em breve'));
        }
        show('video', h('div', { class: 'video' }, player), title(item.title));
    };

    // Remove o player ao fechar, senão o áudio continua tocando.
    dialog.addEventListener('close', () => {
        if (dialog.dataset.variant === 'video') body.replaceChildren();
    });

    return { show, title, row, actions, openTip, openVideo, connect: (handlers) => Object.assign(actions, handlers) };
};
