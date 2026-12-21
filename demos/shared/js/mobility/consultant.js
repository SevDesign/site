// Mobilidade elétrica no chat: card do modelo, resumo e qualificação por trajeto (km + ladeira/garupa).
import { h } from '../dom.js';
import { number } from '../format.js';
import { initConsultant } from '../consultant/index.js';
import { needsLicense, recommend } from './domain.js';

export const initMobilityConsultant = (dialog, ctx, sheets) => {
    const { config, lead } = ctx;
    const { match } = config.consultant;

    const card = (id) => {
        const model = ctx.getModel(id);
        return h('button', { type: 'button', class: 'chat-model', onClick: () => sheets.openModel(id) },
            h('img', { src: model.image, alt: '', width: 740, height: 490 }),
            h('span', {},
                h('strong', {}, model.name),
                h('small', {}, `${number(model.powerW)} W · ${model.rangeKm} km · ${needsLicense(model) ? 'exige CNH A/ACC' : 'sem CNH'}`),
                h('em', {}, 'Ver ficha')));
    };

    const summary = () => [lead.modelId && ctx.getModel(lead.modelId).name, lead.distance && `${lead.distance} por dia`, lead.terrain];

    const flows = ({ turn, local }) => {
        const finishMatch = (distance, terrain) => turn(terrain.label, local(() => {
            lead.terrain = terrain.label;
            const found = recommend(config.models, { km: distance.km, hills: terrain.hills, passenger: terrain.passenger });
            if (!found.length) return { reply: 'Nenhum modelo da vitrine cobre isso com folga. O vendedor pode ver outra opção com você.' };
            lead.modelId = found[0].id;
            const intro = found.length > 1 ? 'Estas duas atendem com folga de bateria:' : 'Esta atende com folga de bateria:';
            const warning = found.every(needsLicense) ? ' Para essa distância, o modelo já exige ACC ou CNH A.' : '';
            return { reply: intro.replace(':', warning ? '.' : ':') + warning, modelIds: found.map(({ id }) => id) };
        }));

        const askTerrain = (distance) => turn(distance.label, local(() => {
            lead.distance = distance.label;
            return {
                reply: match.terrain.question,
                options: match.terrain.options.map((terrain) => ({ label: terrain.label, run: () => finishMatch(distance, terrain) }))
            };
        }));

        return {
            match: (quick) => turn(quick.label, local(() => ({
                reply: match.distance.question,
                options: match.distance.options.map((distance) => ({ label: distance.label, run: () => askTerrain(distance) }))
            }))),
            'test-ride': () => sheets.openTestRide()
        };
    };

    return initConsultant(dialog, ctx, { card, summary, flows });
};
