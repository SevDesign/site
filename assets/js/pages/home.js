import { initHeaderOnScroll, initSmoothScroll, initAnchorLinks } from '../core/scroll.js';
import { hydrateWaLinks } from '../components/whatsapp.js';
import { initLeadForm } from '../components/lead-form.js';
import { initAiAgent } from '../components/ai-agent.js';

initHeaderOnScroll();
const lenis = initSmoothScroll();
initShowcase();
initAnchorLinks(lenis);
hydrateWaLinks();
initLeadForm();
initAiAgent();

// Vitrine horizontal travada (desktop) / swipe nativo (mobile)
function initShowcase() {
    const section = document.querySelector('.solutions-showcase');
    const viewport = document.getElementById('solutionsViewport');
    const track = document.getElementById('solutionsTrack');
    const progressFill = document.querySelector('.solutions-progress-fill');
    const counterCurrent = document.querySelector('.solutions-counter-current');
    const panels = document.querySelectorAll('.solution-panel');

    // Barra de progresso + contador 01 / 04
    const updateProgressUI = (progress) => {
        const clamped = Math.max(0, Math.min(1, progress));
        if (progressFill) {
            progressFill.style.transform = `scaleX(${clamped})`;
        }
        if (counterCurrent && panels.length > 0) {
            const index = Math.min(panels.length, Math.floor(clamped * panels.length) + 1);
            counterCurrent.textContent = String(index).padStart(2, '0');
        }
    };

    if (
        !section || !viewport || !track ||
        typeof window.gsap === 'undefined' ||
        typeof window.ScrollTrigger === 'undefined'
    ) return;

    const mm = window.gsap.matchMedia();

    mm.add('(min-width: 992px)', () => {
        const getDistance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

        const tween = window.gsap.to(track, {
            x: () => -getDistance(),
            ease: 'none',
            scrollTrigger: {
                trigger: section,
                pin: true,
                scrub: 0.9,
                start: 'top top',
                end: () => `+=${getDistance()}`,
                invalidateOnRefresh: true,
                anticipatePin: 1,
                onUpdate: (self) => updateProgressUI(self.progress)
            }
        });

        return () => {
            tween.kill();
            window.gsap.set(track, { clearProps: 'transform' });
            updateProgressUI(0);
        };
    });

    mm.add('(max-width: 991px)', () => {
        const onMobileScroll = () => {
            const maxScroll = viewport.scrollWidth - viewport.clientWidth;
            if (maxScroll <= 0) return;
            updateProgressUI(viewport.scrollLeft / maxScroll);
        };

        viewport.addEventListener('scroll', onMobileScroll, { passive: true });
        onMobileScroll();

        return () => viewport.removeEventListener('scroll', onMobileScroll);
    });
}
