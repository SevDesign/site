// Mobilidade elétrica no painel #sheet: ficha do modelo e test ride. Dica e vídeo vêm de ../sheet.js.
import { h, icon, pills, waLink } from '../dom.js';
import { installment } from '../finance.js';
import { money, moneyCents, number } from '../format.js';
import { closeOverlay } from '../overlay.js';
import { createSheet } from '../sheet.js';
import { chargeCost, needsLicense } from './domain.js';
import { licenseTag } from './catalog.js';

export const initSheets = (dialog, ctx) => {
    const sheet = createSheet(dialog, ctx);
    const { show, title, row, actions } = sheet;
    const { config, lead } = ctx;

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

    return { ...sheet, openModel, openTestRide };
};
