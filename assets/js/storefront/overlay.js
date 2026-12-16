// Um overlay por vez, sobre <dialog> nativo (foco preso e Esc de graça).
// Cada abertura cria uma entrada no histórico: o "voltar" do Android fecha o overlay
// em vez de tirar o visitante da página dentro do WebView do Instagram.

let current = null;
let returnFocus = null;
let closing = false;
let pending = null;
let afterClose = null;

const finish = () => {
    current?.close();
    current = null;
    document.documentElement.classList.remove('is-locked');
    window.history.scrollRestoration = 'auto';
    returnFocus?.focus({ preventScroll: true });
    returnFocus = null;
};

export const openOverlay = (dialog) => {
    if (closing) {
        pending = dialog;
        return;
    }
    if (current === dialog) return;
    if (current) {
        current.close();
    } else {
        returnFocus = document.activeElement;
        // Sem isso, o navegador restaura a rolagem no "voltar" e cancela o scroll de `then`.
        window.history.scrollRestoration = 'manual';
        window.history.pushState({ overlay: true }, '');
        document.documentElement.classList.add('is-locked');
    }
    current = dialog;
    dialog.showModal();
};

/** Fecha o overlay; `then` roda depois que o histórico voltou (ex.: rolar até uma seção). */
export const closeOverlay = (then = null) => {
    if (!current || closing) return;
    afterClose = then;
    closing = true;
    window.history.back();
};

export const initOverlays = () => {
    // Recarregar com overlay aberto deixa um estado órfão no histórico.
    if (window.history.state?.overlay) window.history.replaceState(null, '');

    window.addEventListener('popstate', () => {
        closing = false;
        if (current) finish();
        const next = afterClose;
        afterClose = null;
        next?.();
        if (pending) {
            const dialog = pending;
            pending = null;
            openOverlay(dialog);
        }
    });

    document.querySelectorAll('dialog').forEach((dialog) => {
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            closeOverlay();
        });
        dialog.addEventListener('click', (event) => {
            if (event.target === dialog || event.target.closest('[data-close]')) closeOverlay();
        });
    });
};
