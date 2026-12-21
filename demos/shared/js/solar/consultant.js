// Energia solar no chat: card do kit, resumo e qualificação por conta de luz + tipo de imóvel.
import { h } from '../dom.js';
import { money } from '../format.js';
import { initConsultant } from '../consultant/index.js';
import { FIT, consumptionFromBill, kitFacts, kitPrice, profileDefaults, recommend, simulate } from './domain.js';
import { inlineLabel, rangeText } from './catalog.js';

export const initSolarConsultant = (dialog, ctx, sheets) => {
    const { config, lead } = ctx;
    const { match } = config.consultant;
    const { solar } = config;

    const card = (id) => {
        const kit = ctx.getModel(id);
        const facts = kitFacts(kit, config);
        return h('button', { type: 'button', class: 'chat-model', onClick: () => sheets.openModel(id) },
            h('img', { src: kit.image, alt: '', width: 740, height: 490 }),
            h('span', {},
                h('strong', {}, kit.name),
                h('small', {}, `${kit.panels} placas · conta ${rangeText(facts.range, { inline: true })} · ~${money(facts.savings)}/mês`),
                h('em', {}, 'Ver detalhes')));
    };

    const summary = () => [
        lead.system || (lead.modelId && ctx.getModel(lead.modelId).name),
        lead.bill && `conta ${inlineLabel(lead.bill)}`,
        lead.property,
        lead.roof && `telhado ${lead.roof.toLowerCase()}`
    ];

    const flows = ({ turn, local }) => {
        const finishMatch = (billOption, place) => turn(place.label, local(() => {
            const { profile, tariff, connection, simultaneity } = profileDefaults(config, place.profile);
            const consumption = consumptionFromBill(billOption.bill, { tariff, solar });
            const found = recommend(config.models, { profileId: profile.id, consumption, solar });
            const [best] = found;
            const result = simulate({ kit: best, consumption, tariff, minimumKwh: connection.minimumKwh, simultaneity, price: kitPrice(best, config), solar });
            // A indicação do chat substitui a do simulador: conta, kit e economia vêm da mesma conta.
            Object.assign(lead, { property: profile.place, modelId: best.id, system: null, savings: `~${money(result.month.savings)}/mês` });
            if (result.month.coverage < FIT) {
                return {
                    reply: `Essa conta passa do maior sistema ${profile.label.toLowerCase()} da vitrine. O especialista dimensiona um projeto sob medida; este é o mais próximo:`,
                    modelIds: [best.id]
                };
            }
            const reply = `Para essa conta, este sistema cobre o consumo, com economia estimada de ~${money(result.month.savings)}/mês.`;
            return found.length > 1
                ? { reply: `${reply} Deixei também o próximo tamanho, se você pensa em aumentar o consumo:`, modelIds: found.map(({ id }) => id) }
                : { reply: reply.replace(/\.$/, ':'), modelIds: [best.id] };
        }));

        const askPlace = (billOption) => turn(billOption.label, local(() => {
            lead.bill = billOption.label;
            return {
                reply: match.place.question,
                options: match.place.options.map((place) => ({ label: place.label, run: () => finishMatch(billOption, place) }))
            };
        }));

        return {
            match: (quick) => turn(quick.label, local(() => ({
                reply: match.bill.question,
                options: match.bill.options.map((option) => ({ label: option.label, run: () => askPlace(option) }))
            }))),
            visit: () => sheets.openVisit()
        };
    };

    return initConsultant(dialog, ctx, { card, summary, flows });
};
