// Comportamentos de rolagem compartilhados entre páginas.
// Depende de Lenis / GSAP / ScrollTrigger carregados via <script defer> ANTES dos módulos.

// Header com fundo glass após iniciar a rolagem
export function initHeaderOnScroll(header = document.getElementById('siteHeader')) {
    if (!header) return;
    const update = () => header.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', update, { passive: true });
    update();
}

// Lenis (+ integração com ScrollTrigger, se presente). Retorna a instância ou null.
export function initSmoothScroll() {
    if (typeof window.Lenis === 'undefined') return null;

    const lenis = new window.Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true
    });

    if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
        window.gsap.registerPlugin(window.ScrollTrigger);
        lenis.on('scroll', window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => lenis.raf(time * 1000));
        window.gsap.ticker.lagSmoothing(0);
    } else {
        const raf = (time) => {
            lenis.raf(time);
            requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
    }

    return lenis;
}

// Links âncora suaves (compatíveis com Lenis e ScrollTrigger)
export function initAnchorLinks(lenis, offset = -72) {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (!targetId || targetId === '#') return;

            const targetEl = document.querySelector(targetId);
            if (!targetEl) return;

            e.preventDefault();

            if (lenis) {
                lenis.scrollTo(targetEl, { offset });
            } else {
                targetEl.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}
