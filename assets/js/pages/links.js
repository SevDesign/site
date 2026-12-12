import { track } from '../analytics.js';
import { hydrateWaLinks } from '../components/whatsapp.js';
import { initAiAgent } from '../components/ai-agent.js';

hydrateWaLinks();
initAiAgent();

// O import garante que window.gtag já existe quando os listeners são registrados.
document.querySelectorAll('.track-click').forEach((link) => {
    link.addEventListener('click', () => {
        track('click_bio_link', {
            link_name: link.getAttribute('aria-label') || link.textContent.trim(),
            link_url: link.href
        });
    });
});
