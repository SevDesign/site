import { WHATSAPP_NUMBER } from '../config.js';

export const buildWaUrl = (message = '') =>
    `https://wa.me/${WHATSAPP_NUMBER}${message ? `?text=${encodeURIComponent(message)}` : ''}`;

export const openWhatsApp = (message) => {
    window.open(buildWaUrl(message), '_blank', 'noopener,noreferrer');
};

// <a data-wa="mensagem"> recebe o href montado a partir do config.
export const hydrateWaLinks = (root = document) => {
    root.querySelectorAll('a[data-wa]').forEach((link) => {
        link.href = buildWaUrl(link.dataset.wa);
    });
};
