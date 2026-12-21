// Energia solar no painel #sheet: detalhes do kit e pedido de visita técnica. Dica e vídeo vêm de ../sheet.js.
import { h, icon, pills, waLink } from '../dom.js';
import { installment } from '../finance.js';
import { decimal, money, number } from '../format.js';
import { closeOverlay } from '../overlay.js';
import { createSheet } from '../sheet.js';
import { kitFacts, profileOf } from './domain.js';
import { kitAlt, kitTag, kitWaText, paybackText, rangeText } from './catalog.js';

export const initSheets = (dialog, ctx) => {
    const sheet = createSheet(dialog, ctx);
    const { show, title, row, actions } = sheet;
    const { config, lead } = ctx;
    const { finance, store } = config;

    const keyStat = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));

    const openModel = (id) => {
        const kit = ctx.getModel(id);
        const facts = kitFacts(kit, config);
        const months = finance.defaultInstallments;
        lead.modelId = id;

        show('model',
            h('div', { class: 'ficha__media' }, h('img', { src: kit.image, alt: kitAlt(kit), width: 740, height: 490 }), kitTag(kit, config)),
            title(kit.name),
            h('p', { class: 'ficha__ideal' }, kit.idealFor),
            h('dl', { class: 'ficha__stats' },
                keyStat('Economia de até', `${money(facts.savings)}/mês`),
                keyStat('Se paga em', paybackText(facts.payback)),
                keyStat('Placas', `${kit.panels} · ${decimal(facts.kwp, 2)} kWp`)),
            h('p', { class: 'price' },
                h('strong', {}, `${money(facts.price)} à vista, instalado`),
                h('span', {}, `ou ${months}x de ${money(installment(facts.price, finance.monthlyRate, months))} (estimativa)`)),
            h('div', { class: 'ficha__actions' },
                waLink(ctx.waUrl(kitWaText(kit)), 'Pedir proposta'),
                h('button', { type: 'button', class: 'btn btn--primary', onClick: () => openVisit() }, 'Pedir visita técnica')),
            h('dl', { class: 'ficha__table' },
                row('Conta de luz', rangeText(facts.range)),
                row('Geração estimada', `${number(Math.round(facts.generation))} kWh/mês`),
                row('Área no telhado', `~${number(Math.round(facts.area))} m²`),
                row('Equipamento', kit.inverter),
                kit.battery && row('Bateria', kit.battery),
                row('Garantia', store.warranty)),
            h('button', { type: 'button', class: 'link-btn', onClick: () => closeOverlay(() => actions.simulate(id)) }, 'Simular com a minha conta', icon('arrow')));
    };

    const openVisit = () => {
        const property = config.profiles.find((profile) => profile.place === lead.property) || config.profiles[0];
        const roof = config.roofs.find((item) => item.label === lead.roof) || config.roofs[0];
        const state = { property: property.id, roof: roof.id, period: config.visit.periods[0] };
        const link = waLink('#', 'Confirmar no WhatsApp', 'btn btn--wa btn--block');
        const labels = () => ({ property: profileOf(config.profiles, state.property).place, roof: config.roofs.find((item) => item.id === state.roof).label });
        const render = () => {
            const { property: place, roof: roofLabel } = labels();
            link.href = ctx.waUrl([
                'Olá! Quero agendar uma visita técnica.',
                '',
                `Imóvel: ${place}`,
                `Telhado: ${roofLabel}`,
                lead.bill && `Conta de luz: ${lead.bill}`,
                lead.system ? `Sistema simulado: ${lead.system}` : lead.modelId && `Sistema de interesse: ${ctx.getModel(lead.modelId).name}`,
                `Melhor período: ${state.period}`,
                '',
                'Qual dia vocês têm disponível?'
            ].filter((line) => typeof line === 'string').join('\n'));
        };
        // Só o que o visitante escolhe entra no resumo do lead; o padrão do formulário não.
        const group = (label, options, key, className = 'pills pills--wrap') => h('div', { class: 'field' },
            h('span', { class: 'field__label' }, label),
            pills(options, {
                selected: state[key], label, className,
                onChange: (id) => {
                    state[key] = id;
                    if (key !== 'period') lead[key] = labels()[key];
                    render();
                }
            }));
        render();

        show('form',
            title('Pedir visita técnica'),
            h('p', { class: 'form-note' }, config.visit.note),
            group('Imóvel', config.profiles.map(({ id, place }) => ({ id, label: place })), 'property'),
            group('Telhado', config.roofs.map(({ id, label }) => ({ id, label })), 'roof'),
            group('Melhor período', config.visit.periods.map((period) => ({ id: period, label: period })), 'period', 'pills pills--segmented'),
            link);
    };

    return { ...sheet, openModel, openVisit };
};
