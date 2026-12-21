// Conteúdo do painel #sheet: ficha do modelo, test ride, dica e vídeo.
import { h, icon, pills, waLink } from './dom.js';
import { chargeCost, installment, needsLicense } from './domain.js';
import { money, moneyCents, number } from './format.js';
import { licenseTag } from './catalog.js';
import { closeOverlay, openOverlay } from './overlay.js';

export const initSheets = (dialog, ctx) => {
    const body = dialog.querySelector('[data-body]');
    const { config, lead } = ctx;
    const actions = {}; // preenchido por connect(): ações de outras seções

    const show = (variant, ...content) => {
        dialog.dataset.variant = variant;
        body.replaceChildren(...content);
        openOverlay(dialog);
        body.scrollTop = 0;
    };
    const title = (text) => h('h2', { id: 'sheet-title', tabindex: '-1' }, text);
    const row = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));

    const openModel = (id) => {
        const model = ctx.getModel(id);
        const { finance, energy } = config;
        const months = finance.defaultInstallments;
        const licensed = needsLicense(model);
        lead.modelId = id;

        show('model',
            h('div', { class: 'ficha__media' }, h('img', { src: model.image, alt: model.name, width: 740, height: 490 }), licenseTag(model)),
            title(model.name),
            h('p', { class: 'ficha__ideal' }, model.idealFor),
            h('p', { class: 'price price--lg' },
                h('strong', {}, `${months}x de ${money(installment(model.price, finance.monthlyRate, months))}`),
                h('span', {}, `ou ${money(model.price)} à vista`)),
            h('div', { class: 'ficha__actions' },
                waLink(ctx.waUrl(`Olá! Quero reservar a ${model.name} que vi na página. Ela está disponível?`), 'Reservar no WhatsApp'),
                h('button', { type: 'button', class: 'btn btn--primary', onClick: () => openTestRide(id) }, 'Agendar Test Ride')),
            h('dl', { class: 'ficha__table' },
                row('Habilitação', licensed ? 'ACC ou CNH A, placa e registro' : 'Dispensa CNH, placa e registro'),
                row('Potência', `${number(model.powerW)} W`),
                row('Autonomia', `até ${model.rangeKm} km`),
                row('Velocidade máxima', `${model.speedKmh} km/h`),
                row('Bateria', `${model.battery.volts} V ${model.battery.ah} Ah`),
                row('Recarga', `${model.chargeTime}, cerca de ${moneyCents(chargeCost(model, energy))}`),
                row('Ladeira', model.hills ? 'Indicada' : 'Só inclinação leve'),
                row('Garupa', model.passenger ? 'Banco para dois' : 'Não'),
                row('Carga máxima', `${model.maxLoadKg} kg`),
                row('Freios', model.brakes),
                row('Entre-eixos e largura', `${model.wheelbaseCm} cm e ${model.widthCm} cm`)),
            h('button', { type: 'button', class: 'link-btn', onClick: () => closeOverlay(() => actions.simulate(id)) }, 'Simular parcelas deste modelo', icon('arrow')));
    };

    const openTestRide = (modelId = lead.modelId) => {
        const state = { modelId: modelId || config.models[0].id, period: config.testRide.periods[0] };
        const link = waLink('#', 'Confirmar no WhatsApp', 'btn btn--wa btn--block');
        const licenseNote = h('p', { class: 'form-note' });
        const render = () => {
            const model = ctx.getModel(state.modelId);
            licenseNote.textContent = needsLicense(model) ? 'Este modelo exige ACC ou CNH A. Leve a habilitação.' : 'Leve um documento com foto. Este modelo dispensa CNH.';
            link.href = ctx.waUrl(`Olá! Quero agendar um test ride.\n\nModelo: ${model.name}\nMelhor período: ${state.period}\n\nQual horário vocês têm livre?`);
        };
        const select = h('select', { id: 'ride-model', onChange: (event) => { state.modelId = event.target.value; lead.modelId = state.modelId; render(); } },
            config.models.map((model) => h('option', { value: model.id }, model.name)));
        select.value = state.modelId;
        render();

        show('form',
            title('Agendar Test Ride grátis'),
            h('div', { class: 'field' }, h('label', { for: 'ride-model' }, 'Modelo'), select),
            h('div', { class: 'field' }, h('span', { class: 'field__label' }, 'Melhor período'),
                pills(config.testRide.periods.map((period) => ({ id: period, label: period })), {
                    selected: state.period, label: 'Melhor período', className: 'pills pills--fill',
                    onChange: (period) => { state.period = period; render(); }
                })),
            licenseNote,
            link);
    };

    const openTip = (item) => {
        const { cta } = item;
        let action = null;
        if (cta?.wa) action = waLink(ctx.waUrl(cta.wa), cta.label, 'btn btn--wa btn--block');
        else if (cta) {
            action = h('button', {
                type: 'button', class: 'btn btn--primary btn--block',
                onClick: () => closeOverlay(() => (cta.filter ? actions.filterCatalog(cta.filter) : actions.scrollTo(cta.anchor)))
            }, cta.label);
        }
        show('tip', title(item.title), ...item.body.map((text) => h('p', {}, text)), action || '');
    };

    // Facade: o player só existe depois do clique.
    const openVideo = (item) => {
        let player;
        if (item.youtubeId) {
            player = h('iframe', {
                src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.youtubeId)}?autoplay=1&playsinline=1&rel=0`,
                title: item.title, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true
            });
        } else if (item.src) {
            player = h('video', { src: item.src, controls: true, autoplay: true, playsinline: true });
        } else {
            player = h('div', { class: 'video__empty' }, icon('play'), h('p', {}, 'Vídeo em breve'));
        }
        show('video', h('div', { class: 'video' }, player), title(item.title));
    };

    // Remove o player ao fechar, senão o áudio continua tocando.
    dialog.addEventListener('close', () => {
        if (dialog.dataset.variant === 'video') body.replaceChildren();
    });

    return { openModel, openTestRide, openTip, openVideo, connect: (handlers) => Object.assign(actions, handlers) };
};
