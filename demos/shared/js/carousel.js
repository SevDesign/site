// Carrossel com scroll nativo (CSS Scroll Snap). O JS só cuida das setas do desktop.

/** @param {HTMLElement} root Seção com [data-track], [data-prev] e [data-next]. */
export const initCarousel = (root) => {
    const track = root.querySelector('[data-track]');
    const prev = root.querySelector('[data-prev]');
    const next = root.querySelector('[data-next]');
    let frame = 0;

    const update = () => {
        frame = 0;
        const max = track.scrollWidth - track.clientWidth;
        prev.disabled = track.scrollLeft <= 4;
        next.disabled = track.scrollLeft >= max - 4;
    };
    const schedule = () => { frame = frame || window.requestAnimationFrame(update); };
    const step = (direction) => track.scrollBy({ left: direction * track.clientWidth * 0.75, behavior: 'smooth' });

    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    track.addEventListener('scroll', schedule, { passive: true });
    new ResizeObserver(schedule).observe(track);
    update();

    return {
        reset: () => {
            track.scrollTo({ left: 0, behavior: 'instant' });
            schedule();
        }
    };
};
