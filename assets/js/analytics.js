// GA4 como ES module: define dataLayer/gtag antes de injetar o gtag.js,
// então eventos disparados antes do script do Google carregar ficam na fila.
import { GA_ID } from './config.js';

window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
};

window.gtag('js', new Date());
window.gtag('config', GA_ID);

const gtagScript = document.createElement('script');
gtagScript.async = true;
gtagScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
document.head.appendChild(gtagScript);

export const track = (eventName, params = {}) => window.gtag('event', eventName, params);
