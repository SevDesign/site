document.addEventListener('DOMContentLoaded', () => {
    const header = document.getElementById('siteHeader');
    const section = document.querySelector('.solutions-showcase');
    const viewport = document.getElementById('solutionsViewport');
    const track = document.getElementById('solutionsTrack');
    const progressFill = document.querySelector('.solutions-progress-fill');
    const counterCurrent = document.querySelector('.solutions-counter-current');
    const panels = document.querySelectorAll('.solution-panel');

    // 1. Header com fundo glass após iniciar a rolagem
    const updateHeader = () => {
        if (!header) return;
        header.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();

    // 2. Inicializa Lenis + GSAP ScrollTrigger
    let lenis = null;

    if (typeof window.Lenis !== 'undefined') {
        lenis = new window.Lenis({
            duration: 1.1,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true
        });

        if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
            window.gsap.registerPlugin(window.ScrollTrigger);

            lenis.on('scroll', window.ScrollTrigger.update);
            window.gsap.ticker.add((time) => {
                lenis.raf(time * 1000);
            });
            window.gsap.ticker.lagSmoothing(0);
        } else {
            const raf = (time) => {
                lenis.raf(time);
                requestAnimationFrame(raf);
            };
            requestAnimationFrame(raf);
        }
    }

    // 3. Helper de progresso (barra + contador 01 / 04)
    const updateProgressUI = (progress) => {
        const clamped = Math.max(0, Math.min(1, progress));
        if (progressFill) {
            progressFill.style.transform = `scaleX(${clamped})`;
        }
        if (counterCurrent && panels.length > 0) {
            const index = Math.min(
                panels.length,
                Math.floor(clamped * panels.length) + 1
            );
            counterCurrent.textContent = String(index).padStart(2, '0');
        }
    };

    // 4. Scroll Horizontal Travado (Desktop >= 992px) via GSAP matchMedia
    if (
        section &&
        viewport &&
        track &&
        typeof window.gsap !== 'undefined' &&
        typeof window.ScrollTrigger !== 'undefined'
    ) {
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

        // No mobile (< 992px), acompanha o swipe horizontal nativo
        mm.add('(max-width: 991px)', () => {
            const onMobileScroll = () => {
                const maxScroll = viewport.scrollWidth - viewport.clientWidth;
                if (maxScroll <= 0) return;
                updateProgressUI(viewport.scrollLeft / maxScroll);
            };

            viewport.addEventListener('scroll', onMobileScroll, { passive: true });
            onMobileScroll();

            return () => {
                viewport.removeEventListener('scroll', onMobileScroll);
            };
        });
    }

    // 5. Links âncora suaves (compatíveis com Lenis e ScrollTrigger)
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (!targetId || targetId === '#') return;

            const targetEl = document.querySelector(targetId);
            if (!targetEl) return;

            e.preventDefault();

            if (lenis) {
                lenis.scrollTo(targetEl, { offset: -72 });
            } else {
                targetEl.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
});