document.addEventListener('DOMContentLoaded', () => {
    const track = document.getElementById('logoTrack');
    if (!track) return;

    const logos = Array.from(track.children);

    for (let i = 0; i < 3; i++) {
        logos.forEach((logo) => {
            const clone = logo.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            track.appendChild(clone);
        });
    }

    const clientLinks = {
        psi: 'https://sevdesign.github.io/LinkPage-PsiSandyBraga/',
        nutri: 'https://sevdesign.github.io/AragaoNutri/',
        kids: 'https://sevdesign.github.io/Monte-Castelo-Links/'
    };

    track.addEventListener('click', (event) => {
        const logo = event.target.closest('img');
        if (!logo) return;

        const url = clientLinks[logo.dataset.target];
        if (url) {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    });
});