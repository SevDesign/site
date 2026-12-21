// Partes da página comuns a todos os segmentos: links, botão flutuante, FAQ e horários.
import { h, icon } from './dom.js';

export const scrollToSection = (selector) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector(selector).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
};

// Links do HTML estático: data-wa="mensagem" e data-maps.
export const hydrateLinks = (ctx) => {
    document.querySelectorAll('a[data-wa]').forEach((link) => { link.href = ctx.waUrl(link.dataset.wa); });
    document.querySelectorAll('a[data-maps]').forEach((link) => { link.href = ctx.mapsUrl; });
};

// Textos do HTML que vêm de config.store: data-store="name", "address"...
export const hydrateStore = (ctx) => {
    document.querySelectorAll('[data-store]').forEach((el) => {
        const value = ctx.config.store[el.dataset.store];
        if (typeof value === 'string' && value) el.textContent = value;
    });
};

const FAB_REVEAL_PX = 40; // a primeira rolagem para baixo já mostra o botão
const TEASER_DELAY_MS = 1500; // a mensagem sai do botão logo depois que ele aparece
const TEASER_SHOW_MS = 9000; // e some sozinha; o selo "1" fica até o chat abrir
const TEASER_LINGER_MS = 3000; // depois que o mouse ou o foco saem dela

/**
 * Botão flutuante do chat (`data-open` aponta o <dialog>): aparece na primeira rolagem e fica.
 * Com `consultant.teaser`, solta uma vez por sessão uma mensagem curta com selo de não lida.
 * A mensagem nunca aparece com overlay aberto, sai da frente quando o visitante abre algo ou
 * começa a digitar, e não mexe em rolagem nem foco da página.
 */
export const initFab = (fab, ctx) => {
    const { name, teaser: text } = ctx.config.consultant;
    const chat = document.getElementById(fab.dataset.open);
    const label = fab.getAttribute('aria-label');
    const key = `teaser:${window.location.pathname}`;
    const overlayOpen = () => document.querySelector('dialog[open]') !== null;
    let state = 'done'; // waiting → shown → done
    let showTimer = 0;
    let hideTimer = 0;

    const reveal = () => {
        if (window.scrollY < FAB_REVEAL_PX) return;
        window.removeEventListener('scroll', reveal);
        fab.classList.add('is-visible');
        if (state === 'waiting') showTimer = setTimeout(show, TEASER_DELAY_MS);
    };
    window.addEventListener('scroll', reveal, { passive: true });

    // Uma vez por sessão (aba): quem já viu a mensagem ou abriu o chat não recebe de novo.
    const seen = () => { try { return sessionStorage.getItem(key) === '1'; } catch { return false; } };
    const remember = () => { try { sessionStorage.setItem(key, '1'); } catch { /* navegação privada */ } };
    if (!text || !chat || seen()) {
        reveal();
        return;
    }

    const markNews = (on) => {
        fab.classList.toggle('has-news', on);
        fab.setAttribute('aria-label', on ? `${label} (1 mensagem nova)` : label);
    };

    const hide = () => {
        clearTimeout(hideTimer);
        bubble.classList.remove('is-visible');
        if (state === 'shown') state = 'done';
    };

    const linger = () => {
        clearTimeout(hideTimer);
        if (state === 'shown') hideTimer = setTimeout(hide, TEASER_LINGER_MS);
    };

    const dismiss = () => {
        const hadFocus = bubble.contains(document.activeElement);
        hide();
        markNews(false);
        if (hadFocus) fab.focus({ preventScroll: true });
    };

    // Tocar na mensagem é o mesmo que tocar no botão; o foco volta para ele quando o chat fecha.
    const openChat = () => {
        fab.focus({ preventScroll: true });
        fab.click();
    };

    const bubble = h('div', { class: 'fab-teaser', onPointerenter: () => clearTimeout(hideTimer), onPointerleave: linger, onFocusin: () => clearTimeout(hideTimer), onFocusout: linger },
        h('button', { type: 'button', class: 'fab-teaser__open', onClick: openChat },
            h('span', { class: 'fab-teaser__from' }, name),
            h('span', { class: 'fab-teaser__text' }, text)),
        h('button', { type: 'button', class: 'fab-teaser__close', 'aria-label': 'Dispensar mensagem', onClick: dismiss }, icon('close')));
    fab.before(bubble);

    function show() {
        showTimer = 0;
        if (state !== 'waiting' || overlayOpen()) return; // com overlay aberto, tenta de novo quando ele fechar
        state = 'shown';
        remember();
        bubble.classList.add('is-visible');
        markNews(true);
        hideTimer = setTimeout(hide, TEASER_SHOW_MS);
    }

    const onOverlay = () => {
        if (chat.open) {
            clearTimeout(showTimer);
            state = 'done';
            remember();
            hide();
            markNews(false);
        } else if (overlayOpen()) {
            hide();
        } else if (state === 'waiting' && fab.classList.contains('is-visible') && !showTimer) {
            showTimer = setTimeout(show, TEASER_DELAY_MS);
        }
    };
    const watcher = new MutationObserver(onOverlay);
    document.querySelectorAll('dialog').forEach((dialog) => watcher.observe(dialog, { attributes: true, attributeFilter: ['open'] }));

    // Teclado virtual aberto: a mensagem não disputa espaço com o campo.
    document.addEventListener('focusin', (event) => {
        if (state === 'shown' && event.target.matches('input, select, textarea')) hide();
    });

    state = 'waiting';
    reveal();
};

export const initVisit = (root, ctx) => {
    const { faq, store } = ctx.config;
    root.querySelector('[data-faq]').append(...faq.map(({ q, a }) =>
        h('details', { name: 'faq' }, h('summary', {}, h('span', {}, q), icon('chevron')), h('p', {}, a))));
    root.querySelector('[data-hours]').append(...store.hours.map(({ days, time }) => h('div', {}, h('dt', {}, days), h('dd', {}, time))));
};
